import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import type { BuildPortfolioResult } from '@/types';

interface BuilderFormData {
  investment_amount: number;
  investment_horizon_years: number;
  target_yield: number;
  min_rating: string;
  max_issuer_share: number;
  tax_rate: number;
}

type BuildResultState =
  | null
  | { ok: false; message: string }
  | { ok: true; data: BuildPortfolioResult };

export function PortfolioBuilder() {
  const { user } = useAuth();
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<BuilderFormData>({
    investment_amount: 200000,
    investment_horizon_years: 3,
    target_yield: 8,
    min_rating: 'NR',
    max_issuer_share: 35,
    tax_rate: 13,
  });

  const [isBuilding, setIsBuilding] = useState(false);
  const [result, setResult] = useState<BuildResultState>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBuilding(true);
    setSaveMsg(null);

    try {
      const data = await api.buildPortfolio({
        investment_amount: formData.investment_amount,
        investment_horizon_years: formData.investment_horizon_years,
        target_yield: formData.target_yield / 100,
        min_rating: formData.min_rating,
        max_issuer_share: formData.max_issuer_share / 100,
        tax_rate: formData.tax_rate / 100,
        commission_rate: 0.0005,
        as_of: new Date().toISOString().slice(0, 10),
      });
      setResult({ ok: true, data });
    } catch (error) {
      console.error('Ошибка при подборе портфеля:', error);
      setResult({
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Не удалось собрать портфель. Проверьте backend и параметры.',
      });
    } finally {
      setIsBuilding(false);
    }
  };

  const handleChange = (field: keyof BuilderFormData, value: number | string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  async function handleSaveToServer() {
    if (!result?.ok || !user) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await api.savePortfolio(String(user.id), {
        name: `Портфель ${new Date().toLocaleDateString('ru-RU')}`,
        positions: result.data.positions.map((p) => ({
          isin: p.isin,
          quantity: p.quantity,
        })),
      });
      setSaveMsg('Портфель сохранён. Откройте «Аналитика», чтобы увидеть сводку.');
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : 'Не удалось сохранить портфель');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: 'flex', gap: '20px', padding: '20px' }}>
      {/* Sidebar с формой */}
      <aside style={{ width: '320px', flexShrink: 0 }}>
        <div style={{ 
          background: '#ffffff', 
          borderRadius: '12px', 
          border: '1px solid #e2e8f0',
          padding: '20px',
          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)'
        }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ color: '#1a2332', fontSize: '16px', fontWeight: 600, margin: '0 0 4px 0' }}>
              Параметры подбора
            </h3>
            <p style={{ color: '#718096', fontSize: '12px', margin: 0 }}>
              Настройте критерии по доступному каталогу MOEX
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Сумма инвестирования */}
            <div>
              <label style={{ display: 'block', color: '#4a5568', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                Сумма инвестирования
              </label>
              <input
                type="number"
                min="1000"
                step="1000"
                value={formData.investment_amount}
                onChange={(e) => handleChange('investment_amount', Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e0',
                  fontSize: '13px',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <div style={{ color: '#718096', fontSize: '11px', marginTop: '4px' }}>
                {(formData.investment_amount).toLocaleString('ru-RU')} ₽
              </div>
            </div>

            {/* Горизонт инвестирования */}
            <div>
              <label style={{ display: 'block', color: '#4a5568', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                Горизонт инвестирования
              </label>
              <select
                value={formData.investment_horizon_years}
                onChange={(e) => handleChange('investment_horizon_years', Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e0',
                  fontSize: '13px',
                }}
              >
                <option value={1}>1 год</option>
                <option value={2}>2 года</option>
                <option value={3}>3 года</option>
                <option value={5}>5 лет</option>
                <option value={10}>10 лет</option>
              </select>
            </div>

            {/* Целевая доходность */}
            <div>
              <label style={{ display: 'block', color: '#4a5568', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                Минимальная доходность (net)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="0.5"
                  value={formData.target_yield}
                  onChange={(e) => handleChange('target_yield', Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600, minWidth: '40px' }}>
                  {formData.target_yield.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Минимальный рейтинг */}
            <div>
              <label style={{ display: 'block', color: '#4a5568', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                Минимальный рейтинг
              </label>
              <select
                value={formData.min_rating}
                onChange={(e) => handleChange('min_rating', e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e0',
                  fontSize: '13px',
                }}
              >
                <option value="NR">NR / все доступные</option>
                <option value="AAA">AAA</option>
                <option value="AA">AA</option>
                <option value="A">A</option>
                <option value="BBB">BBB</option>
                <option value="BB">BB</option>
                <option value="B">B</option>
                <option value="CCC">CCC</option>
              </select>
              <div style={{ color: '#718096', fontSize: '11px', marginTop: '4px', lineHeight: 1.4 }}>
                MOEX не отдаёт кредитные рейтинги, поэтому большинство бумаг сейчас NR.
              </div>
            </div>

            {/* Лимит на эмитента */}
            <div>
              <label style={{ display: 'block', color: '#4a5568', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                Макс. доля эмитента
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="range"
                  min="10"
                  max="50"
                  step="5"
                  value={formData.max_issuer_share}
                  onChange={(e) => handleChange('max_issuer_share', Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <span style={{ color: '#1a2332', fontSize: '13px', fontWeight: 600, minWidth: '40px' }}>
                  {formData.max_issuer_share}%
                </span>
              </div>
            </div>

            {/* Налоговая ставка */}
            <div>
              <label style={{ display: 'block', color: '#4a5568', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>
                Налоговая ставка
              </label>
              <select
                value={formData.tax_rate}
                onChange={(e) => handleChange('tax_rate', Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e0',
                  fontSize: '13px',
                }}
              >
                <option value={0}>0% (Нет налога)</option>
                <option value={13}>13% (Резидент РФ)</option>
                <option value={20}>20% (Повышенная)</option>
              </select>
            </div>

            {/* Кнопка подбора */}
            <button
              type="submit"
              disabled={isBuilding}
              style={{
                padding: '12px 16px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#ffffff',
                background: isBuilding ? '#cbd5e0' : '#5b7fc7',
                border: 'none',
                cursor: isBuilding ? 'not-allowed' : 'pointer',
                marginTop: '8px',
              }}
            >
              {isBuilding ? 'Подбор...' : 'Собрать портфель'}
            </button>
            <div style={{ color: '#718096', fontSize: '11px', lineHeight: 1.45 }}>
              В расчёт не попадают нерыночные бумаги с микрономиналом, низкой ликвидностью
              или аномальной доходностью.
            </div>
          </form>
        </div>
      </aside>

      {/* Результаты */}
      <main style={{ flex: 1 }}>
        {!result ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#718096' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 16px' }}>
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
            <p style={{ fontSize: '14px' }}>Настройте параметры и нажмите "Собрать портфель"</p>
          </div>
        ) : result && !result.ok ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#e53e3e' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 16px' }}>
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <p style={{ fontSize: '14px', fontWeight: 600, maxWidth: '620px', margin: '0 auto' }}>{result.message}</p>
          </div>
        ) : result?.ok ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Метрики портфеля */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              {[
                { label: 'Стоимость', value: `${result.data.total_market_value.toLocaleString('ru-RU')} ₽`, color: '#1a2332' },
                { label: 'Net YTM', value: `${(result.data.forecast_net_yield * 100).toFixed(2)}%`, color: '#48bb78' },
                { label: 'Инструментов', value: result.data.positions.length.toString(), color: '#1a2332' },
              ].map(m => (
                <div key={m.label} style={{ background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '14px 16px', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)' }}>
                  <div style={{ color: '#718096', fontSize: '11px', marginBottom: '6px' }}>{m.label}</div>
                  <div style={{ color: m.color, fontSize: '18px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>{m.value}</div>
                </div>
              ))}
            </div>

            {/* Таблица позиций */}
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', background: '#f1f3f7' }}>
                <h3 style={{ color: '#1a2332', fontSize: '15px', fontWeight: 600, margin: 0 }}>
                  Состав портфеля
                </h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f1f3f7' }}>
                      {['Инструмент', 'Сектор', 'Рейтинг', 'YTM', 'Доля', 'Кол-во', 'Стоимость'].map(h => (
                        <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: '#718096', fontSize: '12px', fontWeight: 600, borderBottom: '1px solid #e2e8f0' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.positions.map((p, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f3f7', background: i % 2 === 0 ? '#fafbfc' : '#ffffff' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ color: '#1a2332', fontSize: '13px', fontWeight: 500 }}>{p.name}</div>
                          <div style={{ color: '#718096', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace' }}>{p.isin}</div>
                        </td>
                        <td style={{ padding: '12px 16px', color: '#718096', fontSize: '13px' }}>{p.sector}</td>
                        <td style={{ padding: '12px 16px', color: '#1a2332', fontSize: '13px', fontWeight: 500 }}>{p.rating}</td>
                        <td style={{ padding: '12px 16px', color: '#48bb78', fontSize: '13px', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                          {(p.ytm * 100).toFixed(2)}%
                        </td>
                        <td style={{ padding: '12px 16px', color: '#1a2332', fontSize: '13px', fontWeight: 500, fontFamily: 'JetBrains Mono, monospace' }}>
                          {(p.weight * 100).toFixed(1)}%
                        </td>
                        <td style={{ padding: '12px 16px', color: '#1a2332', fontSize: '13px', fontFamily: 'JetBrains Mono, monospace' }}>
                          {p.quantity}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#1a2332', fontSize: '13px', fontFamily: 'JetBrains Mono, monospace' }}>
                          {p.market_value.toLocaleString('ru-RU')} ₽
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Кнопка добавления в портфель */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                onClick={handleSaveToServer}
                disabled={saving || !user}
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#ffffff',
                  background: saving || !user ? '#cbd5e0' : '#5b7fc7',
                  border: 'none',
                  cursor: saving || !user ? 'not-allowed' : 'pointer',
                }}
              >
                {saving ? 'Сохранение…' : 'Сохранить портфель на сервер'}
              </button>
              {!user && (
                <p style={{ margin: 0, fontSize: '12px', color: '#e53e3e' }}>
                  Войдите в аккаунт, чтобы сохранить портфель и видеть аналитику.
                </p>
              )}
              {saveMsg && (
                <p style={{ margin: 0, fontSize: '12px', color: '#2d7a4f' }}>{saveMsg}</p>
              )}
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
