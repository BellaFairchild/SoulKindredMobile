#!/usr/bin/env node
// Client/config guardrail, not a comprehensive secret scanner. Never print matched text.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC_NAMES = new Set([
    "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY", "EXPO_PUBLIC_CONVEX_URL",
    "EXPO_PUBLIC_RC_IOS", "EXPO_PUBLIC_RC_ANDROID", "EXPO_PUBLIC_SENTRY_DSN",
    "EXPO_PUBLIC_LIVEKIT_URL",
    // Existing legacy URL-only options; not provider credentials.
    "EXPO_PUBLIC_RAG_URL", "EXPO_PUBLIC_BRAIN_API",
]);
const SERVER_NAMES = /\b(?:ANTHROPIC_API_KEY|OPENAI_API_KEY|INWORLD_API_KEY|ELEVENLABS_API_KEY|LIVEKIT_API_KEY|LIVEKIT_API_SECRET|REVENUECAT_SECRET_API_KEY|REVENUECAT_WEBHOOK_AUTH_TOKEN|CLERK_SECRET_KEY|MESHY_API_KEY|CLERK_JWT_ISSUER_DOMAIN|CONVEX_DEPLOY_KEY)\b/;
const LITERAL_RULES = [
    ["provider-key", /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}\b/],
    ["clerk-or-stripe-secret", /\b(?:sk_live|sk_test|rk_live|rk_test)_[A-Za-z0-9_-]{16,}\b/],
    ["webhook-secret", /\bwhsec_[A-Za-z0-9+/=_-]{16,}/],
    ["private-key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
    ["github-token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/],
];
const TEXT_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts", ".json", ".yaml", ".yml"]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".expo", "dist", "build", "_generated"]);

function isEnvFile(name) { return name === ".env" || name.startsWith(".env."); }
function isTextFile(name) {
    return isEnvFile(name) || TEXT_EXTENSIONS.has(path.extname(name).toLowerCase());
}

export function scanContentForSecrets(file, content) {
    const violations = [];
    const envFile = isEnvFile(path.basename(file));
    for (const [index, line] of String(content).split(/\r?\n/).entries()) {
        const report = ruleId => violations.push({ file, line: index + 1, ruleId });
        // A credential in a comment is still exposed. Only ignore references
        // to variable names in pure explanatory comments.
        for (const [ruleId, pattern] of LITERAL_RULES) {
            if (pattern.test(line)) report(ruleId);
        }
        const trimmed = line.trim();
        const documentation = trimmed.startsWith("//") || (envFile && trimmed.startsWith("#"));
        const assignment = /\b(?:EXPO_PUBLIC_[A-Z0-9_]+|[A-Z][A-Z0-9_]*(?:SECRET|API_KEY|DEPLOY_KEY|ISSUER_DOMAIN))\s*=/.test(trimmed);
        const reference = /process\s*\.\s*env\b/.test(trimmed);
        if (documentation && !assignment && !reference) continue;
        for (const name of new Set(line.match(/\bEXPO_PUBLIC_[A-Z0-9_]+\b/g) ?? [])) {
            if (!PUBLIC_NAMES.has(name)) report("unapproved-public-env");
        }
        if (SERVER_NAMES.test(line)) report("server-only-env");
    }
    return violations;
}

function collect(rootDir, directory, files, recursive) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (SKIP_DIRS.has(entry.name)) continue;
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory() && recursive) collect(rootDir, fullPath, files, true);
        // No symlinks: never read outside the selected project.
        if (entry.isFile() && isTextFile(entry.name) && entry.name !== "package-lock.json") {
            files.push(path.relative(rootDir, fullPath));
        }
    }
}

export function scanWorkspace(rootDir) {
    const files = [];
    collect(rootDir, rootDir, files, false);
    for (const dir of ["app", "src", "assets"]) {
        const full = path.join(rootDir, dir);
        if (fs.existsSync(full) && fs.lstatSync(full).isDirectory()) collect(rootDir, full, files, true);
    }
    const violations = files.sort().flatMap(file =>
        scanContentForSecrets(file, fs.readFileSync(path.join(rootDir, file), "utf8"))
    );
    return { scannedFiles: files.length, violations };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const result = scanWorkspace(process.cwd());
        if (result.violations.length) {
            console.error(`Secret hygiene FAILED (${result.violations.length} findings across ${result.scannedFiles} files).`);
            for (const v of result.violations) console.error(`  ${v.file}:${v.line} [${v.ruleId}]`);
            process.exitCode = 1;
        } else {
            console.log(`Secret hygiene passed (${result.scannedFiles} client/config files, 0 findings).`);
        }
    } catch {
        // Filesystem exceptions may contain sensitive details. Do not dump them.
        console.error("Secret hygiene could not complete. Check client/config file access.");
        process.exitCode = 1;
    }
}
