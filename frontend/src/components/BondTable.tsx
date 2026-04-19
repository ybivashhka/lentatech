import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useBonds, type Bond } from '../hooks/useBonds';

const SECTOR_FILTERS = ['Все', 'Государственные', 'Финансы', 'Нефть и газ', 'Телеком', 'Транспорт', 'Энергетика', 'Прочее'];
const PAGE_SIZE = 100;

type SortKey =
  | 'name'
  | 'ticker'
  | 'issuer'
  | 'sector'
  | 'price'
  | 'cleanPrice'
  | 'accruedCouponIncome'
  | 'dirtyPrice'
  | 'couponValue'
  | 'coupon'
  | 'couponFrequencyPerYear'
  | 'maturityDateRaw'
  | 'rating'
  | 'duration'
  | 'ytm'
  | 'yieldToOffer'
  | 'conservativeYield'
  | 'couponYield'
  | 'liquidityScore';

interface Props {
  onSelectBond?: (bond: Bond) => void;
}

const ratingColor = (r: string) => {
  if (r === 'AAA') return { bg: '#e6f7ed', color: '#2d7a4f', border: '#c6e9d5' };
  if (r === 'AA') return { bg: '#e8eef7', color: '#3d5a80', border: '#d0dce9' };
  if (r === 'A') return { bg: '#f0f4f8', color: '#4a5f7f', border: '#dce4ec' };
  if (r === 'NR') return { bg: '#f1f3f7', color: '#718096', border: '#e2e8f0' };
  return { bg: '#fef5e7', color: '#b7791f', border: '#f9e4c1' };
};

const sectorStyle = (sector: string): CSSProperties => ({
  fontSize: '11px',
  fontWeight: 500,
  padding: '2px 8px',
  borderRadius: '4px',
  background: sector === 'Государственные' ? '#eef4ff' : sector === 'Финансы' ? '#e8eef7' : sector === 'Нефть и газ' ? '#fef5e7' : '#f1f3f7',
  color: sector === 'Государственные' ? '#3d5a80' : sector === 'Финансы' ? '#5b7fc7' : sector === 'Нефть и газ' ? '#b7791f' : '#718096',
});

const mono: CSSProperties = { fontFamily: 'JetBrains Mono, monospace' };

function isNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function formatNumber(value: number | null | undefined, digits = 2): string {
  if (!isNumber(value)) return '—';
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatPercent(value: number | null | undefined, digits = 1): string {
  if (!isNumber(value)) return '—';
  return `${formatNumber(value, digits)}%`;
}

function formatMoney(value: number | null | undefined, digits = 2): string {
  if (!isNumber(value)) return '—';
  return `${formatNumber(value, digits)} ₽`;
}

function couponTypeLabel(type: string): string {
  const normalized = type.toLowerCase();
  if (normalized === 'fixed') return 'Постоянный';
  if (normalized === 'floating') return 'Плавающий';
  if (normalized === 'zero') return 'Без купона';
  return type || '—';
}

function sortValue(bond: Bond, key: SortKey): string | number {
  const value = bond[key];
  if (value === null) return Number.NEGATIVE_INFINITY;
  if (typeof value === 'number') return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
  return typeof value === 'string' ? value : '';
}

function liquidityDots(score: number) {
  const count = score > 0.85 ? 4 : score > 0.65 ? 3 : score > 0.4 ? 2 : 1;
  return (
    <div className="flex items-center gap-1" title={`Ликвидность ${formatPercent(score * 100, 0)}`}>
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{
            width: '5px',
            height: '12px',
            borderRadius: '2px',
            background: i <= count ? (count >= 3 ? '#48bb78' : count === 2 ? '#ed8936' : '#e53e3e') : '#e2e8f0',
          }}
        />
      ))}
    </div>
  );
}

export function BondTable({ onSelectBond }: Props) {
  const { bonds: moexBonds, loading, error, refresh } = useBonds();
  const [filter, setFilter] = useState('Все');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('ytm');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((direction) => (direction === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDir('desc');
  };

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = moexBonds.filter((bond) => {
      const matchFilter = filter === 'Все' || bond.sector === filter;
      const matchSearch = !query || [
        bond.name,
        bond.issuer,
        bond.isin,
        bond.ticker,
        bond.sector,
        bond.rating,
        couponTypeLabel(bond.couponType),
      ].some((value) => value.toLowerCase().includes(query));
      return matchFilter && matchSearch;
    });

    return [...list].sort((a, b) => {
      const av = sortValue(a, sortKey);
      const bv = sortValue(b, sortKey);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      const result = String(av).localeCompare(String(bv), 'ru');
      return sortDir === 'asc' ? result : -result;
    });
  }, [moexBonds, filter, searchQuery, sortKey, sortDir]);

  useEffect(() => {
    setPage(1);
  }, [filter, searchQuery, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const firstIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = filtered.slice(firstIndex, firstIndex + PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : firstIndex + 1;
  const rangeEnd = firstIndex + visibleRows.length;

  const SortIcon = ({ col }: { col: SortKey }) => (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ opacity: sortKey === col ? 1 : 0.3 }}>
      {sortKey === col && sortDir === 'asc'
        ? <path d="M12 5l7 7H5z" />
        : <path d="M12 19l-7-7h14z" />}
    </svg>
  );

  const thStyle = (align: 'left' | 'right' | 'center' = 'left', col?: SortKey): CSSProperties => ({
    padding: '10px 14px',
    fontSize: '10px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
    color: sortKey === col ? '#5b7fc7' : '#718096',
    textAlign: align,
    whiteSpace: 'nowrap',
    cursor: col ? 'pointer' : 'default',
    userSelect: 'none',
    background: '#f1f3f7',
    borderBottom: '1px solid #e2e8f0',
  });

  const bodyCell = (align: 'left' | 'right' | 'center' = 'left'): CSSProperties => ({
    padding: '12px 14px',
    textAlign: align,
    whiteSpace: 'nowrap',
  });

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #e2e8f0',
          borderTop: '4px solid #5b7fc7',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite',
        }} />
        <div style={{ color: '#718096', fontSize: '14px', marginBottom: '8px' }}>Загрузка данных с MOEX...</div>
        <div style={{ color: '#a0aec0', fontSize: '12px' }}>Получение актуального каталога облигаций</div>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error && moexBonds.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          background: '#fce8e8',
          borderRadius: '50%',
          margin: '0 auto 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div style={{ color: '#e53e3e', fontSize: '14px', marginBottom: '8px', fontWeight: 600 }}>{error}</div>
        <button
          onClick={refresh}
          style={{
            marginTop: '16px',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 500,
            color: '#5b7fc7',
            background: '#e8eef7',
            border: '1px solid #d0dce9',
            cursor: 'pointer',
          }}
        >
          Попробовать снова
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="flex items-center justify-between" style={{ gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, margin: 0 }}>Рынок облигаций</h2>
          <p style={{ color: '#718096', fontSize: '12px', marginTop: '2px' }}>
            {filtered.length} из {moexBonds.length} инструментов · источник: /api/bonds
          </p>
        </div>

        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
          <div className="relative">
            <input
              type="text"
              placeholder="Поиск по ISIN, тикеру, эмитенту..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              style={{
                width: '300px',
                background: '#ffffff',
                border: '1px solid #cbd5e0',
                borderRadius: '8px',
                padding: '7px 36px 7px 12px',
                fontSize: '12px',
                color: '#1a2332',
                outline: 'none',
              }}
              onFocus={(event) => { event.currentTarget.style.borderColor = '#5b7fc7'; event.currentTarget.style.background = '#f8f9fb'; }}
              onBlur={(event) => { event.currentTarget.style.borderColor = '#cbd5e0'; event.currentTarget.style.background = '#ffffff'; }}
            />
            <svg style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#718096' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
          </div>

          <button
            onClick={refresh}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 500,
              color: '#5b7fc7',
              background: '#e8eef7',
              border: '1px solid #d0dce9',
              cursor: 'pointer',
            }}
          >
            Обновить
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid #f9e4c1',
          background: '#fffaf0',
          color: '#975a16',
          fontSize: '12px',
        }}>
          {error}
        </div>
      )}

      <div className="flex items-center gap-2" style={{ overflowX: 'auto', paddingBottom: '2px' }}>
        {SECTOR_FILTERS.map((sector) => (
          <button
            key={sector}
            onClick={() => setFilter(sector)}
            style={{
              padding: '5px 12px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 500,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              transition: 'all 0.15s',
              background: filter === sector ? '#e8eef7' : '#f8f9fb',
              color: filter === sector ? '#5b7fc7' : '#718096',
              border: filter === sector ? '1px solid #d0dce9' : '1px solid #e2e8f0',
            }}
          >
            {sector}
          </button>
        ))}
      </div>

      <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.03)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: '1900px', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle('left', 'name')} onClick={() => handleSort('name')}><div className="flex items-center gap-1.5">Выпуск <SortIcon col="name" /></div></th>
                <th style={thStyle('left', 'issuer')} onClick={() => handleSort('issuer')}><div className="flex items-center gap-1.5">Эмитент <SortIcon col="issuer" /></div></th>
                <th style={thStyle('left', 'sector')} onClick={() => handleSort('sector')}><div className="flex items-center gap-1.5">Сектор <SortIcon col="sector" /></div></th>
                <th style={thStyle('right', 'price')} onClick={() => handleSort('price')}><div className="flex items-center justify-end gap-1.5">Цена % <SortIcon col="price" /></div></th>
                <th style={thStyle('right', 'cleanPrice')} onClick={() => handleSort('cleanPrice')}><div className="flex items-center justify-end gap-1.5">Чистая <SortIcon col="cleanPrice" /></div></th>
                <th style={thStyle('right', 'accruedCouponIncome')} onClick={() => handleSort('accruedCouponIncome')}><div className="flex items-center justify-end gap-1.5">НКД <SortIcon col="accruedCouponIncome" /></div></th>
                <th style={thStyle('right', 'dirtyPrice')} onClick={() => handleSort('dirtyPrice')}><div className="flex items-center justify-end gap-1.5">Грязная <SortIcon col="dirtyPrice" /></div></th>
                <th style={thStyle('right', 'couponValue')} onClick={() => handleSort('couponValue')}><div className="flex items-center justify-end gap-1.5">Купон ₽ <SortIcon col="couponValue" /></div></th>
                <th style={thStyle('right', 'coupon')} onClick={() => handleSort('coupon')}><div className="flex items-center justify-end gap-1.5">Купон % <SortIcon col="coupon" /></div></th>
                <th style={thStyle('center', 'couponFrequencyPerYear')} onClick={() => handleSort('couponFrequencyPerYear')}><div className="flex items-center justify-center gap-1.5">Частота <SortIcon col="couponFrequencyPerYear" /></div></th>
                <th style={thStyle('left')}>Тип купона</th>
                <th style={thStyle('left', 'maturityDateRaw')} onClick={() => handleSort('maturityDateRaw')}><div className="flex items-center gap-1.5">Погашение <SortIcon col="maturityDateRaw" /></div></th>
                <th style={thStyle('left')}>Оферта</th>
                <th style={thStyle('center', 'rating')} onClick={() => handleSort('rating')}><div className="flex items-center justify-center gap-1.5">Рейтинг <SortIcon col="rating" /></div></th>
                <th style={thStyle('right', 'duration')} onClick={() => handleSort('duration')}><div className="flex items-center justify-end gap-1.5">Дюрация <SortIcon col="duration" /></div></th>
                <th style={thStyle('right', 'ytm')} onClick={() => handleSort('ytm')}><div className="flex items-center justify-end gap-1.5">YTM <SortIcon col="ytm" /></div></th>
                <th style={thStyle('right', 'yieldToOffer')} onClick={() => handleSort('yieldToOffer')}><div className="flex items-center justify-end gap-1.5">YTO <SortIcon col="yieldToOffer" /></div></th>
                <th style={thStyle('right', 'conservativeYield')} onClick={() => handleSort('conservativeYield')}><div className="flex items-center justify-end gap-1.5">Консерват. <SortIcon col="conservativeYield" /></div></th>
                <th style={thStyle('right', 'couponYield')} onClick={() => handleSort('couponYield')}><div className="flex items-center justify-end gap-1.5">Текущая <SortIcon col="couponYield" /></div></th>
                <th style={thStyle('left', 'liquidityScore')} onClick={() => handleSort('liquidityScore')}><div className="flex items-center gap-1.5">Ликвидность <SortIcon col="liquidityScore" /></div></th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((bond, idx) => {
                const isSelected = selectedRow === bond.id;
                const rc = ratingColor(bond.rating);
                return (
                  <tr
                    key={bond.id}
                    className="bond-row"
                    onClick={() => { setSelectedRow(bond.id); onSelectBond?.(bond); }}
                    style={{
                      cursor: 'pointer',
                      background: isSelected ? '#e8eef7' : idx % 2 === 0 ? '#fafbfc' : '#ffffff',
                      borderBottom: '1px solid #f1f3f7',
                      transition: 'background 0.1s',
                    }}
                  >
                    <td style={{ ...bodyCell(), minWidth: '260px', whiteSpace: 'normal' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ color: isSelected ? '#5b7fc7' : '#1a2332', fontSize: '13px', fontWeight: 500 }}>{bond.name}</span>
                        <span style={{ color: '#718096', fontSize: '10px', ...mono }}>{bond.ticker} · {bond.isin}</span>
                      </div>
                    </td>
                    <td style={{ ...bodyCell(), minWidth: '230px', whiteSpace: 'normal', color: '#4a5568', fontSize: '12px' }}>{bond.issuer}</td>
                    <td style={bodyCell()}><span style={sectorStyle(bond.sector)}>{bond.sector}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 500, ...mono }}>{formatNumber(bond.price, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{formatMoney(bond.cleanPrice, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{formatMoney(bond.accruedCouponIncome, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#1a2332', fontSize: '12px', fontWeight: 500, ...mono }}>{formatMoney(bond.dirtyPrice, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{formatMoney(bond.couponValue, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#48bb78', fontSize: '13px', fontWeight: 600, ...mono }}>{formatPercent(bond.coupon, 2)}</span></td>
                    <td style={bodyCell('center')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{bond.couponFrequencyPerYear || '—'}</span></td>
                    <td style={bodyCell()}><span style={{ color: '#4a5568', fontSize: '12px' }}>{couponTypeLabel(bond.couponType)}</span></td>
                    <td style={bodyCell()}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{bond.maturityDate}</span></td>
                    <td style={bodyCell()}><span style={{ color: '#718096', fontSize: '12px', ...mono }}>{bond.couponDate}</span></td>
                    <td style={bodyCell('center')}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '42px',
                        height: '20px',
                        borderRadius: '4px',
                        padding: '0 6px',
                        fontSize: '10px',
                        fontWeight: 700,
                        background: rc.bg,
                        color: rc.color,
                        border: `1px solid ${rc.border}`,
                      }}>
                        {bond.rating}
                      </span>
                    </td>
                    <td style={bodyCell('right')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{formatNumber(bond.duration, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600, ...mono }}>{formatPercent(bond.ytm, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{formatPercent(bond.yieldToOffer, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#1a2332', fontSize: '12px', fontWeight: 600, ...mono }}>{formatPercent(bond.conservativeYield, 2)}</span></td>
                    <td style={bodyCell('right')}><span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>{formatPercent(bond.couponYield, 2)}</span></td>
                    <td style={bodyCell()}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {liquidityDots(bond.liquidityScore)}
                        <span style={{ color: '#718096', fontSize: '12px' }}>{bond.liquidity}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: '#718096', fontSize: '13px' }}>
            По текущему поиску и фильтрам облигации не найдены.
          </div>
        ) : (
          <div style={{ background: '#f1f3f7', borderTop: '1px solid #e2e8f0', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ color: '#718096', fontSize: '12px' }}>
              Показано {rangeStart}-{rangeEnd} из {filtered.length} найденных · всего в каталоге {moexBonds.length}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: currentPage === 1 ? '#a0aec0' : '#5b7fc7',
                  background: '#ffffff',
                  border: '1px solid #d0dce9',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Назад
              </button>
              <span style={{ color: '#4a5568', fontSize: '12px', ...mono }}>страница {currentPage} / {totalPages}</span>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  color: currentPage === totalPages ? '#a0aec0' : '#5b7fc7',
                  background: '#ffffff',
                  border: '1px solid #d0dce9',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Вперёд
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
