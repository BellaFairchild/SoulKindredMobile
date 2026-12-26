import React, { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber/native";
import * as THREE from "three";
import {
    applyCabinFlameFlicker,
    createCabinEmberSystem,
    createCabinHearthGlow,
} from "./cabinFireplaceMotion";

export function CabinFireplaceFx({
    scene,
    animate,
}: {
    scene: THREE.Object3D;
    animate: boolean;
}) {
    const embers = useMemo(() => createCabinEmberSystem(), []);
    const glow = useMemo(() => createCabinHearthGlow(), []);

    useEffect(() => {
        applyCabinFlameFlicker(scene, 0, false);
        glow.update(0, false);
        return () => {
            applyCabinFlameFlicker(scene, 0, false);
            embers.dispose();
            glow.dispose();
        };
    }, [embers, glow, scene]);

    useFrame(({ clock }, delta) => {
        applyCabinFlameFlicker(scene, clock.elapsedTime, animate);
        embers.update(clock.elapsedTime, delta, animate);
        glow.update(clock.elapsedTime, animate);
    });

    return (
        <>
            <primitive object={embers.mesh} />
            <primitive object={glow.mesh} />
        </>
    );
}
