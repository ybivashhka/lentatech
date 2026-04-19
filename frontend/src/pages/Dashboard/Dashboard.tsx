import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { api } from '@/api/client';
import { useAuth } from '@/hooks/useAuth';
import { formatMoney, formatPercent, formatNumber } from '@/utils/format';
import { HeroSection } from './components/HeroSection';
import { AttentionBlock } from './components/AttentionBlock';
import { ActionCards } from './components/ActionCards';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    dashboard,
    notifications,
    isLoading,
    error,
    setDashboard,
    setNotifications,
    setLoading,
    setError,
  } = useStore();

  useEffect(() => {
    if (!user) {
      setDashboard(null);
      setNotifications([]);
      setError('Пользователь не найден');
      return;
    }

    loadDashboard(String(user.id));
  }, [user?.id]);

  async function loadDashboard(userId: string) {
    try {
      setLoading(true);
      setError(null);

      const [dashboardData, notificationData] = await Promise.all([
        api.getDashboard(userId),
        api.getNotifications(userId),
      ]);

      setDashboard(dashboardData);
      setNotifications(notificationData);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to load dashboard');
      setDashboard(null);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }

  if (isLoading) {
    return <div className={styles.loading}>Загрузка...</div>;
  }

  if (error) {
    return (
      <div className={styles.state}>
        <h1>Не удалось загрузить dashboard</h1>
        <p>{error}</p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className={styles.state}>
        <h1>Dashboard недоступен</h1>
        <p>Backend не вернул данные по текущему пользователю.</p>
      </div>
    );
  }

  const hasSavedPortfolios = dashboard.portfolios_count > 0 && dashboard.portfolios.length > 0;

  if (!hasSavedPortfolios) {
    return (
      <div className={styles.dashboard}>
        <section className={styles.emptyPortfolio}>
          <div>
            <span className={styles.eyebrow}>Личный кабинет</span>
            <h1>Портфель пока пуст</h1>
            <p>
              Для пользователя <strong>{user?.username}</strong> на сервере нет сохранённых портфелей.
              Поэтому система честно показывает нули, а не подставляет демо-данные.
            </p>
          </div>

          <div className={styles.emptyGrid}>
            <div className={styles.emptyMetric}>
              <span>Сохранённых портфелей</span>
              <strong>{dashboard.portfolios_count}</strong>
            </div>
            <div className={styles.emptyMetric}>
              <span>Рыночная стоимость</span>
              <strong>{formatMoney(dashboard.total_market_value)}</strong>
            </div>
            <div className={styles.emptyMetric}>
              <span>Событий</span>
              <strong>{dashboard.upcoming_events.length}</strong>
            </div>
          </div>

          <div className={styles.emptyActions}>
            <button type="button" onClick={() => navigate('/builder')}>
              Собрать портфель
            </button>
            <button type="button" onClick={() => navigate('/catalog')}>
              Открыть каталог облигаций
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <HeroSection
        totalValue={dashboard.total_market_value}
        netYield={dashboard.weighted_net_yield_to_maturity}
        duration={dashboard.weighted_duration}
        riskFlagsCount={dashboard.risk_flags_count}
        nextEvent={dashboard.upcoming_events[0]}
      />

      <AttentionBlock notifications={notifications} />

      <section className={styles.portfolios}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Сохранённые портфели</h2>
            <p>Реальные портфели, сохранённые на backend для текущего пользователя.</p>
          </div>
          <span className={styles.sectionMeta}>{dashboard.portfolios_count} портф.</span>
        </div>

        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Название</th>
                <th>Стоимость</th>
                <th>Net YTM</th>
                <th>Дюрация</th>
                <th>Риск-флаги</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.portfolios.map((portfolio) => (
                <tr key={portfolio.portfolio_id}>
                  <td className={styles.portfolioName}>
                    <strong>{portfolio.name}</strong>
                    <span>{portfolio.portfolio_id}</span>
                  </td>
                  <td className={styles.moneyCell}>{formatMoney(portfolio.market_value)}</td>
                  <td className={styles.yieldCell}>{formatPercent(portfolio.net_yield_to_maturity)}</td>
                  <td>{formatNumber(portfolio.duration, 2)}</td>
                  <td>
                    <span className={portfolio.risk_flags_count > 0 ? styles.riskBadgeWarning : styles.riskBadge}>
                      {portfolio.risk_flags_count}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ActionCards />
    </div>
  );
}
