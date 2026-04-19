# Руководство по интеграции системы аутентификации

## Шаг 1: Настройка Backend (FastAPI)

### 1.1 Создайте файл конфигурации базы данных

**Файл:** `src/bond_portfolio_service/database.py`

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session

# Database URL (измените на PostgreSQL в продакшене)
DATABASE_URL = "sqlite:///./bond_portfolio.db"

# Create engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}  # Только для SQLite
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Dependency для получения сессии БД
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

### 1.2 Обновите dependencies.py

**Файл:** `src/bond_portfolio_service/auth/dependencies.py`

Замените функцию `get_db`:

```python
from ..database import get_db  # Импортируем из database.py
```

### 1.3 Создайте таблицы в базе данных

**Файл:** `src/bond_portfolio_service/init_db.py`

```python
from auth.models import Base
from database import engine

def init_database():
    """Создать все таблицы в базе данных"""
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created successfully")

if __name__ == "__main__":
    init_database()
```

Запустите:
```bash
python backend/src/bond_portfolio_service/init_db.py
```

### 1.4 Подключите роутер в главном приложении

**Файл:** `src/bond_portfolio_service/main.py`

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from auth.router import router as auth_router

app = FastAPI(
    title="lentatech Bond Platform API",
    description="API для управления облигационным портфелем",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключаем роутер аутентификации
app.include_router(auth_router)

# Ваши существующие роутеры
# app.include_router(bonds_router)
# app.include_router(portfolio_router)

@app.get("/")
async def root():
    return {"message": "lentatech Bond Platform API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

### 1.5 Защитите существующие endpoints

Пример защиты endpoint для портфелей:

```python
from fastapi import APIRouter, Depends
from auth.dependencies import get_current_active_user
from auth.models import User

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])

@router.get("/")
async def get_portfolios(
    current_user: User = Depends(get_current_active_user)
):
    """Получить портфели текущего пользователя"""
    # Теперь у вас есть доступ к current_user
    return {
        "user_id": current_user.id,
        "portfolios": []  # Ваша логика
    }

@router.post("/")
async def create_portfolio(
    portfolio_data: dict,
    current_user: User = Depends(get_current_active_user)
):
    """Создать новый портфель"""
    # Привязываем портфель к пользователю
    portfolio = {
        "user_id": current_user.id,
        **portfolio_data
    }
    return portfolio
```

## Шаг 2: Настройка Frontend (React)

### 2.1 Создайте файл .env

**Файл:** `frontend/.env`

```env
VITE_API_URL=http://localhost:8000
```

### 2.2 Обновите App.tsx

**Файл:** `src/App.tsx`

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Ваши существующие компоненты
import { Analytics } from './components/Analytics';
import { PortfolioView } from './components/PortfolioView';
import { PortfolioBuilder } from './components/PortfolioBuilder';
import { BondTable } from './components/BondTable';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Публичные маршруты */}
          <Route path="/login" element={<LoginForm />} />
          <Route path="/register" element={<RegisterForm />} />
          
          {/* Защищенные маршруты */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Analytics />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/portfolio"
            element={
              <ProtectedRoute>
                <PortfolioView />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/builder"
            element={
              <ProtectedRoute>
                <PortfolioBuilder />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/bonds"
            element={
              <ProtectedRoute>
                <BondTable onSelectBond={() => {}} />
              </ProtectedRoute>
            }
          />
          
          {/* Редирект на логин по умолчанию */}
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
```

### 2.3 Добавьте кнопку выхода в Header

**Файл:** `src/components/Layout/Header.tsx`

```tsx
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '16px 24px',
      background: '#ffffff',
      borderBottom: '1px solid #e2e8f0',
    }}>
      <div>
        <h1 style={{
          fontFamily: 'Inter, sans-serif',
          fontSize: '20px',
          fontWeight: 600,
          color: '#1a202c',
          margin: 0,
        }}>
          lentatech
        </h1>
        <p style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '10px',
          color: '#718096',
          margin: 0,
        }}>
          BOND PLATFORM
        </p>
      </div>

      {user && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}>
          <span style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '14px',
            color: '#2d3748',
          }}>
            {user.username}
          </span>
          <button
            onClick={handleLogout}
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '14px',
              padding: '8px 16px',
              background: '#f7fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              color: '#2d3748',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            Выйти
          </button>
        </div>
      )}
    </header>
  );
}
```

### 2.4 Обновите API запросы для использования токенов

**Файл:** `src/api/moex.ts`

Добавьте функцию для получения заголовков с токеном:

```typescript
import { getAccessToken } from './auth';

function getAuthHeaders(): HeadersInit {
  const token = getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
}

// Используйте в запросах
export async function fetchUserPortfolios(): Promise<Portfolio[]> {
  const response = await fetch(`${API_BASE_URL}/api/portfolios`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch portfolios');
  }

  return response.json();
}
```

## Шаг 3: Запуск системы

### 3.1 Запустите Backend

```bash
# Установите зависимости
cd backend/src/bond_portfolio_service/auth
pip install -r requirements.txt

# Создайте таблицы
python ../init_db.py

# Запустите сервер
cd ..
python main.py
```

Сервер будет доступен на `http://localhost:8000`

### 3.2 Запустите Frontend

```bash
cd frontend
npm install
npm run dev
```

Приложение будет доступно на `http://localhost:5173`

## Шаг 4: Тестирование

### 4.1 Регистрация нового пользователя

1. Откройте `http://localhost:5173/register`
2. Заполните форму:
   - Email: `test@example.com`
   - Username: `testuser`
   - Password: `SecurePass123`
3. Нажмите "Зарегистрироваться"
4. Вы будете автоматически перенаправлены на dashboard

### 4.2 Вход в систему

1. Откройте `http://localhost:5173/login`
2. Введите email и пароль
3. Нажмите "Войти"
4. Вы будете перенаправлены на dashboard

### 4.3 Проверка защищенных маршрутов

1. Попробуйте открыть `http://localhost:5173/dashboard` без входа
2. Вы будете перенаправлены на `/login`
3. После входа вы сможете получить доступ к защищенным страницам

### 4.4 Выход из системы

1. Нажмите кнопку "Выйти" в header
2. Вы будете перенаправлены на `/login`
3. Токены будут удалены из localStorage

## Шаг 5: Продакшен

### 5.1 Безопасность

1. **Измените SECRET_KEY** в `auth/security.py`:
```python
import os
SECRET_KEY = os.getenv("SECRET_KEY", "your-production-secret-key-32-bytes")
```

2. **Используйте PostgreSQL** вместо SQLite:
```python
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:pass@localhost/dbname")
```

3. **Включите HTTPS** для продакшена

4. **Настройте CORS** только для вашего домена:
```python
allow_origins=["https://yourdomain.com"]
```

### 5.2 Переменные окружения

Создайте `.env` файл:

```env
# Backend
SECRET_KEY=your-super-secret-key-minimum-32-bytes
DATABASE_URL=postgresql://user:password@localhost/bond_platform
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Frontend
VITE_API_URL=https://api.yourdomain.com
```

### 5.3 Деплой

1. **Backend**: Деплой на Heroku, AWS, или DigitalOcean
2. **Frontend**: Деплой на Vercel, Netlify, или Cloudflare Pages
3. **База данных**: PostgreSQL на AWS RDS или Heroku Postgres

## Готово! 🎉

Теперь у вас есть полноценная система аутентификации с:
- ✅ Безопасным хранением паролей (bcrypt)
- ✅ JWT токенами (access + refresh)
- ✅ Защитой от брутфорса
- ✅ Отслеживанием сессий
- ✅ Профессиональным UI
- ✅ Защищенными маршрутами

Если возникнут вопросы, обратитесь к README.md в папке auth/.
