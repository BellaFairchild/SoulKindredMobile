import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { requireBetaUser } from "./lib/auth";
import {
    buildPortableMemoryExport,
    isValidMemoryCategory,
    MAX_MEMORY_CONTENT_CHARS,
    normalizeMemoryKey,
    sanitizeMemoryContent,
    selectRelevantMemories,
    type MemoryCategory,
    type StoredMemoryRecord,
} from "./lib/memoryEngine";
import { isValidLocalDate, toLocalDate } from "./lib/progress";
import { detectSafetyConcern } from "./lib/safety";

const IMMEDIATE_ERASE_BATCH = 75;

const categoryValidator = v.union(
    v.literal("identity_preferences"),
    v.literal("life_goals"),
    v.literal("conversation"),
    v.literal("wellness")
);

async function resolveActiveCompanion(
    ctx: Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">,
    userId: string,
    activeCompanionId?: Id<"companions">
) {
    if (activeCompanionId) {
        const doc = await ctx.db.get(activeCompanionId);
        if (doc && doc.userId === userId && doc.state === "active") return doc;
    }
    return await ctx.db
        .query("companions")
        .withIndex("by_user_state", (q) => q.eq("userId", userId).eq("state", "active"))
        .first();
}

function toStoredRecord(doc: {
    _id: Id<"memories">;
    userId: string;
    companionId?: Id<"companions">;
    scope?: "private" | "shared";
    category?: MemoryCategory;
    type: string;
    content: string;
    normalizedKey?: string;
    pinned?: boolean;
    status?: "active" | "superseded" | "forgotten";
    followUpDate?: string;
    expiresAt?: number;
    timestamp: number;
}): StoredMemoryRecord {
    return {
        _id: String(doc._id),
        userId: doc.userId,
        companionId: doc.companionId ? String(doc.companionId) : undefined,
        scope: doc.scope ?? "private",
        category: doc.category,
        type: doc.type,
        content: doc.content,
        normalizedKey: doc.normalizedKey,
        pinned: doc.pinned,
        status: doc.status ?? "active",
        followUpDate: doc.followUpDate,
        expiresAt: doc.expiresAt,
        timestamp: doc.timestamp,
    };
}

// Server-only: legacy helper kept for compatibility, strictly enforcing owner check and active status.
export const getMemoriesByIds = internalQuery({
    args: {
        ids: v.array(v.id("memories")),
        userId: v.string(),
        companionId: v.optional(v.id("companions")),
    },
    handler: async (ctx, args) => {
        const now = Date.now();
        const documents = [];
        for (const id of args.ids.slice(0, 20)) {
            const doc = await ctx.db.get(id);
            if (!doc || doc.userId !== args.userId) continue;
            if (doc.status && doc.status !== "active") continue;
            if (doc.scope === "shared") continue;
            if (doc.expiresAt && doc.expiresAt <= now) continue;
            if (args.companionId && doc.companionId && doc.companionId !== args.companionId) {
                continue;
            }
            documents.push(doc);
        }
        return documents;
    },
});

// Server-only: retrieves bounded, active, companion-isolated memories ranked for prompt recall.
export const getActiveForPrompt = internalQuery({
    args: {
        userId: v.string(),
        companionId: v.optional(v.id("companions")),
        queryText: v.string(),
        timeZone: v.optional(v.string()),
        vectorBoostIds: v.optional(v.array(v.id("memories"))),
        maxItems: v.optional(v.number()),
    },
    handler: async (ctx, args) => {
        const nowMs = Date.now();
        const todayLocalDate = toLocalDate(nowMs, args.timeZone ?? "UTC");
        const rows = await ctx.db
            .query("memories")
            .withIndex("by_userId", (q) => q.eq("userId", args.userId))
            .collect();

        const selected = selectRelevantMemories({
            memories: rows.map(toStoredRecord),
            userId: args.userId,
            companionId: args.companionId ? String(args.companionId) : undefined,
            queryText: args.queryText,
            nowMs,
            todayLocalDate,
            vectorBoostIds: (args.vectorBoostIds ?? []).map((id) => String(id)),
            maxItems: args.maxItems ?? 6,
        });

        return {
            todayLocalDate,
            memories: selected,
        };
    },
});

// Server-only: saves a single memory directly (legacy internal helper).
export const saveMemory = internalMutation({
    args: {
        userId: v.string(),
        companionId: v.optional(v.id("companions")),
        type: v.optional(v.string()),
        category: v.optional(categoryValidator),
        content: v.string(),
        embedding: v.optional(v.array(v.number())),
    },
    handler: async (ctx, args) => {
        const clean = sanitizeMemoryContent(args.content, MAX_MEMORY_CONTENT_CHARS);
        if (!clean || detectSafetyConcern(clean).flagged) return null;
        const now = Date.now();
        return await ctx.db.insert("memories", {
            userId: args.userId,
            ...(args.companionId ? { companionId: args.companionId } : {}),
            scope: "private",
            type: args.type ?? "fact",
            category: args.category ?? "identity_preferences",
            content: clean,
            status: "active",
            sensitivity: "standard",
            pinned: false,
            ...(args.embedding ? { embedding: args.embedding } : {}),
            timestamp: now,
            updatedAt: now,
        });
    },
});

// Server-only: ingests extracted chat candidates with consent, tombstone, dedup & superseding checks.
export const ingestCandidates = internalMutation({
    args: {
        userId: v.string(),
        companionId: v.optional(v.id("companions")),
        candidates: v.array(
            v.object({
                category: categoryValidator,
                content: v.string(),
                normalizedKey: v.string(),
                confidence: v.number(),
                sensitivity: v.union(v.literal("standard"), v.literal("sensitive")),
                followUpDate: v.optional(v.string()),
                expiresAt: v.optional(v.number()),
                embedding: v.optional(v.array(v.number())),
            })
        ),
    },
    handler: async (ctx, args) => {
        const user = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", args.userId))
            .first();
        if (!user || user.deletionPending || user.memoryPaused) {
            return { saved: 0 };
        }
        const activeCompanion = await resolveActiveCompanion(
            ctx,
            args.userId,
            args.companionId ?? user.activeCompanionId
        );
        const consent = activeCompanion?.memoryConsent ?? user.memoryConsent ?? false;
        if (!consent) {
            return { saved: 0 };
        }

        const now = Date.now();
        let saved = 0;

        for (const candidate of args.candidates.slice(0, 3)) {
            const clean = sanitizeMemoryContent(candidate.content, MAX_MEMORY_CONTENT_CHARS);
            if (!clean || detectSafetyConcern(clean).flagged) continue;

            // Block re-extraction if the user previously forgot this fact/key.
            const tombstone = await ctx.db
                .query("memoryTombstones")
                .withIndex("by_user_key", (q) =>
                    q.eq("userId", args.userId).eq("normalizedKey", candidate.normalizedKey)
                )
                .first();
            if (tombstone) continue;

            const existingSameKey = await ctx.db
                .query("memories")
                .withIndex("by_user_key", (q) =>
                    q.eq("userId", args.userId).eq("normalizedKey", candidate.normalizedKey)
                )
                .collect();

            const activeMatches = existingSameKey.filter(
                (row) =>
                    (!row.status || row.status === "active") &&
                    (!activeCompanion || !row.companionId || row.companionId === activeCompanion._id)
            );

            // Deduplicate identical active content
            const identical = activeMatches.find(
                (row) => row.content.toLowerCase() === clean.toLowerCase()
            );
            if (identical) {
                await ctx.db.patch(identical._id, { lastConfirmedAt: now, updatedAt: now });
                continue;
            }

            const newId = await ctx.db.insert("memories", {
                userId: args.userId,
                ...(activeCompanion ? { companionId: activeCompanion._id } : {}),
                scope: "private",
                type: "fact",
                category: candidate.category,
                content: clean,
                normalizedKey: candidate.normalizedKey,
                confidence: Math.min(1, Math.max(0, candidate.confidence)),
                sensitivity: candidate.sensitivity,
                pinned: activeMatches.some((m) => m.pinned === true),
                status: "active",
                source: "chat_extract",
                ...(candidate.followUpDate && isValidLocalDate(candidate.followUpDate)
                    ? { followUpDate: candidate.followUpDate }
                    : {}),
                ...(candidate.expiresAt ? { expiresAt: candidate.expiresAt } : {}),
                ...(candidate.embedding ? { embedding: candidate.embedding } : {}),
                timestamp: now,
                updatedAt: now,
            });

            // Supersede older active rows with the same normalizedKey and drop their embeddings immediately.
            for (const oldRow of activeMatches) {
                await ctx.db.patch(oldRow._id, {
                    status: "superseded",
                    supersededBy: newId,
                    embedding: undefined,
                    updatedAt: now,
                });
            }

            saved += 1;
        }

        return { saved };
    },
});

export const list = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const activeCompanion = await resolveActiveCompanion(
            ctx,
            user.clerkId,
            user.activeCompanionId
        );
        const now = Date.now();
        const rows = await ctx.db
            .query("memories")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .collect();

        const items = rows
            .filter((row) => {
                if (row.status && row.status !== "active") return false;
                if (row.scope === "shared") return false;
                if (row.expiresAt && row.expiresAt <= now) return false;
                if (activeCompanion && row.companionId && row.companionId !== activeCompanion._id) {
                    return false;
                }
                return true;
            })
            .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.timestamp - a.timestamp)
            .map((row) => ({
                _id: row._id,
                category: row.category ?? ("identity_preferences" as MemoryCategory),
                content: row.content,
                pinned: Boolean(row.pinned),
                source: row.source ?? "chat_extract",
                followUpDate: row.followUpDate,
                timestamp: row.timestamp,
                updatedAt: row.updatedAt ?? row.timestamp,
            }));

        return {
            companionName: activeCompanion?.name ?? user.companion?.name ?? "Kindred",
            memoryConsent: activeCompanion?.memoryConsent ?? user.memoryConsent ?? false,
            memoryPaused: user.memoryPaused === true,
            items,
        };
    },
});

export const getExport = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const activeCompanion = await resolveActiveCompanion(
            ctx,
            user.clerkId,
            user.activeCompanionId
        );
        const now = Date.now();
        const rows = await ctx.db
            .query("memories")
            .withIndex("by_userId", (q) => q.eq("userId", user.clerkId))
            .collect();

        const active = rows
            .filter((row) => {
                if (row.status && row.status !== "active") return false;
                if (row.expiresAt && row.expiresAt <= now) return false;
                if (activeCompanion && row.companionId && row.companionId !== activeCompanion._id) {
                    return false;
                }
                return true;
            })
            .sort((a, b) => b.timestamp - a.timestamp)
            .map(toStoredRecord);

        return buildPortableMemoryExport({
            companionName: activeCompanion?.name ?? user.companion?.name ?? "Kindred",
            memoryConsent: activeCompanion?.memoryConsent ?? user.memoryConsent ?? false,
            memoryPaused: user.memoryPaused === true,
            exportedAtMs: now,
            memories: active,
        });
    },
});

export const addManual = mutation({
    args: {
        category: categoryValidator,
        content: v.string(),
        pinned: v.optional(v.boolean()),
        followUpDate: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const clean = sanitizeMemoryContent(args.content, MAX_MEMORY_CONTENT_CHARS);
        if (!clean) {
            throw new ConvexError("Write a short fact to remember (1–400 characters).");
        }
        if (detectSafetyConcern(clean).flagged) {
            throw new ConvexError("Crisis messages aren’t saved as memories. Open Get Help for support.");
        }
        if (args.followUpDate !== undefined && args.followUpDate !== "" && !isValidLocalDate(args.followUpDate)) {
            throw new ConvexError("Use YYYY-MM-DD for an optional follow-up date.");
        }

        const activeCompanion = await resolveActiveCompanion(
            ctx,
            user.clerkId,
            user.activeCompanionId
        );
        const normalizedKey = normalizeMemoryKey(args.category, clean.slice(0, 40));

        // Explicit user addition intentionally clears any prior tombstone for this key.
        const existingTombstones = await ctx.db
            .query("memoryTombstones")
            .withIndex("by_user_key", (q) =>
                q.eq("userId", user.clerkId).eq("normalizedKey", normalizedKey)
            )
            .collect();
        for (const t of existingTombstones) {
            await ctx.db.delete(t._id);
        }

        const now = Date.now();
        return await ctx.db.insert("memories", {
            userId: user.clerkId,
            ...(activeCompanion ? { companionId: activeCompanion._id } : {}),
            scope: "private",
            type: "fact",
            category: args.category,
            content: clean,
            normalizedKey,
            confidence: 1,
            sensitivity: args.category === "wellness" ? "sensitive" : "standard",
            pinned: args.pinned === true,
            status: "active",
            source: "user_manual",
            ...(args.followUpDate ? { followUpDate: args.followUpDate } : {}),
            lastConfirmedAt: now,
            timestamp: now,
            updatedAt: now,
        });
    },
});

export const edit = mutation({
    args: {
        id: v.id("memories"),
        content: v.string(),
        category: v.optional(categoryValidator),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const existing = await ctx.db.get(args.id);
        if (!existing || existing.userId !== user.clerkId || (existing.status && existing.status !== "active")) {
            throw new ConvexError("Memory not found.");
        }
        const clean = sanitizeMemoryContent(args.content, MAX_MEMORY_CONTENT_CHARS);
        if (!clean) {
            throw new ConvexError("Write between 1 and 400 characters.");
        }
        if (detectSafetyConcern(clean).flagged) {
            throw new ConvexError("Crisis messages aren’t saved as memories. Open Get Help for support.");
        }
        const nextCategory: MemoryCategory =
            args.category && isValidMemoryCategory(args.category)
                ? args.category
                : existing.category ?? "identity_preferences";

        const now = Date.now();
        await ctx.db.patch(existing._id, {
            content: clean,
            category: nextCategory,
            sensitivity: nextCategory === "wellness" ? "sensitive" : "standard",
            // Clear stale embedding so edited facts never match old vectors.
            embedding: undefined,
            source: "user_edit",
            confidence: 1,
            lastConfirmedAt: now,
            updatedAt: now,
        });
    },
});

export const togglePin = mutation({
    args: { id: v.id("memories") },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const existing = await ctx.db.get(args.id);
        if (!existing || existing.userId !== user.clerkId || (existing.status && existing.status !== "active")) {
            throw new ConvexError("Memory not found.");
        }
        const pinned = !existing.pinned;
        await ctx.db.patch(existing._id, { pinned, updatedAt: Date.now() });
        return { pinned };
    },
});

export const forget = mutation({
    args: { id: v.id("memories") },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const existing = await ctx.db.get(args.id);
        if (!existing || existing.userId !== user.clerkId) {
            throw new ConvexError("Memory not found.");
        }

        const key =
            existing.normalizedKey ??
            normalizeMemoryKey(
                existing.category ?? "identity_preferences",
                existing.content.slice(0, 40)
            );
        await ctx.db.insert("memoryTombstones", {
            userId: user.clerkId,
            normalizedKey: key,
            ...(existing.sourceMessageId ? { sourceMessageId: existing.sourceMessageId } : {}),
            forgottenAt: Date.now(),
        });

        // Immediately remove the row and its embedding so retrieval is blocked right away.
        await ctx.db.delete(existing._id);
    },
});

export const setMemoryControls = mutation({
    args: {
        memoryConsent: v.optional(v.boolean()),
        memoryPaused: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const user = await requireBetaUser(ctx);
        const activeCompanion = await resolveActiveCompanion(
            ctx,
            user.clerkId,
            user.activeCompanionId
        );

        await ctx.db.patch(user._id, {
            ...(args.memoryConsent !== undefined ? { memoryConsent: args.memoryConsent } : {}),
            ...(args.memoryPaused !== undefined ? { memoryPaused: args.memoryPaused } : {}),
        });

        if (activeCompanion && args.memoryConsent !== undefined) {
            await ctx.db.patch(activeCompanion._id, {
                memoryConsent: args.memoryConsent,
                updatedAt: Date.now(),
            });
        }

        return {
            memoryConsent: args.memoryConsent ?? activeCompanion?.memoryConsent ?? user.memoryConsent ?? false,
            memoryPaused: args.memoryPaused ?? user.memoryPaused === true,
        };
    },
});

export const eraseAll = mutation({
    args: {},
    handler: async (ctx) => {
        const user = await requireBetaUser(ctx);
        const userId = user.clerkId;
        const now = Date.now();

        const memories = await ctx.db
            .query("memories")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .take(IMMEDIATE_ERASE_BATCH);
        for (const row of memories) {
            const key =
                row.normalizedKey ??
                normalizeMemoryKey(row.category ?? "identity_preferences", row.content.slice(0, 40));
            const alreadyTombstoned = await ctx.db
                .query("memoryTombstones")
                .withIndex("by_user_key", (q) => q.eq("userId", userId).eq("normalizedKey", key))
                .first();
            if (!alreadyTombstoned) {
                await ctx.db.insert("memoryTombstones", {
                    userId,
                    normalizedKey: key,
                    ...(row.sourceMessageId ? { sourceMessageId: row.sourceMessageId } : {}),
                    forgottenAt: now,
                });
            }
            await ctx.db.delete(row._id);
        }

        const summaries = await ctx.db
            .query("memorySummaries")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .take(IMMEDIATE_ERASE_BATCH);
        for (const s of summaries) {
            await ctx.db.delete(s._id);
        }

        return { deletedCount: memories.length, deletedSummaries: summaries.length };
    },
});
