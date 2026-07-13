# Team Project & Task Management Platform

A lightweight Jira/Trello-style tool. Teams create projects, invite members with
per-project roles, and manage tasks on a drag-and-drop board. Tasks move through
statuses, carry comments and assignees, and the system tracks activity and sends
due-date reminders.

**Stack:** Node.js + Express · MySQL · Redis · BullMQ · React (Vite)

---

## 1. Architecture

```
frontend/  React SPA (Vite) — auth, board, task detail, dashboard
backend/   Express API + BullMQ worker
   src/
     config/      env, MySQL pool, Redis
     middleware/  auth (JWT), authorize (RBAC), validate (Zod), errors, rate-limit
     modules/     one folder per domain, each layered:
                    routes → controller → service → repository (data access)
       auth, projects, tasks, comments, activity, dashboard,
       rbac (permission matrix), notifications
     jobs/        BullMQ queue + worker + pure reminder logic
     db/          SQL migrations + seed
```

**Layering.** Route handlers only wire middleware and call a controller. Controllers
translate HTTP ↔ service calls. Services hold business logic and own transactions.
Repositories are the only place that touches SQL. No business logic lives in route
handlers.

**Why these libraries**

| Concern | Choice | Why |
|---|---|---|
| Validation | **Zod** | Schema parsing + coercion + TS-friendly; one schema per request part. |
| Background job | **BullMQ** | Redis-backed, durable repeatable jobs, survives restarts. |
| Cache | **Redis** | Standard, shared cache with TTL + explicit invalidation. |
| Frontend server state | **@tanstack/react-query** | Caching, request dedupe, and clean **optimistic updates** for drag-drop. |
| Auth state | **React Context** | Small, app-wide, rarely-changing; Context is the right size for it. |
| Drag & drop | **@hello-pangea/dnd** | Maintained fork of react-beautiful-dnd; accessible, keyboard-usable. |
| Chart | **recharts** | Simple declarative charts for the dashboard. |

---

## 2. Setup & run (from a clean clone)

**Prerequisites:** Node 20+, a running **MySQL 8** and **Redis** locally.

### 2.1 Backend

```bash
cd backend
cp .env.example .env         # then edit DB_PASSWORD etc.
npm install
npm run migrate              # creates the `tms` database + tables
npm run seed                 # optional demo data (all users password: Password123!)
npm start                    # API on http://localhost:4000
```

In a **second terminal**, run the reminder worker:

```bash
cd backend
npm run worker               # BullMQ worker + repeatable due-date scan
```

### 2.2 Frontend

```bash
cd frontend
cp .env.example .env         # VITE_API_URL defaults to http://localhost:4000/api
npm install
npm run dev                  # app on http://localhost:5173
```

Seeded logins (if you ran `npm run seed`): `alice@example.com` (admin/owner),
`bob@example.com` (manager), `carol@example.com` (member) — all with password
`Password123!`.

---

## 3. Environment variables

### Backend (`backend/.env`)

| Var | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `NODE_ENV` | `development` / `production` |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Signing secrets (**required**) |
| `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` | Token lifetimes (e.g. `15m`, `7d`) |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis (cache + BullMQ) |
| `DASHBOARD_CACHE_TTL_SECONDS` | Dashboard cache TTL (default 60) |
| `REMINDER_CRON` | Cron for the reminder scan (default `*/15 * * * *`) |
| `REMINDER_DUE_WITHIN_HOURS` | "Due soon" horizon (default 24) |

### Frontend (`frontend/.env`)

| Var | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL |

No secrets are committed; everything sensitive is read from env vars.

---

## 4. RBAC — permission matrix

Roles are **scoped per project**: a user can be a `manager` on one project and a
`member` on another. Authorization is enforced **server-side** by the `authorize`
middleware, which loads the caller's role for the target project and checks it
against the matrix in `backend/src/modules/rbac/permissions.js`. The React UI mirrors
this matrix only to hide actions — the server always re-checks.

Non-members receive **404** (not 403) so the existence of a project isn't leaked.

| Action | Admin | Manager | Member |
|---|:---:|:---:|:---:|
| View project / tasks / comments / activity / dashboard | ✅ | ✅ | ✅ |
| Create / edit / move (reorder) tasks | ✅ | ✅ | ✅ |
| Add comments | ✅ | ✅ | ✅ |
| Assign / reassign tasks | ✅ | ✅ | ❌ |
| Delete tasks | ✅ | ✅ | ❌ |
| Update project | ✅ | ✅ | ❌ |
| Invite members | ✅ | ✅ | ❌ |
| Change member roles | ✅ | ❌ | ❌ |
| Remove members | ✅ | ❌ | ❌ |
| Delete project | ✅ | ❌ | ❌ |

The project **owner** is always kept as an `admin` and cannot be demoted or removed.

---

## 5. Data model, indexing & transactions

Tables: `users`, `projects`, `project_members`, `tasks`, `task_comments`,
`activity_log`, plus `refresh_tokens` (for refresh rotation) and `notifications`
(for the reminder job). Schema is delivered as ordered **migrations**
(`backend/src/db/migrations`), not a dump, tracked in a `schema_migrations` table.

### Foreign keys / ON DELETE

- `project_members`, `tasks`, `task_comments`, `activity_log` → **CASCADE** from
  their parent project/task (deleting a project cleanly removes its graph).
- `projects.owner_id` → **RESTRICT** (can't delete a user who still owns projects).
- `tasks.assignee_id` → **SET NULL** (deleting a user unassigns their tasks).
- `activity_log.actor_id` → **SET NULL** (preserve the audit trail if an account is
  removed).

### Indexes (and why)

| Index | Rationale |
|---|---|
| `users(email)` UNIQUE | Login lookup + enforce unique emails. |
| `project_members(project_id, user_id)` UNIQUE | One membership per user/project; also the RBAC lookup path. |
| `project_members(user_id)` | "List my projects". |
| `tasks(project_id, status, position)` | Board reads a column ordered by position. |
| `tasks(project_id, assignee_id)` | Filter a project's tasks by assignee. |
| `tasks(due_date)` | The reminder job scans by due date. |
| `task_comments(task_id, created_at)` | List a task's comments, newest first. |
| `activity_log(project_id, created_at)` | Project activity feed, newest first. |
| `notifications(task_id, user_id, due_date_snapshot)` UNIQUE | Idempotency key for reminders. |

### Transactions

Multi-step writes are atomic via a `withTransaction` helper:

- **Create project** + owner membership + activity entry.
- **Move / reorder task**: close the gap in the source column, open a slot in the
  destination, update the task, and write the activity entry — all in one
  transaction, keeping each column's `position` values contiguous (`0..n-1`).
- **Create / update / assign / delete task**, **invite / role-change / remove
  member** each write their change and the activity log together.

### Querying

List endpoints do pagination, filtering (status / assignee / priority), search,
and sorting **in SQL** (whitelisted sort columns; parameterized `LIKE` search) —
never in application memory. The dashboard uses SQL aggregation (`GROUP BY`,
conditional `SUM`) for counts by status/assignee and overdue totals.

---

## 6. Caching + invalidation

The dashboard/stats endpoint is the expensive read, so it's cached in Redis
(`dashboard:project:<id>`) using a **cache-aside** strategy:

1. On read: return the cached value if present; otherwise compute from SQL,
   store with a TTL (`DASHBOARD_CACHE_TTL_SECONDS`), and return it.
2. On any write that changes task stats (create / update / move / assign / delete
   task, or delete project), the service calls `invalidateDashboard(projectId)` to
   **delete the key**, so the next read recomputes.

TTL is a safety net; explicit invalidation keeps it correct between reads. All cache
calls are **best-effort** — if Redis is down, the API logs and falls back to the DB.

---

## 7. Background job — reminders

A **BullMQ** repeatable job (`backend/src/jobs`) scans for tasks that are **due
within 24h or overdue** (assigned, not `done`) and creates one notification row per
assignee.

- **Idempotent.** Inserts use `INSERT IGNORE` against a `UNIQUE(task_id, user_id,
  due_date_snapshot)` key, so re-running never duplicates a notification for the same
  task + due date. If a task's due date is later edited, a fresh reminder is allowed.
- **Missed runs / downtime.** The scan is **set-based and stateless**: each run
  re-evaluates every currently due/overdue task from scratch. So a run missed during
  downtime is automatically "caught up" on the next run — no backfill needed, and no
  duplicates because of the idempotency key. The schedule is registered with
  `upsertJobScheduler`, which is itself idempotent across worker restarts.
- **Configurable** via `REMINDER_CRON` and `REMINDER_DUE_WITHIN_HOURS`.

The pure classification/scan logic (`reminder.logic.js`) is decoupled from BullMQ and
the DB (repository injected) so it is unit-tested directly.

---

## 8. Security

- Passwords hashed with **bcrypt**; never stored or logged in plaintext.
- **JWT** access (short-lived) + refresh tokens; refresh tokens are stored **hashed**
  and **rotated** on use, with reuse detection (a replayed, already-rotated token
  revokes the user's tokens).
- **Rate limiting** on auth endpoints (stricter) and globally.
- **helmet** secure headers, **CORS** allow-list.
- **Zod** validation + coercion on every input; **parameterized queries only**.
- No secrets in code — all via env vars.

---

## 9. Testing

Run:

```bash
cd backend
npm test                 # unit tests — no infrastructure needed
npm run test:integration # integration tests — needs MySQL + Redis (uses a `tms_test` DB)
```

**Unit** (`tests/unit`) — the parts most worth protecting:
- **RBAC permission matrix** — every action × role, deny-by-default.
- **Reminder job logic** — due/overdue classification and **idempotency** (a second
  run creates nothing new).

**Integration** (`tests/integration`, supertest against the real app + DB):
- **Auth flow** — register, duplicate-email conflict, login, `/me`, and refresh
  **rotation + reuse rejection**.
- **Create project** — owner admin membership created atomically; non-members get
  404; **per-project roles** (manager on one project, member on another).
- **Move task with RBAC enforced** — member can create/move; member **cannot**
  delete/assign (manager can); outsider gets 404; reorder keeps positions contiguous.

`npm run test:integration` first migrates a separate `tms_test` database, then runs
the suites serially.

---

## 10. What I'd improve with more time

- Surface `notifications` via an endpoint + an in-app inbox (currently persisted rows
  only, per scope).
- Move refresh tokens to **httpOnly cookies** (currently localStorage — simpler, but
  more XSS-exposed; documented trade-off).
- E2E tests (Playwright) for the board drag-drop and optimistic flows.
- Code-split the frontend bundle (recharts is large) and add pagination UI for long
  boards/activity feeds.
- Dockerised `docker-compose` for app + MySQL + Redis (optional item, not included).
```
