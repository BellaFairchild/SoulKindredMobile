import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { scanContentForSecrets, scanWorkspace } from "../scripts/check-secret-hygiene.mjs";

const cli = fileURLToPath(new URL("../scripts/check-secret-hygiene.mjs", import.meta.url));
function fixture(fn) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "sk-secret-fixture-"));
    try { return fn(root); } finally { fs.rmSync(root, { recursive: true, force: true }); }
}
function put(root, file, content) {
    const full = path.join(root, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
}
const fake = "sk-proj-" + "syntheticfixture".repeat(3);

test("current app and configuration scan cleanly", () => {
    const result = scanWorkspace(process.cwd());
    assert.ok(result.scannedFiles > 100);
    assert.deepEqual(result.violations, []);
});
test("unapproved public configuration names are rejected", () => {
    const r = scanContentForSecrets("src/config.ts", [
        "process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY",
        'process.env["EXPO_PUBLIC_RANDOM_PROVIDER_TOKEN"]',
        "const { EXPO_PUBLIC_UNREVIEWED_KEY } = process.env;",
    ].join("\n"));
    assert.equal(r.filter(v => v.ruleId === "unapproved-public-env").length, 3);
});
test("server env access, including bracket access and destructuring, is rejected", () => {
    const r = scanContentForSecrets("src/example.ts", [
        "process.env.ANTHROPIC_API_KEY",
        'process.env["CLERK_SECRET_KEY"]',
        "const { LIVEKIT_API_SECRET } = process.env;",
    ].join("\n"));
    assert.equal(r.filter(v => v.ruleId === "server-only-env").length, 3);
});
test("literal credentials in comments are not exempt and values never appear in findings", () => {
    const r = scanContentForSecrets("src/example.ts", "// " + fake);
    assert.equal(r.length, 1);
    assert.equal(r[0].ruleId, "provider-key");
    assert.ok(!JSON.stringify(r).includes(fake));
});
test("known public keys and explanatory template comments are permitted", () => {
    assert.deepEqual(scanContentForSecrets(".env.example", [
        "# Removed on purpose: EXPO_PUBLIC_OPENAI_API_KEY",
        "EXPO_PUBLIC_CONVEX_URL=",
        "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=",
        "EXPO_PUBLIC_SENTRY_DSN=",
        "EXPO_PUBLIC_RC_ANDROID=",
    ].join("\n")), []);
});
test("workspace scan includes local env variants, root config and nested client assets, not server or dependencies", () => fixture(root => {
    put(root, ".env.local", "EXPO_PUBLIC_UNKNOWN_TOKEN=\n");
    put(root, ".env.development", "CLERK_SECRET_KEY=\n");
    put(root, "App.tsx", "// " + fake);
    put(root, "app.config.ts", 'const k = process.env["INWORLD_API_KEY"];');
    put(root, "src/nested/new.ts", "EXPO_PUBLIC_UNREVIEWED=1");
    put(root, "assets/config.json", JSON.stringify({ key: fake }));
    put(root, "convex/private.ts", "process.env.OPENAI_API_KEY");
    put(root, "node_modules/dependency/index.js", fake);
    const r = scanWorkspace(root);
    assert.deepEqual([...new Set(r.violations.map(v => v.file.split(path.sep).join("/")))].sort(),
        [".env.development", ".env.local", "App.tsx", "app.config.ts", "assets/config.json", "src/nested/new.ts"].sort());
}));
test("CLI exits nonzero and never echoes a synthetic secret", () => fixture(root => {
    put(root, ".env.local", "EXPO_PUBLIC_CONVEX_URL=" + fake);
    const result = spawnSync(process.execPath, [cli], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\.env\.local:1 \[provider-key\]/);
    assert.ok(!(result.stdout + result.stderr).includes(fake));
}));
test("missing file access fails closed without printing raw data", () => fixture(root => {
    assert.throws(() => scanWorkspace(path.join(root, "missing")));
}));
