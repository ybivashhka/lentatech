#!/bin/bash

# Быстрое обновление без полной пересборки
# Использование: bash quick-update.sh

set -e

echo "=== Быстрое обновление ==="

# Перезапуск backend для применения изменений в Python коде
echo "Перезапуск backend..."
docker compose restart backend

# Ожидание запуска
echo "Ожидание запуска backend..."
sleep 10

# Проверка health check
echo "Проверка health check..."
for i in {1..10}; do
    HEALTH=$(curl -s http://localhost:8000/health || echo '{"status":"error"}')
    if echo "$HEALTH" | grep -q '"database":true'; then
        echo "✓ Backend работает!"
        break
    fi
    if [ $i -eq 10 ]; then
        echo "✗ Backend не отвечает"
        docker compose logs backend | tail -30
        exit 1
    fi
    echo "Попытка $i/10..."
    sleep 2
done

echo ""
echo "=== Обновление завершено! ==="
echo ""
echo "Проверьте регистрацию: http://87.249.44.93/register"
echo ""
