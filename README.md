# WFH Attendance System

Employees working from home check in once a day with a photo. HR admins manage employees and view everyone's attendance.

The repo has three parts:

| Part | Folder | What it is |
|---|---|---|
| [API](#api) | `apps/`, `libs/` | NestJS microservices behind an HTTP gateway, with MySQL |
| [WFH Attendance](#wfh-attendance-frontend) | `web/attendance` | React app for employees |
| [WFH Monitoring](#hr-monitoring-frontend) | `web/monitoring` | React app for HR admins |

## System Architecture

```mermaid
flowchart LR
    WEB_ATT["web/attendance"]
    WEB_MON["web/monitoring"]

    API["api-gateway<br/>HTTP :3000"]

    AUTH["auth-service<br/>TCP :4001"]
    EMP["employee-service<br/>TCP :4002"]
    ATT["attendance-service<br/>TCP :4003"]

    AUTH_DB[("auth_db")]
    EMP_DB[("employee_db")]
    ATT_DB[("attendance_db")]

    WEB_ATT -->|HTTP| API
    WEB_MON -->|HTTP| API

    API -->|TCP| AUTH
    API -->|TCP| EMP
    API -->|TCP| ATT

    AUTH --> AUTH_DB
    EMP --> EMP_DB
    ATT --> ATT_DB
```

## Quick start (Docker)

Runs MySQL, the four Nest apps and both web apps:

```bash
cp .env.example .env        # then change ACCESS_JWT_SECRET, FILE_URL_SECRET and SEED_ADMIN_PASSWORD
docker compose up -d --build
```

| URL | What |
|---|---|
| http://localhost:3000/docs | API (Swagger UI) |
| http://localhost:8080 | WFH Attendance (employees) |
| http://localhost:8081 | WFH Monitoring (HR) |

Sign in to WFH Monitoring with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, add an employee, and use the credentials it shows to sign in to WFH Attendance.

---

## API

A NestJS 12 monorepo (ESM, `nest-cli.json` with `monorepo: true`). The gateway is the only HTTP entry point; it validates requests, checks the JWT and role, and forwards work to three microservices over Nest's TCP transport. Each service owns its own MySQL schema.

### Layout

| Path | Role |
|---|---|
| `apps/api-gateway` | HTTP API on `GATEWAY_PORT` (3000). Auth (JWT via `@nestjs/authentication`), role policies (`@nestjs/authorization`), photo uploads (`@nestjs/storage`), Swagger at `/docs` |
| `apps/auth-service` | Login accounts in `auth_db.users`: password hashing, credentials, password changes. Seeds the HR admin on start |
| `apps/employee-service` | Employee master data in `employee_db.employees` |
| `apps/attendance-service` | Check-ins in `attendance_db.attendances`, one per employee per working day |
| `libs/contracts` (`@app/contracts`) | Shared Zod schemas, types and message patterns used by the gateway and services |
| `docker/mysql/init.sql` | Creates the three databases and grants them to the app user |

### Requirements

- Node.js 22+
- MySQL 8 (or `docker compose up -d mysql`)

### Run locally

```bash
npm install
cp .env.example .env
docker compose up -d mysql

# one terminal each
npm run start:auth
npm run start:employee
npm run start:attendance
npm run start:gateway
```

Each service applies its pending migrations when it starts, so the tables are created on the first run. Check that the gateway reaches every service with `GET http://localhost:3000/ping`.

### Database migrations

The schema is versioned with TypeORM migrations, one set per service in `apps/<service>/src/database/migrations`. Every service runs its pending migrations on startup (`migrationsRun`). `synchronize` is off.

```bash
# after changing an entity: diff it against the database into a new migration (registered in migrations/index.ts)
npm run migration:generate -- employee AddBirthDateToEmployees
npm run migration:create   -- employee BackfillSomething   # empty one, for data changes

npm run migration:run    -- all          # or auth | employee | attendance
npm run migration:revert -- employee     # undo the latest one
npm run migration:show   -- all
npm run migration:check  -- all          # exits 1 if the entities and the database differ (CI)
```

Generate against a database that is up to date with the existing migrations, then review the SQL before committing it.

A database created earlier with `synchronize` already has the tables: mark the first migration as applied with `npm run migration:run -- all --fake`, once, after `migration:check` reports no changes.

### Configuration

All settings are in `.env` (see `.env.example`):

| Variable | Purpose |
|---|---|
| `GATEWAY_PORT` | Gateway HTTP port (default `3000`) |
| `CORS_ORIGINS` | Comma-separated web origins allowed to call the API (default: the two Vite dev servers) |
| `AUTH_HOST/PORT`, `EMPLOYEE_HOST/PORT`, `ATTENDANCE_HOST/PORT` | Where the gateway finds each service (4001/4002/4003) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | MySQL connection |
| `AUTH_DB_NAME`, `EMPLOYEE_DB_NAME`, `ATTENDANCE_DB_NAME` | Schema per service |
| `ACCESS_JWT_SECRET` | Signs access tokens (valid 8 hours) |
| `SEED_ADMIN_*` | HR admin account (and its employee record) created on first start |
| `UPLOAD_DIR` | Where check-in photos are stored |
| `PUBLIC_API_URL` | Public gateway URL, used to build signed photo links |
| `FILE_URL_SECRET` | Signs photo links (at least 32 characters) |
| `APP_TIMEZONE` | Timezone that decides the working day of a check-in (default `Asia/Jakarta`) |

### Endpoints

Full request and response schemas are in Swagger UI at `/docs`. Send the token as `Authorization: Bearer <accessToken>`.

| Method | Path | Who | Description |
|---|---|---|---|
| `GET` | `/ping` | Public | Health of all three services |
| `POST` | `/auth/login` | Public | Email + password → `accessToken`, `expiresIn`, `refreshToken`, `user` |
| `POST` | `/auth/refresh` | Public | Exchange a refresh token for a new pair; each refresh token works once |
| `POST` | `/auth/logout` | Public | Revoke a refresh token (`204`) |
| `GET` | `/auth/me` | Signed in | The current user |
| `PATCH` | `/auth/password` | Signed in | Change your own password (clears `mustChangePassword`) |
| `POST` | `/attendances` | Employee | Check in for today; `multipart/form-data` with a `photo` (JPEG/PNG/WebP, ≤ 5 MB) |
| `GET` | `/attendances/me` | Employee | Your own history; `from`, `to`, `page`, `limit` |
| `GET` | `/attendances` | Admin | All attendance with employee details; `from`, `to`, `employeeId`, `page`, `limit` |
| `GET` | `/employees/me` | Employee | Your own employee profile |
| `GET` | `/employees` | Admin | List employees; `search` (name, NIP or email), `page`, `limit` |
| `POST` | `/employees` | Admin | Create an employee and their login; returns the initial password once |
| `GET` | `/employees/:id` | Admin | One employee |
| `PATCH` | `/employees/:id` | Admin | Update; changing `email` or `isActive` also updates the login |
| `DELETE` | `/employees/:id` | Admin | Deactivate (keeps the record and history, blocks login) |

### Behaviour worth knowing

- **Check-in time comes from the server.** The working day is the server time converted to `APP_TIMEZONE`, and a unique key on `(employeeId, workDate)` makes a second check-in that day return `409`.
- **Photos** are stored on the gateway's disk under `attendances/YYYY-MM/<uuid>`. Responses carry a `photoUrl` signed for 15 minutes, served by `GET /files`. If a check-in fails, its uploaded photo is deleted.
- **New employees** get a login with `mustChangePassword: true`. The password is generated when HR leaves it out, and is only returned in the create response.
- **The seeded admin** is linked to an employee record too, created in employee-service once it is reachable.
- Errors from services are passed through with their HTTP status (`400`, `404`, `409`, …).

### Scripts

```bash
npm run build          # nest build
npm run lint           # oxlint
npm run format         # prettier
npm run test           # test
```

---

## WFH Attendance frontend

`web/attendance` — the employee app. React 19, React Router 7, TanStack Query, React Hook Form + Zod, built with Vite. It shares login, layout, API client and UI components with the monitoring app through the `@wfh/shared` workspace package (`web/shared`).

### Features

- **Sign in** with the account HR created. Only `EMPLOYEE` accounts can sign in here.
- **Forced password change** on first sign in, while `mustChangePassword` is true.
- **Check in** (`/`): take a photo with the camera, or upload one, and submit. The photo is resized and compressed to JPEG before upload. Shows whether you already checked in today.
- **History** (`/history`): your past check-ins with photos, filterable by date range and paginated.
- **Account** (`/account`): your employee profile and a password change form.

The camera needs a secure context: it works on `localhost` and over HTTPS. Opened over plain HTTP on another address, the check-in page falls back to uploading a photo.

### Run

```bash
cd web
npm install
npm run dev:attendance     # http://localhost:5173
```

The API must be running and list `http://localhost:5173` in `CORS_ORIGINS`.

### Configuration

Copy `web/attendance/.env.example` to `web/attendance/.env.local` to change:

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Gateway base URL, no trailing slash |
| `VITE_APP_TIMEZONE` | `Asia/Jakarta` | Must match `APP_TIMEZONE` on the server |

---

## HR Monitoring frontend

`web/monitoring` — the HR admin app. Same stack and shared package as WFH Attendance.

### Features

- **Sign in** with an `ADMIN` account (the seeded `SEED_ADMIN_EMAIL`). Employee accounts are refused.
- **Employees** (`/employees`): search by name, NIP or email, paginated.
- **Add employee** (`/employees/new`): enter the details and optionally a password. The initial credentials are shown once afterwards, to hand to the employee.
- **Edit employee** (`/employees/:id`): change details, or deactivate / reactivate the employee (which also blocks or restores their login).
- **Attendance** (`/attendances`): every employee's check-ins with photo, view only. Filter by date range and by employee.
- **Account** (`/account`): change your password.

### Run

```bash
cd web
npm install
npm run dev:monitoring     # http://localhost:5174
```

The API must be running and list `http://localhost:5174` in `CORS_ORIGINS`.

### Configuration

Same variables as WFH Attendance, in `web/monitoring/.env.local` (copy from `web/monitoring/.env.example`).

---

## Web workspace

Both apps live in one npm workspace in `web/`:

```bash
cd web
npm run typecheck      # tsc for every workspace
npm run build          # both apps, into each app's dist/
```

In Docker, each app is built with `VITE_API_URL=/api` and served by nginx (`web/nginx.conf.template`), which proxies `/api/` to the gateway (`API_UPSTREAM`, default `api-gateway:3000`). That keeps the browser on one origin, so no CORS setup is needed there. Ports are set with `WEB_ATTENDANCE_PORT` (8080) and `WEB_MONITORING_PORT` (8081).
