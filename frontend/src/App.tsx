import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './hooks/useAuth';
import { BondTable } from './components/BondTable';
import { PortfolioBuilder } from './components/PortfolioBuilder';
import { Analytics } from './components/Analytics';
import { BondDetailPanel } from './components/BondDetailPanel';
import { BondFullPage } from './components/BondFullPage';
import { Dashboard } from './pages/Dashboard/Dashboard';
import { Assistant } from './pages/Assistant/Assistant';
import { Notifications } from './pages/Notifications/Notifications';
import './styles/index.css';

type View = 'catalog' | 'portfolio' | 'builder' | 'analytics' | 'assistant' | 'notifications';

const viewPaths: Record<View, string> = {
  catalog: '/catalog',
  portfolio: '/dashboard',
  builder: '/builder',
  analytics: '/analytics',
  assistant: '/assistant',
  notifications: '/notifications',
};

function viewFromPath(pathname: string): View {
  if (pathname.startsWith('/builder')) return 'builder';
  if (pathname.startsWith('/assistant')) return 'assistant';
  if (pathname.startsWith('/notifications')) return 'notifications';
  if (pathname.startsWith('/analytics') || pathname.startsWith('/dashboard/analysis')) return 'analytics';
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/portfolio')) return 'portfolio';
  return 'catalog';
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [selectedView, setSelectedView] = useState<View>(() => viewFromPath(location.pathname));
  const [selectedBond, setSelectedBond] = useState<any | null>(null);
  const [showBondPanel, setShowBondPanel] = useState(false);
  const [showFullPage, setShowFullPage] = useState(false);

  useEffect(() => {
    setSelectedView(viewFromPath(location.pathname));
  }, [location.pathname]);

  const handleSelectView = (view: View) => {
    setSelectedView(view);
    navigate(viewPaths[view]);
  };

  const handleSelectBond = (bond: any) => {
    setSelectedBond(bond);
    setShowBondPanel(true);
  };

  const handleCloseBondPanel = () => {
    setShowBondPanel(false);
  };

  const handleOpenFullPage = () => {
    setShowBondPanel(false);
    setShowFullPage(true);
  };

  const handleCloseFullPage = () => {
    setShowFullPage(false);
  };

  return (
    <div className="min-h-screen" style={{ background: '#f8f9fb', fontFamily: "'Inter', sans-serif", position: 'relative' }}>
      {/* Header */}
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.03)' }} className="sticky top-0 z-50">
        <div className="flex items-center justify-between px-5" style={{ height: '52px' }}>
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center rounded-lg"
              style={{
                width: '32px', height: '32px',
                background: 'linear-gradient(135deg, #5b7fc7 0%, #7c9cbf 100%)',
                boxShadow: '0 2px 4px 0 rgba(91, 127, 199, 0.2)',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <div>
              <div style={{ color: '#1a2332', fontSize: '14px', fontWeight: 600, lineHeight: 1.2 }}>
                lentatech
              </div>
              <div style={{ color: '#718096', fontSize: '10px', letterSpacing: '0.04em' }}>
                BOND PLATFORM
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex items-center gap-1" style={{ background: '#f1f3f7', borderRadius: '10px', padding: '4px', border: '1px solid #e2e8f0' }}>
            {([
              { id: 'catalog', label: 'Каталог', icon: <CatalogIcon /> },
              { id: 'portfolio', label: 'Портфель', icon: <PortfolioIcon /> },
              { id: 'builder', label: 'Подбор', icon: <BuilderIcon /> },
              { id: 'analytics', label: 'Аналитика', icon: <AnalyticsIcon /> },
              { id: 'assistant', label: 'ИИ ассистент', icon: <AssistantIcon /> },
            ] as { id: View; label: string; icon: ReactNode }[]).map(nav => (
              <button
                key={nav.id}
                onClick={() => handleSelectView(nav.id)}
                className="flex items-center gap-1.5 transition-all"
                style={{
                  padding: '6px 14px',
                  borderRadius: '7px',
                  fontSize: '13px',
                  fontWeight: 500,
                  background: selectedView === nav.id ? '#ffffff' : 'transparent',
                  color: selectedView === nav.id ? '#5b7fc7' : '#718096',
                  border: selectedView === nav.id ? '1px solid #cbd5e0' : '1px solid transparent',
                  cursor: 'pointer',
                  boxShadow: selectedView === nav.id ? '0 1px 2px 0 rgba(0, 0, 0, 0.03)' : 'none',
                }}
              >
                {nav.icon}
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectView('builder')}
              className="flex items-center gap-1.5 transition-all"
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 500,
                color: '#5b7fc7',
                background: '#e8eef7',
                border: '1px solid #d0dce9',
                cursor: 'pointer',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Добавить в портфель
            </button>
            <button
              type="button"
              onClick={() => handleSelectView('notifications')}
              className="flex items-center justify-center transition-all"
              style={{
                width: '34px', height: '34px',
                borderRadius: '8px',
                background: selectedView === 'notifications' ? '#ffffff' : '#f8f9fb',
                border: selectedView === 'notifications' ? '1px solid #cbd5e0' : '1px solid #e2e8f0',
                cursor: 'pointer',
                color: selectedView === 'notifications' ? '#5b7fc7' : '#718096',
                position: 'relative',
              }}
              title="Уведомления"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full" style={{ background: '#e53e3e' }} />
            </button>
            <button
              onClick={() => navigate('/account')}
              className="flex items-center justify-center transition-all"
              style={{
                width: '34px', height: '34px',
                borderRadius: '8px',
                background: '#f8f9fb',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
              }}
              title="Аккаунт"
            >
              <div
                className="flex items-center justify-center rounded-full"
                style={{
                  width: '26px', height: '26px',
                  background: 'linear-gradient(135deg, #5b7fc7 0%, #7c9cbf 100%)',
                  fontSize: '11px', fontWeight: 600, color: 'white',
                }}
              >
                {user?.username.substring(0, 2).toUpperCase() || 'АИ'}
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex" style={{ minHeight: 'calc(100vh - 52px)' }}>
        {/* Main */}
        <main className="flex-1 overflow-auto" style={{ padding: selectedView === 'builder' || selectedView === 'portfolio' ? '0' : '20px 24px' }}>
          {selectedView === 'catalog' && <BondTable onSelectBond={handleSelectBond} />}
          {selectedView === 'builder' && <PortfolioBuilder />}
          {selectedView === 'portfolio' && <Dashboard />}
          {selectedView === 'analytics' && <Analytics />}
          {selectedView === 'assistant' && <Assistant />}
          {selectedView === 'notifications' && <Notifications />}
        </main>
      </div>

      {/* Bond Detail Panel - shown in catalog view */}
      {selectedView === 'catalog' && showBondPanel && selectedBond && (
        <BondDetailPanel
          bond={selectedBond}
          onClose={handleCloseBondPanel}
          onOpenFullPage={handleOpenFullPage}
        />
      )}

      {/* Bond Full Page - modal overlay */}
      {showFullPage && selectedBond && (
        <BondFullPage
          bond={selectedBond}
          onClose={handleCloseFullPage}
        />
      )}
    </div>
  );
}

function CatalogIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" rx="1.5"/>
      <rect x="14" y="3" width="7" height="7" rx="1.5"/>
      <rect x="3" y="14" width="7" height="7" rx="1.5"/>
      <rect x="14" y="14" width="7" height="7" rx="1.5"/>
    </svg>
  );
}

function PortfolioIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
      <line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  );
}

function AnalyticsIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  );
}

function BuilderIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  );
}

function AssistantIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l1.4 4.2L18 9l-4.6 1.8L12 15l-1.4-4.2L6 9l4.6-1.8L12 3z" />
      <path d="M5 14l.8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14z" />
      <path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14z" />
    </svg>
  );
}
