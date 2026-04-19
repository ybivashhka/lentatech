import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import styles from './ActionCards.module.css';

export function ActionCards() {
  const navigate = useNavigate();
  const setCatalogFilter = useStore((state) => state.setCatalogFilter);

  const actions = [
    {
      id: 'reduce-risk',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      ),
      title: 'Снизить риск',
      description: 'Заменить низкорейтинговые бумаги на более надежные',
      onClick: () => {
        setCatalogFilter('quality');
        navigate('/catalog');
      },
    },
    {
      id: 'increase-liquidity',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
        </svg>
      ),
      title: 'Повысить ликвидность',
      description: 'Добавить более ликвидные облигации в портфель',
      onClick: () => {
        setCatalogFilter('liquid');
        navigate('/catalog');
      },
    },
    {
      id: 'improve-yield',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      ),
      title: 'Улучшить доходность',
      description: 'Найти возможности для повышения net доходности',
      onClick: () => {
        setCatalogFilter('yield');
        navigate('/catalog');
      },
    },
  ];

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>Что можно сделать</h2>
        <p className={styles.subtitle}>Рекомендуемые действия</p>
      </div>

      <div className={styles.grid}>
        {actions.map((action) => (
          <button
            key={action.id}
            className={styles.card}
            onClick={action.onClick}
          >
            <div className={styles.icon}>{action.icon}</div>
            <h3 className={styles.cardTitle}>{action.title}</h3>
            <p className={styles.cardDescription}>{action.description}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
