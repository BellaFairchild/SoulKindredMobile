import React, { Component, Suspense, useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei/native";
import * as THREE from "three";
import { GIZMO_CABIN_PLACEMENT } from "./gizmoCabinPreview";
import {
    calibrateGizmoMaterialsForUnlitCabin,
    disposeGizmoRuntime,
} from "./gizmoMaterials";

class GizmoPetErrorBoundary extends Component<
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

function cloneGizmoForRuntime(source: THREE.Object3D): THREE.Object3D {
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
    calibrateGizmoMaterialsForUnlitCabin(cloned);
    return cloned;
}

function GizmoModel({ moduleId }: { moduleId: number }) {
    const gltf = useGLTF(moduleId as unknown as string, false, false);
    const runtimeScene = useMemo(() => cloneGizmoForRuntime(gltf.scene), [gltf.scene]);

    useEffect(() => {
        return () => {
            disposeGizmoRuntime(runtimeScene);
        };
    }, [runtimeScene]);

    return (
        <group
            name="gizmo-cabin-pet"
            position={[
                GIZMO_CABIN_PLACEMENT.position[0],
                GIZMO_CABIN_PLACEMENT.position[1],
                GIZMO_CABIN_PLACEMENT.position[2],
            ]}
            rotation={[0, GIZMO_CABIN_PLACEMENT.rotationY, 0]}
            scale={GIZMO_CABIN_PLACEMENT.scale}
        >
            <primitive object={runtimeScene} />
        </group>
    );
}

export function GizmoCabinPet({
    moduleId,
    visible,
}: {
    moduleId: number | null;
    visible: boolean;
}) {
    if (!visible || moduleId == null) return null;
    return (
        <GizmoPetErrorBoundary>
            <Suspense fallback={null}>
                <GizmoModel moduleId={moduleId} />
            </Suspense>
        </GizmoPetErrorBoundary>
    );
}
