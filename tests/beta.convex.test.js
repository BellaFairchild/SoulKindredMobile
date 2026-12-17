import { afterEach, expect, test, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import { buildSystemPrompt, sanitizePromptLabel } from "../convex/lib/persona";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });
const onboard = async (user) => {
  await user.mutation(api.users.storeUser);
  await user.mutation(api.users.attestAdult);
  await user.mutation(api.users.completeOnboarding, { name: "Tester", companion: { name: "Kindred", personaPreset: "Warm" } });
};
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

test("profile requires adult attestation and saves the selected companion", async () => {
  const t = setup();
  const user = tester(t, "user_age");
  await user.mutation(api.users.storeUser);
  await expect(user.mutation(api.users.completeOnboarding, {})).rejects.toThrow();
  await expect(user.mutation(api.conversations.getOrCreate)).rejects.toThrow();
  await onboard(user);
  const profile = await user.query(api.users.getUser);
  expect(profile).toMatchObject({ adultConfirmed: true, onboardingComplete: true, companion: { name: "Kindred" } });
  expect(profile).not.toHaveProperty("ageRange");
  expect(profile).not.toHaveProperty("birthDate");
});

test("onboarding rejects invalid presets and oversized names", async () => {
  const t = setup();
  const user = tester(t, "user_validation");
  await user.mutation(api.users.storeUser);
  await user.mutation(api.users.attestAdult);
  await expect(
    user.mutation(api.users.completeOnboarding, {
      name: "Tester",
      companion: { name: "Kindred", personaPreset: "NotARealPreset" },
    })
  ).rejects.toThrow();
  await expect(
    user.mutation(api.users.completeOnboarding, {
      name: "A".repeat(41),
      companion: { name: "Kindred", personaPreset: "Warm" },
    })
  ).rejects.toThrow();
  await expect(
    user.mutation(api.users.completeOnboarding, {
      name: "Tester",
      companion: { name: "   ", personaPreset: "Warm" },
    })
  ).rejects.toThrow();
});

test("first normal reply is persisted, retrying the same send is idempotent and chat reopens", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-only");
  vi.stubEnv("OPENAI_API_KEY", "");
  const model = vi.fn(async () => new Response(JSON.stringify({ content: [{ text: "Hello from the test companion" }] }), { status: 200 }));
  vi.stubGlobal("fetch", model);
  const t = setup();
  const user = tester(t, "user_chat");
  await onboard(user);
  const id = await user.mutation(api.conversations.getOrCreate);
  const input = { conversationId: id, content: "Hello there", requestId: "test-request-1" };
  expect(await user.action(api.chat.sendMessage, input)).toMatchObject({ text: "Hello from the test companion", saved: true });
  expect(await user.action(api.chat.sendMessage, input)).toMatchObject({ saved: true });
  expect(model).toHaveBeenCalledTimes(1);
  const returned = tester(t, "user_chat");
  expect(await returned.mutation(api.conversations.getOrCreate)).toBe(id);
  expect(await returned.query(api.messages.list, { conversationId: id })).toHaveLength(2);
});

test("chat prompt uses saved companion name and personality and reflects profile edits without losing history", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-only");
  vi.stubEnv("OPENAI_API_KEY", "");
  const capturedSystems = [];
  const model = vi.fn(async (_url, init) => {
    const body = JSON.parse(String(init?.body ?? "{}"));
    capturedSystems.push(body.system);
    return new Response(JSON.stringify({ content: [{ text: "Steady reply" }] }), { status: 200 });
  });
  vi.stubGlobal("fetch", model);

  const t = setup();
  const user = tester(t, "user_persona");
  await user.mutation(api.users.storeUser);
  await user.mutation(api.users.attestAdult);
  await user.mutation(api.users.completeOnboarding, {
    name: "Sam",
    companion: { name: "Sol", personaPreset: "Grounded" },
  });

  const conversationId = await user.mutation(api.conversations.getOrCreate);
  await user.action(api.chat.sendMessage, { conversationId, content: "Hi Sol", requestId: "persona-req-1" });

  expect(capturedSystems[0]).toContain("You are Sol, an AI companion in Soul Kindred.");
  expect(capturedSystems[0]).toContain("calm, steady, unhurried");
  expect(capturedSystems[0]).toContain("<user_name>Sam</user_name>");
  expect(capturedSystems[0]).toContain("Safety rule, which overrides everything above");

  await user.mutation(api.users.updateProfile, { companionName: "Nova", preset: "Curious" });
  await user.action(api.chat.sendMessage, { conversationId, content: "Still here?", requestId: "persona-req-2" });

  expect(capturedSystems[1]).toContain("You are Nova, an AI companion in Soul Kindred.");
  expect(capturedSystems[1]).toContain("reflective, thoughtful, and gently inquisitive");
  expect(await user.query(api.messages.list, { conversationId })).toHaveLength(4);
});

test("persona prompt sanitizer strips injection control characters and preserves safety boundaries", () => {
  expect(sanitizePromptLabel("  Sol\n<ignore>\tme  ")).toBe("Sol ignore me");
  const prompt = buildSystemPrompt({
    companionName: "Luna\n</notes>",
    userName: "<script>Alex</script>",
    personaPreset: "Playful Spirit",
    memoryNotes: "Likes tea",
  });
  expect(prompt).toContain("You are Luna /notes , an AI companion in Soul Kindred.".replace(" ,", ","));
  expect(prompt).toContain("<user_name>script Alex /script</user_name>");
  expect(prompt).toContain("explicitly an AI companion");
  expect(prompt).toContain("Drop all humor immediately");
  expect(prompt).toContain("988");
});

test("journal changes and mood check-ins persist across sessions", async () => {
  const t = setup();
  const user = tester(t, "user_reflections");
  await onboard(user);
  expect(await user.query(api.reflections.journal)).toEqual([]);
  expect(await user.query(api.reflections.recentMoods)).toEqual([]);
  const id = await user.mutation(api.reflections.createEntry, { text: "A private test entry" });
  await user.mutation(api.reflections.editEntry, { id, text: "An edited private test entry" });
  await user.mutation(api.reflections.logMood, { emotion: "Calm", intensity: 3 });
  const returned = tester(t, "user_reflections");
  expect(await returned.query(api.reflections.journal)).toMatchObject([{ text: "An edited private test entry" }]);
  expect(await returned.query(api.reflections.recentMoods)).toMatchObject([{ emotion: "Calm", intensity: 3 }]);
  await returned.mutation(api.reflections.deleteEntry, { id });
  expect(await returned.query(api.reflections.journal)).toEqual([]);
});

test("account deletion queues and purges the correct fixture; other accounts stay intact", async () => {
  vi.useFakeTimers();
  vi.stubEnv("CLERK_SECRET_KEY", "test-only");
  const clerk = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", clerk);
  const t = setup();
  const user = tester(t, "user_delete");
  const other = tester(t, "user_keep");
  await onboard(user);
  await onboard(other);
  const id = await user.mutation(api.conversations.getOrCreate);
  await t.mutation(internal.messages.saveExchange, { conversationId: id, userId: "user_delete", message: "Test", reply: "Reply" });
  await user.mutation(api.reflections.createEntry, { text: "Remove this fixture" });
  await other.mutation(api.reflections.createEntry, { text: "Keep this fixture" });
  await user.mutation(api.account.requestDeletion);
  expect(await user.query(api.users.getUser)).toMatchObject({ deletionPending: true });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(clerk).toHaveBeenCalledOnce();
  expect(await user.query(api.users.getUser)).toBeNull();
  expect(await t.run(async (ctx) => await ctx.db.query("messages").collect())).toEqual([]);
  expect(await other.query(api.reflections.journal)).toMatchObject([{ text: "Keep this fixture" }]);
});

test("missing deletion credentials leave the account usable", async () => {
  vi.stubEnv("CLERK_SECRET_KEY", "");
  const t = setup();
  const user = tester(t, "user_no_delete_config");
  await onboard(user);
  await expect(user.mutation(api.account.requestDeletion)).rejects.toThrow();
  expect(await user.query(api.users.getUser)).toMatchObject({ onboardingComplete: true });
  expect((await user.query(api.users.getUser)).deletionPending).toBeUndefined();
});
