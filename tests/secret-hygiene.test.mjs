import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { scanContentForSecrets, scanWorkspace } from "../scripts/check-secret-hygiene.mjs";

describe("M02 client secret-hygiene scanner", () => {
    it("passes on the current SoulKindred workspace with zero violations", () => {
        const result = scanWorkspace(path.resolve(process.cwd()));
        assert.ok(result.scannedFiles > 20, `expected >20 scanned files, got ${result.scannedFiles}`);
        assert.deepEqual(result.violations, []);
    });

    it("flags forbidden EXPO_PUBLIC_* secret env vars", () => {
        const sample = [
            "const key = process.env.EXPO_PUBLIC_OPENAI_API_KEY;",
            "const secret = process.env.EXPO_PUBLIC_CLERK_SECRET_KEY;",
        ].join("\n");
        const violations = scanContentForSecrets("src/example.ts", sample);
        assert.equal(violations.length, 2);
        assert.ok(violations.every((v) => v.ruleId === "expo-public-secret-env"));
    });

    it("flags server-only env vars and hardcoded key prefixes without echoing raw secrets", () => {
        const fakeAnthropic = "sk-ant-" + "a1b2c3d4e5f6g7h8i9j0";
        const fakeClerk = "sk_live_" + "1234567890abcdef123456";
        const sample = [
            "const a = process.env.ANTHROPIC_API_KEY;",
            `const b = "${fakeAnthropic}";`,
            `const c = "${fakeClerk}";`,
            'const d = "-----BEGIN PRIVATE KEY-----";',
        ].join("\n");

        const violations = scanContentForSecrets("app/bad.tsx", sample);
        assert.deepEqual(
            violations.map((v) => v.ruleId),
            [
                "server-only-env-in-client",
                "anthropic-key-literal",
                "clerk-or-stripe-secret-literal",
                "private-key-block",
            ]
        );
        const serialized = JSON.stringify(violations);
        assert.ok(!serialized.includes(fakeAnthropic));
        assert.ok(!serialized.includes(fakeClerk));
    });

    it("allows legitimate public Expo env vars and .env documentation comments", () => {
        const sample = [
            "const clerk = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;",
            "const convex = process.env.EXPO_PUBLIC_CONVEX_URL;",
            "const sentry = process.env.EXPO_PUBLIC_SENTRY_DSN;",
            "const livekit = process.env.EXPO_PUBLIC_LIVEKIT_URL;",
        ].join("\n");
        assert.deepEqual(scanContentForSecrets("src/config.ts", sample), []);

        const envSample = "# Removed on purpose: EXPO_PUBLIC_OPENAI_API_KEY\nEXPO_PUBLIC_CONVEX_URL=\n";
        assert.deepEqual(scanContentForSecrets(".env.example", envSample), []);

        const badEnvSample = "EXPO_PUBLIC_OPENAI_API_KEY=\n";
        assert.equal(scanContentForSecrets(".env.example", badEnvSample).length, 1);
    });
});
