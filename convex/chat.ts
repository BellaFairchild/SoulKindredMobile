import { v, ConvexError } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { extractCandidateMemories, formatMemoriesForPrompt } from "./lib/memoryEngine";
import { buildSystemPrompt } from "./lib/persona";
import { detectSafetyConcern, planCrisisSend, prepareModelMessages, SAFETY_REPLY, SAFETY_USER_NOTE } from "./lib/safety";

// Guards on what the phone is allowed to send.
const MAX_MESSAGE_CHARS = 2000;

// The Claude model can be changed in the Convex dashboard with ANTHROPIC_MODEL.
const DEFAULT_CLAUDE_MODEL = "claude-sonnet-4-5";

export const sendMessage = action({
    args: {
        content: v.string(),
        conversationId: v.id("conversations"),
        // Voice is switched off for the first beta. Accepted and ignored so older
        // app builds that still send it do not break.
        voiceId: v.optional(v.string()),
        requestId: v.optional(v.string()),
    },
    handler: async (ctx, args): Promise<{ text: string; safety?: boolean; saved?: boolean }> => {
        // 1. Who is asking? Must be signed in.
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new ConvexError("Please sign in first.");
        }
        const userId = identity.subject;

        // 2. Check the message itself before spending any money.
        const content = args.content.trim();
        if (content.length === 0) {
            throw new ConvexError("Please type a message first.");
        }
        if (content.length > MAX_MESSAGE_CHARS) {
            throw new ConvexError(
                `That message is too long. Please keep it under ${MAX_MESSAGE_CHARS} characters.`
            );
        }

        // 3. The chat must belong to this person. Also fetch their recent messages for context.
        const history = await ctx.runQuery(internal.conversations.recentMessagesIfOwner, {
            conversationId: args.conversationId,
            userId,
            limit: 10,
        });
        if (history === null) {
            throw new ConvexError("Conversation not found");
        }

        if (args.requestId && !/^[a-zA-Z0-9-]{8,80}$/.test(args.requestId)) {
            throw new ConvexError("Couldn’t send this message. Try again.");
        }
        if (args.requestId) {
            const prior = await ctx.runQuery(internal.messages.savedReply, {
                conversationId: args.conversationId, userId, requestId: args.requestId,
            });
            if (prior) return prior;
        }

        // 4. Speed limit first, including crisis messages, so they count toward the cap.
        // A crisis send that is already over the limit still returns the help text,
        // and does not save another row.
        const concern = detectSafetyConcern(content);
        let withinLimit = true;
        try {
            await ctx.runMutation(internal.rateLimit.consume, { userId, action: "chat" });
        } catch (error) {
            if (!(error instanceof ConvexError) || !concern.flagged) {
                throw error;
            }
            withinLimit = false;
        }

        const crisisPlan = planCrisisSend(concern.flagged, withinLimit);
        if (crisisPlan === "show-only") {
            return { text: SAFETY_REPLY, safety: true, saved: false };
        }
        if (crisisPlan === "save") {
            // We do not send this text for embeddings, and we do not save the person's words.
            // Only the category flags are kept.
            await ctx.runMutation(internal.conversations.recordSafety, {
                conversationId: args.conversationId,
                userId,
                categories: concern.categories,
            });
            return await ctx.runMutation(internal.messages.saveExchange, {
                conversationId: args.conversationId, userId, requestId: args.requestId,
                message: SAFETY_USER_NOTE, reply: SAFETY_REPLY, safety: true,
            });
        }

        // 5. Fetch user's companion identity and memory preferences (server-derived).
        const promptContext = await ctx.runQuery(internal.users.getPromptContext, { userId });
        const memoryActive = Boolean(promptContext?.memoryConsent && !promptContext?.memoryPaused);

        // Find this person's own active, companion-scoped memories only when memory is opted-in and not paused.
        let contextText = "";
        if (memoryActive) {
            try {
                let vectorBoostIds: any[] = [];
                const openAiKey = process.env.OPENAI_API_KEY;
                if (openAiKey) {
                    const embeddingResponse = await fetch("https://api.openai.com/v1/embeddings", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${openAiKey}`,
                        },
                        body: JSON.stringify({
                            input: content,
                            model: "text-embedding-3-small",
                        }),
                    });

                    if (embeddingResponse.ok) {
                        const embeddingJson: any = await embeddingResponse.json();
                        const embedding: number[] | undefined = embeddingJson?.data?.[0]?.embedding;
                        if (embedding) {
                            const results = await ctx.vectorSearch("memories", "by_embedding", {
                                vector: embedding,
                                limit: 6,
                                filter: (q) => q.eq("userId", userId),
                            });
                            vectorBoostIds = results.map((r) => r._id);
                        }
                    }
                }

                const retrieved = await ctx.runQuery(internal.memories.getActiveForPrompt, {
                    userId,
                    ...(promptContext?.companionId ? { companionId: promptContext.companionId } : {}),
                    queryText: content,
                    timeZone: promptContext?.timeZone ?? "UTC",
                    ...(vectorBoostIds.length > 0 ? { vectorBoostIds } : {}),
                    maxItems: 6,
                });
                contextText = formatMemoriesForPrompt(retrieved.memories, retrieved.todayLocalDate);
            } catch {
                // Memory is a bonus. If it fails, the chat still works without it.
                contextText = "";
            }
        }

        // 6. Ask Claude using the user's saved companion identity and personality preset.
        const systemPrompt = buildSystemPrompt({
            companionName: promptContext?.companionName,
            personaPreset: promptContext?.personaPreset,
            userName: promptContext?.userName,
            memoryNotes: contextText,
        });

        const anthropicKey = process.env.ANTHROPIC_API_KEY;
        if (!anthropicKey) {
            throw new ConvexError("Chat is not available right now. Please try again later.");
        }

        const claudeResponse = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": anthropicKey,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: process.env.ANTHROPIC_MODEL || DEFAULT_CLAUDE_MODEL,
                max_tokens: 1024,
                // Claude takes the instructions as "system", and only user/assistant turns as messages.
                system: systemPrompt,
                messages: prepareModelMessages(history, content),
            }),
        });

        if (!claudeResponse.ok) {
            // Do not pass the provider's error text to the phone.
            throw new ConvexError("Soul Kindred couldn't answer just now. Please try again.");
        }

        const claudeJson: any = await claudeResponse.json();
        const replyText: string | undefined = claudeJson?.content?.[0]?.text;
        if (!replyText) {
            throw new ConvexError("Soul Kindred couldn't answer just now. Please try again.");
        }

        // 7. Commit both turns together.
        const saved = await ctx.runMutation(internal.messages.saveExchange, {
            conversationId: args.conversationId, userId, requestId: args.requestId,
            message: content, reply: replyText,
        });

        // 8. Extract high-confidence candidate facts only when memory is opted-in and active.
        if (memoryActive) {
            try {
                const candidates = extractCandidateMemories(
                    content,
                    Date.now(),
                    promptContext?.timeZone ?? "UTC"
                );
                if (candidates.length > 0) {
                    await ctx.runMutation(internal.memories.ingestCandidates, {
                        userId,
                        ...(promptContext?.companionId ? { companionId: promptContext.companionId } : {}),
                        candidates,
                    });
                }
            } catch {
                // Memory extraction never fails an already-committed chat exchange.
            }
        }

        return saved;
    },
});
