import React from "react";
import {
    LivingSanctuaryCanvas,
    type LivingSanctuaryCanvasProps,
} from "./LivingSanctuaryCanvas";

export type LivingSanctuary3DCanvasProps = LivingSanctuaryCanvasProps & {
    equippedPropIds?: readonly string[];
    quietTogether?: boolean;
    onFatalFallback?: () => void;
    signedInUserId?: string | null;
    hubUserId?: string | null;
    ownedKeepsakes?: readonly { id: string; earned?: boolean; equipped?: boolean }[] | null;
};

/** Web export stays on the existing 2D Living Sanctuary so `expo export --platform all` never boots WebGL. */
export function LivingSanctuary3DCanvas({
    equippedPropIds: _equippedPropIds,
    quietTogether: _quietTogether,
    onFatalFallback: _onFatalFallback,
    signedInUserId: _signedInUserId,
    hubUserId: _hubUserId,
    ownedKeepsakes: _ownedKeepsakes,
    ...props
}: LivingSanctuary3DCanvasProps) {
    return <LivingSanctuaryCanvas {...props} />;
}
