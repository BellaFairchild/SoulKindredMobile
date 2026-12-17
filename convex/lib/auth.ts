import { ConvexError } from "convex/values";
import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

/**
 * Rules for every Convex function in this app:
 *  1. Anything the phone can call (query, mutation, action) must start by finding out
 *     who is signed in, using ctx.auth.getUserIdentity() (through the helpers below).
 *  2. Records are owned by the Clerk user id (identity.subject), stored in `userId`.
 *     A function may only read or change records whose owner matches the signed-in user.
 *  3. Work that only our own server code should do (saving messages, saving memories,
 *     reading memories for chat) is an internal function. The phone cannot call those.
 */

type Ctx = Pick<QueryCtx, "auth" | "db"> | Pick<MutationCtx, "auth" | "db">;

/** The signed-in Clerk user id, or null if nobody is signed in. */
export async function getClerkId(ctx: Pick<QueryCtx, "auth">): Promise<string | null> {
    const identity = await ctx.auth.getUserIdentity();
    return identity ? identity.subject : null;
}

/** The signed-in Clerk user id. Throws a friendly error if nobody is signed in. */
export async function requireClerkId(ctx: Pick<QueryCtx, "auth">): Promise<string> {
    const clerkId = await getClerkId(ctx);
    if (!clerkId) {
        throw new ConvexError("Please sign in first.");
    }
    return clerkId;
}

/** The signed-in user's row in the users table. Throws if not signed in or no row yet. */
export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
    const clerkId = await requireClerkId(ctx);
    const user = await ctx.db
        .query("users")
        .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
        .first();
    if (!user) {
        throw new ConvexError("Your account is not set up yet. Please try again.");
    }
    if (user.deletionPending) throw new ConvexError("This account is being deleted.");
    return user;
}

/** Data features are available only after adult attestation and onboarding. */
export async function requireBetaUser(ctx: Ctx): Promise<Doc<"users">> {
    const user = await requireUser(ctx);
    if (!user.adultConfirmed || !user.onboardingComplete) {
        throw new ConvexError("Finish setting up your account first.");
    }
    return user;
}

/**
 * A conversation, only if it belongs to this user. Returns null for "not found" and
 * "not yours" alike, so nobody can find out which ids exist.
 */
export async function getOwnedConversation(
    ctx: Pick<QueryCtx, "db">,
    conversationId: Id<"conversations">,
    clerkId: string
): Promise<Doc<"conversations"> | null> {
    const user = await ctx.db.query("users").withIndex("by_clerkId", q => q.eq("clerkId", clerkId)).first();
    if (!user?.adultConfirmed || !user.onboardingComplete || user.deletionPending) return null;
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.userId !== clerkId) {
        return null;
    }
    return conversation;
}
