// Bond types — ответ GET /api/bonds
export interface CatalogBondApi {
  isin: string;
  ticker: string;
  name: string;
  issuer: string;
  face_value: number;
  price_percent: number;
  clean_price: number;
  accrued_coupon_income: number;
  dirty_price: number;
  coupon_value: number;
  annual_coupon: number;
  coupon_annual_percent?: number;
  coupon_frequency_per_year: number;
  maturity_date: string;
  nearest_offer_date: string | null;
  rating: string;
  coupon_type: string;
  liquidity_score: number;
  duration_years?: number;
  coupon_yield: number;
  yield_to_maturity: number;
  yield_to_offer: number | null;
  conservative_yield: number;
}

/** @deprecated Use CatalogBondApi for catalog API */
export interface Bond extends CatalogBondApi {}

// Portfolio types
export interface Position {
  isin: string;
  ticker: string;
  weight: number;
  market_value: number;
  net_yield_to_maturity: number;
  net_conservative_yield: number;
  yield_to_offer?: number;
  liquidity_score: number;
  rating: string;
  maturity_date: string;
}

export interface Portfolio {
  portfolio_id: string;
  name: string;
  positions: Position[];
  risk_flags: RiskFlag[];
  forecast_yield: number;
  forecast_net_yield: number;
  conservative_yield: number;
  conservative_net_yield: number;
}

export interface PortfolioAnalysis {
  market_value: number;
  weighted_net_yield_to_maturity: number;
  weighted_net_conservative_yield: number;
  weighted_duration: number;
  expected_tax_amount: number;
  expected_principal_amount: number;
  positions: Position[];
  issuer_shares: Record<string, number>;
  rating_distribution: Record<string, number>;
  monthly_cash_flow: Record<string, number>;
  low_cash_flow_months: string[];
  risk_flags: RiskFlag[];
  events: Event[];
}

// Risk types
export interface RiskFlag {
  code: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  isin?: string;
}

// Event types
export interface Event {
  event_type: string;
  date: string;
  event_date?: string;
  title: string;
  message: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  isin?: string;
}

// Criteria types (POST /api/portfolio/build — decimal yields, e.g. 0.12 = 12%)
export interface BuildPortfolioPayload {
  investment_amount: number;
  investment_horizon_years: number;
  target_yield: number;
  min_rating: string;
  desired_coupon_frequency_per_year?: number | null;
  max_issuer_share: number;
  coupon_type?: string | null;
  tax_rate: number;
  commission_rate: number;
  as_of: string;
}

/** @deprecated use BuildPortfolioPayload */
export type BuildCriteria = BuildPortfolioPayload;

export interface BuildPortfolioResult {
  total_market_value: number;
  positions: Array<{
    asset_type?: 'bond';
    isin: string;
    ticker: string;
    name: string;
    issuer: string;
    sector: string;
    rating: string;
    quantity: number;
    market_value: number;
    weight: number;
    ytm: number;
    duration?: number;
    liquidity_score?: number;
  }>;
  forecast_yield: number;
  forecast_net_yield: number;
  conservative_yield: number;
  conservative_net_yield: number;
  reasons: Array<{ isin: string; reason: string }>;
  risk_flags: RiskFlag[];
  monthly_cash_flow: Record<string, number>;
  assistant_explanation: string[];
}

// Dashboard types (GET /api/portfolio/dashboard)
export interface DashboardSummary {
  user_id?: string;
  portfolios_count: number;
  total_market_value: number;
  weighted_net_yield_to_maturity: number;
  money_weighted_return?: number | null;
  weighted_duration: number;
  risk_flags_count: number;
  high_risk_flags_count: number;
  expected_tax_amount?: number;
  expected_principal_amount?: number;
  issuer_allocation: Record<string, number>;
  rating_allocation: Record<string, number>;
  monthly_cash_flow: Record<string, number>;
  upcoming_events: DashboardPortfolioEvent[];
  recommendations?: string[];
  portfolios: PortfolioSummary[];
  goal?: Record<string, unknown> | null;
  goal_gap?: Record<string, number>;
}

export interface DashboardPortfolioEvent {
  date: string;
  event_type: string;
  isin: string;
  message: string;
}

export interface PortfolioSummary {
  portfolio_id: string;
  name: string;
  market_value: number;
  net_yield_to_maturity: number;
  duration: number;
  risk_flags_count: number;
}

// Notification types
export interface Notification {
  title: string;
  message: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  event_date?: string;
  category?: string;
  portfolio_id?: string;
}

export interface AssistantFact {
  [key: string]: string | number | boolean | null | string[] | number[];
}

export interface AssistantResponse {
  answer: string;
  context_type?: string;
  facts?: AssistantFact[];
  facts_used?: Record<string, string | number | boolean | null>;
}
