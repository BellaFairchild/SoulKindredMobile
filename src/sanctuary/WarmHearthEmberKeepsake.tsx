import React, { Component, Suspense, useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei/native";
import * as THREE from "three";
import { WARM_HEARTH_EMBER_PLACEMENT } from "./warmHearthEmberCabin";
import {
    calibrateWarmHearthEmberMaterialsForUnlitCabin,
    disposeWarmHearthEmberRuntime,
} from "./warmHearthEmberMaterials";

class WarmHearthEmberErrorBoundary extends Component<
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

function cloneWarmHearthEmberForRuntime(source: THREE.Object3D): THREE.Object3D {
    const cloned = source.clone(true);
    cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry) mesh.geometry = mesh.geometry.clone();
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((material) => material.clone());
        } else if (mesh.material) {
            mesh.material = mesh.material.clone();
        }
    });
    calibrateWarmHearthEmberMaterialsForUnlitCabin(cloned);
    return cloned;
}

function WarmHearthEmberModel({ moduleId }: { moduleId: number }) {
    const gltf = useGLTF(moduleId as unknown as string, false, false);
    const runtimeScene = useMemo(
        () => cloneWarmHearthEmberForRuntime(gltf.scene),
        [gltf.scene]
    );

    useEffect(() => {
        return () => {
            disposeWarmHearthEmberRuntime(runtimeScene);
        };
    }, [runtimeScene]);

    return (
        <group
            name="warm-hearth-ember-keepsake"
            position={[
                WARM_HEARTH_EMBER_PLACEMENT.position[0],
                WARM_HEARTH_EMBER_PLACEMENT.position[1],
                WARM_HEARTH_EMBER_PLACEMENT.position[2],
            ]}
            rotation={[0, WARM_HEARTH_EMBER_PLACEMENT.rotationY, 0]}
            scale={WARM_HEARTH_EMBER_PLACEMENT.scale}
        >
            <primitive object={runtimeScene} />
        </group>
    );
}

export function WarmHearthEmberKeepsake({
    moduleId,
    visible,
}: {
    moduleId: number | null;
    visible: boolean;
}) {
    if (!visible || moduleId == null) return null;
    return (
        <WarmHearthEmberErrorBoundary>
            <Suspense fallback={null}>
                <WarmHearthEmberModel moduleId={moduleId} />
            </Suspense>
        </WarmHearthEmberErrorBoundary>
    );
}
