# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Project: 401k-Maxxing

A regime-aware ETF portfolio optimization and rebalancing platform for managing retirement-style portfolios. Supports multi-portfolio management with signals, reports, and email delivery.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── 401k-maxxing/       # React + Vite frontend
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
│   └── src/seed.ts         # Database seeder
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- `etfs` — ETF universe (14 ETFs seeded: SPY, QQQ, AGG, GLD, etc.)
- `clients` — Portfolio clients with risk profiles
- `portfolio_holdings` — Current ETF holdings per client
- `client_allowed_etfs` — ETF universe restrictions per client
- `market_regimes` — Historical and current market regime classifications
- `optimization_runs` — Mean-variance optimization outputs
- `optimized_weights` — Target weights per optimization run
- `rebalance_signals` — Rebalance action signals
- `rebalance_trades` — Individual ETF trade instructions per signal
- `performance_snapshots` — Daily portfolio performance history
- `reports` — Generated report records

## Key Features

- **Regime Detection**: Classifies market into 8 regimes (bull, bear, inflation, recession, high_rates, rate_cuts, geopolitical, neutral)
- **Portfolio Optimization**: Generates regime-adjusted target allocations per client
- **Rebalance Signals**: Computes drift scores and triggers rebalance recommendations
- **Multi-Client**: Manages multiple portfolios with different risk profiles and ETF universes
- **Dashboard**: Platform-wide AUM, pending signals, regime overview

## Routes

### Frontend (React Vite)
- `/` — Dashboard with platform overview
- `/clients` — Client list
- `/clients/new` — Create client
- `/clients/:id` — Client detail (holdings, optimization, signals, performance)
- `/etfs` — ETF universe
- `/regimes` — Market regime history
- `/signals` — Pending rebalance signals

### API (Express)
- `GET /api/dashboard/summary` — Platform dashboard stats
- `GET /api/dashboard/regime` — Current regime
- `GET/POST /api/clients` — List/create clients
- `GET/PUT/DELETE /api/clients/:id` — Client CRUD
- `GET /api/clients/:id/summary` — Client summary
- `GET/POST /api/clients/:id/holdings` — Holdings management
- `GET/PUT /api/clients/:id/allowed-etfs` — ETF universe per client
- `GET/POST /api/clients/:id/optimizations` — Run optimization
- `GET /api/clients/:id/signals` — Signal history
- `GET /api/clients/:id/performance` — Performance snapshots
- `GET /api/clients/:id/reports` — Report history
- `GET/POST /api/etfs` — ETF universe
- `GET /api/regimes` — Regime history
- `GET /api/regimes/current` — Latest regime
- `GET /api/signals/pending` — All pending signals

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Commands

- `pnpm run typecheck` — full typecheck
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API types
- `pnpm --filter @workspace/db run push` — push schema to DB
- `pnpm --filter @workspace/scripts run seed` — seed the database
- `pnpm --filter @workspace/api-server run dev` — start API server
- `pnpm --filter @workspace/401k-maxxing run dev` — start frontend
