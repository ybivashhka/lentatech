import { Card, CardHeader } from '@/components/ui/Card';
import styles from './CatalogMunicipal.module.css';

export function CatalogMunicipal() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Муниципальные облигации</h1>
        <p>Облигации регионов и муниципалитетов</p>
      </div>

      <Card>
        <CardHeader title="Список муниципальных облигаций" subtitle="По регионам" />
        <p style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)' }}>
          Здесь будет таблица муниципальных облигаций
        </p>
      </Card>
    </div>
  );
}
