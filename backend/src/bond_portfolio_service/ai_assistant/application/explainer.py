from __future__ import annotations

from datetime import date

from bond_portfolio_service.ai_assistant.domain.models import (
    AssistantResponse,
    InterpretationFact,
    RiskFact,
    SelectionFact,
    TermExplanation,
    YieldImprovementFact,
)
from bond_portfolio_service.market_data.domain.models import Bond, Rating
from bond_portfolio_service.portfolio.application.analyze_portfolio import (
    PortfolioAnalysisResult,
    PositionAnalytics,
)
from bond_portfolio_service.portfolio.application.build_portfolio import PortfolioBuildResult
from bond_portfolio_service.portfolio.application.dashboard import DashboardSummary
from bond_portfolio_service.portfolio.domain.models import Portfolio, RiskFlag
from bond_portfolio_service.rebalancing.application.rebalance import RebalanceResult
from bond_portfolio_service.stress_test.application.stress import StressTestResult


_GLOSSARY: dict[str, tuple[str, str, list[str]]] = {
    "ytm": (
        "Yield to Maturity — доходность к погашению. Это годовая доходность, "
        "которую вы получите, если купите облигацию сейчас и продержите до погашения.",
        "Например, облигация с YTM 12% принесёт ~12% годовых, если держать до конца.",
        ["купонная доходность", "conservative yield", "net yield"],
    ),
    "duration": (
        "Duration (дюрация) — чувствительность цены облигации к изменению процентных ставок. "
        "Чем выше дюрация, тем сильнее цена реагирует на рост или падение ставок.",
        "При дюрации 5 лет рост ставок на 1% приведёт к падению цены примерно на 5%.",
        ["modified duration", "macaulay duration", "ставочный риск"],
    ),
    "coupon": (
        "Купон — периодическая выплата по облигации. Аналог процентов по вкладу, "
        "но выплачивается по графику (обычно раз в квартал или полгода).",
        "Облигация с купоном 40₽ и выплатой 4 раза в год приносит 160₽ годовых.",
        ["купонная доходность", "accrued coupon income", "coupon frequency"],
    ),
    "нкд": (
        "НКД (накопленный купонный доход) — часть купона, которая накопилась с момента "
        "последней выплаты. Покупатель облигации платит НКД продавцу.",
        "Если купон 40₽ выплачивается раз в полгода, а прошло 3 месяца, НКД = 20₽.",
        ["accrued coupon income", "dirty price", "clean price"],
    ),
    "оферта": (
        "Оферта — дата, когда эмитент может досрочно выкупить облигацию по номиналу. "
        "Ближайшая оферта ограничивает реальный срок инвестирования.",
        "Если оферта через 2 года, эмитент может вернуть деньги раньше погашения.",
        ["put-option", "досрочное погашение", "nearest offer date"],
    ),
    "рейтинг": (
        "Рейтинг — оценка кредитоспособности эмитента агентствами (АКРА, Эксперт РА, НКР). "
        "AAA — самый надёжный, BBB и ниже — повышенный риск.",
        "Облигации с рейтингом AA почти так же надёжны, как ОФЗ, но дают чуть больше доходности.",
        ["AAA", "BBB", "NR", "кредитный риск"],
    ),
    "ликвидность": (
        "Ликвидность — насколько легко продать облигацию без потери в цене. "
        "ОФЗ и крупные корпоративные облигации высоколиквидны, малые выпуски — нет.",
        "Облигация с ликвидностью 0.2 может продаваться с дисконтом 1-3% при срочной продаже.",
        ["liquidity score", "спред", "оборот"],
    ),
    "conservative yield": (
        "Консервативная доходность — минимальная из купонной, к погашению и к оферте. "
        "Показывает худший реалистичный сценарий доходности.",
        "Если YTM 14%, купонная 12%, а к оферте 11% — консервативная будет 11%.",
        ["YTM", "yield to offer", "купонная доходность"],
    ),
    "ребалансировка": (
        "Ребалансировка — приведение портфеля к целевой структуре. "
        "При отклонении весов или ухудшении параметров система предлагает сделки.",
        "Если одна бумага выросла до 40% портфеля при лимите 35% — нужно продать часть.",
        ["rebalance", "целевая структура", "докупка"],
    ),
    "стресс-тест": (
        "Стресс-тест — моделирование худших сценариев: рост ставок, падение ликвидности, "
        "снижение рейтинга. Показывает, сколько портфель может потерять.",
        "При шоке ставок +200 б.п. портфель с duration 4 потеряет ~8% стоимости.",
        ["rate shock", "duration", "value at risk"],
    ),
    "dirty price": (
        "Грязная цена — цена облигации с учётом НКД. Именно столько вы заплатите при покупке.",
        "Чистая цена 980₽ + НКД 20₽ = грязная цена 1000₽.",
        ["clean price", "НКД", "покупка"],
    ),
    "net yield": (
        "Чистая доходность (net) — доходность после вычета налога (13% НДФЛ) и комиссии брокера. "
        "Это реальная доходность, которую вы получите на руки.",
        "YTM 14% → net YTM ~12% после налога и комиссии.",
        ["YTM", "tax rate", "commission"],
    ),
}


class PortfolioExplainer:
    """Structured facts layer for AI assistant.

    LLM integration should consume these facts as context, not replace them.
    Each method produces typed facts + human-readable answer.
    """

    def explain_build_result(self, result: PortfolioBuildResult) -> AssistantResponse:
        facts: list[SelectionFact | RiskFact] = []
        total_value = result.portfolio.market_value

        for position in result.portfolio.positions:
            weight = position.market_value / total_value if total_value else 0
            matching_reason = next(
                (r for r in result.reasons if r.isin == position.bond.isin), None
            )
            facts.append(
                SelectionFact(
                    isin=position.bond.isin,
                    ticker=position.bond.ticker,
                    reason_code="screening_pass",
                    reason_text=matching_reason.reason if matching_reason else "",
                    net_conservative_yield=result.conservative_net_yield,
                    rating=position.bond.rating.value,
                    liquidity_score=position.bond.liquidity_score,
                    weight_in_portfolio=weight,
                )
            )

        for flag in result.risk_flags:
            facts.append(
                RiskFact(
                    code=flag.code,
                    severity=flag.severity,
                    affected_isin="",
                    affected_ticker="",
                    explanation=flag.message,
                    mitigation=_risk_mitigation(flag),
                )
            )

        parts = [
            f"Портфель собран из {len(result.portfolio.positions)} бумаг, прошедших фильтры "
            f"по рейтингу, сроку, типу купона, частоте выплат и минимальной консервативной доходности.",
            f"Ожидаемая net YTM: {result.forecast_net_yield:.1%}, "
            f"консервативная net: {result.conservative_net_yield:.1%}.",
        ]
        if result.risk_flags:
            parts.append(
                f"Обнаружено {len(result.risk_flags)} риск-флагов — см. детали в risk facts."
            )
        else:
            parts.append("Базовые риск-флаги в текущей сборке не выявлены.")

        return AssistantResponse(
            answer=" ".join(parts),
            facts=facts,
            context_type="build_explanation",
        )

    def explain_portfolio_risk(
        self,
        analysis: PortfolioAnalysisResult,
        as_of: date,
    ) -> AssistantResponse:
        facts: list[RiskFact] = []
        for flag in analysis.risk_flags:
            affected = _find_position_by_risk_code(analysis, flag.code)
            facts.append(
                RiskFact(
                    code=flag.code,
                    severity=flag.severity,
                    affected_isin=affected.isin if affected else "",
                    affected_ticker=affected.ticker if affected else "",
                    explanation=flag.message,
                    mitigation=_risk_mitigation(flag),
                )
            )

        if analysis.weighted_duration > 5:
            facts.append(
                RiskFact(
                    code="high_portfolio_duration",
                    severity="medium",
                    affected_isin="",
                    affected_ticker="",
                    explanation=(
                        f"Средневзвешенная duration портфеля {analysis.weighted_duration:.1f} лет — "
                        "портфель чувствителен к росту ставок."
                    ),
                    mitigation="Снизьте duration заменой длинных бумаг на короткие или флоатеры.",
                )
            )

        if analysis.low_cash_flow_months:
            facts.append(
                RiskFact(
                    code="cash_flow_gap",
                    severity="medium",
                    affected_isin="",
                    affected_ticker="",
                    explanation=(
                        f"Слабые месяцы выплат: {', '.join(analysis.low_cash_flow_months[:4])}. "
                        "В эти месяцы нет купонного дохода."
                    ),
                    mitigation="Добавьте бумаги с другим графиком купонов для сглаживания cash flow.",
                )
            )

        if not facts:
            answer = "Критических рисков в портфеле не выявлено."
        else:
            high = [f for f in facts if f.severity == "high"]
            medium = [f for f in facts if f.severity == "medium"]
            parts = []
            if high:
                parts.append(f"Высокие риски ({len(high)}): " + "; ".join(f.explanation for f in high))
            if medium:
                parts.append(f"Средние риски ({len(medium)}): " + "; ".join(f.explanation for f in medium))
            answer = " ".join(parts)

        return AssistantResponse(
            answer=answer,
            facts=facts,
            context_type="risk_analysis",
        )

    def suggest_yield_improvement(
        self,
        analysis: PortfolioAnalysisResult,
        bonds: list[Bond],
        as_of: date,
        max_issuer_share: float = 0.35,
        min_rating: Rating = Rating.BBB,
    ) -> AssistantResponse:
        current_yield = analysis.weighted_net_yield_to_maturity
        candidates: list[Bond] = []
        for bond in bonds:
            if bond.rating.rank < min_rating.rank:
                continue
            if bond.liquidity_score < 0.3:
                continue
            existing = next(
                (p for p in analysis.positions if p.isin == bond.isin), None
            )
            if existing and existing.weight >= max_issuer_share:
                continue
            candidates.append(bond)

        candidates.sort(
            key=lambda b: b.annual_coupon / b.dirty_price if b.dirty_price > 0 else 0,
            reverse=True,
        )

        low_yield_positions = [
            p for p in analysis.positions
            if p.net_yield_to_maturity < current_yield
        ]
        improvements: list[YieldImprovementFact] = []

        if low_yield_positions:
            weakest = low_yield_positions[0]
            better = candidates[:3] if candidates else []
            if better:
                best = better[0]
                best_yield = best.annual_coupon * (1 - 0.13) / (best.dirty_price * 1.0005)
                improvements.append(
                    YieldImprovementFact(
                        current_net_yield=current_yield,
                        suggested_change=f"Заменить {weakest.ticker} на {best.ticker}",
                        expected_yield_after=current_yield - weakest.weight * weakest.net_yield_to_maturity + weakest.weight * best_yield,
                        risk_impact=(
                            f"Рейтинг {best.rating.value}, ликвидность {best.liquidity_score:.0%}"
                        ),
                        bonds_to_adjust=[weakest.isin, best.isin],
                        rationale=(
                            f"{weakest.ticker} даёт net {weakest.net_yield_to_maturity:.1%}, "
                            f"{best.ticker} — ~{best_yield:.1%}. "
                            "Замена повышает доходность без резкого роста риска."
                        ),
                    )
                )

        if not improvements:
            answer = (
                f"Текущая net YTM {current_yield:.1%} — в рамках выбора из доступных бумаг "
                "повысить доходность без роста риска затруднительно. "
                "Рассмотрите расширение горизонта или снижение минимального рейтинга."
            )
        else:
            answer = " ".join(imp.rationale for imp in improvements)

        return AssistantResponse(
            answer=answer,
            facts=improvements,
            context_type="yield_improvement",
        )

    def explain_term(self, term: str) -> AssistantResponse:
        normalized = term.lower().strip()
        entry = _GLOSSARY.get(normalized)
        if entry is None:
            for key, val in _GLOSSARY.items():
                if normalized in key or normalized in val[0].lower():
                    entry = val
                    break

        if entry is None:
            return AssistantResponse(
                answer=f"Термин «{term}» не найден в глоссарии. Попробуйте: YTM, duration, купон, НКД, оферта, рейтинг, ликвидность.",
                facts=[],
                context_type="term_unknown",
            )

        fact = TermExplanation(
            term=term,
            simple_definition=entry[0],
            example=entry[1],
            related_terms=entry[2],
        )
        return AssistantResponse(
            answer=f"{entry[0]} {entry[1]}",
            facts=[fact],
            context_type="term_explanation",
        )

    def interpret_rebalance(self, result: RebalanceResult) -> AssistantResponse:
        facts: list[InterpretationFact] = []
        yield_delta = result.target_yield - result.current_yield
        duration_delta = result.target_risk_duration - result.current_risk_duration

        facts.append(
            InterpretationFact(
                scenario="rebalance_yield",
                key_metric="net_conservative_yield",
                key_value=yield_delta,
                interpretation=(
                    f"Целевая доходность {'выше' if yield_delta > 0 else 'ниже'} текущей "
                    f"на {abs(yield_delta):.2%}."
                ),
                action_suggestion=(
                    "Следуйте предложенным сделкам для приближения к целевой структуре."
                    if abs(yield_delta) > 0.005
                    else "Отклонение доходности минимальное — ребалансировка не критична."
                ),
            )
        )

        facts.append(
            InterpretationFact(
                scenario="rebalance_duration",
                key_metric="weighted_duration",
                key_value=duration_delta,
                interpretation=(
                    f"Целевая duration {'выше' if duration_delta > 0 else 'ниже'} текущей "
                    f"на {abs(duration_delta):.2f} лет."
                ),
                action_suggestion=(
                    "Рост duration увеличивает чувствительность к ставкам — проверьте стресс-тест."
                    if duration_delta > 0.5
                    else "Изменение ставкиочного риска в допустимых пределах."
                ),
            )
        )

        buy_actions = [a for a in result.actions if a.action == "buy"]
        replace_actions = [a for a in result.actions if a.action == "replace"]
        trim_actions = [a for a in result.actions if a.action == "trim"]

        parts = [
            f"Ребалансировка предлагает {len(result.actions)} действий: "
            f"купить {len(buy_actions)}, сократить {len(trim_actions)}, заменить {len(replace_actions)}.",
        ]
        if yield_delta > 0:
            parts.append(f"Доходность вырастет на ~{yield_delta:.2%}.")
        if duration_delta > 0.5:
            parts.append("Duration заметно растёт — ставочный риск увеличивается.")
        if replace_actions:
            parts.append(
                "Замены: " + ", ".join(a.ticker for a in replace_actions) + " — эти бумаги не проходят текущий скрининг."
            )

        return AssistantResponse(
            answer=" ".join(parts),
            facts=facts,
            context_type="rebalance_interpretation",
        )

    def interpret_stress_test(self, result: StressTestResult) -> AssistantResponse:
        value_change_pct = (
            result.estimated_value_change / result.portfolio_value_before
            if result.portfolio_value_before
            else 0.0
        )
        facts: list[InterpretationFact] = []

        facts.append(
            InterpretationFact(
                scenario="stress_value_change",
                key_metric="estimated_value_change_pct",
                key_value=value_change_pct,
                interpretation=(
                    f"В стресс-сценарии портфель {'теряет' if value_change_pct < 0 else 'растёт'} "
                    f"{abs(value_change_pct):.1%} стоимости."
                ),
                action_suggestion=(
                    "Потеря >5% — рассмотрите снижение duration или замену неликвидных бумаг."
                    if value_change_pct < -0.05
                    else "Потеря в допустимых пределах для текущего профиля риска."
                ),
            )
        )

        for bond in result.vulnerable_bonds[:3]:
            facts.append(
                InterpretationFact(
                    scenario="stress_vulnerable_bond",
                    key_metric="estimated_price_change",
                    key_value=bond.estimated_price_change,
                    interpretation=(
                        f"{bond.ticker}: оценка изменения {bond.estimated_price_change:.1%} ({bond.reason})."
                    ),
                    action_suggestion=(
                        "Замените на бумагу с меньшей duration или выше ликвидностью."
                        if bond.estimated_price_change < -0.05
                        else "Отклонение в пределах нормы."
                    ),
                )
            )

        answer_parts = [
            f"В стресс-сценарии оценочная стоимость портфеля меняется на {value_change_pct:.1%}.",
        ]
        if result.vulnerable_bonds:
            answer_parts.append(
                "Наиболее уязвимые: "
                + ", ".join(f"{b.ticker} ({b.estimated_price_change:.1%})" for b in result.vulnerable_bonds[:3])
                + "."
            )
        answer_parts.extend(result.weak_spots)

        return AssistantResponse(
            answer=" ".join(answer_parts),
            facts=facts,
            context_type="stress_test_interpretation",
        )

    def answer_dashboard_question(
        self,
        question: str,
        summary: DashboardSummary,
    ) -> AssistantResponse:
        normalized = question.lower().strip()

        term_response = self._try_term_answer(normalized)
        if term_response is not None:
            return term_response

        if "риск" in normalized or "risk" in normalized:
            return AssistantResponse(
                answer=(
                    f"В кабинете {summary.risk_flags_count} risk flags, "
                    f"из них high: {summary.high_risk_flags_count}. "
                    "Начинать стоит с high flags и концентрации по эмитентам."
                ),
                facts=[],
                context_type="dashboard_risk",
            )

        if "доход" in normalized or "ytm" in normalized or "yield" in normalized:
            return AssistantResponse(
                answer=(
                    f"Средняя net YTM по сохранённым портфелям: "
                    f"{summary.weighted_net_yield_to_maturity:.1%}. "
                    "Сравните её с целевой доходностью и проверьте, за счёт каких бумаг она достигнута."
                ),
                facts=[],
                context_type="dashboard_yield",
            )

        if "выплат" in normalized or "cash" in normalized or "купон" in normalized:
            weak_months = [
                month for month, amount in summary.monthly_cash_flow.items() if amount == 0
            ][:4]
            if weak_months:
                return AssistantResponse(
                    answer=(
                        f"Есть месяцы без выплат: {', '.join(weak_months)}. "
                        "Их стоит закрывать бумагами с другим графиком купонов."
                    ),
                    facts=[],
                    context_type="dashboard_cashflow",
                )
            return AssistantResponse(
                answer="По сохранённым портфелям есть регулярный cash flow в ближайшем горизонте.",
                facts=[],
                context_type="dashboard_cashflow",
            )

        if summary.recommendations:
            return AssistantResponse(
                answer=summary.recommendations[0],
                facts=[],
                context_type="dashboard_recommendation",
            )

        return AssistantResponse(
            answer=(
                "Критических отклонений не видно. Продолжайте сопровождать портфель "
                "через события, риск-флаги и cash flow."
            ),
            facts=[],
            context_type="dashboard_general",
        )

    def _try_term_answer(self, normalized: str) -> AssistantResponse | None:
        for key in _GLOSSARY:
            if key in normalized or normalized in key:
                return self.explain_term(key)
        return None


def _risk_mitigation(flag: RiskFlag) -> str:
    mitigations = {
        "high_concentration": "Снизьте долю эмитента до лимита, продав излишек.",
        "low_rating": "Замените на бумагу с рейтингом не ниже BBB, если профиль риска консервативный.",
        "low_liquidity": "Оцените необходимость позиции — выход может быть дорогим при срочной продаже.",
        "near_offer": "Проверьте решение эмитента по оферте — доходность может измениться.",
        "rate_sensitivity": "Снизьте duration заменой на короткие бумаги или флоатеры.",
    }
    return mitigations.get(flag.code, "Проверьте параметры позиции и при необходимости скорректируйте.")


def _find_position_by_risk_code(
    analysis: PortfolioAnalysisResult,
    code: str,
) -> PositionAnalytics | None:
    code_to_ticker_hints = {
        "high_concentration": None,
        "low_rating": lambda p: p.rating in ("BBB", "BB", "B", "CCC"),
        "low_liquidity": lambda p: p.liquidity_score < 0.5,
        "near_offer": None,
        "rate_sensitivity": lambda p: p.duration > 5,
    }
    matcher = code_to_ticker_hints.get(code)
    if matcher is None:
        return None
    for position in analysis.positions:
        if matcher(position):
            return position
    return None
