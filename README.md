# Lenta Bond Platform

Простая структура проекта для независимой работы команд.

## Структура

- `backend/` — Python API и бизнес-логика
- `frontend/` — React клиент

## Быстрый старт

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install ".[dev]"
PYTHONPATH=src uvicorn bond_portfolio_service.presentation.api.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Где что лежит

- API точка входа: `backend/src/bond_portfolio_service/presentation/api/main.py`
- База данных SQLite: `backend/data/bond_portfolio.sqlite3`
- React source: `frontend/src`
- Полная техническая документация backend: `backend/README_BACKEND_FULL.md`

## Docker (production)

```bash
cd /path/to/lenta-bond-platform
docker compose up -d --build
```

- Frontend: `http://<server-ip>/`
- Backend API: `http://<server-ip>:8000/health`

Остановка:

```bash
docker compose down
```
