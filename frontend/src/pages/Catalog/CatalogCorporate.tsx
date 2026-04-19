import { Card, CardHeader } from '@/components/ui/Card';
import styles from './CatalogCorporate.module.css';

export function CatalogCorporate() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Корпоративные облигации</h1>
        <p>Облигации компаний</p>
      </div>

      <Card>
        <CardHeader title="Список корпоративных облигаций" subtitle="Отсортировано по доходности" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будет таблица корпоративных облигаций
        </p>
      </Card>
    </div>
  );
}
