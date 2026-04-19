import type {
  AssistantResponse,
  BuildPortfolioPayload,
  BuildPortfolioResult,
  CatalogBondApi,
  DashboardSummary,
  Notification,
  PortfolioAnalysis,
} from '@/types';

const API_BASE = '/api';

class ApiClient {
  private buildHeaders(headers?: HeadersInit): Headers {
    const nextHeaders = new Headers(headers);
    const accessToken = localStorage.getItem('access_token');

    if (!nextHeaders.has('Content-Type')) {
      nextHeaders.set('Content-Type', 'application/json');
    }

    if (accessToken && !nextHeaders.has('Authorization')) {
      nextHeaders.set('Authorization', `Bearer ${accessToken}`);
    }

    return nextHeaders;
  }

  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: this.buildHeaders(options?.headers),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      const detail = (error as { detail?: unknown }).detail;
      const message =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((d) => `${d}`).join('; ')
            : 'API request failed';
      throw new Error(message);
    }

    return response.json();
  }

  async buildPortfolio(payload: BuildPortfolioPayload): Promise<BuildPortfolioResult> {
    return this.request('/portfolio/build', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async analyzePortfolioPositions(payload: {
    positions: Array<{ isin: string; quantity: number }>;
    as_of?: string;
    max_issuer_share?: number;
    tax_rate?: number;
    commission_rate?: number;
  }): Promise<PortfolioAnalysis> {
    return this.request('/portfolio/analyze', {
      method: 'POST',
      body: JSON.stringify({
        positions: payload.positions,
        as_of: payload.as_of ?? new Date().toISOString().slice(0, 10),
        max_issuer_share: payload.max_issuer_share ?? 0.35,
        tax_rate: payload.tax_rate ?? 0.13,
        commission_rate: payload.commission_rate ?? 0.0005,
      }),
    });
  }

  async savePortfolio(
    userId: string,
    body: {
      name: string;
      positions: Array<{ isin: string; quantity: number }>;
      as_of?: string;
      max_issuer_share?: number;
      tax_rate?: number;
      commission_rate?: number;
      portfolio_id?: string | null;
    }
  ): Promise<{ portfolio_id: string } & Record<string, unknown>> {
    return this.request('/portfolio/saved', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        name: body.name,
        positions: body.positions,
        as_of: body.as_of ?? new Date().toISOString().slice(0, 10),
        max_issuer_share: body.max_issuer_share ?? 0.35,
        tax_rate: body.tax_rate ?? 0.13,
        commission_rate: body.commission_rate ?? 0.0005,
        portfolio_id: body.portfolio_id ?? undefined,
      }),
    });
  }

  async loadPortfolio(
    userId: string,
    portfolioId: string
  ): Promise<Record<string, unknown>> {
    const q = new URLSearchParams({ user_id: userId });
    return this.request(`/portfolio/saved/${encodeURIComponent(portfolioId)}?${q}`);
  }

  async listPortfolios(userId: string): Promise<unknown[]> {
    const q = new URLSearchParams({ user_id: userId });
    return this.request(`/portfolio/saved?${q}`);
  }

  async getCatalog(asOf?: string): Promise<CatalogBondApi[]> {
    const q = asOf ? `?as_of=${encodeURIComponent(asOf)}` : '';
    return this.request(`/bonds${q}`);
  }

  async getDashboard(userId: string): Promise<DashboardSummary> {
    const q = new URLSearchParams({ user_id: userId });
    return this.request(`/portfolio/dashboard?${q}`);
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    const q = new URLSearchParams({ user_id: userId });
    return this.request(`/notifications/inbox?${q}`);
  }

  async askAssistant(userId: string, question: string): Promise<AssistantResponse> {
    return this.request('/ai-assistant/ask', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        question,
      }),
    });
  }

  async importFromBroker(
    userId: string,
    file: File
  ): Promise<{ positions: unknown[] }> {
    const formData = new FormData();
    formData.append('file', file);
    const headers = new Headers();
    const accessToken = localStorage.getItem('access_token');

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    const response = await fetch(`${API_BASE}/import/${userId}/broker`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Import failed');
    }

    return response.json();
  }
}

export const api = new ApiClient();
