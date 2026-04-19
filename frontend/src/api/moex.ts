const MOEX_BASE_URL = 'https://iss.moex.com/iss';

export interface MoexBond {
  secid: string;
  isin: string;
  shortname: string;
  prevprice: number;
  couponvalue: number;
  matdate: string;
  prevlegalcloseprice: number;
  prevadmittedquote: number;
  lotvalue: number;
  facevalue: number;
  couponperiod: number;
  nextcoupon: string;
  accruedint: number;
  yieldatprevwaprice: number;
  duration: number;
}

export interface MoexHistoryPoint {
  tradedate: string;
  close: number;
  volume: number;
  value: number;
  numtrades: number;
}

// Определить сектор по названию
function determineSector(shortname: string): string {
  const name = shortname.toLowerCase();
  if (name.includes('офз')) return 'Государственные';
  if (name.includes('сбер') || name.includes('втб') || name.includes('альфа')) return 'Финансы';
  if (name.includes('газпром') || name.includes('роснефть') || name.includes('лукойл') || name.includes('татнефть')) return 'Нефть и газ';
  if (name.includes('мтс') || name.includes('мегафон') || name.includes('ростелеком')) return 'Телеком';
  if (name.includes('ржд') || name.includes('аэрофлот')) return 'Транспорт';
  if (name.includes('русгидро') || name.includes('интер рао')) return 'Энергетика';
  return 'Прочее';
}

// Определить рейтинг (упрощенная версия)
function determineRating(shortname: string): string {
  const name = shortname.toLowerCase();
  
  // ОФЗ всегда AAA
  if (name.includes('офз')) return 'AAA';
  
  // Крупные компании
  if (name.includes('газпром') || name.includes('сбер') || name.includes('лукойл')) return 'AAA';
  if (name.includes('роснефть') || name.includes('ржд')) return 'AA';
  if (name.includes('мтс') || name.includes('втб')) return 'A';
  
  return 'BBB';
}

// Определить ликвидность
function determineLiquidity(volume: number): string {
  if (volume > 5000000000) return 'Очень высокая';
  if (volume > 1000000000) return 'Высокая';
  if (volume > 100000000) return 'Средняя';
  return 'Низкая';
}

// Получить список облигаций
export async function fetchBonds(): Promise<any[]> {
  try {
    const url = `${MOEX_BASE_URL}/engines/stock/markets/bonds/boards/TQCB/securities.json?iss.meta=off&iss.only=securities,marketdata`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    // Парсим securities
    const securitiesColumns = data.securities.columns;
    const securitiesRows = data.securities.data;
    
    // Парсим marketdata
    const marketdataColumns = data.marketdata.columns;
    const marketdataRows = data.marketdata.data;
    
    // Объединяем данные
    const bonds = securitiesRows.map((row: any[], index: number) => {
      const bond: any = {};
      
      // Данные из securities
      securitiesColumns.forEach((col: string, i: number) => {
        bond[col.toLowerCase()] = row[i];
      });
      
      // Данные из marketdata
      if (marketdataRows[index]) {
        marketdataColumns.forEach((col: string, i: number) => {
          bond[`market_${col.toLowerCase()}`] = marketdataRows[index][i];
        });
      }
      
      return bond;
    });
    
    // Фильтруем только активные облигации с ценой
    return bonds.filter((b: any) => 
      b.prevprice && 
      b.prevprice > 0 && 
      b.matdate &&
      b.shortname
    );
  } catch (error) {
    console.error('Error fetching bonds from MOEX:', error);
    throw error;
  }
}

// Преобразовать данные MOEX в формат приложения
export function transformMoexBond(moexBond: any): any {
  const sector = determineSector(moexBond.shortname);
  const rating = determineRating(moexBond.shortname);
  
  // Рассчитываем YTM (упрощенно)
  const ytm = moexBond.yieldatprevwaprice || moexBond.couponvalue || 0;
  
  // Источник текущего списка не содержит надежное дневное изменение.
  const change1d = 0;
  
  return {
    id: moexBond.secid,
    isin: moexBond.isin || moexBond.secid,
    name: moexBond.shortname,
    sector: sector,
    nominal: moexBond.facevalue || 1000,
    price: moexBond.prevprice || moexBond.prevlegalcloseprice || 0,
    coupon: moexBond.couponvalue || 0,
    maturityDate: moexBond.matdate ? formatDate(moexBond.matdate) : '—',
    couponDate: moexBond.nextcoupon ? formatDate(moexBond.nextcoupon) : '—',
    rating: rating,
    duration: moexBond.duration || 0,
    ytm: ytm,
    spread: sector === 'Государственные' ? 0 : Math.round((ytm - 13) * 10), // Спред к ОФЗ
    liquidity: determineLiquidity(moexBond.lotvalue || 0),
    status: 'available' as const,
    change1d: change1d,
    volume: formatVolume(moexBond.lotvalue || 0),
  };
}

// Форматировать дату из YYYY-MM-DD в DD.MM.YYYY
function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [year, month, day] = dateStr.split('-');
  return `${day}.${month}.${year}`;
}

// Форматировать объем
function formatVolume(value: number): string {
  if (value >= 1000000000) {
    return `${(value / 1000000000).toFixed(1)} млрд`;
  }
  if (value >= 1000000) {
    return `${Math.round(value / 1000000)} млн`;
  }
  return `${Math.round(value / 1000)} тыс`;
}

// Получить историю торгов
export async function fetchBondHistory(
  secid: string,
  from?: string,
  till?: string
): Promise<MoexHistoryPoint[]> {
  try {
    // По умолчанию последние 6 месяцев
    const tillDate = till || new Date().toISOString().split('T')[0];
    const fromDate = from || new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const url = `${MOEX_BASE_URL}/history/engines/stock/markets/bonds/securities/${secid}.json?from=${fromDate}&till=${tillDate}&iss.meta=off&iss.only=history`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    const columns = data.history.columns;
    const rows = data.history.data;
    
    const history = rows.map((row: any[]) => {
      const point: any = {};
      columns.forEach((col: string, i: number) => {
        point[col.toLowerCase()] = row[i];
      });
      return point as MoexHistoryPoint;
    });
    
    // Фильтруем только записи с ценой
    return history.filter((h: MoexHistoryPoint) => h.close && h.close > 0);
  } catch (error) {
    console.error('Error fetching bond history from MOEX:', error);
    return [];
  }
}

// Получить детали облигации
export async function fetchBondDetails(secid: string): Promise<any> {
  try {
    const url = `${MOEX_BASE_URL}/securities/${secid}.json?iss.meta=off`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching bond details from MOEX:', error);
    throw error;
  }
}

// Кэширование
const CACHE_KEY = 'moex_bonds_cache';
const CACHE_DURATION = 5 * 60 * 1000; // 5 минут

export function getCachedBonds(): any[] | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_DURATION) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    
    return data;
  } catch {
    return null;
  }
}

export function setCachedBonds(bonds: any[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      data: bonds,
      timestamp: Date.now(),
    }));
  } catch (error) {
    console.error('Error caching bonds:', error);
  }
}
