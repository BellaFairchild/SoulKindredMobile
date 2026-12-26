import React, { Component, Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber/native";
import { useGLTF } from "@react-three/drei/native";
import {
    ARIA_CABIN_PLACEMENT,
    cloneAriaForRuntime,
    createAriaRigPlayback,
    disposeAriaPlaybackAndRuntime,
    type AriaRigPlayback,
} from "./ariaCabinRig";

class AriaCompanionErrorBoundary extends Component<
    { children: React.ReactNode },
    { hasError: boolean }
> {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) return null;
        return this.props.children;
    }
}

function AriaModel({ moduleId, animate }: { moduleId: number; animate: boolean }) {
    const gltf = useGLTF(moduleId as unknown as string, false, false);
    const runtimeScene = useMemo(() => cloneAriaForRuntime(gltf.scene), [gltf.scene]);
    const playbackRef = useRef<AriaRigPlayback | null>(null);

    useEffect(() => {
        const playback = createAriaRigPlayback({
            root: runtimeScene,
            clips: gltf.animations,
            animate,
        });
        playbackRef.current = playback;
        return () => {
            playbackRef.current = null;
            disposeAriaPlaybackAndRuntime(playback, runtimeScene);
        };
        // Recreate the mixer when the cloned rig changes. Animate is applied below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gltf.animations, runtimeScene]);

    useEffect(() => {
        const playback = playbackRef.current;
        if (!playback || playback.animate === animate) return;
        playback.setAnimate(animate);
    }, [animate]);

    useFrame((_, delta) => {
        playbackRef.current?.update(delta);
    });

    return (
        <group
            name="aria-cabin-companion"
            position={[
                ARIA_CABIN_PLACEMENT.position[0],
                ARIA_CABIN_PLACEMENT.position[1],
                ARIA_CABIN_PLACEMENT.position[2],
            ]}
            rotation={[0, ARIA_CABIN_PLACEMENT.rotationY, 0]}
            scale={ARIA_CABIN_PLACEMENT.scale}
        >
            <primitive object={runtimeScene} />
        </group>
    );
}

export function AriaCabinCompanion({
    moduleId,
    visible,
    animate,
}: {
    moduleId: number | null;
    visible: boolean;
    animate: boolean;
}) {
    if (!visible || moduleId == null) return null;
    return (
        <AriaCompanionErrorBoundary>
            <Suspense fallback={null}>
                <AriaModel moduleId={moduleId} animate={animate} />
            </Suspense>
        </AriaCompanionErrorBoundary>
    );
}
