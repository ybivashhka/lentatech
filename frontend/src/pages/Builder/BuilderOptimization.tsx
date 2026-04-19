import { Card, CardHeader } from '@/components/ui/Card';
import styles from '../Dashboard/DashboardAnalysis.module.css';

export function BuilderOptimization() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Оптимизация портфеля</h1>
        <p>Улучшение доходности и снижение рисков</p>
      </div>

      <Card>
        <CardHeader title="Рекомендации" subtitle="Что можно улучшить" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будут рекомендации по замене бумаг
        </p>
      </Card>
    </div>
  );
}
