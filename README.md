# 401k-Maxxing

401k-Maxxing is a regime-aware ETF portfolio optimization and rebalance dashboard for advisors managing retirement portfolios.

## What it does

- Tracks multiple client portfolios and their holdings
- Monitors live market regime signals
- Suggests and records rebalance actions
- Runs historical backtests across past regime periods
- Shows portfolio performance, drift, and allocation changes over time
- Supports onboarding new clients and adding holdings

## Main pages

- `/` — landing page
- `/dashboard` — firm-wide overview
- `/clients` — client list
- `/clients/new` — onboard a new client
- `/clients/:clientId` — client detail view
- `/backtest` — historical regime backtesting
- `/etfs` — ETF universe
- `/regimes` — market regime history
- `/signals` — pending rebalance signals

## Stack

- Frontend: React + Vite
- Backend: Express
- Database: PostgreSQL
- ORM: Drizzle

## Data model

The app stores:

- ETFs
- Clients
- Holdings
- Allowed ETFs per client
- Market regimes
- Optimization runs
- Signals
- Performance snapshots
- Reports

## Development

- Web app: `artifacts/401k-maxxing`
- API server: `artifacts/api-server`
- Seed script: `scripts/src/seed.ts`

## Notes

The app is built around regime-aware investing, so allocations and backtests change based on market conditions like bull markets, recessions, high inflation, and rate cuts.
