import { FormEvent, useMemo, useState } from 'react';
import { api } from '@/api/client';
import type { AssistantResponse } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import styles from './Assistant.module.css';

const quickQuestions = [
  'Где главный риск моего портфеля?',
  'Что сделать, чтобы повысить доходность?',
  'Есть ли проблемы с выплатами?',
  'Какой следующий шаг по портфелю?',
];

function renderValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '—';
  }

  if (Array.isArray(value)) {
    return value.join(', ');
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}

export function Assistant() {
  const { user } = useAuth();
  const [question, setQuestion] = useState(quickQuestions[0]);
  const [response, setResponse] = useState<AssistantResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const facts = useMemo(() => {
    if (!response) {
      return [];
    }

    if (response.facts && response.facts.length > 0) {
      return response.facts.flatMap((fact, index) =>
        Object.entries(fact).map(([key, value]) => ({
          key: `${index}-${key}`,
          label: key,
          value: renderValue(value),
        }))
      );
    }

    if (response.facts_used) {
      return Object.entries(response.facts_used).map(([key, value]) => ({
        key,
        label: key,
        value: renderValue(value),
      }));
    }

    return [];
  }, [response]);

  async function submit(nextQuestion = question) {
    const trimmedQuestion = nextQuestion.trim();

    if (!trimmedQuestion || !user) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      setQuestion(trimmedQuestion);
      const result = await api.askAssistant(String(user.id), trimmedQuestion);
      setResponse(result);
    } catch (err) {
      setResponse(null);
      setError(err instanceof Error ? err.message : 'Не удалось получить ответ ассистента');
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>AI portfolio desk</span>
          <h1>ИИ ассистент</h1>
          <p>
            Ассистент отвечает по реальным данным backend: сохранённые портфели,
            риск-флаги, доходность и события. Если данных нет, он честно скажет об этом.
          </p>
        </div>
        <div className={styles.statusCard}>
          <span>Источник</span>
          <strong>Backend analysis</strong>
          <p>Без демо-ответов и подмены расчётов.</p>
        </div>
      </section>

      <section className={styles.workspace}>
        <div className={styles.promptCard}>
          <div className={styles.cardHeader}>
            <h2>Задать вопрос</h2>
            <p>Вопрос уйдёт в существующий endpoint `/ai-assistant/ask`.</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Например: где главный риск портфеля?"
              maxLength={500}
            />
            <div className={styles.formFooter}>
              <span>{question.length}/500</span>
              <button type="submit" disabled={isLoading || !question.trim()}>
                {isLoading ? 'Думаю...' : 'Спросить ассистента'}
              </button>
            </div>
          </form>

          <div className={styles.quickGrid}>
            {quickQuestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void submit(item)}
                disabled={isLoading}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.answerCard}>
          <div className={styles.cardHeader}>
            <h2>Ответ</h2>
            <p>Здесь отображается прямой ответ backend.</p>
          </div>

          {error ? (
            <div className={styles.error}>{error}</div>
          ) : response ? (
            <div className={styles.answer}>
              <p>{response.answer}</p>

              {response.context_type ? (
                <span className={styles.context}>{response.context_type}</span>
              ) : null}

              {facts.length > 0 ? (
                <div className={styles.facts}>
                  <h3>Факты, использованные в ответе</h3>
                  <div className={styles.factGrid}>
                    {facts.slice(0, 12).map((fact) => (
                      <div key={fact.key} className={styles.fact}>
                        <span>{fact.label}</span>
                        <strong>{fact.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className={styles.empty}>
              <strong>Ответ появится после запроса</strong>
              <p>Можно выбрать быстрый вопрос или написать свой.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
