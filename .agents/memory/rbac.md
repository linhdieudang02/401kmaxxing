---
name: RBAC Implementation
description: How role-based access control works in 401k-Maxxing — admin vs client roles, Clerk integration, DB linking.
---

## Admin email
`linhdieudang.work@gmail.com` — hardcoded in both `artifacts/api-server/src/middlewares/authMiddleware.ts` (ADMIN_EMAIL) and `artifacts/401k-maxxing/src/hooks/useRole.ts` (ADMIN_EMAIL).

## Backend auth middleware
`artifacts/api-server/src/middlewares/authMiddleware.ts` exports:
- `requireAuth` — 401 if not signed in
- `requireAdmin` — 403 if not admin email (calls Clerk API via `createClerkClient`)
- `requireClientAccess` — admin passes; clients must own the resource (clerkUserId match or email match)
- `getUserEmail(userId)` — async Clerk API call to get primary email

Uses `createClerkClient` from `@clerk/express` (not `@clerk/backend` — it's re-exported).

## Client-to-Clerk linking
`GET /api/me/client` in `artifacts/api-server/src/routes/me.ts` auto-links on first login:
1. Looks up client by `clerkUserId`
2. Falls back to email match, updates `clerkUserId` in place
3. Returns `{ role: "admin" }` for admin or `{ role: "client", clientId, ... }` for linked client

## DB schema
`lib/db/src/schema/clients.ts` has `clerkUserId: text("clerk_user_id")` (nullable). After changing this schema, must run `pnpm run typecheck:libs` to rebuild declarations before `api-server` typecheck passes.

## Frontend useRole hook
`artifacts/401k-maxxing/src/hooks/useRole.ts` — uses Clerk `useUser` for email check, then React Query to fetch `/api/me/client` for client users. Returns `{ role: "admin"|"client"|"unauthenticated"|null, myClient, isLoading }`.

## Route access rules
- `GET/POST /clients` → admin only
- `DELETE /clients/:clientId` → admin only
- `GET/PUT /clients/:clientId` and all sub-routes → auth + client owns resource
- Dashboard, Signals, Backtesting pages → only visible in admin nav (not API-protected, just hidden from client nav)

**Why:** Admin needs full CRUD; clients should only see/modify their own portfolio.
