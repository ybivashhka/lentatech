import { Card, CardHeader } from '@/components/ui/Card';
import styles from './DashboardEvents.module.css';

export function DashboardEvents() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>События</h1>
        <p>Важные события по портфелю</p>
      </div>

      <Card>
        <CardHeader title="Лента событий" subtitle="Последние изменения" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будет лента событий: оферты, изменения рейтингов, отчетность
        </p>
      </Card>
    </div>
  );
}
