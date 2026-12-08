# OpsPulse

[![CI](https://github.com/SPWebDesigns/ops-pulse/actions/workflows/ci.yml/badge.svg)](https://github.com/SPWebDesigns/ops-pulse/actions/workflows/ci.yml)
![Angular](https://img.shields.io/badge/Angular-22-dd0031?logo=angular)
![NestJS](https://img.shields.io/badge/NestJS-12-e0234e?logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

**Admin & analytics dashboard for an e-commerce operation.** Revenue, orders, inventory and customers in one place, with role-based access for the operations team.

Built with **Angular 22** (signals, zoneless, signal forms, `httpResource`) and **NestJS 12** (Drizzle ORM, PostgreSQL), tested with **Vitest** and **Playwright**, and shipped with **Docker** and **GitHub Actions**.

![Dashboard](docs/screenshots/dashboard-light.png)

<table>
  <tr>
    <td><img src="docs/screenshots/dashboard-dark.png" alt="Dark mode" /></td>
    <td><img src="docs/screenshots/order-detail.png" alt="Order detail drawer" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/products.png" alt="Products with inline stock editing" /></td>
    <td align="center"><img src="docs/screenshots/mobile.png" alt="Mobile layout" width="260" /></td>
  </tr>
</table>

## Features

- **KPI overview** — revenue, orders, average order value and new customers, each compared with the previous period (7 / 30 / 90 days).
- **Charts** — daily revenue vs previous period, sales by category, orders by status, top products.
- **Orders** — debounced search, status filter, pagination, detail drawer and a server-enforced fulfilment state machine (`pending → paid → shipped → delivered`, with cancel/refund paths).
- **Products** — category and low-stock filters, inline stock editing with optimistic updates.
- **Customers** — ranked by lifetime value.
- **Role-based access** — `admin`, `manager`, `viewer`. Enforced by the API and reflected in the UI.
- **Dark mode**, responsive layout, accessible markup (labelled controls, `aria-pressed`, dialog roles).

## Architecture

```
apps/
├── api/   NestJS 12 · Drizzle ORM · PostgreSQL / PGlite · JWT · Zod · OpenAPI
└── web/   Angular 22 · Tailwind CSS 4 · Chart.js · Vitest · Playwright
```

```mermaid
flowchart LR
  Browser -->|/api| Nginx
  Nginx -->|static| SPA[Angular SPA]
  Nginx -->|proxy| API[NestJS API]
  API --> DB[(PostgreSQL)]
```

### Key decisions

| Decision | Why |
| --- | --- |
| **Secure-by-default auth** | A global guard requires a JWT on every route; `@Public()` opts out and `@Roles()` narrows. New endpoints can't be exposed by accident. |
| **Zod at the edges** | One schema validates env vars at boot, request bodies and query strings, and generates the OpenAPI body schema. |
| **Drizzle + PGlite for dev/test** | Same SQL migrations run on embedded Postgres (WASM) locally and in tests, and on real Postgres in Docker/CI. Clone and run with no database setup. |
| **Order state machine as data** | Transitions live in one table that is unit-tested, enforced in a row-locked transaction, and returned to the UI as `allowedTransitions`. |
| **Signals end to end** | `httpResource` refetches when filters change and cancels stale requests; there's no manual subscription management. Zoneless change detection, `OnPush` everywhere. |
| **Signal Forms** | The login form uses Angular 22's signal-based forms with schema validation. |
| **Deterministic seed** | A seeded PRNG generates 180 days of realistic orders, so demos, tests and screenshots are reproducible. |

## Getting started

Requires Node.js 22.12+.

```bash
npm run install:all

# terminal 1: API on :3000 (embedded Postgres, auto-migrated and seeded)
cp apps/api/.env.example apps/api/.env
npm run dev:api

# terminal 2: web on :4200
npm run dev:web
```

Open http://localhost:4200 and sign in with a demo account (password `OpsPulse!2026`):

| Role | Email | Can |
| --- | --- | --- |
| Admin | `admin@opspulse.dev` | everything |
| Manager | `manager@opspulse.dev` | update orders and stock |
| Viewer | `viewer@opspulse.dev` | read only |

API docs (Swagger UI): http://localhost:3000/api/docs

### With Docker (PostgreSQL + API + Nginx)

```bash
docker compose up --build
# → http://localhost:8080
```

## Testing

| Layer | Tool | What's covered |
| --- | --- | --- |
| API unit | Vitest | KPI math, period windows, order state machine, password hashing |
| API integration | Vitest + Supertest | Full HTTP stack against a real (embedded) Postgres: auth, validation, RBAC, analytics, orders, products |
| Web unit | Vitest + TestBed | Auth store and interceptor, signal-form validation, KPI card, chart configs, formatters |
| End to end | Playwright | Login flows, dashboard range switching, RBAC in the UI, order fulfilment, restocking, mobile nav |

```bash
npm test        # API unit + integration, web unit
npm run e2e     # Playwright (starts API and web automatically)
```

CI runs lint, type-checks, all test suites, an extra API run against a real PostgreSQL service container, and the Playwright suite on every push and PR.

## Project structure

```
apps/api/src
├── analytics/    KPIs, time series, breakdowns (SQL aggregation)
├── auth/         JWT login, global guard, roles, scrypt hashing
├── orders/       list/detail, status transitions
├── products/     catalog, stock updates
├── customers/    lifetime value ranking
├── database/     Drizzle schema, connection (PG / PGlite), seed
└── common/       Zod pipe and OpenAPI helpers

apps/web/src/app
├── core/         auth store, interceptor, guards, theme, models
├── shared/       chart wrapper, pagination, badges, formatting
├── layout/       app shell
└── features/     dashboard, orders, products, customers, login
```

## License

MIT
