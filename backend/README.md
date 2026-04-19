# Backend

Python/FastAPI сервис с бизнес-логикой портфеля облигаций.

## Важные папки

- `src/bond_portfolio_service/` — основной код сервиса
- `data/` — SQLite база
- `pyproject.toml` — зависимости и настройки backend

## Запуск

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install ".[dev]"
PYTHONPATH=src uvicorn bond_portfolio_service.presentation.api.main:app --reload
```

## Полная документация

См. `README_BACKEND_FULL.md`.

## Минимальные тесты

```bash
cd backend
PYTHONPATH=src python3 -m unittest discover -s tests -p 'test_*.py'
```
