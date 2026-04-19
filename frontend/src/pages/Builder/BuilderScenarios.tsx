import { Card, CardHeader } from '@/components/ui/Card';
import styles from '../Dashboard/DashboardAnalysis.module.css';

export function BuilderScenarios() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Сценарии портфеля</h1>
        <p>Консервативный, сбалансированный, доходный</p>
      </div>

      <Card>
        <CardHeader title="Выбор сценария" subtitle="3 готовых варианта" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будут 3 карточки сценариев с метриками
        </p>
      </Card>
    </div>
  );
}
