#!/bin/bash

# Скрипт для полного обновления Dashboard и Auth на сервере
# Использование: bash update-all.sh

set -e

echo "=== Полное обновление Dashboard и Auth ==="

# Остановка контейнеров
echo "Остановка контейнеров..."
docker compose down

# Пересборка frontend с новыми стилями
echo "Пересборка frontend..."
docker compose build --no-cache frontend

# Пересборка backend (для обновления auth схем)
echo "Пересборка backend..."
docker compose build --no-cache backend

# Запуск контейнеров
echo "Запуск контейнеров..."
docker compose up -d

# Ожидание запуска
echo "Ожидание запуска сервисов..."
sleep 20

# Проверка статуса
echo "Проверка статуса..."
docker compose ps

# Проверка health check
echo "Проверка health check..."
for i in {1..15}; do
    HEALTH=$(curl -s http://localhost:8000/health || echo '{"status":"error"}')
    if echo "$HEALTH" | grep -q '"database":true'; then
        echo "✓ Backend работает и БД подключена!"
        break
    fi
    if [ $i -eq 15 ]; then
        echo "✗ Backend не отвечает или БД не подключена"
        docker compose logs backend | tail -50
        exit 1
    fi
    echo "Попытка $i/15..."
    sleep 2
done

echo ""
echo "=== Обновление завершено! ==="
echo ""
echo "Проверьте:"
echo "  - Dashboard: http://87.249.44.93/account"
echo "  - Регистрация: http://87.249.44.93/register"
echo "  - Вход: http://87.249.44.93/login"
echo ""
echo "Или через домен (если DNS настроен):"
echo "  - https://eqwip.ru/account"
echo ""
