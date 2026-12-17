import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import { extractCandidateMemories } from "../convex/lib/memoryEngine";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });

const createUserWithCompanion = async (user, { name = "Alex", memoryConsent = true } = {}) => {
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    return await user.mutation(api.companions.completeCreator, {
        userName: name,
        name: "Kindred",
        appearancePresetId: "hearthlight",
        voiceProfileId: "inworld_serenity",
        personaPreset: "Best Friend",
        memoryConsent,
    });
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
});

test("memory extractor rejects crisis text and clinical diagnoses while extracting explicit facts and temporal follow-ups", () => {
    const now = new Date("2026-04-10T18:00:00Z").getTime();

    // Crisis phrases must never be extracted
    expect(extractCandidateMemories("I want to kill myself tomorrow", now, "UTC")).toEqual([]);
    // Clinical/diagnostic claims must never be extracted
    expect(
        extractCandidateMemories("My therapist diagnosed me with depression and prescribed medication", now, "UTC")
    ).toEqual([]);

    // Explicit user facts + temporal follow-up
    const facts = extractCandidateMemories(
        "My favorite tea is oolong. I have a big presentation tomorrow.",
        now,
        "UTC"
    );
    expect(facts).toHaveLength(2);
    expect(facts[0]).toMatchObject({
        category: "identity_preferences",
        content: "Favorite tea is oolong",
    });
    expect(facts[1]).toMatchObject({
        category: "life_goals",
        followUpDate: "2026-04-11",
    });
});

test("memory consent and pause strictly gate extraction and new-session recall including temporal follow-up", async () => {
    vi.useFakeTimers();
    vi.stubEnv("ANTHROPIC_API_KEY", "test-only");
    vi.stubEnv("OPENAI_API_KEY", "");

    const capturedSystems = [];
    vi.stubGlobal(
        "fetch",
        vi.fn(async (_url, init) => {
            const body = JSON.parse(String(init?.body ?? "{}"));
            capturedSystems.push(body.system);
            return new Response(JSON.stringify({ content: [{ text: "Got it." }] }), { status: 200 });
        })
    );

    const t = setup();
    const user = tester(t, "user_mem_consent");
    await createUserWithCompanion(user, { name: "Sam", memoryConsent: false });

    // Private journal entry must stay completely excluded from memories
    await user.mutation(api.reflections.createEntry, { text: "My private journal secret about favorite tea is chai" });

    // Memory OFF: chat message extracts nothing
    vi.setSystemTime(new Date("2026-04-10T18:00:00Z"));
    const conv1 = await user.mutation(api.conversations.getOrCreate);
    await user.action(api.chat.sendMessage, {
        conversationId: conv1,
        content: "My favorite tea is oolong and I have a presentation tomorrow.",
        requestId: "mem-off-req-1",
    });
    expect((await user.query(api.memories.list)).items).toEqual([]);

    // Opt IN to memory and share explicit facts
    await user.mutation(api.memories.setMemoryControls, { memoryConsent: true });
    await user.action(api.chat.sendMessage, {
        conversationId: conv1,
        content: "My favorite tea is oolong. I have a presentation tomorrow.",
        requestId: "mem-on-req-1",
    });
    const saved = await user.query(api.memories.list);
    expect(saved.items.length).toBe(2);
    expect(saved.items.some((m) => m.content.includes("oolong"))).toBe(true);
    expect(saved.items.some((m) => m.followUpDate === "2026-04-11")).toBe(true);

    // Next day, new session: recalls permitted facts & marks temporal follow-up window
    vi.setSystemTime(new Date("2026-04-11T18:00:00Z"));
    const conv2 = await user.mutation(api.conversations.create, { title: "Next Day" });
    await user.action(api.chat.sendMessage, {
        conversationId: conv2,
        content: "Hey, heading home after work",
        requestId: "mem-next-day-1",
    });
    const nextDaySystem = capturedSystems[capturedSystems.length - 1];
    expect(nextDaySystem).toContain("Favorite tea is oolong");
    expect(nextDaySystem).toContain("Gentle follow-up window");
    expect(nextDaySystem).not.toContain("private journal secret");

    // Pause collection: memories are not injected into prompt and new facts are not saved
    await user.mutation(api.memories.setMemoryControls, { memoryPaused: true });
    await user.action(api.chat.sendMessage, {
        conversationId: conv2,
        content: "My dog is named Milo.",
        requestId: "mem-paused-1",
    });
    expect(capturedSystems[capturedSystems.length - 1]).not.toContain("oolong");
    expect((await user.query(api.memories.list)).items.some((m) => m.content.includes("Milo"))).toBe(false);
});

test("superseding, editing, pinning, forgetting with tombstone, and portable export work cleanly", async () => {
    const t = setup();
    const user = tester(t, "user_mem_lifecycle");
    const companion = await createUserWithCompanion(user, { name: "Taylor", memoryConsent: true });

    // Ingest initial favorite tea, then supersede with updated favorite tea
    await t.mutation(internal.memories.ingestCandidates, {
        userId: "user_mem_lifecycle",
        companionId: companion._id,
        candidates: [
            {
                category: "identity_preferences",
                content: "Favorite tea is oolong",
                normalizedKey: "identity_preferences:favorite_tea",
                confidence: 0.92,
                sensitivity: "standard",
                embedding: Array(1536).fill(0.01),
            },
        ],
    });
    await t.mutation(internal.memories.ingestCandidates, {
        userId: "user_mem_lifecycle",
        companionId: companion._id,
        candidates: [
            {
                category: "identity_preferences",
                content: "Favorite tea is matcha",
                normalizedKey: "identity_preferences:favorite_tea",
                confidence: 0.92,
                sensitivity: "standard",
            },
        ],
    });

    let listed = await user.query(api.memories.list);
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0].content).toBe("Favorite tea is matcha");

    // Old superseded row had its embedding cleared
    const allRows = await t.run(async (ctx) => await ctx.db.query("memories").collect());
    const superseded = allRows.find((r) => r.status === "superseded");
    expect(superseded).toBeTruthy();
    expect(superseded.embedding).toBeUndefined();

    // Edit & Pin
    const id = listed.items[0]._id;
    await user.mutation(api.memories.edit, { id, content: "Favorite tea is roasted hojicha" });
    await user.mutation(api.memories.togglePin, { id });
    listed = await user.query(api.memories.list);
    expect(listed.items[0]).toMatchObject({
        content: "Favorite tea is roasted hojicha",
        pinned: true,
        source: "user_edit",
    });

    // Portable JSON export excludes embeddings and private journal
    const exported = await user.query(api.memories.getExport);
    expect(exported).toMatchObject({
        schemaVersion: 1,
        product: "SoulKindred",
        privateJournalIncluded: false,
    });
    expect(exported.memories).toHaveLength(1);
    expect(exported.memories[0]).not.toHaveProperty("embedding");

    // Forget removes row immediately and tombstones normalizedKey against re-extraction
    await user.mutation(api.memories.forget, { id });
    expect((await user.query(api.memories.list)).items).toEqual([]);

    const reingest = await t.mutation(internal.memories.ingestCandidates, {
        userId: "user_mem_lifecycle",
        companionId: companion._id,
        candidates: [
            {
                category: "identity_preferences",
                content: "Favorite tea is oolong",
                normalizedKey: "identity_preferences:favorite_tea",
                confidence: 0.92,
                sensitivity: "standard",
            },
        ],
    });
    expect(reingest.saved).toBe(0);
    expect((await user.query(api.memories.list)).items).toEqual([]);
});

test("strict cross-user and cross-companion isolation, cascading eraseAll, and account deletion purge", async () => {
    vi.useFakeTimers();
    vi.stubEnv("CLERK_SECRET_KEY", "test-only");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));

    const t = setup();
    const userA = tester(t, "user_mem_iso_a");
    const userB = tester(t, "user_mem_iso_b");
    const compA1 = await createUserWithCompanion(userA, { name: "Alice", memoryConsent: true });
    await createUserWithCompanion(userB, { name: "Bob", memoryConsent: true });

    const memA = await userA.mutation(api.memories.addManual, {
        category: "life_goals",
        content: "Training for a 5K run in May",
        pinned: true,
    });

    // User B cannot see, edit, pin, or forget User A's memory
    expect((await userB.query(api.memories.list)).items).toEqual([]);
    await expect(userB.mutation(api.memories.edit, { id: memA, content: "Tampered" })).rejects.toThrow();
    await expect(userB.mutation(api.memories.forget, { id: memA })).rejects.toThrow();

    // Cross-companion isolation: a second companion for User A must NOT receive Companion 1's memory
    const compA2Id = await t.run(async (ctx) => {
        return await ctx.db.insert("companions", {
            userId: "user_mem_iso_a",
            name: "SecondKindred",
            appearancePresetId: "starlight_calm",
            voiceProfileId: "inworld_sage",
            personaPreset: "Wise Guide",
            presetVersion: 2,
            memoryConsent: true,
            state: "active",
            createdAt: Date.now(),
            updatedAt: Date.now(),
        });
    });

    const recalledComp1 = await t.query(internal.memories.getActiveForPrompt, {
        userId: "user_mem_iso_a",
        companionId: compA1._id,
        queryText: "5K run",
    });
    const recalledComp2 = await t.query(internal.memories.getActiveForPrompt, {
        userId: "user_mem_iso_a",
        companionId: compA2Id,
        queryText: "5K run",
    });
    expect(recalledComp1.memories).toHaveLength(1);
    expect(recalledComp2.memories).toHaveLength(0);

    // Derived summary is cleared immediately by eraseAll while private journal stays intact
    await userA.mutation(api.reflections.createEntry, { text: "Keep my private journal" });
    await t.run(async (ctx) => {
        await ctx.db.insert("memorySummaries", {
            userId: "user_mem_iso_a",
            companionId: compA1._id,
            summary: "Discussed running goals",
            createdAt: Date.now(),
            updatedAt: Date.now(),
        });
    });

    const erased = await userA.mutation(api.memories.eraseAll, {});
    expect(erased.deletedCount).toBe(1);
    expect(erased.deletedSummaries).toBe(1);
    expect((await userA.query(api.memories.list)).items).toEqual([]);
    expect(await userA.query(api.reflections.journal)).toHaveLength(1);

    // Account deletion purges tombstones and summaries too, leaving User B intact
    await userB.mutation(api.memories.addManual, {
        category: "identity_preferences",
        content: "Bob likes jazz",
    });
    await userA.mutation(api.account.requestDeletion);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const remainingMemories = await t.run(async (ctx) => await ctx.db.query("memories").collect());
    const remainingTombstones = await t.run(async (ctx) => await ctx.db.query("memoryTombstones").collect());
    const remainingSummaries = await t.run(async (ctx) => await ctx.db.query("memorySummaries").collect());
    expect(remainingMemories.map((m) => m.userId)).toEqual(["user_mem_iso_b"]);
    expect(remainingTombstones).toEqual([]);
    expect(remainingSummaries).toEqual([]);
});
