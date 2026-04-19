import { Notification } from '@/types';
import { formatDate } from '@/utils/format';
import styles from './AttentionBlock.module.css';

interface AttentionBlockProps {
  notifications: Notification[];
}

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

export function AttentionBlock({ notifications }: AttentionBlockProps) {
  if (notifications.length === 0) {
    return null;
  }

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>Что требует внимания</h2>
        <p className={styles.subtitle}>Важные события и риски</p>
      </div>

      <div className={styles.list}>
        {notifications.slice(0, 5).map((notification, index) => (
          <div
            key={index}
            className={`${styles.alert} ${styles[notification.severity]}`}
          >
            <div className={styles.alertIcon}>
              {notification.severity === 'info' ? 'i' : '!'}
            </div>

            <div className={styles.alertBody}>
              <div className={styles.alertTop}>
                <div>
                  <span className={styles.category}>
                    {notification.category
                      ? categoryLabels[notification.category] ?? notification.category
                      : severityLabels[notification.severity]}
                  </span>
                  <strong>{readableTitle(notification.title)}</strong>
                </div>
                <span className={styles.severityPill}>
                  {severityLabels[notification.severity]}
                </span>
              </div>

              <p>{notification.message}</p>

              {notification.event_date ? (
                <span className={styles.eventDate}>{formatDate(notification.event_date)}</span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
