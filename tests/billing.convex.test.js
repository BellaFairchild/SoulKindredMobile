import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import {
    evaluateContributionMargin,
    isValidBoundClerkUserId,
    MONTHLY_SPEND_CAP_USD,
    MONTHLY_VOICE_ALLOWANCE_SECONDS,
    verifyRevenueCatWebhookAuth,
} from "../convex/lib/billing";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });

const setupUser = async (user, name = "Alex") => {
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    await user.mutation(api.companions.completeCreator, {
        userName: name,
        name: "Kindred",
        appearancePresetId: "hearthlight",
        voiceProfileId: "inworld_serenity",
        personaPreset: "Best Friend",
        memoryConsent: true,
    });
    return await user.mutation(api.conversations.getOrCreate);
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

test("unit-economics 60% CAD margin gate, webhook auth, and Clerk ID binding enforce launch guardrails", () => {
    // Normal Inworld + LiveKit + LLM usage (~$1.90 USD/mo) passes >=60% contribution margin on Plus Monthly & Annual
    const healthyMonthly = evaluateContributionMargin({
        planKey: "plus_monthly",
        monthlyVariableCostUsd: 1.9,
        usdToCadRate: 1.38,
    });
    expect(healthyMonthly.meetsLaunchGate).toBe(true);
    expect(healthyMonthly.contributionMarginPct).toBeGreaterThanOrEqual(60);

    const healthyAnnual = evaluateContributionMargin({
        planKey: "plus_annual",
        monthlyVariableCostUsd: 1.9,
        usdToCadRate: 1.38,
    });
    expect(healthyAnnual.meetsLaunchGate).toBe(true);
    expect(healthyAnnual.contributionMarginPct).toBeGreaterThanOrEqual(60);

    // Runaway usage ($4.50 USD/mo) fails the 60% gate on both monthly & annual
    const runawayMonthly = evaluateContributionMargin({
        planKey: "plus_monthly",
        monthlyVariableCostUsd: 4.5,
        usdToCadRate: 1.38,
    });
    expect(runawayMonthly.meetsLaunchGate).toBe(false);
    expect(runawayMonthly.contributionMarginPct).toBeLessThan(60);

    // Constant-time webhook auth verification supports Bearer and exact token, rejects mismatches
    expect(verifyRevenueCatWebhookAuth("Bearer rc_secret_123", "rc_secret_123")).toBe(true);
    expect(verifyRevenueCatWebhookAuth("rc_secret_123", "rc_secret_123")).toBe(true);
    expect(verifyRevenueCatWebhookAuth("Bearer wrong_secret", "rc_secret_123")).toBe(false);
    expect(verifyRevenueCatWebhookAuth(null, "rc_secret_123")).toBe(false);
    expect(verifyRevenueCatWebhookAuth("Bearer rc_secret_123", "")).toBe(false);

    // Anonymous RevenueCat IDs must be rejected
    expect(isValidBoundClerkUserId("user_2abc123")).toBe(true);
    expect(isValidBoundClerkUserId("$RCAnonymousID:987654321")).toBe(false);
    expect(isValidBoundClerkUserId("")).toBe(false);
});

test("sandbox purchase, cancel, expiration, and server-verified restore lifecycle preserves user data", async () => {
    const t = setup();
    const user = tester(t, "user_billing_lifecycle");
    await setupUser(user, "Maya");

    const now = Date.now();
    const futureExp = now + 30 * 24 * 60 * 60 * 1000;

    // Default free state
    const initial = await user.query(api.billing.getBillingStatus, {});
    expect(initial.tier).toBe("free");
    expect(initial.isPaidActive).toBe(false);
    expect(initial.monthlyVoiceLimitSeconds).toBe(MONTHLY_VOICE_ALLOWANCE_SECONDS.free);
    expect(initial.alwaysFreeGuarantees.length).toBeGreaterThanOrEqual(5);

    // 1. Sandbox INITIAL_PURCHASE grants Kindred Plus + 90-min voice allowance
    const purchased = await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "rc_evt_purchase_1",
        type: "INITIAL_PURCHASE",
        appUserId: "user_billing_lifecycle",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 1000,
        expirationAtMs: futureExp,
        originalTransactionId: "orig_tx_1001",
    });
    expect(purchased.outcome).toBe("applied");

    const activeStatus = await user.query(api.billing.getBillingStatus, {});
    expect(activeStatus.tier).toBe("plus");
    expect(activeStatus.status).toBe("active");
    expect(activeStatus.isPaidActive).toBe(true);
    expect(activeStatus.willRenew).toBe(true);
    expect(activeStatus.monthlyVoiceLimitSeconds).toBe(MONTHLY_VOICE_ALLOWANCE_SECONDS.plus);

    const voiceStatusPlus = await user.query(api.voice.getVoiceStatus, {});
    expect(voiceStatusPlus.monthlyLimitSeconds).toBe(MONTHLY_VOICE_ALLOWANCE_SECONDS.plus);

    // 2. CANCELLATION preserves paid access until expiresAt, setting willRenew=false
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "rc_evt_cancel_1",
        type: "CANCELLATION",
        appUserId: "user_billing_lifecycle",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 2000,
        expirationAtMs: futureExp,
    });
    const cancelledStatus = await user.query(api.billing.getBillingStatus, {});
    expect(cancelledStatus.tier).toBe("plus");
    expect(cancelledStatus.status).toBe("cancelled");
    expect(cancelledStatus.isPaidActive).toBe(true);
    expect(cancelledStatus.willRenew).toBe(false);

    // 3. EXPIRATION cleanly reverts to Free while preserving companion & memories
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "rc_evt_expire_1",
        type: "EXPIRATION",
        appUserId: "user_billing_lifecycle",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 3000,
        expirationAtMs: now - 1000,
    });
    const expiredStatus = await user.query(api.billing.getBillingStatus, {});
    expect(expiredStatus.tier).toBe("free");
    expect(expiredStatus.status).toBe("expired");
    expect(expiredStatus.isPaidActive).toBe(false);
    expect(expiredStatus.monthlyVoiceLimitSeconds).toBe(MONTHLY_VOICE_ALLOWANCE_SECONDS.free);

    // 4. Server-verified RESTORE re-activates Plus cleanly
    const restored = await t.mutation(internal.billing.reconcileStoreRestore, {
        userId: "user_billing_lifecycle",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_annual",
        store: "APP_STORE",
        environment: "SANDBOX",
        willRenew: true,
        expiresAt: futureExp,
        syncedAtMs: now + 4000,
    });
    expect(restored.applied).toBe(true);
    expect(restored.effective.tier).toBe("plus");
    expect(restored.effective.isPaidActive).toBe(true);

    // Sync action stays locked off when server billing is not enabled
    await expect(user.action(api.billing.syncSubscriptionFromServer, {})).rejects.toThrow(/disabled during beta/i);
});

test("grace period, refund revocation, webhook replay deduplication, and out-of-order reconciliation work atomically", async () => {
    const t = setup();
    const user = tester(t, "user_billing_grace_refund");
    await setupUser(user, "Jordan");

    const now = Date.now();
    const futureGrace = now + 7 * 24 * 60 * 60 * 1000;

    // Initial purchase
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_gr_1",
        type: "INITIAL_PURCHASE",
        appUserId: "user_billing_grace_refund",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "PLAY_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 1000,
        expirationAtMs: now - 5000, // period elapsed
    });

    // BILLING_ISSUE with active grace period keeps Plus active during grace window
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_gr_2",
        type: "BILLING_ISSUE",
        appUserId: "user_billing_grace_refund",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "PLAY_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 2000,
        expirationAtMs: now - 5000,
        gracePeriodExpirationAtMs: futureGrace,
    });

    const graceStatus = await user.query(api.billing.getBillingStatus, {});
    expect(graceStatus.tier).toBe("plus");
    expect(graceStatus.status).toBe("grace_period");
    expect(graceStatus.isPaidActive).toBe(true);

    // Webhook replay with exact same eventId is an idempotent no-op
    const replay = await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_gr_2",
        type: "BILLING_ISSUE",
        appUserId: "user_billing_grace_refund",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "PLAY_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 2000,
        gracePeriodExpirationAtMs: futureGrace,
    });
    expect(replay.duplicate).toBe(true);

    // REFUND immediately revokes Plus entitlement
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_gr_3",
        type: "REFUND",
        appUserId: "user_billing_grace_refund",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "PLAY_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 5000,
    });

    const refundedStatus = await user.query(api.billing.getBillingStatus, {});
    expect(refundedStatus.tier).toBe("free");
    expect(refundedStatus.status).toBe("refunded");
    expect(refundedStatus.isPaidActive).toBe(false);

    // Out-of-order stale RENEWAL (earlier timestamp than REFUND) MUST be ignored and cannot resurrect access
    const stale = await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_gr_stale_renewal",
        type: "RENEWAL",
        appUserId: "user_billing_grace_refund",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "PLAY_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 3000,
        expirationAtMs: futureGrace,
    });
    expect(stale.outcome).toBe("ignored_stale");

    const stillRefunded = await user.query(api.billing.getBillingStatus, {});
    expect(stillRefunded.tier).toBe("free");
    expect(stillRefunded.status).toBe("refunded");
    expect(stillRefunded.isPaidActive).toBe(false);

    // Anonymous RevenueCat ID webhook is cleanly ignored and never grants access
    const anon = await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_gr_anon",
        type: "INITIAL_PURCHASE",
        appUserId: "$RCAnonymousID:abc123",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 6000,
    });
    expect(anon.outcome).toBe("ignored_unmapped");
});

test("login-switch TRANSFER moves entitlements cleanly and crisis flags suppress upgrade prompts", async () => {
    const t = setup();
    const userA = tester(t, "user_transfer_a");
    const userB = tester(t, "user_transfer_b");
    await setupUser(userA, "Casey");
    const convB = await setupUser(userB, "Robin");

    const now = Date.now();
    const futureExp = now + 30 * 24 * 60 * 60 * 1000;

    // User A buys Plus
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_tr_1",
        type: "INITIAL_PURCHASE",
        appUserId: "user_transfer_a",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 1000,
        expirationAtMs: futureExp,
        originalTransactionId: "orig_tx_transfer_1",
    });

    expect((await userA.query(api.billing.getBillingStatus, {})).isPaidActive).toBe(true);
    expect((await userB.query(api.billing.getBillingStatus, {})).isPaidActive).toBe(false);

    // Login-switch on device triggers RevenueCat TRANSFER from User A -> User B
    const transfer = await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_tr_2",
        type: "TRANSFER",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: now + 2000,
        expirationAtMs: futureExp,
        originalTransactionId: "orig_tx_transfer_1",
        transferredFrom: ["user_transfer_a"],
        transferredTo: ["user_transfer_b"],
    });
    expect(transfer.outcome).toBe("transferred");

    const statusA = await userA.query(api.billing.getBillingStatus, {});
    const statusB = await userB.query(api.billing.getBillingStatus, {});
    expect(statusA.tier).toBe("free");
    expect(statusA.isPaidActive).toBe(false);
    expect(statusB.tier).toBe("plus");
    expect(statusB.isPaidActive).toBe(true);

    // Distress paywall guard: if user's latest conversation has safetyFlags, suppressUpgradePrompts MUST be true
    await t.run(async (ctx) => {
        await ctx.db.patch(convB, { safetyFlags: ["self_harm"] });
    });
    const statusBDistress = await userB.query(api.billing.getBillingStatus, {});
    expect(statusBDistress.suppressUpgradePrompts).toBe(true);
});

test("atomic usage spend caps, emergency kill switches, and account deletion purge billing records", async () => {
    const t = setup();
    const user = tester(t, "user_spend_guardrail");
    await setupUser(user, "Taylor");

    // Reserve $0.50 USD under Free cap ($0.75 USD)
    const r1 = await t.mutation(internal.billing.reserveUsageBudget, {
        userId: "user_spend_guardrail",
        operationType: "chat_completion",
        eventId: "evt_spend_1",
        reservedUnits: 1000,
        reservedCostUsd: 0.5,
    });
    expect(r1.replayed).toBe(false);
    expect(r1.status).toBe("reserved");

    // Idempotent replay does not double-reserve
    const r1Replay = await t.mutation(internal.billing.reserveUsageBudget, {
        userId: "user_spend_guardrail",
        operationType: "chat_completion",
        eventId: "evt_spend_1",
        reservedUnits: 1000,
        reservedCostUsd: 0.5,
    });
    expect(r1Replay.replayed).toBe(true);

    // Attempting to reserve another $0.30 USD exceeds Free cap ($0.75) and is blocked
    await expect(
        t.mutation(internal.billing.reserveUsageBudget, {
            userId: "user_spend_guardrail",
            operationType: "chat_completion",
            eventId: "evt_spend_over",
            reservedUnits: 500,
            reservedCostUsd: 0.3,
        })
    ).rejects.toThrow(/guardrail/i);

    // Settling r1 at actual cost $0.10 USD frees $0.40 USD headroom
    const settled = await t.mutation(internal.billing.settleUsageBudget, {
        userId: "user_spend_guardrail",
        eventId: "evt_spend_1",
        settledUnits: 250,
        settledCostUsd: 0.1,
    });
    expect(settled.status).toBe("settled");

    // Now reserving $0.30 USD succeeds cleanly, and can be released on failure
    const r2 = await t.mutation(internal.billing.reserveUsageBudget, {
        userId: "user_spend_guardrail",
        operationType: "memory_embedding",
        eventId: "evt_spend_2",
        reservedUnits: 500,
        reservedCostUsd: 0.3,
    });
    expect(r2.status).toBe("reserved");

    const released = await t.mutation(internal.billing.releaseUsageBudget, {
        userId: "user_spend_guardrail",
        eventId: "evt_spend_2",
    });
    expect(released.released).toBe(true);

    const statusBeforeKill = await user.query(api.billing.getBillingStatus, {});
    expect(statusBeforeKill.settledCostUsd).toBe(0.1);
    expect(statusBeforeKill.reservedCostUsd).toBe(0);
    expect(statusBeforeKill.monthlySpendCapUsd).toBe(MONTHLY_SPEND_CAP_USD.free);

    // Emergency paid-AI kill switch immediately blocks new reservations
    vi.stubEnv("PAID_AI_EMERGENCY_KILL_SWITCH", "true");
    await expect(
        t.mutation(internal.billing.reserveUsageBudget, {
            userId: "user_spend_guardrail",
            operationType: "chat_completion",
            eventId: "evt_spend_killed",
            reservedUnits: 100,
            reservedCostUsd: 0.05,
        })
    ).rejects.toThrow(/emergency spend guardrail/i);
    vi.stubEnv("PAID_AI_EMERGENCY_KILL_SWITCH", "false");

    // Seed a webhook event & subscription, then verify account deletion purges everything cleanly
    await t.mutation(internal.billing.processRevenueCatWebhook, {
        eventId: "evt_purge_1",
        type: "INITIAL_PURCHASE",
        appUserId: "user_spend_guardrail",
        entitlementIds: ["soul_plus"],
        productId: "kindred_plus_monthly",
        store: "APP_STORE",
        environment: "SANDBOX",
        eventTimestampMs: Date.now() + 1000,
    });

    await t.run(async (ctx) => {
        const u = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", "user_spend_guardrail"))
            .first();
        await ctx.db.patch(u._id, { deletionPending: true });
    });
    await t.mutation(internal.account.purge, { userId: "user_spend_guardrail" });
    await t.mutation(internal.account.purge, { userId: "user_spend_guardrail" });

    const remaining = await t.run(async (ctx) => ({
        subs: await ctx.db
            .query("subscriptions")
            .withIndex("by_userId", (q) => q.eq("userId", "user_spend_guardrail"))
            .collect(),
        webhooks: await ctx.db
            .query("billingWebhookEvents")
            .withIndex("by_userId", (q) => q.eq("userId", "user_spend_guardrail"))
            .collect(),
        ledger: await ctx.db
            .query("usageLedger")
            .withIndex("by_userId", (q) => q.eq("userId", "user_spend_guardrail"))
            .collect(),
    }));

    expect(remaining.subs).toHaveLength(0);
    expect(remaining.webhooks).toHaveLength(0);
    expect(remaining.ledger).toHaveLength(0);
});
