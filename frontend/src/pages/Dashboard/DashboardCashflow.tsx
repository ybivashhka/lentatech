import { Card, CardHeader } from '@/components/ui/Card';
import styles from './DashboardCashflow.module.css';

export function DashboardCashflow() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Денежный поток</h1>
        <p>Календарь купонов и погашений</p>
      </div>

      <Card>
        <CardHeader title="График выплат" subtitle="Купоны по месяцам" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будет календарь выплат с графиком
        </p>
      </Card>
    </div>
  );
}
