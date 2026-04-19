import { useState, type CSSProperties } from 'react';
import type { Bond } from '../hooks/useBonds';

interface BondDetailPanelProps {
  bond: Bond;
  onClose: () => void;
  onOpenFullPage: () => void;
}

const RATING_COLORS: Record<string, { bg: string; color: string }> = {
  AAA: { bg: '#e6f7ed', color: '#2d7a4f' },
  AA: { bg: '#e8eef7', color: '#3d5a80' },
  A: { bg: '#f0f4f8', color: '#4a5f7f' },
  BBB: { bg: '#fef5e7', color: '#b7791f' },
  NR: { bg: '#f1f3f7', color: '#718096' },
};

const mono: CSSProperties = { fontFamily: 'JetBrains Mono, monospace' };

function formatNumber(value: number | null | undefined, digits = 2): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function formatMoney(value: number | null | undefined, digits = 2): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, digits)} ₽`;
}

function formatPercent(value: number | null | undefined, digits = 2): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, digits)}%`;
}

function couponTypeLabel(type: string): string {
  const normalized = type.toLowerCase();
  if (normalized === 'fixed') return 'Постоянный';
  if (normalized === 'floating') return 'Плавающий';
  if (normalized === 'zero') return 'Без купона';
  return type || '—';
}

function InfoRow({ label, value, monoValue = false }: { label: string; value: string | number; monoValue?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
      <span style={{ color: '#718096', fontSize: '13px' }}>{label}</span>
      <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 500, textAlign: 'right', ...(monoValue ? mono : {}) }}>
        {value}
      </span>
    </div>
  );
}

export function BondDetailPanel({ bond, onClose, onOpenFullPage }: BondDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'prices' | 'yields'>('overview');
  const ratingStyle = RATING_COLORS[bond.rating] || RATING_COLORS.BBB;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: '520px',
        maxWidth: '100vw',
        background: '#ffffff',
        borderLeft: '1px solid #e2e8f0',
        boxShadow: '-4px 0 12px rgba(0, 0, 0, 0.08)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInRight 0.3s ease-out',
      }}
    >
      <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px', gap: '12px' }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ color: '#1a2332', fontSize: '18px', fontWeight: 600, margin: '0 0 4px 0' }}>{bond.name}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ color: '#718096', fontSize: '12px', ...mono }}>{bond.ticker}</span>
              <span style={{ color: '#718096', fontSize: '12px', ...mono }}>{bond.isin}</span>
              <span style={{ padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600, background: ratingStyle.bg, color: ratingStyle.color }}>
                {bond.rating}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              background: '#f8f9fb',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#718096',
            }}
            aria-label="Закрыть"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <div>
            <div style={{ color: '#718096', fontSize: '11px', marginBottom: '4px' }}>Цена</div>
            <div style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, ...mono }}>{formatNumber(bond.price, 2)}</div>
          </div>
          <div>
            <div style={{ color: '#718096', fontSize: '11px', marginBottom: '4px' }}>YTM</div>
            <div style={{ color: '#48bb78', fontSize: '16px', fontWeight: 600, ...mono }}>{formatPercent(bond.ytm, 2)}</div>
          </div>
          <div>
            <div style={{ color: '#718096', fontSize: '11px', marginBottom: '4px' }}>Купон</div>
            <div style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, ...mono }}>{formatPercent(bond.coupon, 2)}</div>
          </div>
        </div>
      </div>

      <div style={{ padding: '12px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '4px' }}>
        {[
          { id: 'overview', label: 'Обзор' },
          { id: 'prices', label: 'Цена' },
          { id: 'yields', label: 'Доходность' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as 'overview' | 'prices' | 'yields')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              background: activeTab === tab.id ? '#e8eef7' : 'transparent',
              color: activeTab === tab.id ? '#5b7fc7' : '#718096',
              border: 'none',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <section>
              <h3 style={{ color: '#1a2332', fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Основная информация</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <InfoRow label="Название выпуска" value={bond.name} />
                <InfoRow label="Эмитент" value={bond.issuer} />
                <InfoRow label="Сектор" value={bond.sector} />
                <InfoRow label="Тикер" value={bond.ticker} monoValue />
                <InfoRow label="ISIN" value={bond.isin} monoValue />
                <InfoRow label="Рейтинг" value={bond.rating} />
                <InfoRow label="Валюта" value="RUB" />
                <InfoRow label="Номинал" value={formatMoney(bond.faceValue, 2)} monoValue />
              </div>
            </section>

            <section>
              <h3 style={{ color: '#1a2332', fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Параметры выпуска</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <InfoRow label="Погашение" value={bond.maturityDate} monoValue />
                <InfoRow label="Оферта" value={bond.couponDate} monoValue />
                <InfoRow label="Тип купона" value={couponTypeLabel(bond.couponType)} />
                <InfoRow label="Частота купона" value={bond.couponFrequencyPerYear ? `${bond.couponFrequencyPerYear} раз(а) в год` : '—'} />
                <InfoRow label="Ликвидность" value={`${bond.liquidity} (${formatPercent(bond.liquidityScore * 100, 0)})`} />
              </div>
            </section>
          </div>
        )}

        {activeTab === 'prices' && (
          <section>
            <h3 style={{ color: '#1a2332', fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Цена и купон</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <InfoRow label="Цена, % от номинала" value={formatNumber(bond.pricePercent, 2)} monoValue />
              <InfoRow label="Чистая цена" value={formatMoney(bond.cleanPrice, 2)} monoValue />
              <InfoRow label="НКД" value={formatMoney(bond.accruedCouponIncome, 2)} monoValue />
              <InfoRow label="Грязная цена" value={formatMoney(bond.dirtyPrice, 2)} monoValue />
              <InfoRow label="Купон за период" value={formatMoney(bond.couponValue, 2)} monoValue />
              <InfoRow label="Купон в год" value={formatMoney(bond.annualCoupon, 2)} monoValue />
              <InfoRow label="Купон к номиналу" value={formatPercent(bond.couponAnnualPercent, 2)} monoValue />
            </div>
          </section>
        )}

        {activeTab === 'yields' && (
          <section>
            <h3 style={{ color: '#1a2332', fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Расчетные показатели</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <InfoRow label="YTM" value={formatPercent(bond.yieldToMaturity, 2)} monoValue />
              <InfoRow label="YTO" value={formatPercent(bond.yieldToOffer, 2)} monoValue />
              <InfoRow label="Консервативная доходность" value={formatPercent(bond.conservativeYield, 2)} monoValue />
              <InfoRow label="Текущая купонная доходность" value={formatPercent(bond.couponYield, 2)} monoValue />
              <InfoRow label="Модифицированная дюрация" value={`${formatNumber(bond.duration, 2)} лет`} monoValue />
            </div>
          </section>
        )}
      </div>

      <div style={{ padding: '16px 24px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '8px' }}>
        <button
          onClick={onOpenFullPage}
          style={{
            flex: 1,
            padding: '10px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            color: '#ffffff',
            background: '#5b7fc7',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          Открыть карточку инструмента
        </button>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
