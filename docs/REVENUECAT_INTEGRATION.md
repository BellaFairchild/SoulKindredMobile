# RevenueCat Integration — SoulKindred

> Aligned with [ROADMAP.md](../ROADMAP.md) (§6–7) and [AGENTS.md](../AGENTS.md), Dec 18, 2026. Current code is the implementation contract; future ideas require verification and approval.

## Scope and approval boundary
Current code contracts: `convex/billing.ts`, `convex/lib/billing.ts`, `convex/http.ts`, `src/services/billing/revenueCatClient.ts`, `src/constants/features.ts`. Native billing OFF in private beta. Do not configure actual products, offers, credentials or production/paid services without owner approval. CAD pricing and annual trial are hypotheses in [Monetization](MONETIZATION_STRATEGY.md); Circle later, no monthly Sparks or paid grace grants.

## Identity and server reconciliation
- Clerk authenticated ID is canonical. Never purchase anonymously or merge arbitrary account receipts; verify bound store customer, signed-in account and ownership. Sign-out clears cached customer state; account switch never inherits purchases.
- Use current server subscription status/effective expiration, supported RevenueCat events and legacy tier mapping, not client-supplied unlocks. Authenticated webhook verifies secret, event ID and environment, replay/out-of-order handling; transfer/restore reconciled server-side. No raw receipts, tokens or PII in logs.
- Actual schema tables `subscriptions`, `billingWebhookEvents`, `usageLedger`; use existing validators/functions, no old snake-case tables. The server-only webhook variable is `REVENUECAT_WEBHOOK_AUTH_TOKEN` (see [services/keys](SERVICES_AND_KEYS.md)). Separate development and production credentials; public SDK keys only in mobile app.
- Trial/renewal/cancel/refund/grace/expiration and restore use store-derived status; canceled subscription remains active until verified expiry; no duplicate granting, no paid Sparks/streak repair. Account deletion does not auto-cancel store subscription; offer clear cancellation link without blocking deletion and purge eligible app data.

## Sandbox and release evidence
Test on separately approved development store sandbox before any live switch. Honest seven-day annual trial only if approved: display exact verified store price, date, terms and cancel path before start, day-five opted-in or in-app neutral reminder. Restore and manage subscriptions accessible; suppress all promotion in distress, not core free tools. Check current store offer eligibility and policy before launch.
Record actual unit/integration tests in `tests/billing.convex.test.js`, physical store devices, valid Clerk identity, webhook auth/replay/order, sandbox separated from production, restore/cancel/refund/expiry/downgrade/login switch, trial terms and >=60% paid contribution margin reviewed by owner. Keep both flags OFF if proof incomplete. No live changes by reading this document.
