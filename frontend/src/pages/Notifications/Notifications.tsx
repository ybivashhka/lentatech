import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/client';
import type { Notification } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import { formatDate } from '@/utils/format';
import styles from './Notifications.module.css';

const severityLabels: Record<Notification['severity'], string> = {
  high: 'Критично',
  medium: 'Внимание',
  low: 'Низкий риск',
  info: 'Событие',
};

const categoryLabels: Record<string, string> = {
  risk: 'Риск',
  coupon: 'Купон',
  offer: 'Оферта',
  maturity: 'Погашение',
  cash_flow: 'Денежный поток',
  goal: 'Цель',
};

const titleLabels: Record<string, string> = {
  high_concentration: 'Высокая концентрация',
  low_rating: 'Низкий рейтинг',
  low_liquidity: 'Низкая ликвидность',
  near_offer: 'Близкая оферта',
  rate_sensitivity: 'Чувствительность к ставке',
};

function readableTitle(title: string) {
  return titleLabels[title] ?? title.replace(/_/g, ' ');
}

function notificationDate(notification: Notification) {
  return notification.event_date ? formatDate(notification.event_date) : 'Без даты';
}

export function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    return notifications.reduce(
      (acc, item) => {
        acc.total += 1;
        acc[item.severity] += 1;
        return acc;
      },
      { total: 0, high: 0, medium: 0, low: 0, info: 0 }
    );
  }, [notifications]);

  async function loadNotifications() {
    if (!user) {
      setNotifications([]);
      setError('Пользователь не найден');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getNotifications(String(user.id));
      setNotifications(result);
    } catch (err) {
      setNotifications([]);
      setError(err instanceof Error ? err.message : 'Не удалось загрузить уведомления');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications();
  }, [user?.id]);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>Notification center</span>
          <h1>Уведомления</h1>
          <p>
            Реальные события и риск-флаги по сохранённым портфелям. Карточки ведут
            обратно в портфель, где видны метрики и детали.
          </p>
        </div>

        <div className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <span>Всего</span>
            <strong>{counts.total}</strong>
          </div>
          <div className={`${styles.summaryCard} ${styles.highCard}`}>
            <span>Критично</span>
            <strong>{counts.high}</strong>
          </div>
          <div className={`${styles.summaryCard} ${styles.mediumCard}`}>
            <span>Внимание</span>
            <strong>{counts.medium}</strong>
          </div>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h2>Лента уведомлений</h2>
            <p>Данные загружаются из backend, без локальных заглушек.</p>
          </div>
          <button type="button" onClick={() => void loadNotifications()} disabled={isLoading}>
            {isLoading ? 'Обновляю...' : 'Обновить'}
          </button>
        </div>

        {error ? (
          <div className={styles.error}>{error}</div>
        ) : isLoading ? (
          <div className={styles.state}>Загрузка уведомлений...</div>
        ) : notifications.length === 0 ? (
          <div className={styles.empty}>
            <strong>Уведомлений нет</strong>
            <p>Backend не вернул событий для текущего пользователя.</p>
          </div>
        ) : (
          <div className={styles.list}>
            {notifications.map((notification, index) => (
              <button
                key={`${notification.title}-${notification.message}-${index}`}
                type="button"
                className={`${styles.item} ${styles[notification.severity]}`}
                onClick={() => navigate('/dashboard')}
              >
                <div className={styles.icon}>
                  {notification.severity === 'info' ? 'i' : '!'}
                </div>

                <div className={styles.content}>
                  <div className={styles.itemTop}>
                    <div>
                      <span className={styles.category}>
                        {notification.category
                          ? categoryLabels[notification.category] ?? notification.category
                          : severityLabels[notification.severity]}
                      </span>
                      <strong>{readableTitle(notification.title)}</strong>
                    </div>
                    <span className={styles.date}>{notificationDate(notification)}</span>
                  </div>

                  <p>{notification.message}</p>

                  <div className={styles.meta}>
                    <span>{severityLabels[notification.severity]}</span>
                    {notification.portfolio_id ? <span>{notification.portfolio_id}</span> : null}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
