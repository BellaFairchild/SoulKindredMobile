import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
    AccessibilityInfo,
    AppState,
    StyleSheet,
    View,
    type AppStateStatus,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Canvas, useFrame, useThree } from "@react-three/fiber/native";
import { useGLTF } from "@react-three/drei/native";
import * as THREE from "three";
import {
    LivingSanctuaryCanvas,
    type LivingSanctuaryCanvasProps,
} from "./LivingSanctuaryCanvas";
import { resolveSanctuaryGlbModule } from "./glbAssets";
import {
    COMPANION_CABIN_MANIFEST,
    resolveTimeOfDay,
    type CameraRig,
    type SceneManifest,
    type TimeOfDayLighting,
    type Vec3,
} from "./sceneManifest";
import { resolveSanctuaryCameraRig } from "./focusHearthAssets";
import {
    clampCameraSwayDegrees,
    resolveBoutiqueMarkerRadius,
    resolveSanctuaryFrameRate,
} from "./sanctuaryRenderer";
import { convertSanctuaryMaterialsToUnlit } from "./sanctuaryMaterials";
import { CabinFireplaceFx } from "./CabinFireplaceFx";
import { sceneHasVisibleLivingFire } from "./cabinFireplaceMotion";
import { WorryFireCampfireFx } from "./WorryFireCampfireFx";
import { GizmoCabinPet } from "./GizmoCabinPet";
import {
    GIZMO_DEFAULT_VISIBLE,
    resolveGizmoCabinPreview,
} from "./gizmoCabinPreview";
import { resolvePrivateGizmoGlbModule } from "./privateGizmoModule";
import { WarmHearthEmberKeepsake } from "./WarmHearthEmberKeepsake";
import { resolvePrivateWarmHearthEmberGlbModule } from "./privateWarmHearthEmberModule";
import {
    resolveWarmHearthEmberCabinDisplay,
    shouldRenderWarmHearthEmberInCabin,
    type WarmHearthEmberAccountSnapshot,
    type WarmHearthEmberKeepsakeRecord,
} from "./warmHearthEmberCabin";
import { AriaCabinCompanion } from "./AriaCabinCompanion";
import {
    ARIA_DEFAULT_VISIBLE,
    resolveAriaCabinPreview,
} from "./ariaCabinRig";
import { resolvePrivateAriaCabinGlbModule } from "./privateAriaCabinModule";

export type LivingSanctuary3DCanvasProps = LivingSanctuaryCanvasProps & {
    equippedPropIds?: readonly string[];
    quietTogether?: boolean;
    onFatalFallback?: () => void;
    signedInUserId?: string | null;
    hubUserId?: string | null;
    ownedKeepsakes?: readonly WarmHearthEmberKeepsakeRecord[] | null;
};

const TIME_OF_DAY_LIGHT: Record<TimeOfDayLighting, { color: string; intensity: number }> = {
    dawn: { color: "#FBBF92", intensity: 0.55 },
    day: { color: "#FFF6E0", intensity: 0.72 },
    dusk: { color: "#C4B5FD", intensity: 0.48 },
    night: { color: "#93C5FD", intensity: 0.32 },
};

class Sanctuary3DErrorBoundary extends Component<
    { fallback: React.ReactNode; onError: () => void; children: React.ReactNode },
    { hasError: boolean }
> {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch() {
        this.props.onError();
    }

    render() {
        if (this.state.hasError) return this.props.fallback;
        return this.props.children;
    }
}

function disposeObject(root: THREE.Object3D) {
    root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material;
        if (!material) return;
        const materials = Array.isArray(material) ? material : [material];
        for (const entry of materials) {
            const mapped = entry as THREE.MeshBasicMaterial;
            mapped.map?.dispose();
            mapped.dispose();
        }
    });
}

function cloneSceneForRuntime(source: THREE.Object3D): THREE.Object3D {
    const cloned = source.clone(true);
    cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;
        if (mesh.geometry) mesh.geometry = mesh.geometry.clone();
        if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((material) => material.clone());
        } else if (mesh.material) {
            mesh.material = mesh.material.clone();
        }
    });
    convertSanctuaryMaterialsToUnlit(cloned);
    return cloned;
}

function FrameRateCap({ fps, paused }: { fps: number; paused: boolean }) {
    const advance = useThree((state) => state.advance);
    const setFrameloop = useThree((state) => state.setFrameloop);

    useEffect(() => {
        if (paused) {
            setFrameloop("never");
            return;
        }
        if (fps >= 60) {
            setFrameloop("always");
            return;
        }

        setFrameloop("never");
        let raf = 0;
        let last = 0;
        const interval = 1000 / fps;
        const loop = (time: number) => {
            raf = requestAnimationFrame(loop);
            if (time - last >= interval) {
                last = time;
                advance(time);
            }
        };
        raf = requestAnimationFrame(loop);
        return () => {
            cancelAnimationFrame(raf);
            setFrameloop("always");
        };
    }, [advance, fps, paused, setFrameloop]);

    return null;
}

function ManifestCamera({
    rig,
    reducedMotion,
}: {
    rig: CameraRig;
    reducedMotion: boolean;
}) {
    const camera = useThree((state) => state.camera);
    const sway = reducedMotion ? 0 : clampCameraSwayDegrees(rig.swayDegreesMax);
    const baseQuat = useMemo(() => {
        if (rig.quaternion) {
            return new THREE.Quaternion(
                rig.quaternion[0],
                rig.quaternion[1],
                rig.quaternion[2],
                rig.quaternion[3]
            );
        }
        return null;
    }, [rig.quaternion]);

    useFrame(({ clock }) => {
        camera.position.set(rig.position[0], rig.position[1], rig.position[2]);
        if (baseQuat) {
            camera.quaternion.copy(baseQuat);
        } else if (rig.target) {
            camera.lookAt(rig.target[0], rig.target[1], rig.target[2]);
        } else if (rig.rotation) {
            camera.rotation.set(rig.rotation[0], rig.rotation[1], rig.rotation[2]);
        }

        if (camera instanceof THREE.PerspectiveCamera) {
            camera.fov = rig.fov;
            if (rig.aspect) camera.aspect = rig.aspect;
            camera.near = rig.near ?? 0.05;
            camera.far = rig.far ?? 60;
            camera.updateProjectionMatrix();
        }

        if (sway > 0) {
            const yaw = THREE.MathUtils.degToRad(
                Math.sin(clock.elapsedTime * 0.22) * Math.min(sway, 1.4)
            );
            const pitch = THREE.MathUtils.degToRad(
                Math.sin(clock.elapsedTime * 0.17) * Math.min(sway * 0.55, 0.8)
            );
            camera.rotateY(yaw);
            camera.rotateX(pitch);
        }
    });

    return null;
}

function SanctuaryModel({
    moduleId,
    reducedMotion,
    sceneId,
}: {
    moduleId: number;
    reducedMotion: boolean;
    sceneId: string;
}) {
    const gltf = useGLTF(moduleId as unknown as string, false, false);
    const runtimeScene = useMemo(() => cloneSceneForRuntime(gltf.scene), [gltf.scene]);
    const livingFire = sceneHasVisibleLivingFire(sceneId);

    useEffect(() => {
        return () => {
            disposeObject(runtimeScene);
        };
    }, [runtimeScene]);

    return (
        <>
            <primitive object={runtimeScene} />
            {livingFire && sceneId === "companion_cabin" ? (
                <CabinFireplaceFx scene={runtimeScene} animate={!reducedMotion} />
            ) : null}
            {livingFire && sceneId === "worry_fire" ? (
                <WorryFireCampfireFx scene={runtimeScene} animate={!reducedMotion} />
            ) : null}
        </>
    );
}

function CompanionAnchor({ position }: { position: Vec3 }) {
    return <group name="companion-anchor" position={[position[0], position[1], position[2]]} />;
}

function BoutiquePropAnchors({
    anchors,
    equippedPropIds,
    markerRadius,
}: {
    anchors: Record<string, Vec3>;
    equippedPropIds: readonly string[];
    markerRadius: number;
}) {
    return (
        <group name="boutique-prop-anchors">
            {Object.entries(anchors).map(([id, position]) => {
                const equipped = equippedPropIds.includes(id);
                return (
                    <group key={id} name={`prop-${id}`} position={[position[0], position[1], position[2]]}>
                        {equipped ? (
                            <mesh>
                                <sphereGeometry args={[markerRadius, 10, 10]} />
                                <meshBasicMaterial color="#FDE68A" />
                            </mesh>
                        ) : null}
                    </group>
                );
            })}
        </group>
    );
}

function RitualHotspotAnchors({ anchors }: { anchors: Record<string, Vec3> }) {
    return (
        <group name="ritual-hotspot-anchors">
            {Object.entries(anchors).map(([id, position]) => (
                <group key={id} name={`hotspot-${id}`} position={[position[0], position[1], position[2]]} />
            ))}
        </group>
    );
}

function SceneLights({ lighting }: { lighting: TimeOfDayLighting }) {
    const preset = TIME_OF_DAY_LIGHT[lighting];
    return (
        <>
            <ambientLight color={preset.color} intensity={preset.intensity} />
            <hemisphereLight args={[preset.color, "#1F2937", 0.28]} />
        </>
    );
}

function ContextLossGuard({ onLost }: { onLost: () => void }) {
    const gl = useThree((state) => state.gl);

    useEffect(() => {
        const canvas = gl.domElement as unknown as {
            addEventListener?: (type: string, listener: (event: Event) => void) => void;
            removeEventListener?: (type: string, listener: (event: Event) => void) => void;
        };
        const handleLost = (event: Event) => {
            event.preventDefault?.();
            onLost();
        };
        canvas.addEventListener?.("webglcontextlost", handleLost);
        return () => {
            canvas.removeEventListener?.("webglcontextlost", handleLost);
        };
    }, [gl, onLost]);

    return null;
}

function SanctuaryScene({
    manifest,
    cameraRig,
    moduleId,
    lighting,
    reducedMotion,
    equippedPropIds,
    paused,
    fps,
    onLost,
    gizmoModuleId,
    gizmoVisible,
    warmHearthEmberModuleId,
    warmHearthEmberVisible,
    ariaModuleId,
    ariaVisible,
    ariaAnimate,
}: {
    manifest: SceneManifest;
    cameraRig: CameraRig;
    moduleId: number;
    lighting: TimeOfDayLighting;
    reducedMotion: boolean;
    equippedPropIds: readonly string[];
    paused: boolean;
    fps: number;
    onLost: () => void;
    gizmoModuleId: number | null;
    gizmoVisible: boolean;
    warmHearthEmberModuleId: number | null;
    warmHearthEmberVisible: boolean;
    ariaModuleId: number | null;
    ariaVisible: boolean;
    ariaAnimate: boolean;
}) {
    const rig = cameraRig;
    const anchors = manifest.worldAnchors!;

    return (
        <>
            <FrameRateCap fps={fps} paused={paused} />
            <ContextLossGuard onLost={onLost} />
            <ManifestCamera key={manifest.sceneId} rig={rig} reducedMotion={reducedMotion} />
            <SceneLights lighting={lighting} />
            <SanctuaryModel
                key={moduleId}
                moduleId={moduleId}
                reducedMotion={reducedMotion}
                sceneId={manifest.sceneId}
            />
            <CompanionAnchor position={anchors.companion} />
            <AriaCabinCompanion
                moduleId={ariaModuleId}
                visible={ariaVisible}
                animate={ariaAnimate}
            />
            <GizmoCabinPet moduleId={gizmoModuleId} visible={gizmoVisible} />
            <WarmHearthEmberKeepsake
                moduleId={warmHearthEmberModuleId}
                visible={warmHearthEmberVisible}
            />
            <BoutiquePropAnchors
                anchors={anchors.boutiqueProps}
                equippedPropIds={equippedPropIds}
                markerRadius={resolveBoutiqueMarkerRadius(rig.position, anchors.companion)}
            />
            <RitualHotspotAnchors anchors={anchors.ritualHotspots} />
        </>
    );
}

export function LivingSanctuary3DCanvas({
    companionName,
    appearancePresetId,
    personaPreset,
    manifest = COMPANION_CABIN_MANIFEST,
    forceReducedMotion = false,
    lowPowerMode = false,
    externalStateCue = null,
    equippedPropIds = [],
    quietTogether = false,
    onFatalFallback,
    signedInUserId = null,
    hubUserId = null,
    ownedKeepsakes = null,
}: LivingSanctuary3DCanvasProps) {
    const isFocused = useIsFocused();
    const [systemReducedMotion, setSystemReducedMotion] = useState(false);
    const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);
    const [webglFailed, setWebglFailed] = useState(false);
    const fallbackOnce = useRef(false);

    const reducedMotion = forceReducedMotion || systemReducedMotion;
    const calmMotion = reducedMotion || lowPowerMode;
    const moduleId = resolveSanctuaryGlbModule(manifest.glbAssetRef);
    const lighting = resolveTimeOfDay(new Date().getHours());
    const paused = !isFocused || appState !== "active";
    const fps = resolveSanctuaryFrameRate({ quietTogether, batterySaver: lowPowerMode });
    const cameraRig = resolveSanctuaryCameraRig(manifest, quietTogether);
    const gizmoModuleId = resolvePrivateGizmoGlbModule();
    const [gizmoVisible, setGizmoVisible] = useState(GIZMO_DEFAULT_VISIBLE);
    const gizmoPreview = resolveGizmoCabinPreview({
        sceneId: manifest.sceneId,
        assetAvailable: gizmoModuleId != null,
        visible: gizmoVisible,
    });
    const ariaModuleId = resolvePrivateAriaCabinGlbModule();
    const [ariaVisible, setAriaVisible] = useState(ARIA_DEFAULT_VISIBLE);
    const ariaPreview = resolveAriaCabinPreview({
        sceneId: manifest.sceneId,
        assetAvailable: ariaModuleId != null,
        visible: ariaVisible,
    });
    const warmHearthEmberModuleId = resolvePrivateWarmHearthEmberGlbModule();
    const warmHearthEmberAccount: WarmHearthEmberAccountSnapshot = {
        signedInUserId,
        hubUserId,
        keepsakes: ownedKeepsakes,
    };
    const warmHearthEmberDisplay = resolveWarmHearthEmberCabinDisplay({
        sceneId: manifest.sceneId,
        assetAvailable: warmHearthEmberModuleId != null,
        account: warmHearthEmberAccount,
    });

    const fallback = (
        <LivingSanctuaryCanvas
            companionName={companionName}
            appearancePresetId={appearancePresetId}
            personaPreset={personaPreset}
            manifest={manifest}
            forceReducedMotion={forceReducedMotion}
            lowPowerMode={lowPowerMode}
            externalStateCue={externalStateCue}
        />
    );

    const triggerFallback = () => {
        if (fallbackOnce.current) return;
        fallbackOnce.current = true;
        setWebglFailed(true);
        onFatalFallback?.();
    };

    useEffect(() => {
        fallbackOnce.current = false;
        setWebglFailed(false);
        setGizmoVisible(GIZMO_DEFAULT_VISIBLE);
        setAriaVisible(ARIA_DEFAULT_VISIBLE);
    }, [manifest.sceneId]);

    useEffect(() => {
        let mounted = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then((enabled) => {
                if (mounted) setSystemReducedMotion(Boolean(enabled));
            })
            .catch(() => undefined);
        const motionSub = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
            setSystemReducedMotion(Boolean(enabled));
        });
        const appSub = AppState.addEventListener("change", setAppState);
        return () => {
            mounted = false;
            motionSub.remove();
            appSub.remove();
        };
    }, []);

    if (
        reducedMotion ||
        webglFailed ||
        !moduleId ||
        !cameraRig ||
        !manifest.worldAnchors ||
        manifest.rendererType !== "spatial-3d"
    ) {
        return fallback;
    }

    return (
        <View style={styles.shell}>
            <Sanctuary3DErrorBoundary
                key={manifest.sceneId}
                fallback={fallback}
                onError={triggerFallback}
            >
                <Suspense fallback={fallback}>
                    <View style={styles.stage}>
                        <Canvas
                            key={manifest.sceneId}
                            style={styles.canvas}
                            frameloop={paused ? "never" : "always"}
                            gl={{ antialias: false, powerPreference: "low-power" }}
                            camera={{
                                position: [
                                    cameraRig.position[0],
                                    cameraRig.position[1],
                                    cameraRig.position[2],
                                ],
                                fov: cameraRig.fov,
                                near: cameraRig.near ?? 0.05,
                                far: cameraRig.far ?? 60,
                            }}
                            onCreated={({ gl, camera }) => {
                                // Expo GL fixes the drawing buffer at the native screen density.
                                // Fiber/native owns DPR and viewport sizing; overriding DPR here
                                // shrinks the rendered scene into the lower-left corner on high-DPI phones.
                                // Keep the existing frame-rate cap and static fallback for performance.
                                gl.shadowMap.enabled = false;
                                if (cameraRig.quaternion) {
                                    camera.quaternion.set(
                                        cameraRig.quaternion[0],
                                        cameraRig.quaternion[1],
                                        cameraRig.quaternion[2],
                                        cameraRig.quaternion[3]
                                    );
                                } else if (manifest.cameraRig?.target) {
                                    camera.lookAt(
                                        manifest.cameraRig.target[0],
                                        manifest.cameraRig.target[1],
                                        manifest.cameraRig.target[2]
                                    );
                                }
                            }}
                        >
                            <SanctuaryScene
                                key={manifest.sceneId}
                                manifest={manifest}
                                cameraRig={cameraRig}
                                moduleId={moduleId}
                                lighting={lighting}
                                reducedMotion={calmMotion}
                                equippedPropIds={equippedPropIds}
                                paused={paused}
                                fps={fps}
                                onLost={triggerFallback}
                                gizmoModuleId={gizmoModuleId}
                                gizmoVisible={gizmoPreview.visible}
                                warmHearthEmberModuleId={warmHearthEmberModuleId}
                                warmHearthEmberVisible={shouldRenderWarmHearthEmberInCabin(
                                    warmHearthEmberDisplay
                                )}
                                ariaModuleId={ariaModuleId}
                                ariaVisible={ariaPreview.visible}
                                ariaAnimate={!calmMotion}
                            />
                        </Canvas>
                        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
                            <LivingSanctuaryCanvas
                                key={manifest.sceneId}
                                companionName={companionName}
                                appearancePresetId={appearancePresetId}
                                personaPreset={personaPreset}
                                manifest={manifest}
                                forceReducedMotion={forceReducedMotion}
                                lowPowerMode={lowPowerMode}
                                hideBackdrop
                                fillParent
                                externalStateCue={externalStateCue}
                                gizmoPreviewAvailable={gizmoPreview.showToggle}
                                gizmoVisible={gizmoPreview.visible}
                                onToggleGizmo={
                                    gizmoPreview.showToggle
                                        ? () => setGizmoVisible((current) => !current)
                                        : undefined
                                }
                                ariaPreviewAvailable={ariaPreview.showToggle}
                                ariaVisible={ariaPreview.visible}
                                onToggleAria={
                                    ariaPreview.showToggle
                                        ? () => setAriaVisible((current) => !current)
                                        : undefined
                                }
                            />
                        </View>
                    </View>
                </Suspense>
            </Sanctuary3DErrorBoundary>
        </View>
    );
}

const styles = StyleSheet.create({
    shell: {
        borderRadius: 16,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "rgba(148, 163, 184, 0.24)",
        backgroundColor: "#0D132B",
    },
    stage: {
        width: "100%",
        aspectRatio: 9 / 16,
        minHeight: 420,
        backgroundColor: "#0D132B",
    },
    canvas: {
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
    },
});
