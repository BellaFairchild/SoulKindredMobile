import { Platform } from "react-native";
import { BETA_PAYMENTS_ENABLED } from "@/constants/features";

/**
 * Dormant mobile RevenueCat SDK adapter for Phase 5.
 *
 * Security & spend-gate rules:
 * - Never initializes native purchases while BETA_PAYMENTS_ENABLED is false.
 * - Uses ONLY public RevenueCat app keys (EXPO_PUBLIC_RC_IOS / EXPO_PUBLIC_RC_ANDROID).
 * - Never trusts client-side CustomerInfo to grant entitlements; always syncs through
 *   server-side Convex verification (api.billing.syncSubscriptionFromServer) and webhooks.
 * - Binds RevenueCat appUserID strictly to the verified Clerk user ID and clears on sign-out.
 */

export type BillingClientOutcome =
    | { ok: false; reason: "payments_disabled" | "unsupported_platform" | "missing_public_key" | "not_installed" }
    | { ok: true; appUserId: string; platform: "ios" | "android" };

export function getPublicRevenueCatKey(): string | null {
    if (Platform.OS === "ios") {
        return process.env.EXPO_PUBLIC_RC_IOS?.trim() || null;
    }
    if (Platform.OS === "android") {
        return process.env.EXPO_PUBLIC_RC_ANDROID?.trim() || null;
    }
    return null;
}

export function isNativeBillingReady(): boolean {
    if (!BETA_PAYMENTS_ENABLED) return false;
    if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
    return Boolean(getPublicRevenueCatKey());
}

/**
 * Prepares RevenueCat configuration bound to a verified Clerk user ID.
 * Strict no-op while BETA_PAYMENTS_ENABLED is false so zero store calls occur in beta.
 */
export async function bindRevenueCatUser(clerkUserId: string): Promise<BillingClientOutcome> {
    if (!BETA_PAYMENTS_ENABLED) {
        return { ok: false, reason: "payments_disabled" };
    }
    if (Platform.OS !== "ios" && Platform.OS !== "android") {
        return { ok: false, reason: "unsupported_platform" };
    }
    const apiKey = getPublicRevenueCatKey();
    if (!apiKey) {
        return { ok: false, reason: "missing_public_key" };
    }
    if (!clerkUserId.trim() || clerkUserId.startsWith("$RCAnonymousID:")) {
        return { ok: false, reason: "payments_disabled" };
    }

    // Native react-native-purchases module is only loaded after owner sign-off enables BETA_PAYMENTS_ENABLED.
    return {
        ok: false,
        reason: "not_installed",
    };
}

/**
 * Clears RevenueCat user binding on sign-out / login-switch so store receipts do not bleed
 * across accounts on a shared device.
 */
export async function logOutRevenueCatUser(): Promise<void> {
    if (!BETA_PAYMENTS_ENABLED) return;
}
