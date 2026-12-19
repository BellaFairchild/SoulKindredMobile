import React from "react";
import {
    LivingSanctuaryCanvas,
    type LivingSanctuaryCanvasProps,
} from "./LivingSanctuaryCanvas";

export type LivingSanctuary3DCanvasProps = LivingSanctuaryCanvasProps & {
    equippedPropIds?: readonly string[];
    quietTogether?: boolean;
    onFatalFallback?: () => void;
};

/** Web export stays on the existing 2D Living Sanctuary so `expo export --platform all` never boots WebGL. */
export function LivingSanctuary3DCanvas({
    equippedPropIds: _equippedPropIds,
    quietTogether: _quietTogether,
    onFatalFallback: _onFatalFallback,
    ...props
}: LivingSanctuary3DCanvasProps) {
    return <LivingSanctuaryCanvas {...props} />;
}
