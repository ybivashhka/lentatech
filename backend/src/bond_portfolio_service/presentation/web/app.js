const byId = (id) => document.getElementById(id);

const form = byId("criteriaForm");
const statusBadge = byId("statusBadge");
const positionsBody = byId("positionsBody");
const cashFlowChart = byId("cashFlowChart");
const riskList = byId("riskList");
const assistantBox = byId("assistantBox");
const decisionBox = byId("decisionBox");
const yieldBreakdownBox = byId("yieldBreakdownBox");
const eventsBox = byId("eventsBox");
const stressButton = byId("stressButton");
const rebalanceButton = byId("rebalanceButton");
const savePortfolioButton = byId("savePortfolioButton");
const loadPortfolioButton = byId("loadPortfolioButton");
const importBrokerButton = byId("importBrokerButton");
const headerImportButton = byId("headerImportButton");
const savedPortfolioSelect = byId("savedPortfolioSelect");
const portfolioName = byId("portfolioName");
const saveGoalButton = byId("saveGoalButton");
const goalAmount = byId("goalAmount");
const goalHorizon = byId("goalHorizon");
const goalYield = byId("goalYield");
const goalRating = byId("goalRating");
const goalIssuerLimit = byId("goalIssuerLimit");

const dashboardTab = byId("dashboardTab");
const builderTab = byId("builderTab");
const catalogTab = byId("catalogTab");
const dashboardView = byId("dashboardView");
const builderView = byId("builderView");
const catalogView = byId("catalogView");

const heroBuildButton = byId("heroBuildButton");
const heroStressButton = byId("heroStressButton");
const heroRebalanceButton = byId("heroRebalanceButton");
const heroAssistantButton = byId("heroAssistantButton");

const metricValue = byId("metricValue");
const metricYield = byId("metricYield");
const metricConservative = byId("metricConservative");
const metricFlags = byId("metricFlags");
const metricDuration = byId("metricDuration");
const metricTax = byId("metricTax");
const metricPrincipal = byId("metricPrincipal");

const dashPortfoliosCount = byId("dashPortfoliosCount");
const dashTotalValue = byId("dashTotalValue");
const dashNetYield = byId("dashNetYield");
const dashMwr = byId("dashMwr");
const dashRiskFlags = byId("dashRiskFlags");
const dashDuration = byId("dashDuration");
const dashTax = byId("dashTax");
const dashPrincipalValue = byId("dashPrincipalValue");

const heroTotalValue = byId("heroTotalValue");
const heroNetYield = byId("heroNetYield");
const heroDuration = byId("heroDuration");
const heroNarrative = byId("heroNarrative");

const stripYieldValue = byId("stripYieldValue");
const stripYieldNote = byId("stripYieldNote");
const stripRiskValue = byId("stripRiskValue");
const stripRiskNote = byId("stripRiskNote");
const stripLiquidityValue = byId("stripLiquidityValue");
const stripLiquidityNote = byId("stripLiquidityNote");
const stripEventsValue = byId("stripEventsValue");
const stripEventsNote = byId("stripEventsNote");

const goalBox = byId("goalBox");
const notificationInbox = byId("notificationInbox");
const issuerAllocation = byId("issuerAllocation");
const ratingAllocation = byId("ratingAllocation");
const dashboardCashFlow = byId("dashboardCashFlow");
const dashboardEvents = byId("dashboardEvents");
const dashboardCashGapList = byId("dashboardCashGapList");
const dashboardRiskSummary = byId("dashboardRiskSummary");
const dashboardYieldChart = byId("dashboardYieldChart");
const dashboardMaturityChart = byId("dashboardMaturityChart");
const dashboardRecommendations = byId("dashboardRecommendations");
const dashboardPortfolios = byId("dashboardPortfolios");
const assistantQuestion = byId("assistantQuestion");
const askAssistantButton = byId("askAssistantButton");
const dashboardAssistantAnswer = byId("dashboardAssistantAnswer");

const builderCashGapList = byId("builderCashGapList");
const builderRiskSummary = byId("builderRiskSummary");
const builderYieldChart = byId("builderYieldChart");
const builderMaturityChart = byId("builderMaturityChart");

const bondCatalogBody = byId("bondCatalogBody");
const catalogHighlights = byId("catalogHighlights");
const catalogSearchInput = byId("catalogSearchInput");
const catalogResultCount = byId("catalogResultCount");

const catalogFilterButtons = Array.from(document.querySelectorAll("[data-catalog-filter]"));
const dashboardSectionButtons = Array.from(document.querySelectorAll("[data-dashboard-section]"));
const dashboardSectionPanels = Array.from(document.querySelectorAll("[data-dashboard-panel]"));
const builderSectionButtons = Array.from(document.querySelectorAll("[data-builder-section]"));
const builderSectionPanels = Array.from(document.querySelectorAll("[data-builder-panel]"));

let lastCriteria = null;
let lastPortfolio = null;
let lastAnalysis = null;
let dashboardSnapshot = null;
let notificationItems = [];
let catalogItems = [];
let activeCatalogFilter = "all";

const userId = "demo-user";
const asOfDate = "2026-04-18";

// Ticker bar data
let tickerData = [
  { symbol: "LIVE", value: "", change: null, type: "label" },
  { symbol: "USD/RUB", value: "92.45", change: 0.0012, type: "currency" },
  { symbol: "EUR/RUB", value: "98.75", change: -0.0028, type: "currency" },
  { symbol: "RGBI", value: "47.00", change: 0.0000, type: "index" },
  { symbol: "MOEX", value: "2,847.32", change: null, type: "index" },
  { symbol: "OFZ 26233", value: "102.45", change: 0.0015, type: "bond" },
  { symbol: "GAZP", value: "174.20", change: -0.0124, type: "stock" },
  { symbol: "SBER", value: "285.60", change: 0.0085, type: "stock" },
];

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const moneyPrecise = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

const percent = new Intl.NumberFormat("ru-RU", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeText(value) {
  if (typeof value !== "string") {
    return value == null ? "" : String(value);
  }

  if (!(value.includes("Р") || value.includes("С") || value.includes("Ð") || value.includes("Ñ"))) {
    return value;
  }

  try {
    const bytes = Uint8Array.from(Array.from(value), (char) => char.charCodeAt(0));
    const decoded = new TextDecoder("utf-8").decode(bytes);
    if (decoded && decoded !== value && (decoded.includes("А") || decoded.includes("а") || decoded.includes(" "))) {
      return decoded;
    }
  } catch (error) {
    return value;
  }

  return value;
}

function safe(value) {
  return escapeHtml(normalizeText(value));
}

function formatMoney(value) {
  return money.format(Number(value || 0));
}

function formatMoneyPrecise(value) {
  return moneyPrecise.format(Number(value || 0));
}

function formatPercent(value) {
  if (value == null || Number.isNaN(Number(value))) {
    return "—";
  }
  return percent.format(Number(value));
}

function formatNumber(value, digits = 2) {
  if (value == null || Number.isNaN(Number(value))) {
    return "—";
  }
  return Number(value).toFixed(digits);
}

function formatDate(value) {
  if (!value) {
    return "—";
  }
  return normalizeText(value);
}

function formatDateLabel(value) {
  return formatDate(value).replaceAll("-", ".");
}

function setStatus(text, mode = "ok") {
  statusBadge.textContent = text;
  statusBadge.className = `status ${mode}`;
}

function showView(view) {
  dashboardView.classList.toggle("hidden", view !== "dashboard");
  builderView.classList.toggle("hidden", view !== "builder");
  catalogView.classList.toggle("hidden", view !== "catalog");
  dashboardTab.classList.toggle("active-tab", view === "dashboard");
  builderTab.classList.toggle("active-tab", view === "builder");
  catalogTab.classList.toggle("active-tab", view === "catalog");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchSubsection(buttons, panels, key, buttonField, panelField) {
  buttons.forEach((button) => {
    button.classList.toggle("active", button.dataset[buttonField] === key);
  });
  panels.forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset[panelField] !== key);
  });
}

function showDashboardSection(key) {
  switchSubsection(dashboardSectionButtons, dashboardSectionPanels, key, "dashboardSection", "dashboardPanel");
}

function showBuilderSection(key) {
  switchSubsection(builderSectionButtons, builderSectionPanels, key, "builderSection", "builderPanel");
}

function readCriteria() {
  const data = new FormData(form);
  const couponFrequency = data.get("desired_coupon_frequency_per_year");
  const couponType = data.get("coupon_type");

  return {
    investment_amount: Number(data.get("investment_amount")),
    investment_horizon_years: Number(data.get("investment_horizon_years")),
    target_yield: Number(data.get("target_yield")) / 100,
    min_rating: data.get("min_rating"),
    desired_coupon_frequency_per_year: couponFrequency ? Number(couponFrequency) : null,
    max_issuer_share: Number(data.get("max_issuer_share")) / 100,
    coupon_type: couponType || null,
    as_of: asOfDate,
    tax_rate: Number(data.get("tax_rate")) / 100,
    commission_rate: Number(data.get("commission_rate")) / 100,
  };
}

function readGoal() {
  const criteria = readCriteria();
  return {
    investment_amount: Number(goalAmount.value),
    investment_horizon_years: Number(goalHorizon.value),
    target_yield: Number(goalYield.value) / 100,
    min_rating: goalRating.value,
    max_issuer_share: Number(goalIssuerLimit.value) / 100,
    tax_rate: criteria.tax_rate,
    commission_rate: criteria.commission_rate,
  };
}

async function sendJson(method, url, payload) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(body.detail || "API request failed"));
  }
  return body;
}

function postJson(url, payload) {
  return sendJson("POST", url, payload);
}

function putJson(url, payload) {
  return sendJson("PUT", url, payload);
}

function sumValues(values) {
  return Object.values(values || {}).reduce((sum, value) => sum + Number(value || 0), 0);
}

function renderEmpty(target, message) {
  if (!target) {
    return;
  }
  target.innerHTML = `<p class="empty">${safe(message)}</p>`;
}

function averageLiquidity(positions) {
  if (!positions?.length) {
    return null;
  }

  const weighted = positions.reduce((sum, position) => {
    const weight = position.weight ?? 1 / positions.length;
    return sum + weight * Number(position.liquidity_score || 0);
  }, 0);

  return weighted;
}

function lowLiquidityCount(positions) {
  return (positions || []).filter((position) => Number(position.liquidity_score || 0) < 0.5).length;
}

function getNextEvent(events) {
  return (events || []).slice().sort((left, right) => {
    const leftDate = left.date || left.event_date || "";
    const rightDate = right.date || right.event_date || "";
    return leftDate.localeCompare(rightDate);
  })[0] || null;
}

function getBondByIsin(isin) {
  return (catalogItems || []).find((bond) => bond.isin === isin) || null;
}

function findLowMonths(monthlyCashFlow) {
  return Object.entries(monthlyCashFlow || {})
    .filter(([, value]) => Number(value || 0) <= 0)
    .map(([month]) => month)
    .slice(0, 12);
}

function yearsUntil(dateString) {
  if (!dateString) {
    return Number.POSITIVE_INFINITY;
  }

  const now = new Date(asOfDate);
  const future = new Date(dateString);
  return (future.getTime() - now.getTime()) / (365 * 24 * 60 * 60 * 1000);
}

function buildSignalBadge(label, tone = "") {
  const className = tone ? `tag ${tone}` : "tag";
  return `<span class="${className}">${safe(label)}</span>`;
}

function buildPositionSignalBadges(position) {
  if (!position) {
    return buildSignalBadge("нет данных");
  }

  const badges = [];
  if (position.yield_to_offer != null) {
    badges.push(buildSignalBadge("оферта", "accent"));
  }
  if (Number(position.liquidity_score || 0) < 0.5) {
    badges.push(buildSignalBadge("низкая ликвидность", "alert"));
  }
  if (["BBB", "BB", "B"].includes(position.rating)) {
    badges.push(buildSignalBadge(position.rating, position.rating === "BBB" ? "warning" : "alert"));
  }
  if (!badges.length) {
    badges.push(buildSignalBadge("стабильно"));
  }
  return badges.join("");
}

function buildCatalogSignal(bond) {
  if (bond.nearest_offer_date) {
    return buildSignalBadge("оферта", "accent");
  }
  if (Number(bond.liquidity_score || 0) < 0.5) {
    return buildSignalBadge("низкая ликвидность", "alert");
  }
  if (["AAA", "AA"].includes(bond.rating)) {
    return buildSignalBadge("высокий рейтинг");
  }
  return buildSignalBadge("проверить риск", "warning");
}

function buildRatingBadge(rating) {
  if (!rating) {
    return '<span class="rating-badge">—</span>';
  }
  const normalized = String(rating).toUpperCase();
  const className = normalized.toLowerCase().replace(/\+|-/g, "");
  return `<span class="rating-badge ${className}">${safe(normalized)}</span>`;
}

function buildStatusIndicator(available = true) {
  if (available) {
    return '<span class="status-indicator available">Доступно</span>';
  }
  return '<span class="status-indicator limited">Ограничено</span>';
}

function humanizeRiskCode(code) {
  const normalized = normalizeText(code || "");
  const labels = {
    high_concentration: "Концентрация",
    low_liquidity: "Ликвидность",
    low_rating: "Рейтинг",
    near_offer: "Оферта",
    long_duration: "Дюрация",
  };
  return labels[normalized] || normalized.replaceAll("_", " ");
}

function renderGapChips(target, months, emptyMessage) {
  const items = (months || []).slice(0, 12);
  if (!items.length) {
    renderEmpty(target, emptyMessage);
    return;
  }

  target.innerHTML = items
    .map((month) => `<span class="chip alert">${safe(month)}</span>`)
    .join("");
}

function renderColumnChart(target, items, valueFormatter, noteFormatter = null, lowThreshold = null) {
  if (!items?.length) {
    renderEmpty(target, "Пока нет данных для графика.");
    return;
  }

  const maxValue = Math.max(...items.map((item) => Number(item.value || 0)), 0);
  target.innerHTML = items
    .map((item) => {
      const numericValue = Number(item.value || 0);
      const height = maxValue > 0 ? Math.max((numericValue / maxValue) * 100, 10) : 10;
      const lowTone = lowThreshold != null && numericValue <= lowThreshold;
      return `
        <div class="column-item">
          <div class="column-stage">
            <div class="column-track">
              <div class="column-bar ${lowTone ? "low" : ""}" style="height:${height}%"></div>
            </div>
          </div>
          <span class="column-label">${safe(item.label)}</span>
          <strong class="column-value">${safe(valueFormatter(numericValue, item))}</strong>
          <span class="column-note">${safe(noteFormatter ? noteFormatter(item) : item.note || "")}</span>
        </div>
      `;
    })
    .join("");
}

function renderTimelineChart(target, monthlyCashFlow, lowMonths = []) {
  const entries = Object.entries(monthlyCashFlow || {}).slice(0, 12);
  if (!entries.length) {
    renderEmpty(target, "Купонные выплаты не найдены.");
    return;
  }

  const maxValue = Math.max(...entries.map(([, value]) => Number(value || 0)), 0);
  const lowMonthSet = new Set(lowMonths || []);
  target.innerHTML = entries
    .map(([month, value]) => {
      const numericValue = Number(value || 0);
      const height = maxValue > 0 ? Math.max((numericValue / maxValue) * 100, 6) : 6;
      const lowTone = lowMonthSet.has(month) || numericValue <= 0;
      return `
        <div class="timeline-item">
          <div class="timeline-meta">
            <strong>${formatMoney(numericValue)}</strong>
            <span>${safe(month)}</span>
          </div>
          <div class="timeline-track">
            <div class="timeline-bar ${lowTone ? "low" : ""}" style="height:${height}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderRiskSummaryTiles(target, values) {
  if (!values.length) {
    renderEmpty(target, "Риск-сигналы появятся после расчета портфеля.");
    return;
  }

  target.innerHTML = values
    .map(
      (item) => `
        <div class="stat-card">
          <span>${safe(item.label)}</span>
          <strong>${safe(item.value)}</strong>
          <p>${safe(item.note)}</p>
        </div>
      `,
    )
    .join("");
}

function renderBondCharts(yieldTarget, maturityTarget, positions) {
  const chartPositions = (positions || []).slice(0, 6);
  if (!chartPositions.length) {
    renderEmpty(yieldTarget, "Появится после подбора.");
    renderEmpty(maturityTarget, "Появится после подбора.");
    return;
  }

  renderColumnChart(
    yieldTarget,
    chartPositions.map((position) => ({
      label: normalizeText(position.ticker || position.isin),
      value: Number(position.net_yield_to_maturity || position.net_conservative_yield || 0),
      note: normalizeText(position.rating || ""),
    })),
    (value) => formatPercent(value),
    (item) => item.note || "—",
  );

  renderColumnChart(
    maturityTarget,
    chartPositions.map((position) => {
      const bond = getBondByIsin(position.isin);
      return {
        label: normalizeText(position.ticker || position.isin),
        value: Math.max(Math.min(yearsUntil(bond?.maturity_date), 10), 0.15),
        note: bond?.maturity_date || "—",
      };
    }),
    (value) => `${formatNumber(value, 1)} г.`,
    (item) => formatDateLabel(item.note),
  );
}

function renderAnalysisRiskSummary(target, analysis) {
  const positions = analysis?.positions || [];
  const issuerShares = analysis?.issuer_shares || {};
  const topIssuerShare = Object.keys(issuerShares).length
    ? Math.max(...Object.values(issuerShares).map(Number))
    : 0;

  renderRiskSummaryTiles(target, [
    {
      label: "Процентный риск",
      value: analysis ? `${formatNumber(analysis.weighted_duration, 2)} дюр.` : "—",
      note: "Чем выше дюрация, тем сильнее цена реагирует на ставку.",
    },
    {
      label: "Ликвидность",
      value: String(lowLiquidityCount(positions)),
      note: "Столько бумаг может быть сложнее продать быстро.",
    },
    {
      label: "Оферты",
      value: String(positions.filter((position) => position.yield_to_offer != null).length),
      note: "Для этих бумаг важнее доходность к оферте, а не к погашению.",
    },
    {
      label: "Концентрация",
      value: formatPercent(topIssuerShare),
      note: "Доля крупнейшего эмитента в текущем составе.",
    },
  ]);
}

function renderDashboardRiskTiles(target, summary) {
  const issuerValues = Object.keys(summary?.issuer_allocation || {}).length
    ? Object.values(summary.issuer_allocation).map(Number)
    : [0];

  renderRiskSummaryTiles(target, [
    {
      label: "Все флаги",
      value: String(summary?.risk_flags_count || 0),
      note: "Сколько точек внимания сейчас в сохраненных портфелях.",
    },
    {
      label: "Критичные",
      value: String(summary?.high_risk_flags_count || 0),
      note: "Сигналы, которые сильнее всего меняют профиль риска.",
    },
    {
      label: "Дюрация",
      value: `${formatNumber(summary?.weighted_duration || 0, 2)} дюр.`,
      note: "Средняя чувствительность кабинета к изменению ставок.",
    },
    {
      label: "Крупнейший эмитент",
      value: formatPercent(Math.max(...issuerValues)),
      note: "Если доля слишком высокая, растет риск концентрации.",
    },
  ]);
}

function updateSurfaceSummary() {
  const totalValue =
    lastAnalysis?.market_value
    || dashboardSnapshot?.total_market_value
    || lastPortfolio?.positions?.reduce((sum, position) => sum + Number(position.market_value || 0), 0)
    || 0;
  const netYield =
    lastAnalysis?.weighted_net_yield_to_maturity
    ?? dashboardSnapshot?.weighted_net_yield_to_maturity
    ?? lastPortfolio?.forecast_net_yield
    ?? lastPortfolio?.forecast_yield
    ?? null;
  const duration = lastAnalysis?.weighted_duration ?? dashboardSnapshot?.weighted_duration ?? null;
  const riskFlags = lastAnalysis?.risk_flags?.length ?? dashboardSnapshot?.risk_flags_count ?? 0;
  const avgLiquidity = averageLiquidity(lastAnalysis?.positions) ?? averageLiquidity(catalogItems) ?? null;
  const lowMonths = lastAnalysis?.low_cash_flow_months?.length || 0;
  const nextEvent =
    getNextEvent(lastAnalysis?.events)
    || getNextEvent(dashboardSnapshot?.upcoming_events)
    || notificationItems[0]
    || null;

  heroTotalValue.textContent = totalValue ? formatMoney(totalValue) : "—";
  heroNetYield.textContent = netYield == null ? "—" : formatPercent(netYield);
  heroDuration.textContent = duration == null ? "—" : formatNumber(duration, 2);
  heroNarrative.textContent =
    `Net ${netYield == null ? "—" : formatPercent(netYield)}, ` +
    `ближайшая выплата ${nextEvent ? normalizeText(nextEvent.date || nextEvent.event_date || "—") : "—"}, ` +
    `слабых месяцев ${lowMonths}.`;

  stripYieldValue.textContent = netYield == null ? "—" : formatPercent(netYield);
  const stripYieldNoteEl = document.getElementById("stripYieldNote");
  if (stripYieldNoteEl) {
    stripYieldNoteEl.textContent =
      lastAnalysis?.weighted_net_conservative_yield != null
        ? `Консервативно ${formatPercent(lastAnalysis.weighted_net_conservative_yield)}`
        : "Итог после НКД, комиссии и налога";
  }

  stripRiskValue.textContent = duration == null ? "—" : `${formatNumber(duration, 2)} дюр.`;
  const stripRiskNoteEl = document.getElementById("stripRiskNote");
  if (stripRiskNoteEl) {
    stripRiskNoteEl.textContent = riskFlags > 0
      ? `Активных флагов: ${riskFlags}`
      : `Дюрация ${duration == null ? "—" : formatNumber(duration, 2)}`;
  }

  stripLiquidityValue.textContent = avgLiquidity == null ? "—" : formatPercent(avgLiquidity);
  const stripLiquidityNoteEl = document.getElementById("stripLiquidityNote");
  if (stripLiquidityNoteEl) {
    stripLiquidityNoteEl.textContent = `Низколиквидных ${lowLiquidityCount(lastAnalysis?.positions || catalogItems)}`;
  }

  stripEventsValue.textContent = nextEvent ? normalizeText(nextEvent.date || nextEvent.event_date || "—") : "—";
  const stripEventsNoteEl = document.getElementById("stripEventsNote");
  if (stripEventsNoteEl) {
    stripEventsNoteEl.textContent = nextEvent
      ? normalizeText(nextEvent.message || nextEvent.title || "Следующее событие")
      : "Купоны, оферты и погашения";
  }
}

function renderSavedPortfolios(items) {
  if (!items.length) {
    savedPortfolioSelect.innerHTML = `<option value="">Нет сохраненных</option>`;
    return;
  }

  savedPortfolioSelect.innerHTML = items
    .map((item) => `<option value="${escapeHtml(item.portfolio_id)}">${safe(item.name)}</option>`)
    .join("");
}

function renderCashFlowInto(target, monthlyCashFlow, lowMonths = []) {
  renderTimelineChart(target, monthlyCashFlow, lowMonths);
}

function renderCashFlow(monthlyCashFlow, lowMonths = []) {
  renderCashFlowInto(cashFlowChart, monthlyCashFlow, lowMonths);
}

function renderAllocation(target, allocation) {
  const entries = Object.entries(allocation || {}).slice(0, 8);
  if (!entries.length) {
    renderEmpty(target, "Нет данных.");
    return;
  }

  target.innerHTML = entries
    .map(([name, value]) => `
      <div class="allocation-row">
        <span>${safe(name)}</span>
        <div class="bar-track"><div class="bar" style="width:${Math.max(Number(value) * 100, 4)}%"></div></div>
        <strong>${formatPercent(value)}</strong>
      </div>
    `)
    .join("");
}

function renderGoal(goal, gap) {
  if (!goal) {
    renderEmpty(goalBox, "Цель пока не сохранена.");
    return;
  }

  goalAmount.value = goal.investment_amount;
  goalHorizon.value = goal.investment_horizon_years;
  goalYield.value = (goal.target_yield * 100).toFixed(1);
  goalRating.value = goal.min_rating;
  goalIssuerLimit.value = (goal.max_issuer_share * 100).toFixed(0);

  const rows = [
    ["Целевая сумма", formatMoney(goal.investment_amount)],
    ["Горизонт", `${escapeHtml(goal.investment_horizon_years)} лет`],
    ["Целевая net доходность", formatPercent(goal.target_yield)],
    ["Минимальный рейтинг", safe(goal.min_rating)],
    ["Отклонение по сумме", formatMoney(gap?.investment_amount_gap || 0)],
    ["Отклонение по доходности", formatPercent(gap?.net_yield_gap || 0)],
  ];

  goalBox.innerHTML = rows
    .map(
      ([label, value]) => `
        <div class="detail-item">
          <span>${safe(label)}</span>
          <strong>${value}</strong>
        </div>
      `,
    )
    .join("");
}

function renderNotifications(items) {
  notificationItems = items || [];
  if (!items.length) {
    renderEmpty(notificationInbox, "Активных уведомлений нет.");
    updateSurfaceSummary();
    return;
  }

  notificationInbox.innerHTML = items
    .slice(0, 8)
    .map(
      (item) => `
        <div class="alert ${escapeHtml(item.severity || "low")}">
          <strong>${safe(item.title)}</strong>
          <p>${safe(item.message)}</p>
        </div>
      `,
    )
    .join("");

  updateSurfaceSummary();
}

function renderEventList(target, events, emptyMessage) {
  if (!events.length) {
    renderEmpty(target, emptyMessage);
    return;
  }

  target.innerHTML = events
    .slice(0, 8)
    .map(
      (event) => `
        <div class="event-item ${escapeHtml(event.severity || "info")}">
          <strong>${safe(event.event_type || event.title || "Событие")}</strong>
          <p>${safe(event.message)}</p>
          <span class="subtle-text">${formatDate(event.date || event.event_date)}</span>
        </div>
      `,
    )
    .join("");
}

function renderAssistantList(target, items, emptyMessage) {
  if (!items.length) {
    renderEmpty(target, emptyMessage);
    return;
  }

  target.innerHTML = items
    .map(
      (item) => `
        <div class="assistant-item">
          <p>${safe(item)}</p>
        </div>
      `,
    )
    .join("");
}

function renderDashboardPortfolios(items) {
  if (!items.length) {
    renderEmpty(dashboardPortfolios, "Сохраните портфель из режима подбора.");
    return;
  }

  dashboardPortfolios.innerHTML = items
    .map(
      (item) => `
        <div class="portfolio-card">
          <div>
            <strong>${safe(item.name)}</strong>
            <span>${safe(item.portfolio_id)}</span>
          </div>
          <div>
            <span>Стоимость</span>
            <strong>${formatMoney(item.market_value)}</strong>
          </div>
          <div>
            <span>Net YTM</span>
            <strong>${formatPercent(item.net_yield_to_maturity)}</strong>
          </div>
          <div>
            <span>Duration</span>
            <strong>${formatNumber(item.duration, 2)}</strong>
          </div>
          <div>
            <span>Риск-флаги</span>
            <strong>${escapeHtml(item.risk_flags_count)}</strong>
          </div>
        </div>
      `,
    )
    .join("");
}

function renderYieldBreakdown(position) {
  if (!position) {
    renderEmpty(yieldBreakdownBox, "Расшифровка появится после расчета.");
    return;
  }

  const breakdown = position.yield_breakdown;
  const rows = [
    ["Бумага", safe(position.ticker)],
    ["Стоимость входа", formatMoneyPrecise(breakdown.purchase_cost)],
    ["Купон net в год", formatMoneyPrecise(breakdown.annual_coupon_net)],
    ["YTM net", formatPercent(breakdown.yield_to_maturity_net)],
    ["YTO net", breakdown.yield_to_offer_net == null ? "—" : formatPercent(breakdown.yield_to_offer_net)],
    ["Консервативно net", formatPercent(breakdown.conservative_yield_net)],
  ];

  yieldBreakdownBox.innerHTML = rows
    .map(
      ([label, value]) => `
        <div class="detail-item">
          <span>${safe(label)}</span>
          <strong>${value}</strong>
        </div>
      `,
    )
    .join("");
}

function renderRisks(flags) {
  if (!flags.length) {
    renderEmpty(riskList, "Базовые риск-флаги не выявлены.");
    return;
  }

  riskList.innerHTML = flags
    .map(
      (flag) => `
        <div class="risk-item ${escapeHtml(flag.severity || "medium")}">
          <strong>${safe(humanizeRiskCode(flag.code))}</strong>
          <p>${safe(flag.message)}</p>
        </div>
      `,
    )
    .join("");
}

function renderDecisionPlaceholder() {
  renderEmpty(
    decisionBox,
    "Запустите стресс-тест или сравните подбор с целью, чтобы увидеть конкретные действия.",
  );
}

function renderPortfolio(result, analysis = null) {
  lastPortfolio = result;
  lastAnalysis = analysis;

  const totalValue = result.positions.reduce((sum, position) => sum + Number(position.market_value || 0), 0);
  const analyticsByIsin = new Map((analysis?.positions || []).map((position) => [position.isin, position]));

  metricValue.textContent = formatMoney(totalValue);
  metricYield.textContent = formatPercent(
    analysis?.weighted_net_yield_to_maturity || result.forecast_net_yield || result.forecast_yield,
  );
  metricConservative.textContent = formatPercent(
    analysis?.weighted_net_conservative_yield
      || result.conservative_net_yield
      || result.conservative_yield,
  );
  metricFlags.textContent = String(result.risk_flags.length);
  metricDuration.textContent = analysis ? formatNumber(analysis.weighted_duration, 2) : "—";
  metricTax.textContent = analysis ? formatMoney(analysis.expected_tax_amount) : "—";
  metricPrincipal.textContent = analysis ? formatMoney(analysis.expected_principal_amount) : "—";

  positionsBody.innerHTML = result.positions
    .map((position) => {
      const analytics = analyticsByIsin.get(position.isin);
      const bond = getBondByIsin(position.isin);
      const rating = analytics?.rating || bond?.rating || "—";
      return `
        <tr>
          <td>
            <div class="bond-name">
              <strong class="bond-title">${safe(position.ticker || analytics?.ticker || position.isin)}</strong>
              <span class="bond-meta">${safe(analytics?.issuer || bond?.issuer || "—")} · ${buildRatingBadge(rating)}</span>
            </div>
          </td>
          <td class="mono">${analytics ? formatPercent(analytics.weight) : "—"}</td>
          <td class="mono ${analytics && Number(analytics.net_yield_to_maturity || 0) > 0.12 ? 'positive' : ''}">${analytics ? formatPercent(analytics.net_yield_to_maturity) : "—"}</td>
          <td class="mono">${formatDate(bond?.maturity_date)}</td>
          <td class="mono ${analytics && Number(analytics.liquidity_score || 0) >= 0.7 ? 'positive' : analytics && Number(analytics.liquidity_score || 0) < 0.5 ? 'negative' : ''}">${analytics ? formatPercent(analytics.liquidity_score) : "—"}</td>
          <td><div class="tag-row">${buildPositionSignalBadges(analytics)}</div></td>
        </tr>
      `;
    })
    .join("");

  renderBondCharts(builderYieldChart, builderMaturityChart, analysis?.positions || []);
  renderBondCharts(dashboardYieldChart, dashboardMaturityChart, analysis?.positions || []);
  renderCashFlow(analysis?.monthly_cash_flow || result.monthly_cash_flow, analysis?.low_cash_flow_months || []);
  renderGapChips(builderCashGapList, analysis?.low_cash_flow_months || [], "Пустых месяцев в горизонте нет.");
  renderAnalysisRiskSummary(builderRiskSummary, analysis);
  renderRisks(result.risk_flags);
  renderAssistantList(
    assistantBox,
    result.assistant_explanation || [],
    "После расчета здесь появится простое объяснение выбора.",
  );
  renderYieldBreakdown(analysis?.positions?.[0] || null);
  renderEventList(eventsBox, analysis?.events || [], "В ближайшем горизонте событий нет.");
  renderDecisionPlaceholder();
  updateSurfaceSummary();
}

function renderDashboard(summary) {
  dashboardSnapshot = summary;

  dashPortfoliosCount.textContent = String(summary.portfolios_count);
  dashTotalValue.textContent = formatMoney(summary.total_market_value);
  dashNetYield.textContent = formatPercent(summary.weighted_net_yield_to_maturity || 0);
  dashMwr.textContent =
    summary.money_weighted_return != null ? formatPercent(summary.money_weighted_return) : "—";
  dashRiskFlags.textContent = `${summary.risk_flags_count} / ${summary.high_risk_flags_count}`;
  dashDuration.textContent = formatNumber(summary.weighted_duration || 0, 2);
  dashTax.textContent = formatMoney(summary.expected_tax_amount || 0);
  dashPrincipalValue.textContent = formatMoney(summary.expected_principal_amount || 0);

  renderGoal(summary.goal, summary.goal_gap || {});
  renderAllocation(issuerAllocation, summary.issuer_allocation);
  renderAllocation(ratingAllocation, summary.rating_allocation);
  renderCashFlowInto(dashboardCashFlow, summary.monthly_cash_flow || {}, findLowMonths(summary.monthly_cash_flow || {}));
  renderGapChips(dashboardCashGapList, findLowMonths(summary.monthly_cash_flow || {}), "Провалов по месяцам не видно.");
  renderEventList(dashboardEvents, summary.upcoming_events || [], "Событий по сохраненным портфелям нет.");
  renderDashboardRiskTiles(dashboardRiskSummary, summary);
  renderAssistantList(
    dashboardRecommendations,
    summary.recommendations || [],
    "После сохранения портфеля здесь появятся действия.",
  );
  renderDashboardPortfolios(summary.portfolios || []);

  if (lastAnalysis?.positions?.length) {
    renderBondCharts(dashboardYieldChart, dashboardMaturityChart, lastAnalysis.positions);
  }

  updateSurfaceSummary();
}

function getFilteredCatalogItems() {
  const search = normalizeText(catalogSearchInput.value || "").toLowerCase().trim();

  return catalogItems
    .filter((bond) => {
      const text = [bond.ticker, bond.name, bond.issuer, bond.isin]
        .map((value) => normalizeText(value).toLowerCase())
        .join(" ");

      if (search && !text.includes(search)) {
        return false;
      }

      if (activeCatalogFilter === "short") {
        return yearsUntil(bond.maturity_date) <= 3;
      }
      if (activeCatalogFilter === "yield") {
        return Number(bond.yield_to_maturity || 0) >= 0.14;
      }
      if (activeCatalogFilter === "offer") {
        return Boolean(bond.nearest_offer_date);
      }
      if (activeCatalogFilter === "liquid") {
        return Number(bond.liquidity_score || 0) >= 0.7;
      }
      if (activeCatalogFilter === "quality") {
        return ["AAA", "AA"].includes(bond.rating);
      }

      return true;
    })
    .sort((left, right) => Number(right.yield_to_maturity || 0) - Number(left.yield_to_maturity || 0));
}

function renderCatalogHighlights(items) {
  if (!items.length) {
    renderEmpty(catalogHighlights, "Под текущий фильтр ничего не найдено.");
    return;
  }

  const highestYield = items[0];
  const highestLiquidity = [...items].sort(
    (left, right) => Number(right.liquidity_score || 0) - Number(left.liquidity_score || 0),
  )[0];
  const nextOffer = [...items]
    .filter((bond) => bond.nearest_offer_date)
    .sort((left, right) => left.nearest_offer_date.localeCompare(right.nearest_offer_date))[0];
  const shortest = [...items].sort((left, right) => yearsUntil(left.maturity_date) - yearsUntil(right.maturity_date))[0];

  const cards = [
    {
      label: "Самая высокая YTM",
      title: highestYield?.ticker || "—",
      value: highestYield ? formatPercent(highestYield.yield_to_maturity) : "—",
      note: highestYield ? `${normalizeText(highestYield.name)} · ${highestYield.rating}` : "Нет данных",
    },
    {
      label: "Лучшая ликвидность",
      title: highestLiquidity?.ticker || "—",
      value: highestLiquidity ? formatPercent(highestLiquidity.liquidity_score) : "—",
      note: highestLiquidity ? `${normalizeText(highestLiquidity.issuer)} · ${highestLiquidity.rating}` : "Нет данных",
    },
    {
      label: "Ближайшая оферта",
      title: nextOffer?.ticker || "—",
      value: nextOffer ? formatDate(nextOffer.nearest_offer_date) : "нет",
      note: nextOffer ? `${normalizeText(nextOffer.name)} · YTO ${formatPercent(nextOffer.yield_to_offer)}` : "Нет бумаг с офертой",
    },
    {
      label: "Короткий срок",
      title: shortest?.ticker || "—",
      value: shortest ? `${formatNumber(yearsUntil(shortest.maturity_date), 1)} г.` : "—",
      note: shortest ? `${normalizeText(shortest.name)} · до ${formatDate(shortest.maturity_date)}` : "Нет данных",
    },
  ];

  catalogHighlights.innerHTML = cards
    .map(
      (card) => `
        <div class="highlight-card">
          <span class="section-kicker">${safe(card.label)}</span>
          <strong>${safe(card.title)}</strong>
          <p>${safe(card.value)}</p>
          <p class="subtle-text">${safe(card.note)}</p>
        </div>
      `,
    )
    .join("");
}

function renderCatalog() {
  const filtered = getFilteredCatalogItems();
  catalogResultCount.textContent = `${filtered.length} / ${catalogItems.length}`;
  renderCatalogHighlights(filtered);

  if (!filtered.length) {
    bondCatalogBody.innerHTML = `<tr><td colspan="11">Под выбранный фильтр нет бумаг.</td></tr>`;
    return;
  }

  bondCatalogBody.innerHTML = filtered
    .map(
      (bond) => `
        <tr>
          <td>
            <div class="bond-name">
              <strong class="bond-title">${safe(bond.ticker)}</strong>
              <span class="bond-meta">${safe(bond.name)} · ${safe(bond.isin)}</span>
            </div>
          </td>
          <td>${safe(bond.issuer)}</td>
          <td class="mono">${formatMoneyPrecise(bond.dirty_price ?? bond.clean_price + bond.accrued_coupon_income)}</td>
          <td class="mono">${formatMoneyPrecise(bond.coupon_value)}</td>
          <td class="mono">${formatDate(bond.maturity_date)}</td>
          <td class="mono">${bond.nearest_offer_date ? formatDate(bond.nearest_offer_date) : "—"}</td>
          <td>${buildRatingBadge(bond.rating)}</td>
          <td class="mono ${Number(bond.yield_to_maturity || 0) > 0.12 ? 'positive' : ''}">${formatPercent(bond.yield_to_maturity)}</td>
          <td class="mono">${bond.yield_to_offer != null ? formatPercent(bond.yield_to_offer) : formatPercent(bond.conservative_yield)}</td>
          <td class="mono ${Number(bond.liquidity_score || 0) >= 0.7 ? 'positive' : Number(bond.liquidity_score || 0) < 0.5 ? 'negative' : ''}">${formatPercent(bond.liquidity_score)}</td>
          <td><div class="tag-row">${buildCatalogSignal(bond)}</div></td>
        </tr>
      `,
    )
    .join("");
}

function updateTickerBar() {
  const tickerContent = document.getElementById("tickerContent");
  if (!tickerContent) return;

  // Simulate small random changes
  tickerData = tickerData.map((item, index) => {
    if (index === 0 || item.change === null) return item;
    
    const randomChange = (Math.random() - 0.5) * 0.002;
    const newChange = item.change + randomChange;
    const baseValue = parseFloat(item.value.replace(/,/g, ""));
    const newValue = baseValue * (1 + randomChange);
    
    return {
      ...item,
      value: item.type === "currency" || item.type === "bond" 
        ? newValue.toFixed(2) 
        : newValue.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","),
      change: newChange,
    };
  });

  const tickerHTML = tickerData
    .map((item) => {
      if (item.type === "label") {
        return `<span class="ticker-item">${item.symbol}</span>`;
      }
      
      const changeClass = item.change > 0 ? "positive" : item.change < 0 ? "negative" : "";
      const changeText = item.change !== null 
        ? `<span class="ticker-change">${item.change >= 0 ? "+" : ""}${formatPercent(item.change)}</span>`
        : "";
      
      return `<span class="ticker-item ${changeClass}">${item.symbol} ${item.value} ${changeText}</span>`;
    })
    .join("");

  // Duplicate content for seamless loop
  tickerContent.innerHTML = tickerHTML + tickerHTML;
}

function positionsPayload() {
  if (!lastPortfolio) {
    return [];
  }

  return lastPortfolio.positions.map((position) => ({
    isin: position.isin,
    quantity: position.quantity,
  }));
}

async function buildPortfolio() {
  lastCriteria = readCriteria();
  setStatus("расчет", "ok");

  const result = await postJson("/portfolio/build", lastCriteria);
  const analysis = await postJson("/portfolio/analyze", {
    positions: result.positions.map((position) => ({
      isin: position.isin,
      quantity: position.quantity,
    })),
    as_of: lastCriteria.as_of,
    max_issuer_share: lastCriteria.max_issuer_share,
    tax_rate: lastCriteria.tax_rate,
    commission_rate: lastCriteria.commission_rate,
  });

  renderPortfolio(result, analysis);
  setStatus("готово", "ok");
}

async function refreshSavedPortfolios() {
  const response = await fetch(`/portfolio/saved?user_id=${encodeURIComponent(userId)}`);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(body.detail || "Cannot load saved portfolios"));
  }
  renderSavedPortfolios(body);
}

async function refreshDashboard() {
  const response = await fetch(`/portfolio/dashboard?user_id=${encodeURIComponent(userId)}`);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(body.detail || "Cannot load dashboard"));
  }
  renderDashboard(body);
}

async function refreshNotifications() {
  const response = await fetch(`/notifications/inbox?user_id=${encodeURIComponent(userId)}`);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(body.detail || "Cannot load notifications"));
  }
  renderNotifications(body);
}

async function refreshCatalog() {
  const response = await fetch(`/bonds?as_of=${encodeURIComponent(readCriteria().as_of)}`);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(body.detail || "Cannot load bond catalog"));
  }
  catalogItems = body || [];
  renderCatalog();
  if (lastAnalysis?.positions?.length) {
    renderBondCharts(builderYieldChart, builderMaturityChart, lastAnalysis.positions);
    renderBondCharts(dashboardYieldChart, dashboardMaturityChart, lastAnalysis.positions);
  }
  updateSurfaceSummary();
}

async function saveGoal() {
  const goal = await putJson(`/users/${encodeURIComponent(userId)}/goal`, readGoal());
  renderGoal(goal, {});
  await Promise.all([refreshDashboard(), refreshNotifications()]);
  setStatus("цель сохранена", "ok");
}

async function askDashboardAssistant() {
  const result = await postJson("/ai-assistant/ask", {
    user_id: userId,
    question: assistantQuestion.value || "Где главный риск портфеля?",
  });

  dashboardAssistantAnswer.innerHTML = `
    <div class="assistant-item">
      <p>${safe(result.answer)}</p>
    </div>
  `;
  setStatus("ответ готов", "ok");
}

async function importBrokerPortfolio() {
  const response = await fetch(`/broker/portfolio?user_id=${encodeURIComponent(userId)}`);
  const brokerPortfolio = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(brokerPortfolio.detail || "Cannot import broker portfolio"));
  }

  lastCriteria = readCriteria();
  const analysis = await postJson("/portfolio/analyze", {
    positions: brokerPortfolio.positions.map((position) => ({
      isin: position.isin,
      quantity: position.quantity,
    })),
    as_of: lastCriteria.as_of,
    max_issuer_share: lastCriteria.max_issuer_share,
    tax_rate: lastCriteria.tax_rate,
    commission_rate: lastCriteria.commission_rate,
  });

  renderPortfolio(
    {
      positions: brokerPortfolio.positions,
      forecast_yield: analysis.weighted_yield_to_maturity,
      forecast_net_yield: analysis.weighted_net_yield_to_maturity,
      conservative_yield: analysis.weighted_conservative_yield,
      conservative_net_yield: analysis.weighted_net_conservative_yield,
      risk_flags: analysis.risk_flags,
      monthly_cash_flow: analysis.monthly_cash_flow,
      assistant_explanation: [
        `Портфель импортирован из ${normalizeText(brokerPortfolio.source)}.`,
        `Позиций: ${brokerPortfolio.positions.length}.`,
        `Net YTM: ${formatPercent(analysis.weighted_net_yield_to_maturity)}.`,
      ],
    },
    analysis,
  );

  setStatus("импортировано", "ok");
  showBuilderSection("overview");
  showView("builder");
}

async function saveCurrentPortfolio() {
  if (!lastPortfolio) {
    await buildPortfolio();
  }

  const saved = await postJson("/portfolio/saved", {
    user_id: userId,
    name: portfolioName.value || "Мой облигационный портфель",
    positions: positionsPayload(),
    as_of: lastCriteria.as_of,
    max_issuer_share: lastCriteria.max_issuer_share,
    tax_rate: lastCriteria.tax_rate,
    commission_rate: lastCriteria.commission_rate,
  });

  await refreshSavedPortfolios();
  await Promise.all([refreshDashboard(), refreshNotifications()]);
  savedPortfolioSelect.value = saved.portfolio_id;
  setStatus("сохранено", "ok");
}

async function loadSavedPortfolio() {
  const portfolioId = savedPortfolioSelect.value;
  if (!portfolioId) {
    return;
  }

  const response = await fetch(
    `/portfolio/saved/${encodeURIComponent(portfolioId)}/analysis?user_id=${encodeURIComponent(userId)}`,
  );
  const body = await response.json();
  if (!response.ok) {
    throw new Error(normalizeText(body.detail || "Cannot load saved portfolio"));
  }

  const saved = body.saved_portfolio;
  const analysis = body.analysis;
  portfolioName.value = normalizeText(saved.name);
  lastCriteria = {
    ...readCriteria(),
    as_of: saved.as_of,
    max_issuer_share: saved.max_issuer_share,
    tax_rate: saved.tax_rate,
    commission_rate: saved.commission_rate,
  };

  renderPortfolio(
    {
      positions: analysis.positions.map((position) => ({
        isin: position.isin,
        ticker: position.ticker,
        quantity: position.quantity,
        market_value: position.market_value,
      })),
      forecast_yield: analysis.weighted_yield_to_maturity,
      forecast_net_yield: analysis.weighted_net_yield_to_maturity,
      conservative_yield: analysis.weighted_conservative_yield,
      conservative_net_yield: analysis.weighted_net_conservative_yield,
      risk_flags: analysis.risk_flags,
      monthly_cash_flow: analysis.monthly_cash_flow,
      assistant_explanation: [
        `Открыт сохраненный портфель "${normalizeText(saved.name)}".`,
        `Позиций: ${saved.positions.length}.`,
        "Сразу проверьте вкладки с выплатами и риском.",
      ],
    },
    analysis,
  );

  setStatus("открыто", "ok");
  showBuilderSection("overview");
  showView("builder");
}

async function runStressTest() {
  if (!lastPortfolio) {
    await buildPortfolio();
  }

  const result = await postJson("/portfolio/stress-test", {
    positions: positionsPayload(),
    as_of: lastCriteria.as_of,
    rate_shock_bps: 200,
    liquidity_haircut: 0.03,
    rating_downgrade_notches: 1,
    rating_downgrade_haircut: 0.015,
  });

  const changePct = result.portfolio_value_before
    ? result.estimated_value_change / result.portfolio_value_before
    : 0;

  const rows = [
    ["Стоимость", `${formatMoney(result.portfolio_value_before)} → ${formatMoney(result.estimated_value_after)}`],
    ["Изменение", `${formatMoney(result.estimated_value_change)} (${formatPercent(changePct)})`],
    ...result.weak_spots.map((spot) => ["Слабое место", normalizeText(spot)]),
  ];

  decisionBox.innerHTML = rows
    .map(
      ([label, value]) => `
        <div class="decision-item">
          <strong>${safe(label)}</strong>
          <p>${safe(value)}</p>
        </div>
      `,
    )
    .join("");

  setStatus("стресс готов", "ok");
}

async function runRebalance() {
  if (!lastPortfolio) {
    await buildPortfolio();
  }

  const result = await postJson("/portfolio/rebalance", {
    ...lastCriteria,
    current_positions: positionsPayload(),
  });

  const currentCashFlow = sumValues(result.current_monthly_cash_flow);
  const targetCashFlow = sumValues(result.target_monthly_cash_flow);
  const rows = [
    ["Net доходность", `${formatPercent(result.current_yield)} → ${formatPercent(result.target_yield)}`],
    ["Duration", `${formatNumber(result.current_risk_duration, 2)} → ${formatNumber(result.target_risk_duration, 2)}`],
    ["Денежный поток", `${formatMoney(currentCashFlow)} → ${formatMoney(targetCashFlow)}`],
  ];

  if (!result.actions.length) {
    rows.push(["Статус", "Портфель уже близок к целевым параметрам."]);
  } else {
    result.actions.forEach((action) => {
      rows.push([
        normalizeText(action.action),
        `${action.ticker}: ${action.quantity_delta}. ${normalizeText(action.reason)}`,
      ]);
    });
  }

  decisionBox.innerHTML = rows
    .map(
      ([label, value]) => `
        <div class="decision-item">
          <strong>${safe(label)}</strong>
          <p>${safe(value)}</p>
        </div>
      `,
    )
    .join("");

  setStatus("ребалансировка", "ok");
}

function setCatalogFilter(filter) {
  activeCatalogFilter = filter;
  catalogFilterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.catalogFilter === filter);
  });
  renderCatalog();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await buildPortfolio();
    showBuilderSection("overview");
    showView("builder");
  } catch (error) {
    setStatus("ошибка", "error");
    renderAssistantList(assistantBox, [error.message], "Не удалось собрать портфель.");
  }
});

dashboardTab.addEventListener("click", async () => {
  try {
    await Promise.all([refreshDashboard(), refreshNotifications()]);
    showDashboardSection("overview");
    showView("dashboard");
  } catch (error) {
    setStatus("ошибка", "error");
  }
});

builderTab.addEventListener("click", () => {
  showBuilderSection("overview");
  showView("builder");
});

catalogTab.addEventListener("click", async () => {
  try {
    await refreshCatalog();
    showView("catalog");
  } catch (error) {
    setStatus("ошибка", "error");
  }
});

heroBuildButton.addEventListener("click", async () => {
  try {
    if (!lastPortfolio) {
      await buildPortfolio();
    }
    showBuilderSection("overview");
    showView("builder");
  } catch (error) {
    setStatus("ошибка", "error");
  }
});

heroStressButton.addEventListener("click", async () => {
  try {
    showBuilderSection("actions");
    showView("builder");
    await runStressTest();
  } catch (error) {
    setStatus("ошибка", "error");
  }
});

heroRebalanceButton.addEventListener("click", async () => {
  try {
    showBuilderSection("actions");
    showView("builder");
    await runRebalance();
  } catch (error) {
    setStatus("ошибка", "error");
  }
});

heroAssistantButton.addEventListener("click", async () => {
  try {
    showDashboardSection("actions");
    showView("dashboard");
    await askDashboardAssistant();
  } catch (error) {
    setStatus("ошибка", "error");
  }
});

stressButton.addEventListener("click", async () => {
  try {
    await runStressTest();
  } catch (error) {
    setStatus("ошибка", "error");
    decisionBox.innerHTML = `
      <div class="decision-item">
        <strong>Ошибка</strong>
        <p>${safe(error.message)}</p>
      </div>
    `;
  }
});

rebalanceButton.addEventListener("click", async () => {
  try {
    await runRebalance();
  } catch (error) {
    setStatus("ошибка", "error");
    decisionBox.innerHTML = `
      <div class="decision-item">
        <strong>Ошибка</strong>
        <p>${safe(error.message)}</p>
      </div>
    `;
  }
});

savePortfolioButton.addEventListener("click", async () => {
  try {
    await saveCurrentPortfolio();
  } catch (error) {
    setStatus("ошибка", "error");
    renderAssistantList(assistantBox, [error.message], "Не удалось сохранить портфель.");
  }
});

loadPortfolioButton.addEventListener("click", async () => {
  try {
    await loadSavedPortfolio();
  } catch (error) {
    setStatus("ошибка", "error");
    renderAssistantList(assistantBox, [error.message], "Не удалось открыть портфель.");
  }
});

saveGoalButton.addEventListener("click", async () => {
  try {
    await saveGoal();
  } catch (error) {
    setStatus("ошибка", "error");
    renderEmpty(goalBox, error.message);
  }
});

askAssistantButton.addEventListener("click", async () => {
  try {
    await askDashboardAssistant();
  } catch (error) {
    setStatus("ошибка", "error");
    renderAssistantList(dashboardAssistantAnswer, [error.message], "Не удалось получить ответ.");
  }
});

async function triggerImport() {
  try {
    await importBrokerPortfolio();
  } catch (error) {
    setStatus("ошибка", "error");
    renderAssistantList(assistantBox, [error.message], "Не удалось импортировать брокерский портфель.");
  }
}

importBrokerButton.addEventListener("click", triggerImport);
headerImportButton.addEventListener("click", triggerImport);

catalogSearchInput.addEventListener("input", () => {
  renderCatalog();
});

catalogFilterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setCatalogFilter(button.dataset.catalogFilter || "all");
  });
});

dashboardSectionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showDashboardSection(button.dataset.dashboardSection || "overview");
  });
});

builderSectionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showBuilderSection(button.dataset.builderSection || "overview");
  });
});

// Action card handlers
const actionReduceRisk = document.getElementById("actionReduceRisk");
const actionIncreaseLiquidity = document.getElementById("actionIncreaseLiquidity");
const actionImproveYield = document.getElementById("actionImproveYield");

if (actionReduceRisk) {
  actionReduceRisk.addEventListener("click", () => {
    showView("catalog");
    setCatalogFilter("quality");
  });
}

if (actionIncreaseLiquidity) {
  actionIncreaseLiquidity.addEventListener("click", () => {
    showView("catalog");
    setCatalogFilter("liquid");
  });
}

if (actionImproveYield) {
  actionImproveYield.addEventListener("click", () => {
    showView("catalog");
    setCatalogFilter("yield");
  });
}

async function bootstrap() {
  try {
    showDashboardSection("overview");
    showBuilderSection("overview");
    renderDecisionPlaceholder();
    renderAssistantList(
      dashboardAssistantAnswer,
      [],
      "Задайте вопрос по портфелю: где риск, как поднять доходность, что делать с офертой.",
    );
    setStatus("загрузка", "ok");

    // Initialize ticker bar
    updateTickerBar();
    setInterval(updateTickerBar, 3000); // Update every 3 seconds

    await Promise.all([
      buildPortfolio(),
      refreshSavedPortfolios(),
      refreshDashboard(),
      refreshNotifications(),
      refreshCatalog(),
    ]);

    setStatus("онлайн", "ok");
  } catch (error) {
    setStatus("ошибка", "error");
    renderAssistantList(assistantBox, [error.message], "Не удалось инициализировать интерфейс.");
  }
}

bootstrap();
