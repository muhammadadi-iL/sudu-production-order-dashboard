# Production Order Dashboard — SuDu AI Full Stack Pre-Task

A small but production-minded module for an AI-driven ERP/MES platform: manufacturing managers can **view, create and update production orders** from a responsive, accessible Vue 3 dashboard backed by a validated Express REST API and SQLite.

![Dashboard desktop](docs/dashboard-desktop.png)

| Tablet (768) | Mobile (390) |
| --- | --- |
| <img src="docs/dashboard-tablet.png" alt="Dashboard on tablet" width="330" /> | <img src="docs/dashboard-mobile.png" alt="Dashboard on mobile" width="260" /> |

![Due date range picker](docs/date-range-picker.png)

![New order modal with themed calendar](docs/new-order-modal.png)

| Sign in (desktop) | Sign in (mobile) |
| --- | --- |
| <img src="docs/login.png" alt="Sign in" width="420" /> | <img src="docs/login-mobile.png" alt="Sign in on mobile" width="200" /> |

**Responsive.** Verified at 390, 768, 1024, 1440 and 1920 px with no horizontal page scroll: the orders table becomes two-column cards on tablets and single cards on phones, the date picker becomes a bottom/centred sheet below 1100 px, and controls are at least 44 px tall on touch layouts. The header uses the official SuDu logo (`frontend/public/sudu-logo.png`, committed locally). Theme toggle (sun/moon) lives in the header and on the sign-in screen.

| Layer | Stack |
| --- | --- |
| Frontend | Vue 3 (`<script setup>`), **Pinia**, Vite, hand-written CSS, self-hosted fonts (Bricolage Grotesque, Instrument Sans, JetBrains Mono via `@fontsource`) |
| Backend | Node.js, **Express 4**, better-sqlite3 (SQLite), JWT (`jsonwebtoken`), helmet, cors, express-rate-limit |
| Tests | Jest + Supertest (backend, 43 tests), Vitest + Vue Test Utils (frontend, 44 tests) |

**Everything in the brief is implemented**, including the optional extras: JWT authentication, a mock AI priority score, and pagination/filtering for scale. Live demo (SPA + API on Vercel): https://sudu-production-order-dashboard.vercel.app — demo login **`manager` / `manager123`**.

---

## Branches

| Branch | Role |
| --- | --- |
| **`main`** | Default / stable branch for the assessment submission. README screenshots use the **dark** control-room theme. |
| **`develop`** | Deployment and iteration branch (Vercel). Same README text as `main`; README screenshots use the **light** theme. Feature work for hosting landed here first. |

Clone either branch the same way (`git checkout main` or `git checkout develop`). App behaviour is the same; only the documented screenshot theme differs.

## Quick start

Requires **Node.js 18+** (developed on Node 24) and npm 9+.

```bash
git clone https://github.com/muhammadadi-iL/sudu-production-order-dashboard.git
cd sudu-production-order-dashboard
npm install            # installs both workspaces (backend + frontend)
npm run seed           # creates backend/data/orders.db with 12 demo orders
npm run dev            # API on :3001, Vite dev server on :5173
```

Open <http://localhost:5173> and sign in with the pre-filled demo credentials **`manager` / `manager123`**.

### Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs backend (Jest) and frontend (Vitest) suites |
| `npm run test:backend` / `npm run test:frontend` | Run one suite |
| `npm run build && npm start` | Builds the SPA and serves it **and** the API from one process on <http://localhost:3001> |
| `npm run seed -w backend -- --force` | Wipes and reseeds demo data |

Configuration is via environment variables (see [`backend/.env.example`](backend/.env.example)). Set `AUTH_ENABLED=false` to explore the API without tokens. In `NODE_ENV=production` the server refuses to start with the default `JWT_SECRET`.

### API at a glance

```bash
TOKEN=$(curl -s -X POST localhost:3001/api/auth/login -H 'content-type: application/json' \
  -d '{"username":"manager","password":"manager123"}' | jq -r .token)

curl -H "Authorization: Bearer $TOKEN" 'localhost:3001/api/orders?status=Pending&page=1&pageSize=10&sortBy=dueDate&direction=asc'
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' localhost:3001/api/orders \
  -d '{"productName":"Gearbox GB-18","quantity":200,"dueDate":"2027-01-20"}'
curl -X PATCH -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' localhost:3001/api/orders/1 \
  -d '{"status":"In Progress"}'
```

| Method & path | Purpose | Success | Errors |
| --- | --- | --- | --- |
| `GET /api/orders` | Paginated list (`page`, `pageSize` ≤ 100, `status`, `dueFrom` / `dueTo` (`YYYY-MM-DD`, inclusive), `sortBy` = `dueDate\|quantity\|id`, `direction`). Returns `data` plus `meta` (`total`, `totalPages`, per-status `summary`) | 200 | 400 bad query, 401 |
| `POST /api/orders` | Create order (`productName`, integer `quantity` > 0, `dueDate` as `YYYY-MM-DD`, not in the past) | 201 + `Location` | 400 with per-field `details`, 401 |
| `PATCH /api/orders/:id` | Update status | 200 | 400, 401, 404, 409 forbidden transition |
| `POST /api/auth/login` / `GET /api/auth/config` | JWT login / is auth on? | 200 | 400, 401 |
| `GET /api/health` | Liveness probe | 200 | — |

Every error has the same shape: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "quantity", "message": "..." }] } }`. The SQL schema lives in [`backend/db/schema.sql`](backend/db/schema.sql) and the demo data in [`backend/db/seed.js`](backend/db/seed.js).

---

## Architecture

```
┌──────────────────────────── Browser (Vue 3 SPA) ────────────────────────────┐
│ App.vue ─ LoginForm · OrderForm · SummaryCards · OrderTable(+badges)         │
│            │ actions                                                          │
│        Pinia stores (auth, orders)  ──►  api/client.js (fetch, JWT, errors)  │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ JSON / HTTPS  (/api/*)
┌──────────────────────────────────────▼───────────────────────────────────────┐
│ Express app (createApp factory, dependencies injected)                       │
│  helmet · cors · rate-limit · JSON body limit                                │
│  routes ─► validators ─► OrderService ─► OrderRepository ─► SQLite (WAL)     │
│  (HTTP)    (input)       (rules, status    (the only code    production_orders│
│                           workflow, AI      that knows SQL)  + indexes        │
│                           priority score)                                    │
│  middleware: JWT auth · central error handler (AppError → HTTP status)       │
└──────────────────────────────────────────────────────────────────────────────┘
```

Layering is deliberate (SOLID): routes only translate HTTP, validators own input rules, `OrderService` owns business rules and is framework-free, and `OrderRepository` is the only SQL boundary. `createApp({ db, config, clock })` takes every collaborator as a parameter, which makes tests hermetic (in-memory DB, frozen clock) and makes swapping the database a one-class change.

### Domain rules

* Status workflow: `Pending ⇄ In Progress → Completed`. `Completed` is terminal; illegal moves return **409**. The UI shows only valid actions (Start / Back to Pending / Complete).
* Due dates are strict calendar dates (`2026-02-30` is rejected) and cannot be in the past on creation.
* **Priority score (mock AI, 0–100)** = 40 % quantity (log-scaled, saturating at 10 000 units) + 60 % urgency (linear over a 30-day horizon; overdue = max). Completed orders score 0. It is computed on read, not stored, because it depends on "today". It is intentionally deterministic and explainable — it is the seam where a real model could later be plugged in behind `computePriorityScore`.

### Due-date range filter

The orders toolbar has a custom Vue 3 **date range picker** (presets: Today, Yesterday, Last 7/30 Days, This/Last Month, Next 7/30 Days, Custom Range; two calendars with month/year dropdowns; Clear and Apply). Applying it sends `dueFrom`/`dueTo` to `GET /api/orders`; the status tabs and counts then reflect that range too. It is hand-built (no jQuery/moment) so it stays accessible, keyboard-operable (Esc closes, all days are buttons) and themed to the dashboard. Presets use the browser's local calendar day.

## Technical choices (and why)

| Choice | Rationale |
| --- | --- |
| **Vue 3 + Pinia** | Vue 3 Composition API with `<script setup>` is the current standard; Pinia is the official store, far less boilerplate than Vuex, with first-class devtools and testability. |
| **Vite** | Instant dev server, simple production build, native Vitest integration. |
| **Express 4** | Recommended in the brief, ubiquitous, easy for any teammate to read. Version 4 chosen over 5 for maximum ecosystem stability. |
| **SQLite via better-sqlite3** | Zero-ops, transactional, fast synchronous driver; ideal for a self-contained prototype. Schema uses `CHECK` constraints so the database itself rejects bad data even if a bug bypasses the validators. Portable SQL means a PostgreSQL migration is straightforward (see below). |
| **Hand-written validators** | Rules are small and explicit; avoids a dependency. Would move to Zod/JSON-Schema once the API surface grows. |
| **jsonwebtoken** | Stateless auth that scales horizontally. Demo uses a single configured user; real deployments would use the platform's identity provider. |
| **helmet / cors / express-rate-limit** | Cheap, standard hardening (security headers, locked-down CORS origin, brute-force throttle on login). |
| **Jest + Supertest / Vitest + Vue Test Utils** | Supertest exercises the real Express stack in-process; Vitest shares Vite's config so frontend tests need no extra build setup. |
| **Plain CSS + @fontsource** | One stylesheet driven by CSS variables. Dark is the "control room" look; light is a cool steel-white blueprint (same amber/teal accents, no purple/cream clichés). A sun/moon toggle persists in `localStorage` (`sudu.theme`), respects `prefers-color-scheme` on first visit, and cross-fades with View Transitions (or colour transitions). Fonts are self-hosted so the app works offline and under a strict CSP. |

## Testing strategy

Pyramid, weighted towards fast tests that fail with a precise message:

1. **Unit — pure logic (no I/O):** validators (every rule incl. impossible dates and past dates, all errors reported at once), priority score (monotonicity, bounds, completed = 0), status workflow table. `backend/tests/orderValidator.test.js`, `priorityScore.test.js`.
2. **Integration — API against in-memory SQLite:** the real routes, validators, service, repository and error handler through Supertest. Covers create, list/pagination/filter/summary, status toggling, 400/401/404/409 paths, malformed JSON, SQL-injection attempt, and JWT flows. `orders.api.test.js`, `auth.test.js`. A frozen clock keeps date-dependent rules deterministic.
3. **Frontend:** component test (table renders required columns, workflow-appropriate actions, ARIA labels, emits events) and store tests (load, error capture, status update + refresh) with the API module mocked. `frontend/tests/`.
4. **Manual/E2E check performed:** built SPA served by the API, logged in, created an order and advanced its status in a real browser (headless Chrome).

Not covered (next steps): Playwright E2E in CI, load tests (k6) on `GET /api/orders` with 1M rows, contract tests when the service is split.

Run with coverage: `npm run test -w backend -- --coverage`.

## Scalability

**What is already in place for "thousands of orders":**

* Default due-date listing keeps **Completed** orders after open ones so the first page stays actionable.
* Server-side **pagination** (hard cap of 100/page), filtering and whitelisted sorting — the browser never receives the full table.
* **Indexes** on `(status, due_date)` and `due_date` matching the dashboard queries; per-status counts come from one grouped query.
* Prepared statements, WAL mode (readers don't block the writer), request body size limit, and rate limiting on login.
* **Stateless API** (JWT, no server sessions): any number of instances can run behind a load balancer.
* Priority score computed on read from two columns, so there is no write amplification or stale data.

**Improvements I would make next, in order:**

1. Move to **PostgreSQL** once more than one writer instance is needed (only `OrderRepository` + `schema.sql` change). Add **keyset pagination** (`WHERE (due_date, id) > (?, ?)`) for deep pages and a partial index on open orders.
2. **Cache** hot reads (the status summary, first page) in Redis with short TTLs and invalidate on write; add `ETag` / conditional GETs.
3. **Optimistic concurrency** (`version` column / `If-Match`) so two managers can't silently overwrite each other's status change.
4. **Push updates** (SSE/WebSocket) instead of re-fetching, and an **audit log** of status changes.
5. Run behind **nginx / a cloud load balancer** with TLS, serve the SPA from a CDN, and add structured logging, metrics (Prometheus/OpenTelemetry) and health/readiness probes.

### Evolving to microservices / a distributed system

The module boundaries are already the seams of a service split:

* **Order Management Service** — owns `production_orders` and exposes the same REST contract. It is today's `routes → service → repository` stack lifted into its own deployable with its own PostgreSQL database (database-per-service; no other service reads its tables).
* **Identity/Auth Service (or an existing IdP)** — issues JWTs; the order service only verifies them (public-key/JWKS), which is what `requireAuth` already does.
* **Scheduling/Priority Service** — `computePriorityScore` becomes a service/ML model that consumes order events and publishes scores; the API stays unchanged because the score is already a derived field.
* **API gateway / BFF** in front for routing, auth offload and rate limiting; the Vue SPA keeps talking to a single origin.
* **Event backbone (Kafka/RabbitMQ/NATS):** the order service publishes `OrderCreated` / `OrderStatusChanged` using the **transactional outbox** pattern (write the event in the same DB transaction, relay asynchronously) so inventory, MES shop-floor, notification and analytics services can react without synchronous coupling and without dual-write bugs. Cross-service workflows (e.g. reserve materials → start production) would use **sagas** with compensating actions.
* Operationally: containerise each service, independent CI/CD, correlation IDs in logs, idempotency keys on `POST` so retries are safe.

## Assumptions

* Single role: an authenticated **manufacturing manager** who may view, create and update any order; one demo user configured by environment variables (no registration, no per-user ownership).
* Order IDs are DB integers displayed as `PO-0001`; the numeric `id` is used in URLs.
* Due dates are calendar dates (no time-of-day). "Today" uses the **server local calendar date** (and the browser local date in the form) so managers near UTC offsets are not blocked around midnight. Creating an order due in the past is rejected.
* Quantity is a whole number of units, 1 to 1,000,000 (JSON numbers or digit-only strings are accepted).
* "Update status" means moving along the workflow above; the brief's Pending ⇄ In Progress toggle is supported, plus completion. Completed orders are final.
* The mock AI score is a heuristic, not a trained model, and uses a 30-day urgency horizon and 10,000-unit saturation chosen for the demo.
* The assessment ships as a single deployable (`npm run build && npm start`) and is also hosted on Vercel from `develop` (SPA + serverless API; SQLite under `/tmp` for the demo). For durable production data, set `JWT_SECRET`, `CORS_ORIGIN`, and a persistent `DB_PATH` (or move to Postgres).

## Accessibility & responsiveness

Skip link; semantic landmarks (`header`, `main`, `section`, `nav`); real `<table>` with caption and `scope` attributes; visible focus rings; every input has a `<label>`, errors are tied via `aria-describedby`/`aria-invalid` and announced with `role="alert"`; status changes are announced through an `aria-live` region; action buttons carry descriptive `aria-label`s; filter tabs use `aria-pressed`; the New order dialog traps focus and closes on Escape/backdrop; everything works with the keyboard alone. Layout is verified at 390 / 768 / 1024 / 1440 / 1920 px with no horizontal page scroll: the table becomes labelled cards under 900 px (two columns on tablet, one on phone), the date picker becomes a sheet under 1100 px, and touch controls are at least 44 px tall.

Boot, first list fetch, Sign in, Create order and status updates use a branded spinner / skeleton / in-button spinner instead of bare "Loading..." text, so the layout does not jump.

## For non-technical stakeholders: how this supports automating 80 % of routine operations

Today, a production manager often tracks orders across spreadsheets, chat messages and memory, then spends hours each week deciding what to build first and chasing status updates. This dashboard replaces that manual coordination with a single live list of every production order, where a new order takes seconds to enter, mistakes (such as a zero quantity or an impossible date) are blocked before they cause problems, and every order moves through a clear Pending → In Progress → Completed path. On top of that, the built-in priority score shows the order of work — large, urgent orders rise to the top automatically — so managers stop spending time on routine sorting and reporting and focus on exceptions and decisions. It is a small first step, but it is the foundation SuDu AI needs: clean, structured, trustworthy data flowing through one place, which is exactly what is required to let automation and AI take over the repetitive 80 % of daily operations.

## Project layout

```
backend/
  db/schema.sql, db/seed.js
  src/{config,db,middleware,repositories,routes,services,utils,validators}, app.js, server.js
  tests/
frontend/
  src/{api,components,stores,assets}, App.vue, main.js
  tests/
docs/  (screenshots: dashboard, mobile, date range picker, new-order modal, sign-in)
```

---


## Deploy (Vercel)

On the **`develop`** branch the SPA **and** the Express API deploy together on Vercel:

* Frontend: static build from `frontend/dist`
* API: serverless function at [`api/index.js`](api/index.js) (rewrites `/api/*`)
* SQLite file is under `/tmp` (demo only — data can reset on cold starts). For durable storage later, point `DB_PATH` at a mounted volume (Render) or move to Postgres/Turso.

Live demo: https://sudu-production-order-dashboard.vercel.app  
Demo login: **`manager` / `manager123`**

### Optional: split API onto Render

## Deploy (Vercel + Render)

SQLite needs a persistent disk, so the **SPA goes on Vercel** and the **Express API on Render** (Blueprint: [`render.yaml`](render.yaml)). Local `npm run build && npm start` (single process) still works unchanged.

### 1. API on Render

1. Push this branch and in [Render](https://render.com) create a **Blueprint** from the repo (`render.yaml`), or a Node web service with:
   - **Build:** `npm install && npm run seed -w backend`
   - **Start:** `npm run start -w backend`
   - **Disk:** mount `/var/data`, set `DB_PATH=/var/data/orders.db`
2. Set `NODE_ENV=production`, a strong `JWT_SECRET`, and leave `CORS_ORIGIN` for step 3.
3. Note the API URL, e.g. `https://sudu-production-order-api.onrender.com`.

### 2. SPA on Vercel

1. In team [adilm0616-2122](https://vercel.com/adilm0616-2122) → **Add New… → Project**, import `muhammadadi-iL/sudu-production-order-dashboard`. Root Directory = repo root (uses [`vercel.json`](vercel.json): build frontend workspace → `frontend/dist`).
2. Set **Production Branch** to **`develop`** while iterating (or leave `main` and open a Preview from `develop`).
3. Environment variable:
   - `VITE_API_BASE_URL` = `https://sudu-production-order-api.onrender.com` (no trailing slash)
4. After the first Vercel URL exists, set Render `CORS_ORIGIN` to that origin (comma-separate preview URLs if needed), then redeploy the API.

Demo login stays **`manager` / `manager123`**. Free Render services can sleep when idle — the first request after sleep may take a few seconds.

## How this maps to the evaluation criteria

| Criterion | How this submission addresses it |
| --- | --- |
| **1. Code quality** | Layered backend (`routes → validators → OrderService → OrderRepository`), injected `createApp({ db, config, clock })`, Pinia stores with a thin API client, shared date utilities, and CSS variables for theming. Deliberate DRY (one `DateRangePicker` for range + single-date; shared `ensureSeed`). |
| **2. Functionality** | List (filter / sort / paginate / summary tabs), create (modal + validation), status update (Pending ⇄ In Progress → Completed with 409 on illegal moves). Verified locally and on the live demo. |
| **3. Scalability** | Server-side pagination (cap 100), indexes, status summary query, completed-last ordering, JWT for horizontal scale. README covers Postgres migration, caching, LB, and a microservices/outbox split. |
| **4. Testing** | 43 backend (Jest/Supertest) + 44 frontend (Vitest) tests; pyramid described under [Testing strategy](#testing-strategy); hermetic DB + frozen clock for date rules. |
| **5. Documentation** | Setup, technical choices, architecture, scalability, assumptions, stakeholder paragraph, branches, deploy notes, and this evaluation + AI log. |
| **6. Leadership / ownership** | Explicit product decisions (workflow + Complete, local calendar dates, priority formula, dark/light theme, Vercel demo trade-offs on `/tmp` SQLite) with rationale in Technical choices / Assumptions — not just “whatever compiled”. |
| **7. Bonus** | JWT auth, mock AI priority score, live deploy on Vercel, date-range filter, accessible create modal, theme toggle, branded loading states. |

---

## AI Usage Log

**Author / owner:** [Muhammad Adil](https://github.com/muhammadadi-iL) (`muhammadadi-iL`).  
**AI tool:** Cursor AI Pro (agent / pair-programmer in the editor). No ChatGPT web chat and no GitHub Copilot autocomplete were used for this submission.

**How AI was used (honest split):** I treated Cursor as an accelerator for scaffolding, repetitive wiring, and mechanical refactors — roughly **~30%** of the effort. Architecture, product rules, review, rejection of weak output, and the final shape of the repo are mine — roughly **~70%**. Every commit is under my Git identity (`Muhammad Adil <adilm0616@gmail.com>`). I did not paste an entire generated project unread; I steered prompts, ran tests, fixed edge cases, and rewrote UI/docs when the agent’s first pass was generic or wrong.

Using AI is encouraged in the brief; the log below is the audit trail of *how* I applied it, not a claim that the agent owns the work.

### 1. Orientation — extract requirements from the Lark brief

**Exact prompt (condensed):**

> Open the SuDu Full Stack Developer pre-task wiki, capture every requirement (frontend, backend, testing, docs, optional JWT/AI, AI Usage Log, evaluation criteria), and give me a checklist I can implement against. Do not start coding yet.

**Relevant output received:** A structured checklist: Vue 3 + Pinia table/create/status; Express GET/POST/PATCH; SQLite; validation and HTTP errors; ≥2 backend tests + strategy; scalability/microservices notes; README sections including stakeholder paragraph and AI Usage Log; optional JWT, priority score, deploy.

**How I incorporated / modified it:** I used the checklist as the acceptance list for the repo. I decided the stack details myself (Vite monorepo, better-sqlite3, Jest + Vitest, hand-written CSS rather than a UI kit) and ordered the work: schema and API contracts first, then UI, then polish.

### 2. Core module — first vertical slice

**Exact prompt (condensed):**

> Implement a Production Order Dashboard as an npm-workspaces monorepo: Express + SQLite API with validation and status workflow; Vue 3 + Pinia SPA for list/create/status; seed data; tests; README skeleton. Prefer clear layers over clever shortcuts.

**Relevant output received:** App factory, repository/service split, JWT login, priority score helper, Pinia stores, basic table/form, initial Jest/Vitest suites, draft README.

**How I incorporated / modified it:** Kept the layering and factory injection (they match how I want this to scale). I tightened domain rules the agent under-specified: Pending ⇄ In Progress with Completed terminal + 409, local calendar “today”, digit-only quantity strings, unsafe order ids rejected, and DB `CHECK` constraints as a second line of defence. I renamed and trimmed generated noise until the public API matched the brief exactly.

### 3. Product / UX passes (modal, calendars, theme, loading)

**Exact prompts (examples, condensed):**

> Replace the inline create bar with an accessible modal (Esc, backdrop, focus trap) in the dark control-room theme.  
> Reuse the due-date range picker as a single-date picker inside create.  
> Add light/dark theme toggle (persist + prefers-color-scheme, no flash). Replace bare “Loading…” with branded spinners/skeletons.

**Relevant output received:** `OrderDialog` / modal CSS, `DateRangePicker` `single` mode, theme store + `theme-init.js`, boot/skeleton/busy-button loading.

**How I incorporated / modified it:** I directed the visual language (navy/teal/amber; light “daylight blueprint”, not purple/cream defaults), rejected layout that still felt like a dashboard collage, and re-checked a11y (focus restore, 44px touch targets, ACTIONS column header). Screenshots and responsive passes were verified in a real browser before I accepted them.

### 4. Deploy on Vercel (`develop`)

**Exact prompt (condensed):**

> Deploy this so there is a public URL. Prefer my Vercel team; keep assessment work on `develop`, leave `main` as the default GitHub branch.

**Relevant output received:** `vercel.json`, serverless `api/index.js` wrapping Express, `/tmp` SQLite + seed-on-cold-start, Git-connected project under `adilm0616-2122`.

**How I incorporated / modified it:** I accepted same-origin `/api` on Vercel for a working demo, documented the `/tmp` durability limit honestly, and kept `main` as the stable default with dark-theme docs screenshots while `develop` carries light-theme screenshots and hosting experiments.

### 5. What I did *without* asking the model to invent

These were deliberate ownership calls, not “whatever the agent emitted”:

* Status workflow and which buttons the UI exposes  
* Priority score formula (explainable mock AI, computed on read)  
* Pagination / filter / sort contract and completed-last listing  
* Testing pyramid emphasis (validators + API integration first)  
* Stakeholder paragraph aimed at SuDu’s “automate 80% of routine ops” story  
* Refusing to treat AI output as final when tests, axe, or screenshots disagreed  

### Tools explicitly not used

ChatGPT (chat.openai.com), Copilot tab-complete, and other AI tools outside Cursor AI Pro — **not used**.

### Live demo (optional deliverable)

https://sudu-production-order-dashboard.vercel.app — credentials **`manager` / `manager123`**.
