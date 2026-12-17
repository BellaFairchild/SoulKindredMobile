import { useConvexAuth } from 'convex/react';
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

    const { isAuthenticated } = useConvexAuth();
    const [sessionError, setSessionError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const sendMessageAction = useAction(api.chat.sendMessage);
    const rawMessages = useQuery(api.messages.list, isAuthenticated && conversationId ? { conversationId } : "skip");
    const openConversation = useMutation(api.conversations.getOrCreate);

    useEffect(() => {
        if (!isAuthenticated) { setConversationId(null); setLocalMessages([]); return; }
        let active = true;
        setSessionError(false);
        void openConversation().then((id) => { if (active) setConversationId(id); })
            .catch(() => { if (active) setSessionError(true); });
        return () => { active = false; };
    }, [isAuthenticated, openConversation, attempt]);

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

    const sending = useRef(false);
    const sendMessage = useCallback(async (text: string, requestId: string): Promise<boolean> => {
        if (sending.current) return false;
        const concern = detectSafetyConcern(text);
        const attemptedAt = Date.now();
        const idsAtStart = serverLoadedRef.current
            ? serverSafetyRef.current.map((msg) => msg.id) : null;
        if (!conversationId) {
            if (concern.flagged) showSafetyReply(attemptedAt, idsAtStart);
            return concern.flagged;
        }
        sending.current = true;
        setIsLoading(!concern.flagged);
        try {
            const result = await sendMessageAction({ conversationId, content: text, requestId });
            if (result?.safety && !result.saved) showSafetyReply(attemptedAt, idsAtStart);
            return true;
        } catch {
            if (concern.flagged) { showSafetyReply(attemptedAt, idsAtStart); return true; }
            return false;
        } finally {
            sending.current = false;
            setIsLoading(false);
        }
    }, [conversationId, sendMessageAction, showSafetyReply]);

    return { messages, isLoading, sendMessage, sessionError, ready: serverLoaded,
        retrySession: () => setAttempt((n) => n + 1) };
}
