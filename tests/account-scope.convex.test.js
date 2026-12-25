import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { accountOwnedRecord } from "../src/lib/accountScope";

test("age and onboarding distinguish a missing profile from stale or unverified identity", () => {
  const a = { clerkId: "a", adultConfirmed: true, onboardingComplete: true };
  const b = { clerkId: "b", adultConfirmed: false, onboardingComplete: false };
  const match = (record, userId) => accountOwnedRecord(record, userId, row => row.clerkId);
  expect(match(a, "a")).toEqual(a);
  expect(match(a, "b")).toBeUndefined();
  expect(match(a, undefined)).toBeUndefined();
  expect(match(undefined, "b")).toBeUndefined();
  expect(match(null, "b")).toBeNull();
  expect(match(b, "b")).toEqual(b);
});

test("creator may hydrate only a draft belonging to the current Clerk account", () => {
  const a = { userId: "a", userName: "Private A", memoryConsent: true };
  const match = (record, userId) => accountOwnedRecord(record, userId, row => row.userId);
  expect(match(a, "a")).toEqual(a);
  expect(match(a, "b")).toBeUndefined();
  expect(match(null, "b")).toBeNull();
  expect(match(null, null)).toBeUndefined();
});

test("root and Creator use account-matched records and reset local screens on switches", () => {
  const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const root = read("app/index.tsx");
  const setup = read("app/Onboarding/companion-setup.tsx");
  const creator = read("src/components/beta/KindredCreator.tsx");
  expect(root).toContain('key={user?.id ?? "signed-out"}');
  expect(root).toContain("accountOwnedRecord(observedProfile");
  expect(setup).toContain("accountOwnedRecord(observedProfile");
  expect(setup).toContain("key={userId}");
  expect(creator).toContain("accountOwnedRecord(observedDraft, userId");
  expect(creator).toContain("if (hydratedRef.current || serverDraft === undefined) return");
  expect(creator).toContain("if (!hydrated || serverDraft === undefined)");
});
