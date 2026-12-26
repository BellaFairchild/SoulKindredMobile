import React, { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber/native";
import * as THREE from "three";
import {
    applyWorryFireFlameFlicker,
    createWorryFireEmberSystem,
} from "./worryFireCampfireMotion";

export function WorryFireCampfireFx({
    scene,
    animate,
}: {
    scene: THREE.Object3D;
    animate: boolean;
}) {
    const embers = useMemo(() => createWorryFireEmberSystem(), []);

    useEffect(() => {
        applyWorryFireFlameFlicker(scene, 0, false);
        return () => {
            applyWorryFireFlameFlicker(scene, 0, false);
            embers.dispose();
        };
    }, [embers, scene]);

    useFrame(({ clock }, delta) => {
        applyWorryFireFlameFlicker(scene, clock.elapsedTime, animate);
        embers.update(clock.elapsedTime, delta, animate);
    });

    return <primitive object={embers.mesh} />;
}
