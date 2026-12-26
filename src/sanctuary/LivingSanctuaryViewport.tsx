import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";
import {
    LivingSanctuaryCanvas,
    type LivingSanctuaryCanvasProps,
} from "./LivingSanctuaryCanvas";
import { LivingSanctuary3DCanvas } from "./LivingSanctuary3DCanvas";
import { COMPANION_CABIN_MANIFEST } from "./sceneManifest";
import { decideSanctuaryRenderer, manifestHasBundledGlb } from "./sanctuaryRenderer";
import { FOCUS_HEARTH_STILL_MODULES } from "./focusHearthStillModules";
import { WORRY_FIRE_STILL_MODULES } from "./worryFireStillModules";

export type LivingSanctuaryViewportProps = LivingSanctuaryCanvasProps & {
    equippedPropIds?: readonly string[];
    quietTogether?: boolean;
    signedInUserId?: string | null;
    hubUserId?: string | null;
    ownedKeepsakes?: readonly { id: string; earned?: boolean; equipped?: boolean }[] | null;
};

export function LivingSanctuaryViewport({
    manifest = COMPANION_CABIN_MANIFEST,
    forceReducedMotion = false,
    lowPowerMode = false,
    equippedPropIds,
    quietTogether = false,
    signedInUserId,
    hubUserId,
    ownedKeepsakes,
    ...rest
}: LivingSanctuaryViewportProps) {
    const [systemReducedMotion, setSystemReducedMotion] = useState(false);
    const [webglFailed, setWebglFailed] = useState(false);

    useEffect(() => {
        setWebglFailed(false);
    }, [manifest.sceneId]);

    useEffect(() => {
        let mounted = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then((enabled) => {
                if (mounted) setSystemReducedMotion(Boolean(enabled));
            })
            .catch(() => undefined);
        const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
            setSystemReducedMotion(Boolean(enabled));
        });
        return () => {
            mounted = false;
            sub.remove();
        };
    }, []);

    const decision = decideSanctuaryRenderer({
        rendererType: manifest.rendererType,
        platform: Platform.OS,
        reducedMotion: forceReducedMotion || systemReducedMotion,
        lowPowerMode,
        webglFailed,
        hasGlb: manifestHasBundledGlb(manifest),
        quietTogether,
    });

    // Keep Focus Hearth and Worry Fire stills in the Metro graph for 2D fallbacks.
    void FOCUS_HEARTH_STILL_MODULES;
    void WORRY_FIRE_STILL_MODULES;

    if (!decision.useSpatial3D) {
        return (
            <LivingSanctuaryCanvas
                {...rest}
                manifest={manifest}
                forceReducedMotion={forceReducedMotion}
                lowPowerMode={lowPowerMode}
            />
        );
    }

    return (
        <LivingSanctuary3DCanvas
            {...rest}
            manifest={manifest}
            forceReducedMotion={forceReducedMotion}
            lowPowerMode={lowPowerMode}
            equippedPropIds={equippedPropIds}
            quietTogether={quietTogether}
            signedInUserId={signedInUserId}
            hubUserId={hubUserId}
            ownedKeepsakes={ownedKeepsakes}
            onFatalFallback={() => setWebglFailed(true)}
        />
    );
}
