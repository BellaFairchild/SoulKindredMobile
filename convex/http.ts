import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import {
    isSupportedRevenueCatEventType,
    verifyRevenueCatWebhookAuth,
} from "./lib/billing";

const http = httpRouter();

type RawRevenueCatPayload = {
    event?: {
        id?: string;
        type?: string;
        app_user_id?: string;
        entitlement_ids?: string[];
        entitlement_id?: string | null;
        product_id?: string;
        store?: string;
        environment?: string;
        event_timestamp_ms?: number;
        expiration_at_ms?: number | null;
        grace_period_expiration_at_ms?: number | null;
        original_transaction_id?: string;
        cancel_reason?: string;
        period_type?: string;
        transferred_from?: string[];
        transferred_to?: string[];
    };
};

/**
 * Authenticated RevenueCat webhook receiver.
 * - Requires REVENUECAT_WEBHOOK_AUTH_TOKEN to be configured on Convex server.
 * - Verifies Authorization header in constant time before parsing or mutating state.
 * - Delegates deduplication and out-of-order reconciliation to internal.billing.processRevenueCatWebhook.
 */
http.route({
    path: "/webhooks/revenuecat",
    method: "POST",
    handler: httpAction(async (ctx, request) => {
        const expectedSecret = process.env.REVENUECAT_WEBHOOK_AUTH_TOKEN;
        if (!expectedSecret) {
            return new Response(
                JSON.stringify({ ok: false, error: "webhook_not_configured" }),
                { status: 503, headers: { "Content-Type": "application/json" } }
            );
        }

        const authHeader = request.headers.get("authorization");
        if (!verifyRevenueCatWebhookAuth(authHeader, expectedSecret)) {
            return new Response(
                JSON.stringify({ ok: false, error: "unauthorized" }),
                { status: 401, headers: { "Content-Type": "application/json" } }
            );
        }

        let body: RawRevenueCatPayload;
        try {
            body = (await request.json()) as RawRevenueCatPayload;
        } catch {
            return new Response(
                JSON.stringify({ ok: false, error: "invalid_json" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        const event = body?.event;
        if (
            !event ||
            typeof event.id !== "string" ||
            typeof event.type !== "string" ||
            typeof event.event_timestamp_ms !== "number"
        ) {
            return new Response(
                JSON.stringify({ ok: false, error: "invalid_event_payload" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        if (!isSupportedRevenueCatEventType(event.type)) {
            return new Response(
                JSON.stringify({ ok: true, ignored: true, reason: "unsupported_event_type" }),
                { status: 200, headers: { "Content-Type": "application/json" } }
            );
        }

        const entitlementIds = Array.isArray(event.entitlement_ids)
            ? event.entitlement_ids.filter((id): id is string => typeof id === "string")
            : typeof event.entitlement_id === "string" && event.entitlement_id
              ? [event.entitlement_id]
              : [];

        const result = await ctx.runMutation(internal.billing.processRevenueCatWebhook, {
            eventId: event.id,
            type: event.type,
            appUserId: typeof event.app_user_id === "string" ? event.app_user_id : undefined,
            entitlementIds,
            productId: typeof event.product_id === "string" ? event.product_id : undefined,
            store: typeof event.store === "string" ? event.store : undefined,
            environment: typeof event.environment === "string" ? event.environment : undefined,
            eventTimestampMs: event.event_timestamp_ms,
            expirationAtMs:
                typeof event.expiration_at_ms === "number" ? event.expiration_at_ms : undefined,
            gracePeriodExpirationAtMs:
                typeof event.grace_period_expiration_at_ms === "number"
                    ? event.grace_period_expiration_at_ms
                    : undefined,
            originalTransactionId:
                typeof event.original_transaction_id === "string"
                    ? event.original_transaction_id
                    : undefined,
            cancelReason:
                typeof event.cancel_reason === "string" ? event.cancel_reason : undefined,
            isTrial: event.period_type === "TRIAL",
            transferredFrom: Array.isArray(event.transferred_from)
                ? event.transferred_from.filter((id): id is string => typeof id === "string")
                : undefined,
            transferredTo: Array.isArray(event.transferred_to)
                ? event.transferred_to.filter((id): id is string => typeof id === "string")
                : undefined,
        });

        return new Response(JSON.stringify({ ok: true, ...result }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    }),
});

export default http;
