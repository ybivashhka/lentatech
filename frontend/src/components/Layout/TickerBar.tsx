import { useState } from 'react';
import styles from './TickerBar.module.css';

interface TickerItem {
  symbol: string;
  value: string;
  change: number | null;
  type: 'label' | 'currency' | 'index' | 'bond' | 'stock';
}

const initialData: TickerItem[] = [
  { symbol: 'LIVE', value: '', change: null, type: 'label' },
  { symbol: 'USD/RUB', value: '92.45', change: 0.0012, type: 'currency' },
  { symbol: 'EUR/RUB', value: '98.75', change: -0.0028, type: 'currency' },
  { symbol: 'RGBI', value: '47.00', change: 0.0000, type: 'index' },
  { symbol: 'MOEX', value: '2,847.32', change: null, type: 'index' },
  { symbol: 'OFZ 26233', value: '102.45', change: 0.0015, type: 'bond' },
  { symbol: 'GAZP', value: '174.20', change: -0.0124, type: 'stock' },
  { symbol: 'SBER', value: '285.60', change: 0.0085, type: 'stock' },
];

export function TickerBar() {
  const [data] = useState(initialData);

  return (
    <div className={styles.ticker}>
      <div className={styles.content}>
        {data.map((item, index) => (
          <div
            key={`${item.symbol}-${index}`}
            className={`${styles.item} ${
              item.change && item.change > 0
                ? styles.positive
                : item.change && item.change < 0
                ? styles.negative
                : ''
            }`}
          >
            {item.symbol}
            {item.value && ` ${item.value}`}
            {item.change !== null && item.change !== 0 && (
              <span className={styles.change}>
                {' '}
                {item.change > 0 ? '+' : ''}
                {(item.change * 100).toFixed(2)}%
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
