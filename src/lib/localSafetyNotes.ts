// How far a saved help reply's clock can differ from the phone and still
// count as the reply for this send. Used only when the message list had not
// loaded yet, so we cannot compare ids.
export const SAFETY_SAVE_SKEW_MS = 60_000;

export type ServerSafetyMessage = {
    id: string;
    createdAt: number;
};

export type LocalSafetyNote = {
    baselineSafetyIds: string[] | null;
    attemptedAt: number;
};

/**
 * The saved copy of this send is already on screen, so a fallback note would
 * be a second copy. An older reply does not count.
 */
export function serverReplyAlreadyVisible(
    idsAtStart: string[] | null,
    serverSafety: ServerSafetyMessage[],
    attemptedAt: number,
): boolean {
    if (idsAtStart) {
        const known = new Set(idsAtStart);
        return serverSafety.some((msg) => !known.has(msg.id));
    }
    return serverSafety.some((msg) => msg.createdAt >= attemptedAt - SAFETY_SAVE_SKEW_MS);
}

/**
 * Hide the on-device note only when a help reply saved after this send is visible.
 * A list that has not loaded yet, and replies that were already there, do not hide it.
 */
export function isLocalSafetyNoteHidden(args: {
    conversationOpen: boolean;
    serverLoaded: boolean;
    note: LocalSafetyNote;
    serverSafety: ServerSafetyMessage[];
}): boolean {
    if (!args.conversationOpen || !args.serverLoaded) return false;
    if (args.note.baselineSafetyIds) {
        const known = new Set(args.note.baselineSafetyIds);
        return args.serverSafety.some((msg) => !known.has(msg.id));
    }
    return args.serverSafety.some(
        (msg) => msg.createdAt >= args.note.attemptedAt - SAFETY_SAVE_SKEW_MS,
    );
}
