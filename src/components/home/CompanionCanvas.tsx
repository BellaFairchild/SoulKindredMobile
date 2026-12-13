import React, { Suspense, useEffect, useRef } from "react";
import { AppState, PixelRatio, StyleSheet, View } from "react-native";
import { Asset } from "expo-asset";
import { Canvas, useFrame, useThree } from "@react-three/fiber/native";
import { useAnimations, useGLTF } from "@react-three/drei/native";
import * as THREE from "three";
import { StageErrorBoundary } from "./StageErrorBoundary";
import {
  IDLE_FADE_SECONDS,
  TARGET_FPS,
  canvasDrawScale,
  canvasFrameloop,
  advanceContextWatch,
  createContextWatch,
  createSlowWatch,
  graphicsContextIsLost,
  noteContextSample,
  observeFrame,
  pickIdleClipName,
  type ContextWatch,
  type SlowWatch,
} from "./stagePolicy";

type Props = {
  source: number;
  /** When false, the view keeps its context but stops drawing. */
  active: boolean;
  playIdle: boolean;
  sway: boolean;
  frameCount: { current: number };
  onSlow: () => void;
  onContextLost: () => void;
  onFailed: () => void;
};

/**
 * Transparent 3D layer for the companion.
 * No post-processing, no realtime shadows, and a capped pixel ratio.
 * The phone canvas ignores a dpr prop and always uses the screen ratio,
 * so the view is laid out smaller on sharp phones and scaled back up.
 */
export function CompanionCanvas({
  source,
  active,
  playIdle,
  sway,
  frameCount,
  onSlow,
  onContextLost,
  onFailed,
}: Props) {
  const drawScale = canvasDrawScale(PixelRatio.get());
  const magnify = drawScale < 1 ? 1 / drawScale : 1;

  return (
    <View style={styles.host} pointerEvents="none">
      <View style={{ width: `${drawScale * 100}%`, height: `${drawScale * 100}%` }}>
        <StageErrorBoundary onError={onFailed}>
          <Canvas
            style={{
              flex: 1,
              backgroundColor: "transparent",
              transform: [{ scale: magnify }],
            }}
            pointerEvents="none"
            shadows={false}
            flat
            frameloop={canvasFrameloop(active)}
            performance={{ min: 1, max: 1 }}
            gl={{
              antialias: false,
              alpha: true,
              powerPreference: "low-power",
              stencil: false,
              depth: true,
            }}
            camera={{ position: [0, 1.15, 2.7], fov: 32, near: 0.1, far: 20 }}
            onCreated={(state) => {
              state.gl.setClearColor(0x000000, 0);
              state.scene.background = null;
              if (state.gl.shadowMap) state.gl.shadowMap.enabled = false;
            }}
          >
            <ambientLight intensity={0.85} />
            <directionalLight position={[1.6, 3.2, 2.4]} intensity={0.55} castShadow={false} />
            <FramePacer fps={TARGET_FPS} enabled={active} />
            <GlFrameCount counter={frameCount} />
            <SlowFrameWatch onSlow={onSlow} />
            <GraphicsWatch active={active} onLost={onContextLost} />
            {sway ? <GentleSway /> : null}
            <Suspense fallback={null}>
              <CompanionAvatar source={source} playIdle={playIdle} />
            </Suspense>
          </Canvas>
        </StageErrorBoundary>
      </View>
    </View>
  );
}

function FramePacer({ fps, enabled }: { fps: number; enabled: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let last = 0;
    const budget = 1000 / fps;
    const tick = (now: number) => {
      if (!last || now - last >= budget) {
        last = now;
        invalidate();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled, fps, invalidate]);

  return null;
}

function GlFrameCount({ counter }: { counter: { current: number } }) {
  useFrame(() => {
    counter.current += 1;
  });
  return null;
}

function SlowFrameWatch({ onSlow }: { onSlow: () => void }) {
  const onSlowRef = useRef(onSlow);
  onSlowRef.current = onSlow;
  const watch = useRef<SlowWatch>(createSlowWatch());

  useFrame((_state, delta) => {
    const result = observeFrame(watch.current, delta);
    watch.current = result.watch;
    if (result.tooSlow) onSlowRef.current();
  });

  return null;
}

/**
 * Ask the real graphics context if it has died.
 * The canvas stand-in never fires webglcontextlost.
 * We ask rarely, and only while the screen is on. A phone drops this surface
 * in the background, and that must not turn the avatar off for good.
 * Asking also flushes the draw queue, so this does not run on every frame.
 */
function GraphicsWatch({ active, onLost }: { active: boolean; onLost: () => void }) {
  const gl = useThree((state) => state.gl);
  const onLostRef = useRef(onLost);
  onLostRef.current = onLost;
  const activeRef = useRef(active);
  activeRef.current = active;
  const watch = useRef<ContextWatch>(createContextWatch());
  const seenPixels = useRef(false);

  useFrame((_state, delta) => {
    const screenActive = activeRef.current && AppState.currentState === "active";
    const advanced = advanceContextWatch(watch.current, delta, screenActive);
    watch.current = advanced.watch;
    if (!advanced.shouldSample) return;

    const context = gl.getContext() as { isContextLost?: () => boolean; drawingBufferWidth?: number } | null;
    const width = context?.drawingBufferWidth;
    if (typeof width === "number" && width > 0) seenPixels.current = true;
    const sample = noteContextSample(watch.current, graphicsContextIsLost(context, seenPixels.current));
    watch.current = sample.watch;
    if (sample.failed) onLostRef.current();
  });

  return null;
}

/** A very small, slow drift. Omitted entirely when reduced motion is on. */
function GentleSway() {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    state.camera.position.x = Math.sin(t * 0.35) * 0.06;
    state.camera.position.y = 1.15 + Math.sin(t * 0.22) * 0.02;
    state.camera.lookAt(0, 0.9, 0);
  });
  return null;
}

function CompanionAvatar({ source, playIdle }: { source: number; playIdle: boolean }) {
  const uri = useBundledModelUri(source);
  const group = useRef<THREE.Group>(null);
  // Draco and meshopt stay off so loading this file does not fetch a decoder from the web.
  const gltf = useGLTF(uri, false, false);
  const { actions } = useAnimations(gltf.animations, group);

  useEffect(() => {
    const scene = gltf.scene;
    return () => {
      disposeObject3D(scene);
      useGLTF.clear(uri);
    };
  }, [gltf.scene, uri]);

  useEffect(() => {
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = true;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    });
  }, [gltf.scene]);

  useEffect(() => {
    if (!playIdle) return;
    const name = pickIdleClipName(Object.keys(actions));
    if (!name) return;
    const action = actions[name];
    if (!action) return;
    action.reset().fadeIn(IDLE_FADE_SECONDS).play();
    return () => {
      action.fadeOut(IDLE_FADE_SECONDS);
    };
  }, [actions, playIdle]);

  return (
    <group ref={group} position={[0, -0.85, 0]}>
      <primitive object={gltf.scene} />
    </group>
  );
}

function useBundledModelUri(moduleId: number): string {
  const asset = Asset.fromModule(moduleId);
  const ready = asset.localUri ?? (asset.downloaded ? asset.uri : null);
  if (ready) return ready;
  throw asset.downloadAsync().then((loaded) => {
    if (!loaded.localUri && !loaded.uri) {
      throw new Error("Companion model could not be read.");
    }
  });
}

function disposeObject3D(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) {
      if (!material || materials.has(material)) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        const texture = value as THREE.Texture | null;
        if (texture && texture.isTexture && !textures.has(texture)) {
          texture.dispose();
          textures.add(texture);
        }
      }
      material.dispose();
    }
  });
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
});
