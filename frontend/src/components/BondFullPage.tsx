import { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { fetchBondHistory } from '../api/moex';
import type { Bond } from '../hooks/useBonds';

interface BondFullPageProps {
  bond: Bond;
  onClose: () => void;
}

const RATING_COLORS: Record<string, { bg: string; color: string }> = {
  AAA: { bg: '#e6f7ed', color: '#2d7a4f' },
  AA: { bg: '#e8eef7', color: '#3d5a80' },
  A: { bg: '#f0f4f8', color: '#4a5f7f' },
  BBB: { bg: '#fef5e7', color: '#b7791f' },
};

export function BondFullPage({ bond, onClose }: BondFullPageProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'news'>('overview');
  const [period, setPeriod] = useState<'1M' | '3M' | '6M' | '1Y' | 'ALL'>('6M');
  const [priceHistory, setPriceHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  
  const ratingStyle = RATING_COLORS[bond.rating] || RATING_COLORS.BBB;

  // Загрузка истории цен
  useEffect(() => {
    async function loadHistory() {
      setLoading(true);
      setHistoryError(null);
      try {
        const days = period === '1M' ? 30 : period === '3M' ? 90 : period === '6M' ? 180 : period === '1Y' ? 365 : 730;
        const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const history = await fetchBondHistory(bond.id, from);
        
        // Преобразуем данные для графика
        const chartData = history.map(h => {
          // MOEX возвращает value в рублях, volume в штуках
          // Используем value (объем в рублях) для более точного отображения
          const volumeInMillions = h.value ? h.value / 1000000 : (h.volume || 0) / 1000;
          
          return {
            date: new Date(h.tradedate).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }),
            price: h.close,
            volume: Math.max(volumeInMillions, 0), // Не может быть отрицательным
          };
        });
        
        setPriceHistory(chartData);
      } catch (error) {
        console.error('Error loading history:', error);
        setHistoryError('История торгов недоступна из источника MOEX.');
        setPriceHistory([]);
      } finally {
        setLoading(false);
      }
    }
    
    loadHistory();
  }, [bond.id, period]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '1400px',
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          animation: 'slideUp 0.3s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '24px 32px', borderBottom: '1px solid #e2e8f0', background: '#f8f9fb' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <h1 style={{ color: '#1a2332', fontSize: '24px', fontWeight: 700, margin: '0 0 8px 0' }}>
                {bond.name}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ color: '#718096', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace' }}>
                  {bond.isin}
                </span>
                <span
                  style={{
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    background: ratingStyle.bg,
                    color: ratingStyle.color,
                  }}
                >
                  {bond.rating}
                </span>
                <span style={{ color: '#718096', fontSize: '13px' }}>
                  {bond.sector}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#718096',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          {/* Key Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {[
              { label: 'Цена', value: `${bond.price.toFixed(2)}`, color: '#1a2332' },
              { label: 'YTM', value: `${bond.ytm.toFixed(1)}%`, color: '#48bb78' },
              { label: 'Купон', value: `${bond.coupon.toFixed(1)}%`, color: '#5b7fc7' },
              { label: 'Дюрация', value: `${bond.duration.toFixed(1)} лет`, color: '#1a2332' },
            ].map(m => (
              <div key={m.label} style={{ background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '16px' }}>
                <div style={{ color: '#718096', fontSize: '12px', marginBottom: '6px' }}>{m.label}</div>
                <div style={{ color: m.color, fontSize: '20px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>{m.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ padding: '16px 32px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '8px' }}>
          {[
            { id: 'overview', label: 'Обзор' },
            { id: 'analytics', label: 'Аналитика' },
            { id: 'news', label: 'Новости' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                background: activeTab === tab.id ? '#e8eef7' : 'transparent',
                color: activeTab === tab.id ? '#5b7fc7' : '#718096',
                border: 'none',
                transition: 'all 0.15s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Period Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#718096', fontSize: '13px', marginRight: '8px' }}>Период:</span>
                {(['1M', '3M', '6M', '1Y', 'ALL'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      background: period === p ? '#e8eef7' : '#f8f9fb',
                      color: period === p ? '#5b7fc7' : '#718096',
                      border: period === p ? '1px solid #d0dce9' : '1px solid #e2e8f0',
                      transition: 'all 0.15s',
                    }}
                  >
                    {p === 'ALL' ? 'Все' : p}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
                {/* Price History Chart */}
                <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
                  <h3 style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
                    История цены
                  </h3>
                  {loading ? (
                    <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#718096' }}>
                      Загрузка данных...
                    </div>
                  ) : historyError || priceHistory.length === 0 ? (
                    <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#718096' }}>
                      {historyError ?? 'История цены не найдена.'}
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={priceHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f7" />
                        <XAxis dataKey="date" stroke="#718096" style={{ fontSize: '12px' }} />
                        <YAxis stroke="#718096" style={{ fontSize: '12px' }} domain={['dataMin - 1', 'dataMax + 1']} />
                        <Tooltip
                          contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12px' }}
                          formatter={(value: any) => [`${value.toFixed(2)}`, 'Цена']}
                        />
                        <Line type="monotone" dataKey="price" stroke="#5b7fc7" strokeWidth={2} dot={{ fill: '#5b7fc7', r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Issuer Info */}
                <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
                  <h3 style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
                    Информация
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[
                      { label: 'Эмитент', value: bond.issuer },
                      { label: 'Тикер', value: bond.ticker },
                      { label: 'Сектор', value: bond.sector },
                      { label: 'Рейтинг', value: bond.rating },
                      { label: 'Погашение', value: bond.maturityDate },
                      { label: 'Номинал', value: `${bond.nominal} ₽` },
                      { label: 'Ликвидность', value: bond.liquidity },
                    ].map(item => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#718096', fontSize: '13px' }}>{item.label}</span>
                        <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Volume Chart */}
              <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
                <h3 style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>
                  Объем торгов (млн ₽)
                </h3>
                {loading ? (
                  <div style={{ height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#718096' }}>
                    Загрузка данных...
                  </div>
                ) : historyError || priceHistory.length === 0 ? (
                  <div style={{ height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#718096' }}>
                    {historyError ?? 'Объем торгов не найден.'}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={priceHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f7" />
                      <XAxis dataKey="date" stroke="#718096" style={{ fontSize: '12px' }} />
                      <YAxis stroke="#718096" style={{ fontSize: '12px' }} />
                      <Tooltip
                        contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12px' }}
                        formatter={(value: any) => [`${value.toFixed(0)} млн ₽`, 'Объем']}
                      />
                      <Bar dataKey="volume" fill="#48bb78" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#718096' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 16px' }}>
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              <p style={{ fontSize: '14px' }}>Раздел аналитики в разработке</p>
            </div>
          )}

          {activeTab === 'news' && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#718096' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 16px' }}>
                <path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"/>
              </svg>
              <p style={{ fontSize: '14px' }}>Новости эмитента в разработке</p>
            </div>
          )}
        </div>

      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            transform: translateY(40px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
