from __future__ import annotations

from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class SelectionFact:
    isin: str
    ticker: str
    reason_code: str
    reason_text: str
    net_conservative_yield: float
    rating: str
    liquidity_score: float
    weight_in_portfolio: float


@dataclass(frozen=True)
class RiskFact:
    code: str
    severity: str
    affected_isin: str
    affected_ticker: str
    explanation: str
    mitigation: str


@dataclass(frozen=True)
class YieldImprovementFact:
    current_net_yield: float
    suggested_change: str
    expected_yield_after: float
    risk_impact: str
    bonds_to_adjust: list[str]
    rationale: str


@dataclass(frozen=True)
class TermExplanation:
    term: str
    simple_definition: str
    example: str
    related_terms: list[str]


@dataclass(frozen=True)
class InterpretationFact:
    scenario: str
    key_metric: str
    key_value: float
    interpretation: str
    action_suggestion: str


@dataclass(frozen=True)
class AssistantResponse:
    answer: str
    facts: list[SelectionFact | RiskFact | YieldImprovementFact | TermExplanation | InterpretationFact]
    context_type: str
