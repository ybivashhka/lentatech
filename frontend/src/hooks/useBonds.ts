import { useState, useEffect } from 'react';
import { api } from '../api/client';
import type { CatalogBondApi } from '@/types';

const CACHE_KEY = 'bond_catalog_api_cache_v2';
const LEGACY_CACHE_KEYS = ['bond_catalog_api_cache_v1'];
const CACHE_MS = 5 * 60 * 1000;

type BondStatus = 'available' | 'limited' | 'unavailable';

export interface Bond {
  id: string;
  isin: string;
  ticker: string;
  name: string;
  issuer: string;
  sector: string;
  nominal: number;
  faceValue: number;
  price: number;
  pricePercent: number;
  cleanPrice: number;
  accruedCouponIncome: number;
  dirtyPrice: number;
  coupon: number;
  couponAnnualPercent: number;
  couponValue: number;
  annualCoupon: number;
  couponFrequencyPerYear: number;
  couponType: string;
  maturityDate: string;
  maturityDateRaw: string;
  couponDate: string;
  offerDateRaw: string | null;
  rating: string;
  duration: number;
  ytm: number;
  yieldToMaturity: number;
  yieldToOffer: number | null;
  conservativeYield: number;
  couponYield: number;
  spread: number;
  liquidity: string;
  liquidityScore: number;
  status: BondStatus;
  volume: string;
}

function inferSector(shortname: string): string {
  const name = shortname.toLowerCase();
  if (name.includes('офз')) return 'Государственные';
  if (name.includes('сбер') || name.includes('втб') || name.includes('альфа')) return 'Финансы';
  if (name.includes('газпром') || name.includes('роснефть') || name.includes('лукойл') || name.includes('татнефть')) {
    return 'Нефть и газ';
  }
  if (name.includes('мтс') || name.includes('мегафон') || name.includes('ростелеком')) return 'Телеком';
  if (name.includes('ржд') || name.includes('аэрофлот')) return 'Транспорт';
  if (name.includes('русгидро') || name.includes('интер рао')) return 'Энергетика';
  return 'Прочее';
}

function asNumber(value: unknown, fallback = 0): number {
  const numberValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function asOptionalNumber(value: unknown): number | null {
  const numberValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function ratioToPercent(value: unknown): number {
  return asNumber(value, 0) * 100;
}

function formatRuDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const part = iso.split('T')[0] ?? '';
  const [y, m, d] = part.split('-');
  if (!y || !m || !d) return '—';
  return `${d}.${m}.${y}`;
}

function liquidityLabel(score: number): string {
  if (score > 0.85) return 'Очень высокая';
  if (score > 0.65) return 'Высокая';
  if (score > 0.4) return 'Средняя';
  return 'Низкая';
}

function formatVolumeFromLiquidity(score: number): string {
  const pct = Math.round(score * 100);
  return `${pct}%`;
}

function mapCatalogBond(b: CatalogBondApi): Bond {
  const sector = inferSector(b.name);
  const faceValue = asNumber(b.face_value, 0);
  const pricePercent = asNumber(b.price_percent, 0);
  const cleanPrice = asNumber(b.clean_price, faceValue * pricePercent / 100);
  const accruedCouponIncome = asNumber(b.accrued_coupon_income, 0);
  const dirtyPrice = asNumber(b.dirty_price, cleanPrice + accruedCouponIncome);
  const couponValue = asNumber(b.coupon_value, 0);
  const annualCoupon = asNumber(b.annual_coupon, couponValue * asNumber(b.coupon_frequency_per_year, 0));
  const couponAnnualPercent =
    asOptionalNumber(b.coupon_annual_percent) ?? (faceValue > 0 ? annualCoupon / faceValue * 100 : 0);
  const ytm = ratioToPercent(b.yield_to_maturity);
  const yieldToOfferRaw = asOptionalNumber(b.yield_to_offer);
  const conservativeYield = ratioToPercent(b.conservative_yield);
  const couponYield = ratioToPercent(b.coupon_yield);
  const duration = asOptionalNumber(b.duration_years) ?? Number.NaN;
  const liquidityScore = asNumber(b.liquidity_score, 0);
  const govt = sector === 'Государственные';
  const spread = govt ? 0 : Math.round((ytm - 13) * 100) / 100;

  return {
    id: b.ticker || b.isin,
    isin: b.isin,
    ticker: b.ticker || b.isin,
    name: b.name,
    issuer: b.issuer || b.name,
    sector,
    nominal: faceValue,
    faceValue,
    price: pricePercent,
    pricePercent,
    cleanPrice,
    accruedCouponIncome,
    dirtyPrice,
    coupon: couponAnnualPercent,
    couponAnnualPercent,
    couponValue,
    annualCoupon,
    couponFrequencyPerYear: asNumber(b.coupon_frequency_per_year, 0),
    couponType: b.coupon_type,
    maturityDate: formatRuDate(b.maturity_date),
    maturityDateRaw: b.maturity_date,
    couponDate: formatRuDate(b.nearest_offer_date),
    offerDateRaw: b.nearest_offer_date,
    rating: b.rating,
    duration,
    ytm,
    yieldToMaturity: ytm,
    yieldToOffer: yieldToOfferRaw === null ? null : yieldToOfferRaw * 100,
    conservativeYield,
    couponYield,
    spread,
    liquidity: liquidityLabel(liquidityScore),
    liquidityScore,
    status: 'available',
    volume: formatVolumeFromLiquidity(liquidityScore),
  };
}

function clearLegacyCache() {
  try {
    LEGACY_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}

function readCache(): Bond[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { data, t } = JSON.parse(raw) as { data: Bond[]; t: number };
    if (Date.now() - t > CACHE_MS) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

function writeCache(data: Bond[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, t: Date.now() }));
  } catch {
    /* ignore */
  }
}

export function useBonds(autoRefresh = false, interval = 60000) {
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadBonds() {
    try {
      setLoading(true);
      setError(null);
      clearLegacyCache();

      const rows = await api.getCatalog();
      const mapped = rows.map(mapCatalogBond).filter((b) => b.price > 0 && b.isin);
      writeCache(mapped);
      setBonds(mapped);
    } catch (err) {
      console.error('Error loading bonds from API:', err);
      const cached = readCache();
      if (cached && cached.length > 0) {
        setBonds(cached);
        setError('API каталога сейчас недоступен. Показаны последние успешно загруженные данные из локального кеша.');
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Ошибка загрузки каталога. Проверьте backend и прокси /api.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBonds();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => loadBonds(), interval);
    return () => clearInterval(timer);
  }, [autoRefresh, interval]);

  return { bonds, loading, error, refresh: loadBonds };
}
