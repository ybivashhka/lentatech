import { Card, CardHeader } from '@/components/ui/Card';
import styles from './CatalogOFZ.module.css';

export function CatalogOFZ() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>ОФЗ</h1>
        <p>Облигации федерального займа</p>
      </div>

      <Card>
        <CardHeader title="Список ОФЗ" subtitle="Государственные облигации" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будет таблица ОФЗ с фильтрами
        </p>
      </Card>
    </div>
  );
}
