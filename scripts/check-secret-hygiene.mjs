#!/usr/bin/env node
/**
 * SoulKindred Secret-Hygiene Scanner (Mission M02)
 *
 * Enforces AGENTS.md §3.3 & docs/SERVICES_AND_KEYS.md:
 * - Zero server-only provider secrets in EXPO_PUBLIC_* or client bundles (app/, src/, app.json, eas.json).
 * - Zero hardcoded live secret prefixes or private key blocks anywhere in client code.
 * - Never prints matched secret values in stdout/stderr.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCAN_DIRS = ["app", "src"];
const SCAN_ROOT_FILES = ["app.json", "eas.json", ".env.example", ".env.local.example"];
const SCANNABLE_EXTENSIONS = new Set([
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
    ".json",
    ".env",
    ".example",
]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".expo", "dist", "build", "_generated"]);

/** @type {Array<{ id: string; description: string; regex: RegExp }>} */
export const SECRET_RULES = [
    {
        id: "expo-public-secret-env",
        description: "Forbidden secret-named EXPO_PUBLIC_* variable in client bundle",
        regex: /\bEXPO_PUBLIC_[A-Z0-9_]*(?:ANTHROPIC|OPENAI|INWORLD|MESHY|LIVEKIT_API_SECRET|LIVEKIT_API_KEY|CLERK_SECRET|REVENUECAT_SECRET|WEBHOOK_AUTH|SECRET_KEY|PRIVATE_KEY|SERVICE_ROLE)[A-Z0-9_]*\b/,
    },
    {
        id: "server-only-env-in-client",
        description: "Server-only Convex/provider secret env var referenced in client code",
        regex: /process\.env\.(?:ANTHROPIC_API_KEY|OPENAI_API_KEY|INWORLD_API_KEY|LIVEKIT_API_KEY|LIVEKIT_API_SECRET|REVENUECAT_SECRET_API_KEY|REVENUECAT_WEBHOOK_AUTH_TOKEN|CLERK_SECRET_KEY|MESHY_API_KEY)\b/,
    },
    {
        id: "anthropic-key-literal",
        description: "Possible Anthropic API key literal",
        regex: /\bsk-ant-[A-Za-z0-9_-]{12,}\b/,
    },
    {
        id: "openai-key-literal",
        description: "Possible OpenAI API key literal",
        regex: /\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{24,}\b/,
    },
    {
        id: "clerk-or-stripe-secret-literal",
        description: "Possible Clerk/Stripe secret key literal",
        regex: /\b(?:sk_live|sk_test|rk_live|rk_test)_[A-Za-z0-9]{16,}\b/,
    },
    {
        id: "webhook-secret-literal",
        description: "Possible webhook signing secret literal",
        regex: /\bwhsec_[A-Za-z0-9+/=_-]{16,}\b/,
    },
    {
        id: "private-key-block",
        description: "Embedded private key PEM block",
        regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    },
];

/**
 * Scans a single file's text line-by-line and returns sanitized violation records.
 * Never returns the raw secret value.
 */
export function scanContentForSecrets(filePath, content) {
    const violations = [];
    const lines = String(content).split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        // Ignore pure documentation comments explaining never-commit rules
        // (still fail on any actual secret literal, process.env reference, or assignment like KEY=value)
        const trimmed = line.trim();
        const isDocComment = trimmed.startsWith("//") || (filePath.includes(".env") && trimmed.startsWith("#"));
        if (
            isDocComment &&
            !/process\.env\.|sk-ant-|sk-proj-|sk_live_|sk_test_|whsec_|BEGIN .*PRIVATE KEY|EXPO_PUBLIC_[A-Z0-9_]+\s*=/.test(trimmed)
        ) {
            continue;
        }
        for (const rule of SECRET_RULES) {
            if (rule.regex.test(line)) {
                violations.push({
                    file: filePath,
                    line: i + 1,
                    ruleId: rule.id,
                    description: rule.description,
                });
            }
        }
    }

    return violations;
}

function walkFiles(dirPath, rootDir, out) {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
        if (SKIP_DIRS.has(entry.name)) continue;
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            walkFiles(fullPath, rootDir, out);
        } else if (entry.isFile()) {
            const ext = path.extname(entry.name).toLowerCase();
            if (SCANNABLE_EXTENSIONS.has(ext)) {
                out.push(path.relative(rootDir, fullPath));
            }
        }
    }
}

export function scanWorkspace(rootDir) {
    const files = [];
    for (const relFile of SCAN_ROOT_FILES) {
        const fullPath = path.join(rootDir, relFile);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
            files.push(relFile);
        }
    }
    for (const dir of SCAN_DIRS) {
        walkFiles(path.join(rootDir, dir), rootDir, files);
    }

    const violations = [];
    for (const relPath of files) {
        const content = fs.readFileSync(path.join(rootDir, relPath), "utf8");
        violations.push(...scanContentForSecrets(relPath, content));
    }

    return {
        scannedFiles: files.length,
        violations,
    };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
    const rootDir = process.cwd();
    const { scannedFiles, violations } = scanWorkspace(rootDir);
    if (violations.length > 0) {
        console.error(`Secret hygiene check FAILED (${violations.length} violation(s) across ${scannedFiles} scanned files):`);
        for (const v of violations) {
            console.error(`  - ${v.file}:${v.line} [${v.ruleId}] ${v.description}`);
        }
        process.exit(1);
    }
    console.log(`Secret hygiene check passed (${scannedFiles} client/config files scanned, 0 violations).`);
}
