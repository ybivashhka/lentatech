import { create } from 'zustand';
import type {
  Bond,
  Portfolio,
  PortfolioAnalysis,
  DashboardSummary,
  Notification,
} from '@/types';

interface AppState {
  // Portfolio
  currentPortfolio: Portfolio | null;
  currentAnalysis: PortfolioAnalysis | null;
  savedPortfolios: Portfolio[];
  
  // Catalog
  bonds: Bond[];
  filteredBonds: Bond[];
  catalogFilter: string;
  searchQuery: string;
  
  // Dashboard
  dashboard: DashboardSummary | null;
  notifications: Notification[];
  
  // UI state
  isLoading: boolean;
  error: string | null;
  
  // Actions
  setCurrentPortfolio: (portfolio: Portfolio | null) => void;
  setCurrentAnalysis: (analysis: PortfolioAnalysis | null) => void;
  setSavedPortfolios: (portfolios: Portfolio[]) => void;
  setBonds: (bonds: Bond[]) => void;
  setFilteredBonds: (bonds: Bond[]) => void;
  setCatalogFilter: (filter: string) => void;
  setSearchQuery: (query: string) => void;
  setDashboard: (dashboard: DashboardSummary | null) => void;
  setNotifications: (notifications: Notification[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  // Initial state
  currentPortfolio: null,
  currentAnalysis: null,
  savedPortfolios: [],
  bonds: [],
  filteredBonds: [],
  catalogFilter: 'all',
  searchQuery: '',
  dashboard: null,
  notifications: [],
  isLoading: false,
  error: null,
  
  // Actions
  setCurrentPortfolio: (portfolio) => set({ currentPortfolio: portfolio }),
  setCurrentAnalysis: (analysis) => set({ currentAnalysis: analysis }),
  setSavedPortfolios: (portfolios) => set({ savedPortfolios: portfolios }),
  setBonds: (bonds) => set({ bonds, filteredBonds: bonds }),
  setFilteredBonds: (bonds) => set({ filteredBonds: bonds }),
  setCatalogFilter: (filter) => set({ catalogFilter: filter }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setDashboard: (dashboard) => set({ dashboard }),
  setNotifications: (notifications) => set({ notifications }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
