import { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import type { DashboardSummary, DashboardPortfolioEvent } from '@/types';

const tooltipStyle = {
  contentStyle: {
    background: '#ffffff',
    border: '1px solid #cbd5e0',
    borderRadius: '8px',
    padding: '10px 14px',
    boxShadow: '0 4px 8px 0 rgba(0, 0, 0, 0.08)',
  },
  labelStyle: { color: '#718096', fontSize: '11px', marginBottom: '4px' },
  itemStyle: {
    color: '#1a2332',
    fontSize: '13px',
    fontWeight: 600,
    fontFamily: 'JetBrains Mono, monospace',
  },
};

const PIE_COLORS = ['#f59e0b', '#8b5cf6', '#3b82f6', '#06b6d4', '#22c55e', '#ec4899', '#14b8a6'];

function formatYm(ym: string): string {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const mi = parseInt(m, 10) - 1;
  return `${months[mi] ?? m} ${y.slice(2)}`;
}

function maxIssuerShare(allocation: Record<string, number>): number {
  const v = Object.values(allocation);
  if (!v.length) return 0;
  return Math.max(...v) * 100;
}

export function Analytics() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'events'>('overview');

  const userId = user ? String(user.id) : '';

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      setError('Нет данных пользователя. Войдите в аккаунт.');
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getDashboard(userId);
        if (!cancelled) setDashboard(data);
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error
              ? e.message
              : 'Не удалось загрузить аналитику. Проверьте, что backend запущен и доступен по /api.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const hasPortfolios = (dashboard?.portfolios_count ?? 0) > 0 && (dashboard?.total_market_value ?? 0) > 0;

  const issuerPie = useMemo(() => {
    if (!dashboard?.issuer_allocation) return [];
    return Object.entries(dashboard.issuer_allocation).map(([name, share], i) => ({
      name: name.length > 24 ? `${name.slice(0, 22)}…` : name,
      value: Math.round(share * 1000) / 10,
      color: PIE_COLORS[i % PIE_COLORS.length],
    }));
  }, [dashboard]);

  const monthlyBars = useMemo(() => {
    if (!dashboard?.monthly_cash_flow) return [];
    return Object.entries(dashboard.monthly_cash_flow)
      .slice(0, 14)
      .map(([ym, amount]) => ({
        label: formatYm(ym),
        amount: Math.round(amount),
      }));
  }, [dashboard]);

  const cashFlowArea = useMemo(() => {
    let acc = 0;
    return monthlyBars.map((row) => {
      acc += row.amount;
      return { label: row.label, cumulative: acc, monthly: row.amount };
    });
  }, [monthlyBars]);

  const riskCards = useMemo(() => {
    if (!dashboard) return [];
    const d = dashboard.weighted_duration;
    const maxConc = maxIssuerShare(dashboard.issuer_allocation);
    return [
      {
        label: 'Дюрация (чувствительность)',
        value: `${d.toFixed(2)} лет`,
        sub: 'Средневзвешенная по сохранённым портфелям',
        level: d > 5 ? 'high' : d > 3 ? 'medium' : 'low',
      },
      {
        label: 'Риск-флаги',
        value: String(dashboard.risk_flags_count),
        sub: `Из них критичных: ${dashboard.high_risk_flags_count}`,
        level: dashboard.high_risk_flags_count > 0 ? 'high' : dashboard.risk_flags_count > 0 ? 'medium' : 'low',
      },
      {
        label: 'Концентрация (эмитент)',
        value: `${maxConc.toFixed(1)}%`,
        sub: 'Максимальная доля одного эмитента',
        level: maxConc > 35 ? 'high' : maxConc > 25 ? 'medium' : 'low',
      },
      {
        label: 'Доходность (net YTM)',
        value: `${(dashboard.weighted_net_yield_to_maturity * 100).toFixed(2)}%`,
        sub: 'По сохранённым позициям',
        level: 'low',
      },
    ];
  }, [dashboard]);

  const riskLevelStyle = (level: string) => {
    if (level === 'low') return { color: '#48bb78', label: 'Ниже среднего' };
    if (level === 'medium') return { color: '#ed8936', label: 'Средний' };
    return { color: '#e53e3e', label: 'Повышенное внимание' };
  };

  const eventsList: DashboardPortfolioEvent[] = dashboard?.upcoming_events ?? [];

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#718096' }}>
        Загрузка аналитики…
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          margin: '24px',
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid #f5c6c6',
          background: '#fff5f5',
          color: '#c53030',
        }}
      >
        <h2 style={{ margin: '0 0 8px', fontSize: '16px' }}>Аналитика недоступна</h2>
        <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>{error}</p>
      </div>
    );
  }

  if (!hasPortfolios) {
    return (
      <div
        style={{
          margin: '24px',
          padding: '32px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          background: '#ffffff',
          maxWidth: '560px',
        }}
      >
        <h2 style={{ margin: '0 0 8px', fontSize: '18px', color: '#1a2332' }}>Персональная аналитика</h2>
        <p style={{ margin: '0 0 12px', fontSize: '14px', color: '#4a5568', lineHeight: 1.6 }}>
          У пользователя <strong>{user?.username ?? userId}</strong> пока нет сохранённого портфеля на сервере
          (или сумма позиций равна нулю). Аналитика строится по сохранённым портфелям с привязкой к вашему ID.
        </p>
        <p style={{ margin: '0 0 16px', fontSize: '14px', color: '#4a5568', lineHeight: 1.6 }}>
          Перейдите в раздел <strong>«Подбор»</strong>, соберите портфель и нажмите{' '}
          <strong>«Сохранить портфель на сервер»</strong> — после этого здесь появятся графики, риски и события.
        </p>
      </div>
    );
  }

  const d = dashboard!;

  const kpis = [
    {
      label: 'Стоимость',
      value: `${Math.round(d.total_market_value).toLocaleString('ru-RU')} ₽`,
      sub: `${d.portfolios_count} портф.`,
      color: '#48bb78',
    },
    {
      label: 'Net YTM',
      value: `${(d.weighted_net_yield_to_maturity * 100).toFixed(2)}%`,
      sub: 'Средневзвешенная',
      color: '#5b7fc7',
    },
    {
      label: 'Дюрация',
      value: `${d.weighted_duration.toFixed(2)} лет`,
      sub: 'По портфелям',
      color: '#1a2332',
    },
    {
      label: 'Риск-флаги',
      value: String(d.risk_flags_count),
      sub: `High: ${d.high_risk_flags_count}`,
      color: '#ed8936',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, margin: 0 }}>
            Аналитика по вашим портфелям
          </h2>
          <p style={{ color: '#718096', fontSize: '12px', marginTop: '2px' }}>
            Пользователь: {user?.username} (id {userId}) · данные с сервера
          </p>
        </div>
        <div style={{ display: 'flex', gap: '4px', background: '#ffffff', borderRadius: '8px', padding: '4px', border: '1px solid #e2e8f0' }}>
          {(['overview', 'events'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '5px 12px',
                borderRadius: '5px',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                background: activeTab === tab ? '#e8eef7' : 'transparent',
                color: activeTab === tab ? '#5b7fc7' : '#718096',
                border: activeTab === tab ? '1px solid #d0dce9' : '1px solid transparent',
              }}
            >
              {tab === 'overview' ? 'Обзор' : 'События'}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'events' && (
        <div style={{ borderRadius: '12px', background: '#ffffff', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0' }}>
            <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600 }}>Ближайшие события</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {eventsList.length === 0 ? (
              <div style={{ padding: '24px', color: '#718096', fontSize: '13px' }}>Событий в горизонте не найдено.</div>
            ) : (
              eventsList.map((ev, i) => (
                <div
                  key={`${ev.isin}-${ev.date}-${i}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    borderBottom: '1px solid #f1f3f7',
                  }}
                >
                  <div>
                    <div style={{ color: '#1a2332', fontSize: '12px', fontWeight: 500 }}>{ev.message}</div>
                    <div style={{ color: '#718096', fontSize: '11px', marginTop: '4px' }}>
                      {ev.event_type} · {ev.isin}
                    </div>
                  </div>
                  <span style={{ color: '#4a5568', fontSize: '12px', fontFamily: 'JetBrains Mono, monospace' }}>
                    {ev.date}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
            {kpis.map((k) => (
              <div
                key={k.label}
                style={{
                  borderRadius: '10px',
                  padding: '14px 16px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)',
                }}
              >
                <div
                  style={{
                    color: '#718096',
                    fontSize: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    marginBottom: '8px',
                  }}
                >
                  {k.label}
                </div>
                <div
                  style={{
                    color: k.color,
                    fontSize: '15px',
                    fontWeight: 700,
                    marginBottom: '4px',
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                >
                  {k.value}
                </div>
                <div style={{ color: '#a0aec0', fontSize: '10px' }}>{k.sub}</div>
              </div>
            ))}
          </div>

          {d.recommendations && d.recommendations.length > 0 && (
            <div
              style={{
                borderRadius: '10px',
                padding: '14px 16px',
                background: '#fffbeb',
                border: '1px solid #f9e4c1',
                fontSize: '13px',
                color: '#744210',
              }}
            >
              <strong>Рекомендации:</strong> {d.recommendations[0]}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
            <div
              style={{
                borderRadius: '12px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)',
              }}
            >
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0' }}>
                <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600 }}>
                  Накопленный денежный поток (купоны, прогноз)
                </span>
              </div>
              <div style={{ padding: '12px 8px 8px', height: '220px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cashFlowArea} margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f7" vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#718096', fontSize: 10 }} />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#718096', fontSize: 10 }}
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      width={40}
                    />
                    <Tooltip {...tooltipStyle} formatter={(v: number) => `${Math.round(v).toLocaleString('ru-RU')} ₽`} />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      stroke="#5b7fc7"
                      strokeWidth={2}
                      fill="#5b7fc7"
                      fillOpacity={0.12}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div
              style={{
                borderRadius: '12px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)',
              }}
            >
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0' }}>
                <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600 }}>
                  Доли эмитентов
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 16px', gap: '12px' }}>
                <div style={{ height: '140px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={issuerPie}
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={62}
                        paddingAngle={2}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {issuerPie.map((s, i) => (
                          <Cell key={i} fill={s.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle.contentStyle}
                        formatter={(v: number) => `${v}%`}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {issuerPie.map((s) => (
                    <div
                      key={s.name}
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}
                    >
                      <span style={{ color: '#718096' }}>{s.name}</span>
                      <span style={{ fontWeight: 600 }}>{s.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
            <div
              style={{
                borderRadius: '12px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)',
              }}
            >
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0' }}>
                <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600 }}>
                  Выплаты по месяцам
                </span>
              </div>
              <div style={{ padding: '12px 8px 8px', height: '190px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyBars} margin={{ top: 4, right: 12, bottom: 0, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f7" vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#718096', fontSize: 9 }} />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#718096', fontSize: 10 }}
                      tickFormatter={(v) => (v > 0 ? `${(v / 1000).toFixed(0)}k` : '')}
                      width={28}
                    />
                    <Tooltip {...tooltipStyle} formatter={(v: number) => `${v.toLocaleString('ru-RU')} ₽`} />
                    <Bar dataKey="amount" fill="#805ad5" radius={[3, 3, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
            {riskCards.map((r) => {
              const rs = riskLevelStyle(r.level);
              return (
                <div
                  key={r.label}
                  style={{
                    borderRadius: '10px',
                    padding: '14px 16px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)',
                  }}
                >
                  <div
                    style={{
                      color: '#718096',
                      fontSize: '11px',
                      marginBottom: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {r.label}
                  </div>
                  <div
                    style={{
                      color: rs.color,
                      fontSize: '18px',
                      fontWeight: 700,
                      marginBottom: '4px',
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                  >
                    {r.value}
                  </div>
                  <div style={{ color: '#718096', fontSize: '11px' }}>{r.sub}</div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
