# Authentication Module

Полноценная система аутентификации для Bond Portfolio Service с безопасным хранением паролей, JWT токенами и защитой от атак.

## 🔐 Возможности

### Backend (Python FastAPI)
- ✅ **Регистрация пользователей** с валидацией email и пароля
- ✅ **Вход в систему** с JWT токенами (access + refresh)
- ✅ **Обновление токенов** (token rotation)
- ✅ **Выход из системы** с отзывом refresh токенов
- ✅ **Смена пароля** для авторизованных пользователей
- ✅ **Верификация email** (готово к интеграции)
- ✅ **Защита от брутфорса** (блокировка после 5 неудачных попыток)
- ✅ **Хеширование паролей** с bcrypt (12 rounds)
- ✅ **JWT токены** с HS256 алгоритмом
- ✅ **Отслеживание сессий** (user agent, IP address)

### Frontend (React + TypeScript)
- ✅ **Форма входа** с валидацией
- ✅ **Форма регистрации** с проверкой силы пароля
- ✅ **Защищенные маршруты** (ProtectedRoute)
- ✅ **Автоматическое обновление токенов**
- ✅ **Хранение токенов** в localStorage
- ✅ **React Context** для управления состоянием аутентификации
- ✅ **Профессиональный дизайн** в стиле lentatech

## 📁 Структура

```
auth/
├── __init__.py              # Экспорты модуля
├── models.py                # SQLAlchemy модели (User, RefreshToken)
├── schemas.py               # Pydantic схемы для API
├── security.py              # Функции безопасности (bcrypt, JWT)
├── router.py                # FastAPI endpoints
├── dependencies.py          # FastAPI dependencies
├── requirements.txt         # Python зависимости
└── README.md               # Документация

frontend/src/
├── api/
│   └── auth.ts             # API клиент для аутентификации
├── components/auth/
│   ├── LoginForm.tsx       # Форма входа
│   ├── RegisterForm.tsx    # Форма регистрации
│   ├── ProtectedRoute.tsx  # Защищенный маршрут
│   └── AuthForms.module.css # Стили
└── hooks/
    └── useAuth.ts          # React hook для аутентификации
```

## 🚀 Установка

### Backend

1. Установите зависимости:
```bash
cd backend/src/bond_portfolio_service/auth
pip install -r requirements.txt
```

2. Создайте базу данных:
```python
from auth.models import Base
from sqlalchemy import create_engine

engine = create_engine('sqlite:///./auth.db')
Base.metadata.create_all(bind=engine)
```

3. Подключите роутер в FastAPI:
```python
from fastapi import FastAPI
from auth.router import router as auth_router

app = FastAPI()
app.include_router(auth_router)
```

### Frontend

1. Установите зависимости (уже установлены):
```bash
cd frontend
npm install
```

2. Добавьте переменную окружения в `.env`:
```
VITE_API_URL=http://localhost:8000
```

3. Оберните приложение в AuthProvider:
```tsx
import { AuthProvider } from './hooks/useAuth';

function App() {
  return (
    <AuthProvider>
      {/* Ваше приложение */}
    </AuthProvider>
  );
}
```

4. Используйте защищенные маршруты:
```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginForm />} />
          <Route path="/register" element={<RegisterForm />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
```

## 🔒 Безопасность

### Хеширование паролей
- Используется **bcrypt** с 12 rounds (очень безопасно)
- Пароли никогда не хранятся в открытом виде
- Соль генерируется автоматически для каждого пароля

### JWT токены
- **Access token**: 30 минут (короткий срок для безопасности)
- **Refresh token**: 7 дней (хранится в БД, можно отозвать)
- Алгоритм: **HS256** (HMAC with SHA-256)
- Секретный ключ генерируется автоматически (32 байта)

### Защита от атак
- **Брутфорс**: блокировка на 30 минут после 5 неудачных попыток
- **Token rotation**: refresh токены обновляются при каждом использовании
- **Token revocation**: возможность отозвать токены при выходе
- **Session tracking**: отслеживание устройств и IP адресов

### Валидация паролей
- Минимум 8 символов
- Хотя бы одна заглавная буква
- Хотя бы одна строчная буква
- Хотя бы одна цифра

## 📡 API Endpoints

### POST `/api/auth/register`
Регистрация нового пользователя

**Request:**
```json
{
  "email": "user@example.com",
  "username": "username",
  "password": "SecurePass123",
  "full_name": "Иван Иванов"
}
```

**Response:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "username",
  "full_name": "Иван Иванов",
  "is_active": true,
  "is_superuser": false,
  "email_verified": false,
  "created_at": "2026-04-18T10:00:00",
  "last_login": null
}
```

### POST `/api/auth/login`
Вход в систему

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 1800
}
```

### POST `/api/auth/refresh`
Обновление access токена

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 1800
}
```

### POST `/api/auth/logout`
Выход из системы

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "message": "Successfully logged out"
}
```

### GET `/api/auth/me`
Получить информацию о текущем пользователе

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "username",
  "full_name": "Иван Иванов",
  "is_active": true,
  "is_superuser": false,
  "email_verified": false,
  "created_at": "2026-04-18T10:00:00",
  "last_login": "2026-04-18T12:00:00"
}
```

### POST `/api/auth/change-password`
Смена пароля

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "old_password": "OldPass123",
  "new_password": "NewSecurePass456"
}
```

**Response:**
```json
{
  "message": "Password changed successfully"
}
```

## 💻 Использование в коде

### Backend - Защита endpoints

```python
from fastapi import Depends
from auth.dependencies import get_current_active_user
from auth.models import User

@app.get("/api/protected")
async def protected_route(
    current_user: User = Depends(get_current_active_user)
):
    return {"message": f"Hello, {current_user.username}!"}
```

### Frontend - Использование хука

```tsx
import { useAuth } from './hooks/useAuth';

function MyComponent() {
  const { user, login, logout, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <div>Пожалуйста, войдите в систему</div>;
  }

  return (
    <div>
      <p>Привет, {user?.username}!</p>
      <button onClick={logout}>Выйти</button>
    </div>
  );
}
```

### Frontend - API запросы с токеном

```tsx
import { getAccessToken } from './api/auth';

async function fetchProtectedData() {
  const token = getAccessToken();
  
  const response = await fetch('/api/protected', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
  
  return response.json();
}
```

## 🔧 Конфигурация

### Переменные окружения (Backend)

Создайте файл `.env`:

```env
# Security
SECRET_KEY=your-secret-key-here-32-bytes-minimum
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Database
DATABASE_URL=sqlite:///./auth.db

# Email (опционально)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

### Переменные окружения (Frontend)

Создайте файл `.env`:

```env
VITE_API_URL=http://localhost:8000
```

## 📊 База данных

### Таблица `users`

| Поле | Тип | Описание |
|------|-----|----------|
| id | Integer | Primary key |
| email | String(255) | Email (unique) |
| username | String(100) | Username (unique) |
| full_name | String(255) | Полное имя |
| hashed_password | String(255) | Хешированный пароль |
| is_active | Boolean | Активен ли пользователь |
| is_superuser | Boolean | Суперпользователь |
| created_at | DateTime | Дата создания |
| updated_at | DateTime | Дата обновления |
| last_login | DateTime | Последний вход |
| failed_login_attempts | Integer | Неудачные попытки входа |
| locked_until | DateTime | Блокировка до |
| email_verified | Boolean | Email подтвержден |
| verification_token | String(255) | Токен верификации |

### Таблица `refresh_tokens`

| Поле | Тип | Описание |
|------|-----|----------|
| id | Integer | Primary key |
| user_id | Integer | ID пользователя |
| token | Text | Refresh token |
| expires_at | DateTime | Срок действия |
| created_at | DateTime | Дата создания |
| revoked | Boolean | Отозван ли |
| revoked_at | DateTime | Дата отзыва |
| user_agent | String(500) | User agent |
| ip_address | String(45) | IP адрес |

## 🎨 Дизайн

Формы входа и регистрации выполнены в стиле lentatech:
- Светлая тема с белым фоном
- Пастельные цвета (#667eea для кнопок)
- Inter для текста, JetBrains Mono для заголовков
- Профессиональный, чистый дизайн
- Адаптивная верстка

## 🚀 Следующие шаги

1. **Интеграция с существующим приложением**
   - Добавить AuthProvider в App.tsx
   - Обернуть защищенные маршруты в ProtectedRoute
   - Добавить кнопку выхода в Header

2. **Email верификация**
   - Настроить SMTP сервер
   - Реализовать отправку писем
   - Добавить страницу подтверждения email

3. **Восстановление пароля**
   - Добавить endpoint для сброса пароля
   - Реализовать отправку ссылки на email
   - Создать форму восстановления

4. **Двухфакторная аутентификация (2FA)**
   - Интеграция с TOTP (Google Authenticator)
   - QR код для настройки
   - Проверка кода при входе

5. **OAuth провайдеры**
   - Вход через Google
   - Вход через GitHub
   - Вход через Яндекс

## 📝 Лицензия

Этот модуль является частью Bond Portfolio Service (lentatech).

## 👨‍💻 Автор

Создано для lentatech Bond Platform - 18 апреля 2026
