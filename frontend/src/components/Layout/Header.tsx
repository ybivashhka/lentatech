import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '../ui/Button';
import styles from './Header.module.css';

export function Header() {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const navigation = {
    dashboard: {
      label: 'Кабинет',
      items: [
        { path: '/dashboard', label: 'Обзор портфеля' },
        { path: '/dashboard/analysis', label: 'Анализ рисков' },
        { path: '/dashboard/cashflow', label: 'Денежный поток' },
        { path: '/dashboard/events', label: 'События' },
      ],
    },
    builder: {
      label: 'Подбор',
      items: [
        { path: '/builder', label: 'Подбор под цель' },
        { path: '/builder/scenarios', label: 'Сценарии' },
        { path: '/builder/optimization', label: 'Оптимизация' },
      ],
    },
    catalog: {
      label: 'Каталог',
      items: [
        { path: '/catalog', label: 'Все облигации' },
        { path: '/catalog/ofz', label: 'ОФЗ' },
        { path: '/catalog/corporate', label: 'Корпоративные' },
        { path: '/catalog/municipal', label: 'Муниципальные' },
      ],
    },
  };

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <div className={styles.logo}>
          <span></span>
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div>
          <strong>lentatech</strong>
          <span>Bond Platform</span>
        </div>
      </div>

      <nav className={styles.nav}>
        {Object.entries(navigation).map(([key, section]) => (
          <div
            key={key}
            className={styles.navItem}
            onMouseEnter={() => setActiveDropdown(key)}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <button className={styles.navButton}>
              {section.label}
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <path d="M6 8L2 4h8L6 8z" />
              </svg>
            </button>
            {activeDropdown === key && (
              <div className={styles.dropdown}>
                {section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      isActive
                        ? `${styles.dropdownItem} ${styles.active}`
                        : styles.dropdownItem
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      <div className={styles.actions}>
        <Button variant="ghost" size="sm">
          Импорт из брокера
        </Button>
        <div className={styles.status}>
          <span className={styles.statusLabel}>API</span>
          <div className={styles.statusBadge}>онлайн</div>
        </div>
      </div>
    </header>
  );
}
