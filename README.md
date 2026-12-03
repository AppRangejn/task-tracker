![CI](https://github.com/AppRangejn/task-tracker/actions/workflows/ci.yml/badge.svg)

# Task Tracker

Трекер задач для команд

**Стек:** NestJS, Prisma, PostgreSQL, Redis, Socket.IO · React, TypeScript, Redux Toolkit (RTK Query), MUI, Formik + Yup · Docker.

## Запуск

```bash
cp .env.example .env
# впишіть у .env два різні секрети: JWT_ACCESS_SECRET і JWT_REFRESH_SECRET
openssl rand -hex 32
docker compose up --build
```

| | |
|---|---|
| Застосунок | http://localhost:5173 |
| Swagger | http://localhost:4000/api/docs |
| API | http://localhost:4000/api |
| Health-check | http://localhost:4000/api/health |
| Пошта (Mailpit) | http://localhost:8025 — сюди приходять листи-запрошення |

- Міграції застосовуються автоматично.
- JWT-секрети обовʼязкові: без них `docker compose` не стартує, а з прикладними значеннями бекенд у production-режимі відмовляється запускатися. Решта змінних має дефолти.
- API та Swagger слухають лише `127.0.0.1` (`BACKEND_BIND`). Swagger у compose за замовчуванням вимкнений; у `.env.example` він увімкнений для локальної розробки (`SWAGGER_ENABLED=true`).
- Мають бути вільні порти `5173`, `4000`, `5432`, `6379`, `8025`.

Демо-дані (коли контейнери запущені). Бекенд у контейнері працює з `NODE_ENV=production`, тому seed треба дозволити явно; **лише для локального запуску** — пароль демо-акаунтів публічний:

```bash
docker compose exec -e SEED_ALLOW_PRODUCTION=true backend npx prisma db seed
```

`demo@tasktracker.dev` (OWNER) і `member@tasktracker.dev` (MEMBER), пароль `DemoPass123!`. Повторний запуск нічого не перезаписує: створюються лише відсутні записи.
Для перевірки realtime відкрийте проєкт двома акаунтами в різних браузерах.

## Що реалізовано

- Реєстрація, вхід, вихід; JWT access-токен у пам'яті + refresh-токен у `httpOnly`-cookie з ротацією.
- Workspaces, ролі, проєкти. Запрошення за email — і для тих, хто ще не зареєстрований: лист з одноразовим посиланням іде через чергу в Redis.
- Задачі: CRUD, статус, пріоритет, виконавець, дедлайн.
- Kanban з drag & drop: між колонками й усередині колонки, порядок карток зберігається; optimistic UI.
- Фільтри за статусом, виконавцем, пріоритетом і пошук за назвою/описом (усе в URL); cursor-пагінація.
- Коментарі (CRUD власних); історія змін статусу з пагінацією.
- Realtime: дошка, коментарі, учасники, ролі, запрошення.
- Storybook для ключових компонентів (`npm run storybook` у `frontend/`).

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

- Модулі: `auth`, `users`, `workspaces` (+ `invitations`), `projects`, `tasks` (+ `comments`), `realtime`, `health`; інфраструктура: `prisma`, `redis`, `mail`.
- Шари `controller → service → repository`; Prisma лише в repository.
- Вхідні DTO з `class-validator`; response-DTO повертають тільки дозволені поля, тож `passwordHash` і «сирі» об'єкти БД не потрапляють у відповіді.
- Глобальний exception filter, єдиний формат помилок: 404 для неіснуючих сутностей, 403 без прав, 409 для дублікатів.
- Безпека: bcrypt (пароль до 72 байтів, як вимагає bcrypt), Helmet, CORS, rate limit (5/хв на вхід і реєстрацію), параметризовані запити Prisma. За reverse proxy потрібен `TRUST_PROXY` (у compose — `uniquelocal`, nginx перезаписує `X-Forwarded-For`), інакше всі клієнти ділили б один ліміт.
- Refresh-токен — у `httpOnly`-cookie (`SameSite=Strict`, лише для `/api/auth`), тож JavaScript сторінки його не бачить. Refresh і logout вимагають заголовок `X-CSRF-Protection`: чужий сайт не може додати його без CORS-preflight. Токени одного входу утворюють «сімʼю»: у Redis зберігається лише останній; повторне використання старого відкликає всю сесію, logout працює і зі старим.
- Rate limit рахується в Redis (атомарний Lua-скрипт), тож ліміти спільні для всіх інстансів.
- Логування: кожен HTTP-запит із часом відповіді та ключові дії.
- Порядок карток — поле `position` з проміжками (нова картка — нагору, перетягнута — посередині між сусідами). Коли проміжок вичерпується, колонка перенумеровується в тій самій транзакції, а клієнти отримують `tasks.reordered`.
- Cursor-пагінація (keyset за `(position, id)`): «показати ще» не дублює й не губить карток, навіть коли інші користувачі їх рухають. Історія — keyset за `(createdAt, id)`.
- Індекси під колонки дошки `(projectId, status, position, id)` і фільтри `(…, assigneeId | priority, position)`; GIN-триграмні індекси (`pg_trgm`) під пошук `ILIKE '%…%'`; індекси під зовнішні ключі. `%` і `_` у пошуку шукаються буквально.
- Запрошення: у БД лише SHA-256 токена; посилання одноразове, дійсне 7 днів. Листи відправляє BullMQ-воркер з повторами й backoff; запит не чекає SMTP.
- Оновлення задачі та запис історії виконуються в одній транзакції; рядок задачі блокується (`SELECT … FOR UPDATE`), а diff, перевірка «нічого не змінилось» і перевірка виконавця рахуються від заблокованого рядка, тож паралельні зміни не губляться.
- Видалення учасника знімає його із задач, пише це в історію і розсилає `task.updated`.
- Realtime: Socket.IO, namespace `/realtime`, JWT під час підключення, кімната на проєкт. Сокет відключається, коли спливає access-токен або користувач виходить; клієнт оновлює токен і підключається знову. Коли користувач втрачає доступ до workspace (видалили, вийшов, workspace видалено), сервер одразу виводить його з кімнат і надсилає `workspace.access_revoked`; при видаленні проєкту — `project.deleted`. Клієнт переходить на список з повідомленням. Помилки `joinProject` мають `code` і `projectId`: «немає доступу» показується лише для `ACCESS_DENIED`, інші помилки повторюються. Зміни учасників і ролей (`workspace.members_changed`) та нові запрошення (`invitations.changed`) приходять у кімнату користувача.

### Frontend (`frontend/`)

- Серверні дані зберігаються лише в кеші RTK Query; Redux slice тільки для `auth`.
- `api/taskSync.ts` записує відповіді та socket-події прямо в кеш колонок без зайвих перезапитів.
- Optimistic drag & drop (`@dnd-kit/sortable`) із відкатом при помилці; місце скидання рахує чиста функція `utils/dropTarget.ts` (покрита тестами).
- Усі Yup-схеми в `src/validation/`, ліміти збігаються з DTO бекенду.
- Access-токен зберігається в пам'яті, refresh — у `httpOnly`-cookie. Refresh захищений від гонок: один спільний запит у вкладці та Web Locks між вкладками; вхід і вихід синхронізуються між вкладками через `BroadcastChannel`.
- Стани loading / empty / error; `ErrorBoundary`.

### Чому такий стек

| | |
|---|---|
| PostgreSQL | дані реляційні: зв'язки, каскади, транзакції, складені індекси |
| Prisma | типізовані запити та міграції |
| Redis | сесії (refresh-токени з TTL, атомарний `GETDEL`), спільний rate limit, черга листів (BullMQ) |
| Socket.IO | кімнати та перепідключення з коробки |
| RTK Query | кеш і ручне оновлення кешу для optimistic UI та realtime без зайвих бібліотек |
| MUI | готові доступні компоненти, тож час пішов на логіку |
| Formik + Yup | схеми винесені з компонентів; знайомий інструмент |

## Тести та CI

- **Backend:** unit-тести (`TasksService`, `AuthService`, `CommentsService`, `InvitationsService`, права учасників, `RealtimeGateway`) і e2e на справжніх PostgreSQL і Redis: реєстрація → запрошення → проєкт → задача → історія; порядок і переміщення карток, cursor-пагінація, пошук; запрошення новачка через лист у черзі; cookie-сесія (атрибути, CSRF, ротація, відкликання); коди помилок; rate limit.
- **Frontend:** Vitest + React Testing Library: Kanban-дошка, drag & drop (`resolveDrop`), кеш колонок, Socket.IO-хуки й перепідключення, форма задачі, діалог проєкту, пошук, сторінка запрошення, cookie-refresh, фокус у модалках.
- **CI** (`.github/workflows/ci.yml`): на push і PR у `main` запускає lint, тести, збірку обох частин і Storybook (e2e з PostgreSQL і Redis).

```bash
cd backend && npm run lint && npm test && npm run test:e2e   # e2e потребує PostgreSQL і Redis
cd frontend && npm run lint && npm test && npm run build && npm run build-storybook
```

## Без Docker

Потрібні Node.js 22, PostgreSQL і Redis (наприклад, `docker compose up -d postgres redis mailpit`). Без `SMTP_HOST` листи лише пишуться в лог бекенду.

```bash
cd backend && cp .env.example .env && npm ci && npx prisma generate && npx prisma migrate deploy && npm run start:dev
cd frontend && cp .env.example .env && npm ci && npm run dev
```

## Що спростив / зробив би інакше

- **Realtime на одному інстансі.** Rate limit і сесії вже в Redis, але для кількох інстансів бекенду Socket.IO потребує ще `@socket.io/redis-adapter`.
- **Email не підтверджується при реєстрації.** Тому прийняти запрошення в застосунку може акаунт з тим самим email; посилання з листа працює для будь-якого акаунта, бо саме воно доводить доступ до скриньки.
- **Пошта локально — Mailpit.** Для справжньої відправки потрібен SMTP (`SMTP_*` у `.env`).
- **Rate limit — фіксоване вікно** (просто й атомарно); ковзне вікно точніше на межі хвилин.
- **Пошук — підрядок (`ILIKE` + trigram),** без повнотекстового ранжування.
- **На мобільному** колонки Kanban ідуть одна під одною, без горизонтального скролу.
