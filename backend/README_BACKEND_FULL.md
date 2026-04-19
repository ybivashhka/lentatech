# Bond Portfolio Service

MVP веб-сервиса для подбора, анализа и сопровождения облигационного портфеля.

Проект заложен как модульный монолит с Clean Architecture / DDD-lite / Ports & Adapters:

- `market_data` - каталог облигаций и адаптеры рыночных данных.
- `screening` - фильтрация бумаг под параметры пользователя.
- `portfolio` - автосборка портфеля, доходность, риск, cash flow.
- `rebalancing` - рекомендации по доведению текущего портфеля до целевых параметров.
- `stress_test` - сценарии ставок, ликвидности и рейтинга.
- `ai_assistant` - объяснения поверх рассчитанной аналитики.
- `notifications` - события купонов, оферт, погашений и отклонений.
- `broker_integrations` - слой адаптеров брокеров.
- `users` - пользовательские настройки и инвестиционные цели.

Каждый продуктовый модуль имеет слойную структуру `domain / application / infrastructure /
presentation`. На текущем этапе часть слоев в некоторых модулях является каркасом под
следующие сценарии, но HTTP-роуты уже вынесены из центрального `main.py` в `presentation`
своих модулей. `main.py` работает как composition root: собирает зависимости, подключает
адаптеры и регистрирует routers.

## Быстрый старт

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install ".[dev]"
PYTHONPATH=src uvicorn bond_portfolio_service.presentation.api.main:app --reload
```

Открыть API:

- `GET /` - веб-интерфейс MVP.
- `GET /health`
- `GET /market-data/source`
- `GET /bonds`
- `GET /broker/portfolio`
- `POST /bonds/screen`
- `POST /portfolio/build`
- `POST /portfolio/analyze`
- `POST /portfolio/saved`
- `GET /portfolio/dashboard`
- `GET /portfolio/saved`
- `GET /portfolio/saved/{portfolio_id}`
- `GET /portfolio/saved/{portfolio_id}/analysis`
- `POST /portfolio/stress-test`
- `POST /portfolio/rebalance`
- `PUT /users/{user_id}/goal`
- `GET /users/{user_id}/goal`
- `GET /notifications/inbox`
- `POST /ai-assistant/ask`

## Текущее состояние MVP

В первой версии реализованы:

- доменные модели облигаций и портфеля;
- расчет купонной доходности, приближенной YTM, консервативной доходности и duration;
- скрининг по сумме, сроку, рейтингу, купонному типу, частоте выплат и целевой доходности;
- автосборка предварительного портфеля с лимитом на эмитента;
- календарь купонных выплат и агрегация cash flow по месяцам;
- базовые риск-флаги;
- стресс-тест на рост ставки и ухудшение ликвидности;
- рекомендации по ребалансировке;
- объяснения ИИ-помощника как deterministic layer поверх расчетов;
- in-memory market data adapter с демонстрационными облигациями;
- MOEX ISS adapter для bond boards через `BondRepository` port;
- TTL-кэш рыночных данных с fallback-деградацией на демо-репозиторий;
- анализ текущего портфеля с расшифровкой доходности, duration, issuer shares,
  риск-флагами, cash flow и ближайшими событиями;
- net-yield расчеты с учетом НКД, комиссии брокера и налога на купон/положительную
  ценовую разницу;
- money-weighted return / XIRR по позиции и портфелю;
- подбор по net conservative yield с учетом налога и комиссии;
- net cash flow с налогом на купоны и погашением номинала;
- 12-месячный cash flow ряд с нулевыми месяцами и подсветкой слабых месяцев выплат;
- события портфеля: ближайшие купоны, оферты и погашения;
- стресс-сценарии: рост ставки, ухудшение ликвидности и снижение рейтинга;
- SQLite persistence для сохраненных портфелей пользователя;
- сценарии сопровождения: сохранить портфель, открыть позже, пересчитать анализ и события;
- ребалансировка показывает действия, изменение net yield, duration и 12-месячного cash flow;
- кабинет хакатона: KPI по сохраненным портфелям, распределения по эмитентам/рейтингам,
  сводный cash flow, цель пользователя, inbox уведомлений, события, рекомендации,
  AI-вопросы и карточки портфелей;
- пользовательская цель через `users` module и сравнение портфеля с этой целью;
- notification inbox по рискам, событиям выплат/оферт/погашений и отклонениям от цели;
- demo broker adapter layer для импорта текущего брокерского портфеля через общий port;
- модульные FastAPI routers в `presentation` слоях `market_data`, `screening`,
  `portfolio`, `stress_test`, `rebalancing`, `users`, `notifications`, `ai_assistant`,
  `broker_integrations`;
- веб-интерфейс для подбора портфеля, просмотра cash flow, risk flags, стресс-теста и
  ребалансировки, кабинета, каталога, целей, уведомлений и импорта брокерского портфеля.

## Карта покрытия ТЗ

Сделано в MVP:

- каталог облигаций на demo repository и MOEX ISS adapter;
- видимый каталог облигаций с ценой, НКД, купоном, рейтингом, ликвидностью и доходностью;
- фильтрация и автосборка портфеля;
- gross/net доходность, YTM, yield to offer, conservative yield;
- XIRR / money-weighted return;
- расшифровка расчета доходности по позиции;
- duration, liquidity score, rating и базовые risk flags;
- cash flow по месяцам с нулевыми/слабыми месяцами, налогом и погашением номинала;
- стресс-тест ставки, ликвидности и рейтинга;
- базовая ребалансировка относительно целевых параметров;
- сохранение и повторный анализ портфеля через SQLite repository;
- аналитический кабинет поверх сохраненных портфелей;
- пользовательская цель, goal gap, notification inbox и AI-вопросы в кабинете;
- broker adapter layer с demo adapter для хакатонного сценария импорта портфеля;
- ИИ-помощник как deterministic explanation layer поверх расчетов.

Не сделано полностью:

- авторизация и управление пользователями;
- реальный T-Invest adapter с OAuth/token flow и contract tests против sandbox;
- внешний provider рейтингов и история изменений рейтингов;
- production-grade XIRR/YTM с точным календарем купонов, амортизацией, налоговыми режимами,
  комиссиями по тарифам и офертами;
- точный внешний календарь купонов из MOEX/T-Invest вместо приближенной генерации;
- фоновые уведомления и delivery-каналы;
- e2e и contract tests для внешних адаптеров.

## Источник рыночных данных

По умолчанию используется демо-каталог, чтобы приложение запускалось без внешней сети.

Для включения MOEX ISS:

```bash
BOND_MARKET_DATA_SOURCE=moex \
BOND_MOEX_BOARDS=TQCB,TQOB \
PYTHONPATH=src uvicorn bond_portfolio_service.presentation.api.main:app --reload
```

Данные MOEX нормализуются в доменную модель `Bond`. Кредитные рейтинги не приходят из
bond board payload, поэтому они остаются отдельным портом `RatingProvider`.

## Хранение портфелей

По умолчанию сохраненные портфели пишутся в SQLite-файл:

```bash
data/bond_portfolio.sqlite3
```

Путь можно переопределить:

```bash
BOND_DATABASE_PATH=/path/to/bond_portfolio.sqlite3 \
PYTHONPATH=src uvicorn bond_portfolio_service.presentation.api.main:app --reload
```

## Следующие шаги

1. Подключить broker adapter layer, первым кандидатом - T-Invest API.
2. Добавить авторизацию и профили пользователей поверх текущих пользовательских целей.
3. Подключить внешний rating adapter.
4. Подключить точный календарь купонов и амортизаций из внешнего источника.
5. Расширить тесты: integration, contract, e2e.
