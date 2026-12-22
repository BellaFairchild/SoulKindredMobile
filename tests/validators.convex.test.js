import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
import { areValidNotificationPrefs, areValidTraitSliders } from "../convex/lib/validators";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: `${subject}@example.invalid` });

test("convex/ contains zero remaining v.any() validators", () => {
    const convexDir = path.resolve(process.cwd(), "convex");
    const files = [];
    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (entry.name === "_generated") continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.isFile() && /\.(ts|js)$/.test(entry.name)) files.push(full);
        }
    };
    walk(convexDir);

    const hits = [];
    for (const file of files) {
        const text = fs
            .readFileSync(file, "utf8")
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\/\/.*$/gm, "");
        if (/\bv\.any\s*\(/.test(text)) {
            hits.push(path.relative(process.cwd(), file));
        }
    }
    expect(hits).toEqual([]);
});

test("completeOnboarding accepts typed traitSliders and notificationPrefs and rejects invalid payloads", async () => {
    const t = setup();
    const user = tester(t, "user_strict_validators");
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);

    await user.mutation(api.users.completeOnboarding, {
        name: "Maya",
        companion: {
            name: "Kindred",
            personaPreset: "Gentle Soul",
            traitSliders: { warmth: 85, calmness: 90, playfulness: 35 },
        },
        preferences: {
            theme: "dark",
            soundEnabled: true,
            notificationPrefs: {
                enabled: true,
                dailyCheckin: true,
                eveningUnwind: false,
                quietHoursStart: "22:00",
                quietHoursEnd: "07:30",
            },
        },
    });

    const profile = await user.query(api.users.getUser);
    expect(profile?.companion?.traitSliders).toEqual({
        warmth: 85,
        calmness: 90,
        playfulness: 35,
    });
    expect(profile?.preferences?.notificationPrefs).toEqual({
        enabled: true,
        dailyCheckin: true,
        eveningUnwind: false,
        quietHoursStart: "22:00",
        quietHoursEnd: "07:30",
    });

    // Reject out-of-range slider (> 100)
    await expect(
        user.mutation(api.users.completeOnboarding, {
            companion: { name: "Kindred", traitSliders: { warmth: 150 } },
        })
    ).rejects.toThrow();

    // Reject malformed quiet hours
    await expect(
        user.mutation(api.users.completeOnboarding, {
            preferences: {
                theme: "dark",
                soundEnabled: true,
                notificationPrefs: { quietHoursStart: "25:99" },
            },
        })
    ).rejects.toThrow();

    // Reject arbitrary unknown keys via strict Convex validator
    await expect(
        user.mutation(api.users.completeOnboarding, {
            companion: { name: "Kindred", traitSliders: { hackedField: 1 } },
        })
    ).rejects.toThrow();
});

test("messages.save accepts typed visualState metadata and rejects arbitrary animation names", async () => {
    const t = setup();
    const user = tester(t, "user_msg_meta");
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    await user.mutation(api.users.completeOnboarding, {
        name: "Alex",
        companion: { name: "Sol", personaPreset: "Warm" },
    });
    const conversationId = await user.mutation(api.conversations.getOrCreate);

    await t.mutation(internal.messages.save, {
        conversationId,
        userId: "user_msg_meta",
        role: "assistant",
        content: "Welcome back.",
        metadata: { safety: false, visualState: "greet" },
    });

    await expect(
        t.mutation(internal.messages.save, {
            conversationId,
            userId: "user_msg_meta",
            role: "assistant",
            content: "Invalid cue",
            metadata: { visualState: "backflip_360" },
        })
    ).rejects.toThrow();
});

test("validator range helpers validate boundaries accurately", () => {
    expect(areValidTraitSliders({ warmth: 0, calmness: 100 })).toBe(true);
    expect(areValidTraitSliders({ warmth: -1 })).toBe(false);
    expect(areValidTraitSliders({ warmth: Number.NaN })).toBe(false);
    expect(areValidNotificationPrefs({ quietHoursStart: "00:00", quietHoursEnd: "23:59" })).toBe(true);
    expect(areValidNotificationPrefs({ quietHoursStart: "9:00" })).toBe(false);
});
