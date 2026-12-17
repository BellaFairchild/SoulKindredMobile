import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import {
    COMPANION_CABIN_MANIFEST,
    isAllowedSceneState,
    resolveTimeOfDay,
    validateSceneManifest,
} from "../src/sanctuary/sceneManifest";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

test("SceneManifest validates Companion Cabin and rejects unsafe or broken manifests", () => {
    expect(validateSceneManifest(COMPANION_CABIN_MANIFEST)).toEqual({ ok: true });
    expect(isAllowedSceneState(COMPANION_CABIN_MANIFEST, "greet")).toBe(true);
    expect(isAllowedSceneState(COMPANION_CABIN_MANIFEST, "toss_pebble")).toBe(false);

    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            hasStaticFallback: false,
        }).ok
    ).toBe(false);

    expect(
        validateSceneManifest({
            ...COMPANION_CABIN_MANIFEST,
            hotspots: [
                {
                    id: "bad_spot",
                    label: "Bad",
                    accessibilityHint: "Bad",
                    anchor: { x: 0.5, y: 0.5 },
                    triggersState: "toss_pebble",
                    feedbackCopy: "Nope",
                },
            ],
        }).ok
    ).toBe(false);

    expect(resolveTimeOfDay(6)).toBe("dawn");
    expect(resolveTimeOfDay(13)).toBe("day");
    expect(resolveTimeOfDay(18)).toBe("dusk");
    expect(resolveTimeOfDay(23)).toBe("night");
    expect(resolveTimeOfDay(2)).toBe("night");
});

test("Four-step Creator enforces adult check, saves/resumes drafts, and respects explicit memory opt-in", async () => {
    const t = setup();
    const user = tester(t, "user_creator_flow");
    await user.mutation(api.users.storeUser);

    // Blocked until adult attestation is complete
    await expect(
        user.mutation(api.companions.saveDraft, {
            step: 2,
            appearancePresetId: "hearthlight",
            voiceProfileId: "inworld_serenity",
            personaPreset: "Best Friend",
            name: "Kindred",
            userName: "Alex",
        })
    ).rejects.toThrow();

    await user.mutation(api.users.attestAdult);

    // Save draft on step 2 and resume cleanly
    await user.mutation(api.companions.saveDraft, {
        step: 2,
        appearancePresetId: "starlight_calm",
        voiceProfileId: "inworld_sage",
        personaPreset: "Gentle Soul",
        name: "Sol",
        userName: "Alex",
    });
    const draft = await user.query(api.companions.getDraft);
    expect(draft).toMatchObject({
        step: 2,
        appearancePresetId: "starlight_calm",
        voiceProfileId: "inworld_sage",
        personaPreset: "Gentle Soul",
        name: "Sol",
        userName: "Alex",
    });

    // Reject invalid catalog values
    await expect(
        user.mutation(api.companions.completeCreator, {
            userName: "Alex",
            name: "Sol",
            appearancePresetId: "unknown_look",
            voiceProfileId: "inworld_sage",
            personaPreset: "Gentle Soul",
            memoryConsent: false,
        })
    ).rejects.toThrow();

    // Complete Creator with memory explicitly opted OUT
    const created = await user.mutation(api.companions.completeCreator, {
        userName: "Alex",
        name: "Sol",
        appearancePresetId: "starlight_calm",
        voiceProfileId: "inworld_sage",
        personaPreset: "Gentle Soul",
        memoryConsent: false,
    });
    expect(created).toMatchObject({
        name: "Sol",
        appearancePresetId: "starlight_calm",
        voiceProfileId: "inworld_sage",
        personaPreset: "Gentle Soul",
        memoryConsent: false,
        state: "active",
    });

    // Draft is cleaned up after completion and user profile is synced
    expect(await user.query(api.companions.getDraft)).toBeNull();
    const profile = await user.query(api.users.getUser);
    expect(profile).toMatchObject({
        name: "Alex",
        onboardingComplete: true,
        memoryConsent: false,
        activeCompanionId: created._id,
        companion: {
            name: "Sol",
            appearancePresetId: "starlight_calm",
            voiceId: "inworld_sage",
            personaPreset: "Gentle Soul",
        },
    });
});

test("editing look, voice, personality, name, or memory independently preserves companion ID and chat history", async () => {
    const t = setup();
    const user = tester(t, "user_edit_keep_history");
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    const created = await user.mutation(api.companions.completeCreator, {
        userName: "Sam",
        name: "Kindred",
        appearancePresetId: "hearthlight",
        voiceProfileId: "inworld_serenity",
        personaPreset: "Best Friend",
        memoryConsent: false,
    });

    const convId = await user.mutation(api.conversations.getOrCreate);
    await t.mutation(internal.messages.saveExchange, {
        conversationId: convId,
        userId: "user_edit_keep_history",
        message: "Hello before editing",
        reply: "Glad you are here.",
    });

    // Independently update look, then voice + personality, then name + memoryConsent
    const afterLook = await user.mutation(api.companions.updateActive, {
        appearancePresetId: "meadow_mist",
    });
    expect(afterLook._id).toBe(created._id);
    expect(afterLook.voiceProfileId).toBe("inworld_serenity");

    const afterPersona = await user.mutation(api.companions.updateActive, {
        voiceProfileId: "inworld_ember",
        personaPreset: "Wise Guide",
        name: "Nova",
        memoryConsent: true,
    });
    expect(afterPersona._id).toBe(created._id);
    expect(afterPersona).toMatchObject({
        name: "Nova",
        appearancePresetId: "meadow_mist",
        voiceProfileId: "inworld_ember",
        personaPreset: "Wise Guide",
        memoryConsent: true,
    });

    // Conversation and message history remain untouched
    expect(await user.mutation(api.conversations.getOrCreate)).toBe(convId);
    expect(await user.query(api.messages.list, { conversationId: convId })).toHaveLength(2);
});

test("legacy onboarded accounts migrate smoothly and account deletion purges companions and drafts", async () => {
    vi.useFakeTimers();
    vi.stubEnv("CLERK_SECRET_KEY", "test-only");
    const clerk = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", clerk);

    const t = setup();
    const legacyUser = tester(t, "user_legacy_migrate");
    const otherUser = tester(t, "user_keep_companion");

    // Legacy V1 onboarding path
    await legacyUser.mutation(api.users.storeUser);
    await legacyUser.mutation(api.users.attestAdult);
    await legacyUser.mutation(api.users.completeOnboarding, {
        name: "Morgan",
        companion: { name: "Robin", personaPreset: "Warm" },
    });

    const fallbackView = await legacyUser.query(api.companions.getActive);
    expect(fallbackView).toMatchObject({
        name: "Robin",
        personaPreset: "Best Friend",
        memoryConsent: false,
    });

    const migrated = await legacyUser.mutation(api.companions.updateActive, {
        appearancePresetId: "sunlit_shore",
    });
    expect(migrated._id).toBeTruthy();
    expect(migrated.name).toBe("Robin");

    // Second user creates a companion + draft; isolated from legacyUser
    await otherUser.mutation(api.users.storeUser);
    await otherUser.mutation(api.users.attestAdult);
    await otherUser.mutation(api.companions.completeCreator, {
        userName: "Taylor",
        name: "Lumen",
        appearancePresetId: "starlight_calm",
        voiceProfileId: "inworld_sunny",
        personaPreset: "Playful Spirit",
        memoryConsent: true,
    });

    // Also store a draft for legacyUser before deleting to verify draft purge
    await legacyUser.mutation(api.companions.saveDraft, {
        step: 3,
        appearancePresetId: "sunlit_shore",
        voiceProfileId: "inworld_sage",
        personaPreset: "Wise Guide",
        name: "Robin",
        userName: "Morgan",
    });

    await legacyUser.mutation(api.account.requestDeletion);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const remainingCompanions = await t.run(async (ctx) => await ctx.db.query("companions").collect());
    const remainingDrafts = await t.run(async (ctx) => await ctx.db.query("companionDrafts").collect());
    expect(remainingCompanions.map((c) => c.userId)).toEqual(["user_keep_companion"]);
    expect(remainingDrafts).toEqual([]);
});
