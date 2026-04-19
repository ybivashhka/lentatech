import { DashboardPortfolioEvent } from '@/types';
import { formatMoney, formatPercent, formatNumber, formatDate } from '@/utils/format';
import styles from './HeroSection.module.css';

interface HeroSectionProps {
  totalValue: number;
  netYield: number;
  duration: number;
  riskFlagsCount: number;
  nextEvent?: DashboardPortfolioEvent;
}

export function HeroSection({
  totalValue,
  netYield,
  duration,
  riskFlagsCount,
  nextEvent,
}: HeroSectionProps) {
  const healthLabel = riskFlagsCount > 0 ? 'Требует контроля' : 'Стабильно';

  return (
    <section className={styles.hero}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Portfolio desk</span>
          <h1 className={styles.title}>Портфель</h1>
          <p className={styles.subtitle}>Текущее состояние и ключевые метрики</p>
        </div>
        <div className={styles.status}>
          <span className={riskFlagsCount > 0 ? styles.statusWarning : styles.statusOk} />
          {healthLabel}
        </div>
      </div>

      <div className={styles.metrics}>
        <div className={`${styles.metric} ${styles.metricWide}`}>
          <span className={styles.label}>Стоимость портфеля</span>
          <strong className={styles.value}>{formatMoney(totalValue)}</strong>
          <span className={styles.note}>Рыночная оценка</span>
        </div>

        <div className={styles.metric}>
          <span className={styles.label}>Net доходность</span>
          <strong className={styles.value}>{formatPercent(netYield)}</strong>
          <span className={styles.note}>После налогов и комиссий</span>
        </div>

        <div className={styles.metric}>
          <span className={styles.label}>Duration</span>
          <strong className={styles.value}>{formatNumber(duration, 2)}</strong>
          <span className={styles.note}>Процентный риск</span>
        </div>

        <div className={styles.metric}>
          <span className={styles.label}>Риск-флаги</span>
          <strong className={styles.value}>{riskFlagsCount}</strong>
          <span className={styles.note}>Точки внимания</span>
        </div>

        <div className={`${styles.metric} ${styles.metricWide}`}>
          <span className={styles.label}>Ближайшая выплата</span>
          <strong className={styles.value}>
            {nextEvent ? formatDate(nextEvent.date) : '—'}
          </strong>
          <span className={styles.note}>
            {nextEvent ? nextEvent.message : 'Нет событий'}
          </span>
        </div>
      </div>
    </section>
  );
}
