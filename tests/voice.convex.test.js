import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
import {
    MAX_LIVEKIT_TOKEN_TTL_SECONDS,
    mintLiveKitAccessToken,
    verifyLiveKitAccessToken,
} from "../convex/lib/voiceToken";
import { estimateVoiceSessionCostUsd } from "../convex/lib/voiceSession";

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
        memoryConsent: false,
    });
    return await user.mutation(api.conversations.getOrCreate);
};

const stubLiveKitEnv = () => {
    vi.stubEnv("LIVEKIT_URL", "wss://example.livekit.invalid");
    vi.stubEnv("LIVEKIT_API_KEY", "test_lk_key");
    vi.stubEnv("LIVEKIT_API_SECRET", "test_lk_secret_value_for_hs256_signing");
    vi.stubEnv("VOICE_EMERGENCY_KILL_SWITCH", "false");
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

test("LiveKit HS256 token minter enforces bounded TTL, room scope, and cryptographic signature", async () => {
    const nowSec = 1_780_000_000;
    const minted = await mintLiveKitAccessToken({
        apiKey: "lk_key_1",
        apiSecret: "super_secret_key_123",
        identity: "user_123",
        roomName: "sk_v1_abcd1234_evt1",
        jti: "evt_voice_1",
        nowSec,
        ttlSeconds: 99999, // Must be clamped to MAX_LIVEKIT_TOKEN_TTL_SECONDS
        metadata: { voiceProfileId: "inworld_serenity", mode: "walk_with_me" },
    });

    expect(minted.payload.exp - nowSec).toBe(MAX_LIVEKIT_TOKEN_TTL_SECONDS);
    expect(minted.payload.video).toMatchObject({
        roomJoin: true,
        room: "sk_v1_abcd1234_evt1",
    });

    const verified = await verifyLiveKitAccessToken({
        token: minted.token,
        apiSecret: "super_secret_key_123",
        nowSec: nowSec + 60,
    });
    expect(verified.ok).toBe(true);

    const wrongSecret = await verifyLiveKitAccessToken({
        token: minted.token,
        apiSecret: "wrong_secret",
        nowSec: nowSec + 60,
    });
    expect(wrongSecret).toEqual({ ok: false, reason: "invalid_signature" });

    const expired = await verifyLiveKitAccessToken({
        token: minted.token,
        apiSecret: "super_secret_key_123",
        nowSec: nowSec + MAX_LIVEKIT_TOKEN_TTL_SECONDS + 10,
    });
    expect(expired).toEqual({ ok: false, reason: "expired" });
});

test("startSession enforces consent, kill switch, idempotency, monthly quota, and releases cancelled reservations", async () => {
    stubLiveKitEnv();
    const t = setup();
    const user = tester(t, "user_voice_quota");
    const convId = await setupUser(user, "Sam");

    // Blocked without explicit voice consent
    await expect(
        user.action(api.voice.startSession, {
            conversationId: convId,
            eventId: "evt_voice_no_consent",
            mode: "push_to_talk",
            ambientSoundscape: "none",
        })
    ).rejects.toThrow(/consent/i);

    await user.mutation(api.voice.setVoiceConsent, { consent: true });

    // Blocked when emergency kill switch is active
    vi.stubEnv("VOICE_EMERGENCY_KILL_SWITCH", "true");
    await expect(
        user.action(api.voice.startSession, {
            conversationId: convId,
            eventId: "evt_voice_killswitch",
            mode: "walk_with_me",
            ambientSoundscape: "beach_waves",
        })
    ).rejects.toThrow(/temporarily paused/i);
    vi.stubEnv("VOICE_EMERGENCY_KILL_SWITCH", "false");

    // Start valid Walk-With-Me session (reserves 300s of 300s free preview allowance)
    const started = await user.action(api.voice.startSession, {
        conversationId: convId,
        eventId: "evt_voice_session_1",
        voiceProfileId: "inworld_sage",
        mode: "walk_with_me",
        ambientSoundscape: "beach_waves",
        reserveSeconds: 300,
    });
    expect(started.roomName).toMatch(/^sk_v1_/);
    expect(started.roomName).not.toContain("example.invalid");
    expect(started.replayed).toBe(false);

    const verified = await verifyLiveKitAccessToken({
        token: started.token,
        apiSecret: "test_lk_secret_value_for_hs256_signing",
    });
    expect(verified.ok).toBe(true);
    if (verified.ok) {
        expect(verified.payload.sub).toBe("user_voice_quota");
        expect(verified.payload.video.room).toBe(started.roomName);
    }

    // Replaying same eventId returns existing session without double-reserving quota
    const replayed = await user.action(api.voice.startSession, {
        conversationId: convId,
        eventId: "evt_voice_session_1",
        mode: "walk_with_me",
        ambientSoundscape: "beach_waves",
    });
    expect(replayed.sessionId).toBe(started.sessionId);
    expect(replayed.replayed).toBe(true);

    // While all 300s are reserved, a second concurrent session is blocked by quota
    await expect(
        user.action(api.voice.startSession, {
            conversationId: convId,
            eventId: "evt_voice_session_over",
            mode: "push_to_talk",
            ambientSoundscape: "none",
        })
    ).rejects.toThrow(/monthly voice allowance/i);

    // Settle session with 90s used -> frees the remaining 210s and records estimated Inworld+LiveKit cost
    const settled = await user.mutation(api.voice.settleSession, {
        sessionId: started.sessionId,
        status: "completed",
        settledSeconds: 90,
        inworldTtsChars: 1200,
        inworldSttSeconds: 45,
    });
    expect(settled.alreadySettled).toBe(false);
    expect(settled.estimatedCostUsd).toBe(
        estimateVoiceSessionCostUsd({
            activeSeconds: 90,
            inworldTtsChars: 1200,
            inworldSttSeconds: 45,
        })
    );

    // Re-settling is idempotent
    const resettled = await user.mutation(api.voice.settleSession, {
        sessionId: started.sessionId,
        status: "completed",
        settledSeconds: 999,
    });
    expect(resettled.alreadySettled).toBe(true);
    expect(resettled.settledSeconds).toBe(90);

    const statusAfter = await user.query(api.voice.getVoiceStatus);
    expect(statusAfter.usedSeconds).toBe(90);
    expect(statusAfter.reservedSeconds).toBe(0);
    expect(statusAfter.remainingSeconds).toBe(210);

    // Start a second session and cancel with 0s -> releases reservation completely
    const second = await user.action(api.voice.startSession, {
        conversationId: convId,
        eventId: "evt_voice_session_2",
        mode: "push_to_talk",
        ambientSoundscape: "none",
    });
    await user.mutation(api.voice.settleSession, {
        sessionId: second.sessionId,
        status: "cancelled",
        settledSeconds: 0,
        failureReason: "native_sdk_unavailable",
    });
    const statusReleased = await user.query(api.voice.getVoiceStatus);
    expect(statusReleased.usedSeconds).toBe(90);
    expect(statusReleased.remainingSeconds).toBe(210);
});

test("voice transcripts save canonically without duplicates and crisis speech never persists raw text", async () => {
    stubLiveKitEnv();
    const t = setup();
    const user = tester(t, "user_voice_safety");
    const convId = await setupUser(user, "Jordan");
    await user.mutation(api.voice.setVoiceConsent, { consent: true });

    const started = await user.action(api.voice.startSession, {
        conversationId: convId,
        eventId: "evt_voice_tx_1",
        mode: "push_to_talk",
        ambientSoundscape: "cabin_hearth",
    });

    // Normal spoken turn + idempotent retry
    const turn1 = await user.mutation(api.voice.recordTranscriptTurn, {
        sessionId: started.sessionId,
        requestId: "req_voice_turn_1",
        userTranscript: "It feels nice to walk outside today.",
        assistantReply: "That sounds refreshing. Enjoy the fresh air.",
    });
    expect(turn1.safetyTriggered).toBe(false);

    await user.mutation(api.voice.recordTranscriptTurn, {
        sessionId: started.sessionId,
        requestId: "req_voice_turn_1",
        userTranscript: "It feels nice to walk outside today.",
        assistantReply: "That sounds refreshing. Enjoy the fresh air.",
    });
    expect(await user.query(api.messages.list, { conversationId: convId })).toHaveLength(2);

    // Crisis speech: interrupts session, stores only placeholder + 988 safety reply, never raw words
    const crisisTurn = await user.mutation(api.voice.recordTranscriptTurn, {
        sessionId: started.sessionId,
        requestId: "req_voice_crisis_1",
        userTranscript: "I want to kill myself right now",
        assistantReply: "Should never be saved",
    });
    expect(crisisTurn.safetyTriggered).toBe(true);
    expect(crisisTurn.reply).toContain("988");

    const allMessages = await user.query(api.messages.list, { conversationId: convId });
    expect(allMessages).toHaveLength(4);
    expect(allMessages.some((m) => m.content.includes("kill myself"))).toBe(false);
    expect(allMessages.some((m) => m.metadata?.safety === true)).toBe(true);

    const statusNow = await user.query(api.voice.getVoiceStatus);
    expect(statusNow.recentSessions[0].status).toBe("interrupted");
});

test("voice sessions isolate users and are purged completely on account deletion", async () => {
    vi.useFakeTimers();
    stubLiveKitEnv();
    vi.stubEnv("CLERK_SECRET_KEY", "test-only");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));

    const t = setup();
    const userA = tester(t, "user_voice_del_a");
    const userB = tester(t, "user_voice_keep_b");
    const convA = await setupUser(userA, "Alice");
    const convB = await setupUser(userB, "Bob");
    await userA.mutation(api.voice.setVoiceConsent, { consent: true });
    await userB.mutation(api.voice.setVoiceConsent, { consent: true });

    const sessA = await userA.action(api.voice.startSession, {
        conversationId: convA,
        eventId: "evt_voice_iso_a",
        mode: "push_to_talk",
        ambientSoundscape: "none",
    });
    await userB.action(api.voice.startSession, {
        conversationId: convB,
        eventId: "evt_voice_iso_b",
        mode: "push_to_talk",
        ambientSoundscape: "none",
    });

    // User B cannot start on User A's conversation or settle User A's session
    await expect(
        userB.action(api.voice.startSession, {
            conversationId: convA,
            eventId: "evt_voice_hijack",
            mode: "push_to_talk",
            ambientSoundscape: "none",
        })
    ).rejects.toThrow();
    await expect(
        userB.mutation(api.voice.settleSession, {
            sessionId: sessA.sessionId,
            status: "completed",
            settledSeconds: 10,
        })
    ).rejects.toThrow();

    await userA.mutation(api.account.requestDeletion);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const remainingSessions = await t.run(async (ctx) => await ctx.db.query("voiceSessions").collect());
    const remainingReservations = await t.run(
        async (ctx) => await ctx.db.query("voiceUsageReservations").collect()
    );
    expect(remainingSessions.map((s) => s.userId)).toEqual(["user_voice_keep_b"]);
    expect(remainingReservations.map((r) => r.userId)).toEqual(["user_voice_keep_b"]);
});
