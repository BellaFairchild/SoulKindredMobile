import { expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";

const purchases = vi.hoisted(() => ({
  configure: vi.fn(), setLogLevel: vi.fn(), getOfferings: vi.fn(),
  getCustomerInfo: vi.fn(), purchasePackage: vi.fn(), restorePurchases: vi.fn(),
}));
vi.mock("react-native", () => ({ Platform: { OS: "android" } }));
vi.mock("react-native-purchases", () => ({ default: purchases, LOG_LEVEL: { DEBUG: "debug" } }));
import { initRevenueCat, fetchOfferings, fetchEntitlement, getCustomerInfo, purchasePackage, restorePurchases } from "../src/services/revenuecat";
import { BETA_PAYMENTS_ENABLED, VOICE_ENABLED } from "../src/constants/features";

test("disabled billing entrypoints never call the native purchase SDK", async () => {
  expect(BETA_PAYMENTS_ENABLED).toBe(false);
  expect(VOICE_ENABLED).toBe(false);
  await initRevenueCat();
  expect(await fetchOfferings()).toEqual([]);
  expect(await fetchEntitlement()).toBe("inactive");
  expect(await getCustomerInfo()).toBeNull();
  expect(await purchasePackage({})).toBe(false);
  expect(await restorePurchases()).toBe(false);
  for (const fn of Object.values(purchases)) expect(fn).not.toHaveBeenCalled();
});

test("settings hides subscription management and restore with billing disabled", () => {
  const settings = readFileSync(new URL("../app/(drawer)/settings.tsx", import.meta.url), "utf8");
  expect(settings).toContain("if (!BETA_PAYMENTS_ENABLED) return;");
  const guarded = settings.match(/\{BETA_PAYMENTS_ENABLED && <>[\s\S]*?<\/>\}/)?.[0];
  expect(guarded).toContain('label="Manage Subscription"');
  expect(guarded).toContain('label="Restore Purchases"');
});
