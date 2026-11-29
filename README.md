# RVPN

Демонстрационный full-stack сервис продажи VPN-подписок: личный кабинет, баланс, резервирование и оплата подписок, выдача VPN-ключей.
*Demo full-stack VPN subscription service: auth, balance, reservations, subscriptions, VPN keys.*

**Демо:** [frontend](https://lantin-creator.github.io/VPN/) · [API health](https://vpn-y0uv.onrender.com/api/health)
> Бэкенд на бесплатном тарифе Render «засыпает» — первый запрос может занять до минуты.

Платёжная система намеренно демонстрационная (mock): пополнение баланса не подключено к реальному платёжному шлюзу.

![Главная](docs/screenshots/home.png)
![Личный кабинет](docs/screenshots/account.png)

## Что умеет

- Регистрация и вход (JWT, пароли хэшируются bcrypt), профиль пользователя
- Баланс и история операций; пополнение с **idempotency-ключом**, чтобы повторный запрос не зачислял деньги дважды
- Покупка подписки в два шага: **резервирование средств на 15 минут → подтверждение**; отмена резервации, возврат (refund)
- Тарифы: месяц, 3 месяца, год
- VPN-ключи с ограничением на количество перегенераций
- Валидация входных данных (Zod), ограничение размера тела запроса, CORS

## Стек

| Слой | Технологии |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, Context API |
| Backend | Node.js, Express, TypeScript, Zod, JWT, bcrypt |
| БД | PostgreSQL, Prisma ORM (миграции в `server/prisma/migrations`) |
| Деплой | GitHub Pages (frontend), Render (backend), Supabase (PostgreSQL) |

## Как устроены деньги

Операции с балансом выполняются в транзакциях БД. Резервация сначала замораживает сумму, подтверждение создаёт подписку и списывает её, отмена или истечение срока освобождают сумму. Это исключает двойное списание и «потерянные» деньги при повторных запросах. Правила тарифов лежат в `server/src/modules/subscriptions/subscription.config.ts`.

## Запуск локально

Нужны Node.js 20+ и PostgreSQL 14+ (локальный или облачный, например бесплатный проект на [supabase.com](https://supabase.com)).

```bash
# 1. зависимости
npm install
npm --prefix server install

# 2. настройки
cp server/.env.example server/.env
cp .env.example .env.local
# впиши в server/.env строку подключения к своей БД (DIRECT_URL) и JWT_SECRET

# 3. миграции (создадут все таблицы)
cd server && npx prisma migrate deploy && cd ..

# 4. запуск frontend + backend
npm run dev
```

Для облачной БД (Supabase) в `server/.env` не указывай `DB_SSL=false`: SSL включён по умолчанию.

Frontend: <http://localhost:5173/VPN/> · API: <http://localhost:3000/api/health>

### Переменные окружения

`server/.env`:

| Переменная | Описание |
|---|---|
| `DIRECT_URL` | строка подключения к PostgreSQL |
| `DB_SSL` | `false` для локальной БД; по умолчанию SSL включён |
| `JWT_SECRET` | секрет подписи токенов, минимум 32 символа |
| `JWT_EXPIRES_IN` | срок жизни токена, например `7d` |
| `CLIENT_URL` | origin фронтенда для CORS |
| `PORT` | порт API |

`.env.local` во frontend: `VITE_API_URL=http://localhost:3000/api`

## API

| Метод | Путь | Описание |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | регистрация, вход |
| GET | `/api/auth/me` | текущий пользователь |
| GET, PATCH | `/api/users/me` | профиль |
| GET | `/api/balance` | баланс |
| GET | `/api/balance/transactions` | история операций |
| POST | `/api/balance/top-up` | пополнение (с idempotency-ключом) |
| POST | `/api/subscriptions/reservations` | создать резервацию |
| GET | `/api/subscriptions/reservations` | список резерваций |
| POST | `/api/subscriptions/reservations/:id/confirm` | подтвердить и оплатить |
| POST | `/api/subscriptions/reservations/:id/cancel` | отменить |
| POST | `/api/subscriptions/:id/refund` | вернуть деньги за подписку |
| GET | `/api/subscriptions/vpn-keys` | VPN-ключи |
| POST | `/api/subscriptions/vpn-keys/:id/regenerate` | перегенерировать ключ |
| GET | `/api/health`, `/api/health/db` | проверка сервера и БД |

## Структура

```
src/                      frontend: pages, components, context, api
server/src/modules/       auth, users, balance, subscriptions (routes, controller, schemas)
server/prisma/            schema.prisma и миграции
```