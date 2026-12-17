# RevenueCat Integration — Soul Kindred

> **Scope:** End-to-end engineering specification for RevenueCat (`react-native-purchases` ^9.7.5 + `react-native-purchases-ui` ^9.7.5), Clerk identity binding, Convex webhook synchronization, entitlement reconciliation, and failure recovery.
> **Related Docs:** [MONETIZATION_STRATEGY.md](./MONETIZATION_STRATEGY.md) · [ENTITLEMENTS_AND_USAGE.md](./ENTITLEMENTS_AND_USAGE.md) · [KINDRED_SPARKS_ECONOMY.md](./KINDRED_SPARKS_ECONOMY.md) · [SERVICES_AND_KEYS.md](./SERVICES_AND_KEYS.md) · [REWARDS_TEST_PLAN.md](./REWARDS_TEST_PLAN.md)

---

## 1. Current Codebase Baseline & Required Hardening

Inspecting the existing repository files reveals the starting state and exact gaps to resolve before flipping `BETA_PAYMENTS_ENABLED = true`:

| File | Current State | Required Production Upgrade |
|---|---|---|
| `src/constants/features.ts` | `BETA_PAYMENTS_ENABLED = false` | Gate all RevenueCat SDK initialization and `/paywall` / `/customer-center` routes behind this flag until launch. |
| `src/services/revenuecat.ts` | Initializes `Purchases.configure({ apiKey })` anonymously; uses `ENTITLEMENT_ID = 'Soul Kindred Premium'`; sets `LOG_LEVEL.DEBUG` unconditionally. | (1) Bind Clerk user ID via `Purchases.logIn(clerkId)` after sign-in and `Purchases.logOut()` on sign-out. (2) Support canonical entitlement `'soul_plus'` with fallback alias `'Soul Kindred Premium'`. (3) Use `LOG_LEVEL.DEBUG` only in `__DEV__`, `LOG_LEVEL.WARN` in production. |
| `src/context/SubscriptionContext.tsx` | Calls `initRevenueCat()` immediately on mount before Clerk auth resolves; relies purely on client-side `CustomerInfo`; does not remove listener on unmount. | Wait for Clerk `userId` before `Purchases.logIn(userId)`; combine optimistic SDK state with authoritative Convex `api.entitlements.getMyEntitlements` query; cleanly unsubscribe listener. |
| `app/paywall.tsx` | Renders `RevenueCatUI.Paywall` and navigates back on purchase/restore. | Add crisis-blackout guard, trigger Convex entitlement refresh on purchase/restore completion, and handle `onPurchaseError` / `onDismiss` cleanly. |
| `app/customer-center.tsx` | Renders `RevenueCatUI.CustomerCenterView`. | Keep as-is; trigger entitlement refresh on dismiss. |
| `convex/schema.ts` | Has minimal `subscriptions` table (`userId`, `status`, `entitlements`, `updatedAt`) and `users.planTier`. | Expand `subscriptions` with expiration, billing period, grace period, store, and product ID; add `revenuecat_events` for webhook idempotency; add `convex/http.ts` webhook endpoint. |

---

## 2. Keys, Secrets & Environment Boundaries

Consistent with [SERVICES_AND_KEYS.md](./SERVICES_AND_KEYS.md):

| Variable | Location | Visibility | Purpose |
|---|---|---|---|
| `EXPO_PUBLIC_RC_IOS` | `.env.local` / EAS Build | Public SDK key (`appl_...`) | iOS StoreKit initialization via `react-native-purchases` |
| `EXPO_PUBLIC_RC_ANDROID` | `.env.local` / EAS Build | Public SDK key (`goog_...`) | Google Play Billing initialization via `react-native-purchases` |
| `REVENUECAT_WEBHOOK_AUTH_HEADER` | **Convex Dashboard ONLY** | **Secret** | Bearer token verifying inbound `POST /webhooks/revenuecat` requests |
| `REVENUECAT_SECRET_API_KEY` | **Convex Dashboard ONLY** | **Secret** | Optional server-to-server RevenueCat REST v2 API verification (`GET /v2/projects/{project_id}/customers/{app_user_id}`) for instant post-purchase reconciliation & support tools |

> **Security Rule:** NEVER place `REVENUECAT_WEBHOOK_AUTH_HEADER` or `REVENUECAT_SECRET_API_KEY` in `.env.local` or `EXPO_PUBLIC_*`.

---

## 3. Identity Lifecycle (Clerk ↔ RevenueCat ↔ Convex)

The **single canonical customer identifier** across all three systems is the **Clerk User ID** (`identity.subject`, e.g., `user_2abc...`):

```text
1. App Boot (unauthenticated):
   - If !BETA_PAYMENTS_ENABLED or Platform.OS === 'web' or Expo Go without Test Store key:
       → Do NOT call Purchases.configure(); run cleanly in Free mode.
   - Otherwise: configure SDK once (Purchases.configure({ apiKey })) without assuming entitlement.

2. Clerk Sign-In Resolves (userId = clerkUser.id):
   - Call Purchases.logIn(clerkUser.id) → merges any anonymous receipt and links RevenueCat app_user_id === clerkUser.id.
   - Subscribe to Purchases.addCustomerInfoUpdateListener(...).
   - Subscribe to Convex query api.entitlements.getMyEntitlements().

3. Purchase or Restore Completes on Device:
   - SDK emits updated CustomerInfo immediately (optimistic UI unlock).
   - RevenueCat backend sends signed webhook to Convex POST /webhooks/revenuecat (typically 1–5s).
   - Client optionally calls Convex action api.entitlements.syncFromRevenueCat() as a fast-path fallback if webhook hasn't landed within 3 seconds.

4. Clerk Sign-Out:
   - If SDK is configured and !customerInfo.originalAppUserId.startsWith('$RCAnonymousID:'):
       → Call Purchases.logOut() so the next user on a shared device never inherits the prior user's RevenueCat cache.

5. Account Deletion (convex/account.ts):
   - Purge Convex subscriptions & revenuecat_events rows for clerkId.
   - Warn user in-app BEFORE confirming deletion that active App Store / Google Play subscriptions must also be cancelled via Apple/Google (link to Customer Center), as deleting an app account does not automatically stop Apple/Google billing.
```

---

## 4. Entitlement & Product Configuration (RevenueCat Dashboard)

### 4.1 Entitlement Identifier Reconciliation
- **Target Canonical Entitlement ID:** `soul_plus`
- **Legacy Alias Support:** `src/services/revenuecat.ts` currently checks `'Soul Kindred Premium'`. During transition, `isPremium(info)` MUST check:
  ```ts
  export const CANONICAL_ENTITLEMENT_ID = "soul_plus";
  export const LEGACY_ENTITLEMENT_ID = "Soul Kindred Premium";

  export const isPremium = (info: CustomerInfo | null): boolean => {
    if (!info) return false;
    return Boolean(
      info.entitlements.active[CANONICAL_ENTITLEMENT_ID] ||
      info.entitlements.active[LEGACY_ENTITLEMENT_ID]
    );
  };
  ```
- In Convex webhook processing, normalize either `'soul_plus'` or `'Soul Kindred Premium'` into canonical `planTier: "soul_plus"`.

### 4.2 Offerings & Packages

| Offering ID | Package Identifier | iOS Product ID | Android Base Plan / Product ID | Entitlement |
|---|---|---|---|---|
| `default` *(current)* | `$rc_annual` *(default selected)* | `com.geekett.soulkindred.plus.annual` | `soul_plus:annual-base` | `soul_plus` |
| `default` *(current)* | `$rc_monthly` | `com.geekett.soulkindred.plus.monthly` | `soul_plus:monthly-base` | `soul_plus` |
| `founder_alumni` *(optional targeted)* | `$rc_annual` | `com.geekett.soulkindred.plus.annual.founder` | `soul_plus:annual-founder` | `soul_plus` |

---

## 5. Convex Webhook Architecture (`convex/http.ts`)

### 5.1 Endpoint Contract
- **Route:** `POST https://<deployment>.convex.site/webhooks/revenuecat`
- **Authentication:** Constant-time comparison of `Authorization` header against `process.env.REVENUECAT_WEBHOOK_AUTH_HEADER` (`Bearer <secret>`). Reject mismatches with `401 Unauthorized` without logging header values.
- **Response Contract:** Return `200 OK` immediately after committing the internal mutation (including for duplicate/already-processed events so RevenueCat does not retry indefinitely). Return `500` only on transient server failure so RevenueCat retries with exponential backoff.

### 5.2 Convex Schema Additions

```ts
// Evolved subscriptions table in convex/schema.ts
subscriptions: defineTable({
  userId: v.string(), // clerkId (RevenueCat app_user_id)
  status: v.string(), // "active" | "trialing" | "grace_period" | "canceled_active" | "expired"
  planTier: v.string(), // "free" | "soul_plus"
  entitlements: v.array(v.string()), // canonical ["soul_plus"]
  productId: v.optional(v.string()),
  store: v.optional(v.string()), // "APP_STORE" | "PLAY_STORE" | "STRIPE" | "PROMOTIONAL"
  periodType: v.optional(v.string()), // "TRIAL" | "INTRO" | "NORMAL"
  willRenew: v.optional(v.boolean()),
  currentPeriodEndMs: v.optional(v.number()),
  gracePeriodEndMs: v.optional(v.number()),
  lastEventAtMs: v.number(),
  updatedAt: v.number(),
}).index("by_userId", ["userId"]),

// Webhook idempotency & audit log (no PII, no payment card data)
revenuecat_events: defineTable({
  eventId: v.string(), // RevenueCat event.id (unique)
  userId: v.string(), // clerkId
  eventType: v.string(),
  productId: v.optional(v.string()),
  store: v.optional(v.string()),
  processedAt: v.number(),
})
  .index("by_eventId", ["eventId"])
  .index("by_userId", ["userId"]),
```

### 5.3 Event Handling Matrix

| RevenueCat Event Type | `subscriptions.status` | `users.planTier` | Side Effects |
|---|---|---|---|
| `INITIAL_PURCHASE` | `period_type === "TRIAL"` ? `"trialing"` : `"active"` | `"soul_plus"` | If `period_type !== "TRIAL"` (paid purchase): credit **+150 Sparks** stipend (`idempotencyKey = "stipend:${userId}:${transactionId}"`) + **+2 Bonus Grace Days** (up to cap 5). |
| `RENEWAL` | `"active"` | `"soul_plus"` | Credit **+150 Sparks** stipend (paid renewal) + **+2 Bonus Grace Days** (cap 5). Reset monthly Voice Minutes allowance (Phase 2). |
| `CANCELLATION` | `"canceled_active"` *(if `expiration_at_ms > now`)* else `"expired"` | Keep `"soul_plus"` until `expiration_at_ms`! | Set `willRenew = false`. NEVER revoke paid time early. |
| `UNCANCELLATION` | `"active"` | `"soul_plus"` | Set `willRenew = true`. |
| `BILLING_ISSUE` | `"grace_period"` | Keep `"soul_plus"` until `grace_period_expiration_at_ms` | Surface non-intrusive billing notice in Settings (`Manage Subscription`). |
| `EXPIRATION` | `"expired"` | `"free"` | Downgrade `planTier` to `"free"`. Preserve all Journals, Passport Stamps, Sparks, and owned Boutique cosmetics. Fallback any non-owned `plusIncluded` scene to default/owned scene. |
| `PRODUCT_CHANGE` | `"active"` | `"soul_plus"` | Update `productId` and `currentPeriodEndMs`. |
| `TRANSFER` | Reconcile `transferred_from` and `transferred_to` | Update both users | Look up authoritative state via RevenueCat REST API if needed; prevent orphaned entitlement. |
| `TEST` | No-op | No-op | Record in `revenuecat_events` if needed; return `200 OK`. |

### 5.4 Out-of-Order & Duplicate Webhook Protection
1. **Duplicate Guard:** Check `revenuecat_events.withIndex("by_eventId", ...)`. If found, short-circuit and return `200 OK`.
2. **Stale Event Guard:** If `event.event_timestamp_ms < subscription.lastEventAtMs` for a status-mutating event (`CANCELLATION`/`EXPIRATION` arriving late after a fresh `RENEWAL`), ignore status overwrite (or verify live status via RevenueCat REST v2 API) so out-of-order delivery never wrongly downgrades an active subscriber.
3. **Anonymous ID Guard:** If `app_user_id` starts with `$RCAnonymousID:` (user purchased before `logIn` completed), log a non-PII warning and resolve once `SUBSCRIBER_ALIAS` / `TRANSFER` arrives after `Purchases.logIn(clerkId)`.

---

## 6. Client Resilience & Edge Cases

- **Offline Startup:** RevenueCat SDK caches the latest `CustomerInfo` locally; Convex client caches subscriptions. Users keep access while offline without flashing locked UI.
- **Web & Expo Go:** `initRevenueCat()` detects web or missing native store cleanly and degrades to Free mode without throwing unhandled rejections.
- **Zero-PII Logging:** Never log `CustomerInfo`, receipts, emails, or tokens in production (`devLog` / `devWarn` only; Sentry `scrubEvent` strips all user/request payloads).
