/**
 * Account page component - User profile and settings
 */

import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { changePassword } from '../api/auth';
import styles from './AccountPage.module.css';

export function AccountPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'sessions'>('profile');
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Пароли не совпадают');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError('Пароль должен содержать минимум 8 символов');
      return;
    }

    setLoading(true);

    try {
      await changePassword({
        old_password: passwordData.oldPassword,
        new_password: passwordData.newPassword,
      });
      setPasswordSuccess('Пароль успешно изменен');
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordChange(false);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Ошибка смены пароля');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  if (!user) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Настройки аккаунта</h1>
          <p className={styles.subtitle}>Управление профилем и безопасностью</p>
        </div>
      </div>

      <div className={styles.content}>
        {/* Sidebar */}
        <div className={styles.sidebar}>
          <button
            onClick={() => setActiveTab('profile')}
            className={`${styles.tabButton} ${activeTab === 'profile' ? styles.tabButtonActive : ''}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            Профиль
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`${styles.tabButton} ${activeTab === 'security' ? styles.tabButtonActive : ''}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Безопасность
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className={`${styles.tabButton} ${activeTab === 'sessions' ? styles.tabButtonActive : ''}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
            Сессии
          </button>

          <div className={styles.divider} />

          <button onClick={handleLogout} className={styles.logoutButton}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Выйти
          </button>
        </div>

        {/* Main content */}
        <div className={styles.main}>
          {activeTab === 'profile' && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Информация о профиле</h2>

              <div className={styles.profileCard}>
                <div className={styles.avatar}>
                  {user.username.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className={styles.profileName}>{user.full_name || user.username}</div>
                  <div className={styles.profileEmail}>{user.email}</div>
                </div>
              </div>

              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>Имя пользователя</div>
                  <div className={styles.infoValue}>{user.username}</div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>Email</div>
                  <div className={styles.infoValue}>
                    {user.email}
                    {user.email_verified ? (
                      <span className={styles.badge}>Подтвержден</span>
                    ) : (
                      <span className={styles.badgeWarning}>Не подтвержден</span>
                    )}
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>Полное имя</div>
                  <div className={styles.infoValue}>{user.full_name || 'Не указано'}</div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>Дата регистрации</div>
                  <div className={styles.infoValue}>
                    {new Date(user.created_at).toLocaleDateString('ru-RU', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>Последний вход</div>
                  <div className={styles.infoValue}>
                    {user.last_login
                      ? new Date(user.last_login).toLocaleString('ru-RU')
                      : 'Никогда'}
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoLabel}>Статус</div>
                  <div className={styles.infoValue}>
                    {user.is_active ? (
                      <span className={styles.badge}>Активен</span>
                    ) : (
                      <span className={styles.badgeWarning}>Неактивен</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Безопасность</h2>

              {passwordSuccess && (
                <div className={styles.successMessage}>{passwordSuccess}</div>
              )}

              {!showPasswordChange ? (
                <div className={styles.securityCard}>
                  <div>
                    <div className={styles.securityTitle}>Пароль</div>
                    <div className={styles.securityDescription}>
                      Последнее изменение: недавно
                    </div>
                  </div>
                  <button
                    onClick={() => setShowPasswordChange(true)}
                    className={styles.button}
                  >
                    Изменить пароль
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePasswordChange} className={styles.form}>
                  {passwordError && (
                    <div className={styles.errorMessage}>{passwordError}</div>
                  )}

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Текущий пароль</label>
                    <input
                      type="password"
                      value={passwordData.oldPassword}
                      onChange={(e) =>
                        setPasswordData({ ...passwordData, oldPassword: e.target.value })
                      }
                      className={styles.input}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Новый пароль</label>
                    <input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) =>
                        setPasswordData({ ...passwordData, newPassword: e.target.value })
                      }
                      className={styles.input}
                      required
                      minLength={8}
                    />
                    <p className={styles.helpText}>
                      Минимум 8 символов, заглавная буква, строчная буква и цифра
                    </p>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label}>Подтвердите новый пароль</label>
                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) =>
                        setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                      }
                      className={styles.input}
                      required
                    />
                  </div>

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordChange(false);
                        setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
                        setPasswordError('');
                      }}
                      className={styles.buttonSecondary}
                    >
                      Отмена
                    </button>
                    <button type="submit" className={styles.button} disabled={loading}>
                      {loading ? 'Сохранение...' : 'Сохранить'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'sessions' && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Активные сессии</h2>
              <div className={styles.sessionCard}>
                <div className={styles.sessionIcon}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                    <line x1="8" y1="21" x2="16" y2="21"/>
                    <line x1="12" y1="17" x2="12" y2="21"/>
                  </svg>
                </div>
                <div className={styles.sessionInfo}>
                  <div className={styles.sessionTitle}>Текущая сессия</div>
                  <div className={styles.sessionDescription}>
                    {navigator.userAgent.includes('Windows') ? 'Windows' : 'Unknown OS'} •{' '}
                    {navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Unknown Browser'}
                  </div>
                </div>
                <span className={styles.badge}>Активна</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
