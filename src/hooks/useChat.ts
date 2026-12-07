import { devError, devLog, devWarn } from '../lib/log';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api'; // Expects npx convex dev to run
import { Id } from '../../convex/_generated/dataModel';
import { detectSafetyConcern, SAFETY_REPLY } from '../../convex/lib/safety';
import { isLocalSafetyNoteHidden, serverReplyAlreadyVisible } from '../lib/localSafetyNotes';

// Adapter to match existing ChatScreen 'Message' type
export type Message = {
    _id: string;
    text: string;
    createdAt: Date;
    safety?: boolean;
    user: {
        _id: number;
        name: string;
        avatar?: string;
    };
};

export function useChat() {
    const [conversationId, setConversationId] = useState<Id<"conversations"> | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    // Shown when we must offer help even if a chat session is not open yet.
    // baselineSafetyIds is the saved help replies already on screen when this
    // note was created. null means that list had not loaded yet.
    const [localMessages, setLocalMessages] = useState<(Message & {
        baselineSafetyIds: string[] | null;
        attemptedAt: number;
    })[]>([]);

    // Convex Hooks
    // 1. Get or Create Conversation (Simple approach: just create one for now, or find latest)
    // Ideally we'd query "latest conversation" here.
    // For this migration, we'll rely on a manual effect to generic validation.
    // Instead of querying "latest", let's create a NEW conversation on mount for "Session-based" chat.
    // In a real app, you'd list previous conversations.
    // Let's use a temporary conversation ID state.

    const sendMessageAction = useAction(api.chat.sendMessage);

    // 2. Subscribe to Messages
    const rawMessages = useQuery(api.messages.list, conversationId ? { conversationId } : "skip");

    // 3. Create Session on Mount (Mock logic for "Zen Session")
    const storeUser = useMutation(api.users.storeUser);
    const createConv = useMutation(api.conversations.create); // We need to add this to schema/mutations if missing

    useEffect(() => {
        async function setupSession() {
            try {
                // Ensure user exists
                await storeUser();
                // Create new conversation
                // Note: We need to define create in convex/conversations.ts or similar. 
                // Since I haven't written conversations.ts, I'll assume we add it or I'll patch it next.
                // Critical: I'll use a hardcoded Action wrapper or just add the file.
                // For now, let's assume the user will run the 'fix' or I'll add the file.
            } catch (e) {
                devError("Session setup failed");
            }
        }
        setupSession();
    }, []);

    // Transform Convex Messages to UI Messages
    const serverMessages: Message[] = (rawMessages || []).map((msg: any) => ({
        _id: msg._id,
        text: msg.content,
        createdAt: new Date(msg.timestamp),
        safety: msg.metadata?.safety === true,
        user: {
            _id: msg.role === 'user' ? 1 : 2,
            name: msg.role === 'user' ? 'User' : 'Soul Kindred',
        }
    }));
    const serverLoaded = Boolean(conversationId) && rawMessages !== undefined;
    const serverSafety = serverMessages
        .filter((msg) => msg.safety)
        .map((msg) => ({ id: msg._id, createdAt: msg.createdAt.getTime() }));
    const serverSafetyRef = useRef(serverSafety);
    const serverLoadedRef = useRef(serverLoaded);
    serverSafetyRef.current = serverSafety;
    serverLoadedRef.current = serverLoaded;
    const visibleLocal = localMessages.filter((msg) => !isLocalSafetyNoteHidden({
        conversationOpen: Boolean(conversationId),
        serverLoaded,
        note: msg,
        serverSafety,
    }));
    const messages: Message[] = [...visibleLocal, ...serverMessages].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );

    const showSafetyReply = useCallback((attemptedAt: number, idsAtStart: string[] | null) => {
        const current = serverSafetyRef.current;
        if (serverReplyAlreadyVisible(idsAtStart, current, attemptedAt)) return;
        setLocalMessages((prev) => [
            {
                _id: `local-safety-${Date.now()}-${Math.random().toString(16).slice(2)}`,
                text: SAFETY_REPLY,
                createdAt: new Date(),
                safety: true,
                baselineSafetyIds: idsAtStart,
                attemptedAt,
                user: { _id: 2, name: 'Soul Kindred' },
            },
            ...prev,
        ]);
    }, []);

    const sendMessage = useCallback(async (text: string) => {
        const concern = detectSafetyConcern(text);
        if (concern.flagged) {
            // No session yet: still show help. Do not keep their words on screen.
            // Don't show the normal "Thinking..." state for this.
            if (!conversationId) {
                showSafetyReply(Date.now(), null);
                return;
            }
            const attemptedAt = Date.now();
            const idsAtStart = serverLoadedRef.current
                ? serverSafetyRef.current.map((msg) => msg.id)
                : null;
            try {
                const result = await sendMessageAction({
                    conversationId,
                    content: text,
                    voiceId: "21m00Tcm4TlvDq8ikWAM"
                });
                // Over the speed limit: nothing new was saved, so show help on this phone.
                if (result?.safety === true && result.saved === false) {
                    showSafetyReply(attemptedAt, idsAtStart);
                }
            } catch (error) {
                devError("Safety reply failed to save");
                showSafetyReply(attemptedAt, idsAtStart);
            }
            return;
        }

        if (!conversationId) {
            devWarn("No active conversation ID");
            return;
        }

        setIsLoading(true);
        try {
            // Optimistic update handled by Convex cache mostly, but usually we wait.
            await sendMessageAction({
                conversationId,
                content: text,
                voiceId: "21m00Tcm4TlvDq8ikWAM" // Default
            });
        } catch (error) {
            devError("Failed to send message");
            alert("Failed to send message. See logs.");
        } finally {
            setIsLoading(false);
        }
    }, [conversationId, sendMessageAction, showSafetyReply]);

    const addSystemMessage = (text: string) => {
        // Logic to inject local-only system message if needed, 
        // but typically we'd just write to backend.
        devLog("System message logic pending migration");
    };

    return {
        messages,
        isLoading,
        sendMessage,
        addSystemMessage,
        setConversationId // Expose if we want to switch sessions
    };
}

