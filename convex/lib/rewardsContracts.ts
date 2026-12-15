/**
 * Dormant Sparks ledger and entitlement contracts prepared in Phase 1.
 *
 * IMPORTANT: Both Sparks and paid entitlements remain strictly OFF in V1.
 * Do not activate until Phase 5/6 tests, unit-economics checks, and owner sign-off pass.
 */

export const SPARKS_ENABLED = false;
export const ENTITLEMENTS_ENABLED = false;
export const DAILY_ROUTINE_SPARKS_CAP = 40;

export type RewardActivityType =
    | "daily_checkin"
    | "mindful_moment"
    | "reflect_release"
    | "journey_together"
    | "gratitude"
    | "quiet_together"
    | "discover_destination"
    | "milestone_grant";

export type DormantRewardLedgerEvent = {
    userId: string;
    activityId: RewardActivityType;
    localDate: string;
    eventId: string;
    signedSparks: number;
    reason: string;
    ruleVersion: number;
};

export type EntitlementTier = "free" | "plus" | "circle";

export type EntitlementSnapshot = {
    tier: EntitlementTier;
    active: boolean;
    entitlementsEnabled: boolean;
    sparksEnabled: boolean;
    customAvatarCredits: number;
    voiceMinutesLimit: number;
};

export type UsageReservationRequest = {
    userId: string;
    operationKey: string;
    eventId: string;
    estimatedUnits: number;
};

/**
 * Returns the baseline free-tier entitlement snapshot while billing is dormant.
 * Crisis support, privacy controls, deletion, and core wellness are never gated.
 */
export function getDormantEntitlementSnapshot(): EntitlementSnapshot {
    return {
        tier: "free",
        active: false,
        entitlementsEnabled: ENTITLEMENTS_ENABLED,
        sparksEnabled: SPARKS_ENABLED,
        customAvatarCredits: 0,
        voiceMinutesLimit: 0,
    };
}

/**
 * No-op hook prepared for Phase 6 Sparks ledger integration.
 * Returns null while SPARKS_ENABLED is false so no Sparks are minted or stored in V1.
 */
export function prepareDormantRewardHook(_event: DormantRewardLedgerEvent): null {
    if (!SPARKS_ENABLED) return null;
    return null;
}
