![CI](https://github.com/AppRangejn/task-tracker/actions/workflows/ci.yml/badge.svg)

# Task Tracker

Трекер задач для команд

**Стек:** NestJS, Prisma, PostgreSQL, Redis, Socket.IO · React, TypeScript, Redux Toolkit (RTK Query), MUI, Formik + Yup · Docker.

## Запуск

```bash
docker compose up --build
```

| | |
|---|---|
| Застосунок | http://localhost:5173 |
| Swagger | http://localhost:4000/api/docs |
| API | http://localhost:4000/api |
| Health-check | http://localhost:4000/api/health |

- Міграції застосовуються автоматично.
- `.env` не потрібен: усі змінні мають дефолти. Щоб змінити, скопіюйте `.env.example` → `.env`.
- Мають бути вільні порти `5173`, `4000`, `5432`, `6379`.

Демо-дані (коли контейнери запущені):

```bash
docker compose exec backend npx prisma db seed
```

`demo@tasktracker.dev` (OWNER) і `member@tasktracker.dev` (MEMBER), пароль `DemoPass123!`.
Для перевірки realtime відкрийте проєкт двома акаунтами в різних браузерах.

## Що реалізовано

- Реєстрація, вхід, вихід; JWT access + refresh з автооновленням.
- Workspaces, запрошення за email, ролі; проєкти.
- Задачі: CRUD, статус, пріоритет, виконавець, дедлайн.
- Kanban з drag & drop і optimistic UI.
- Фільтри за статусом, виконавцем, пріоритетом (в URL); пагінація.
- Коментарі (CRUD власних); історія змін статусу.
- Realtime-оновлення дошки та коментарів.

### Ролі

У ТЗ лише Owner / Member. Я додав ADMIN, щоб власник міг делегувати керування учасниками.

| Дія | OWNER | ADMIN | MEMBER |
|---|:-:|:-:|:-:|
| Задачі та коментарі | ✓ | ✓ | ✓ |
| Видалити задачу | ✓ | ✓ | — |
| Створити й редагувати проєкт, перейменувати workspace | ✓ | ✓ | — |
| Запросити й видалити MEMBER | ✓ | ✓ | — |
| Запросити й видалити ADMIN, змінити роль | ✓ | — | — |
| Видалити проєкт / workspace | ✓ | — | — |

## Архітектура

### Backend (`backend/`)

- Модулі: `auth`, `users`, `workspaces`, `projects`, `tasks` (+ `comments`), `realtime`, `health`.
- Шари `controller → service → repository`; Prisma лише в repository.
- Вхідні DTO з `class-validator`; response-DTO повертають тільки дозволені поля, тож `passwordHash` і «сирі» об'єкти БД не потрапляють у відповіді.
- Глобальний exception filter, єдиний формат помилок: 404 для неіснуючих сутностей, 403 без прав, 409 для дублікатів.
- Безпека: bcrypt, Helmet, CORS, rate limit (5/хв на вхід і реєстрацію), параметризовані запити Prisma.
- Логування: кожен HTTP-запит із часом відповіді та ключові дії.
- Індекси під фільтри дошки `(projectId, status | priority | assigneeId, createdAt)` і під зовнішні ключі.
- Оновлення задачі та запис історії виконуються в одній транзакції.
- Realtime: Socket.IO, namespace `/realtime`, JWT під час підключення, кімната на проєкт. Коли користувач втрачає доступ до workspace (видалили, вийшов, workspace видалено), сервер одразу виводить його з кімнат і надсилає `workspace.access_revoked`; клієнт переходить на список з повідомленням.

### Frontend (`frontend/`)

- Серверні дані зберігаються лише в кеші RTK Query; Redux slice тільки для `auth`.
- `api/taskSync.ts` записує відповіді та socket-події прямо в кеш колонок без зайвих перезапитів.
- Optimistic drag & drop (`@dnd-kit/core`) із відкатом при помилці.
- Усі Yup-схеми в `src/validation/`, ліміти збігаються з DTO бекенду.
- Access-токен зберігається в пам'яті. Refresh захищений від гонок: один спільний запит у вкладці та Web Locks між вкладками.
- Стани loading / empty / error; `ErrorBoundary`.

### Чому такий стек

| | |
|---|---|
| PostgreSQL | дані реляційні: зв'язки, каскади, транзакції, складені індекси |
| Prisma | типізовані запити та міграції |
| Redis | одноразові refresh-токени з TTL (атомарний `GETDEL`), відкликання при виході |
| Socket.IO | кімнати та перепідключення з коробки |
| RTK Query | кеш і ручне оновлення кешу для optimistic UI та realtime без зайвих бібліотек |
| MUI | готові доступні компоненти, тож час пішов на логіку |
| Formik + Yup | схеми винесені з компонентів; знайомий інструмент |

## Тести та CI

- **Backend:** unit-тести (`TasksService`, `AuthService`, `CommentsService`, права учасників) і e2e (реєстрація → workspace → проєкт → задача → історія, коди помилок).
- **Frontend:** Vitest + React Testing Library: Kanban-дошка, форма задачі, фокус у модалках.
- **CI** (`.github/workflows/ci.yml`): на push і PR у `main` запускає lint, тести та збірку обох частин (e2e з PostgreSQL і Redis).

```bash
cd backend && npm run lint && npm test && npm run test:e2e   # e2e потребує PostgreSQL і Redis
cd frontend && npm run lint && npm test && npm run build
```

## Без Docker

Потрібні Node.js 22, PostgreSQL і Redis (наприклад, `docker compose up -d postgres redis`).

```bash
cd backend && cp .env.example .env && npm ci && npx prisma generate && npx prisma migrate deploy && npm run start:dev
cd frontend && cp .env.example .env && npm ci && npm run dev
```

## Що спростив / зробив би інакше

- **Refresh-токен у `localStorage`** — простіше, але вразливо до XSS. Краще: `httpOnly`-cookie + захист від CSRF.
- **Порядок карток у колонці не зберігається** — сортування за датою створення.
- **Історія:** API повертає 30 останніх змін задачі.
- **Запрошення** лише для вже зареєстрованих користувачів, без email (тут доречна черга на Redis).
- **Realtime ролей немає:** зміна ролі підтягується після повернення на вкладку.
- **Пагінація offset**, не cursor; для пошуку немає триграмного індексу.
- **Rate limit** зберігається в пам'яті одного процесу; для кількох інстансів потрібен Redis.
- **Тести:** не покриті drag & drop, синхронізація кешу та Socket.IO на фронтенді.
- **Не зроблено з бонусів:** Storybook, cursor-пагінація.
