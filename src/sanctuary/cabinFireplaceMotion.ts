/**
 * Gentle Cabin fireplace motion helpers. Flame flicker, rising embers, and a
 * localized hearth glow stay calm, freeze in battery-saver / reduced-motion,
 * and never move the fireplace mantel or the rest of the cabin mesh.
 */

import * as THREE from "three";
import {
    resolveWorryFireFlameFlicker,
    shouldAnimateWorryFireCampfire,
    type WorryFireFlameFlicker,
    type WorryFireMotionGate,
} from "./worryFireCampfireMotion";

export const CABIN_FLAME_NODE = "SK_flame";
export const CABIN_FIREPLACE_NODE = "SK_fireplace";
export const CABIN_FLAME_PIVOT_NAME = "CabinFlamePivot";
export const CABIN_HEARTH_GLOW_NAME = "CabinHearthGlow";

/** Flame-card base in glTF Y-up, from the verified Focus Hearth cabin mesh. */
export const CABIN_FLAME_PIVOT: readonly [number, number, number] = [-0.86, 0.2, -2.74];

export const CABIN_EMBER_COUNT = 16;
export const CABIN_EMBER_DRAW_CALLS = 1;
export const CABIN_EMBER_SPAWN: readonly [number, number, number] = [-0.86, 0.32, -2.72];
export const CABIN_EMBER_SPAWN_RADIUS = 0.16;
export const CABIN_EMBER_FADE_Y = 1.02;
export const CABIN_EMBER_BASE_SCALE = 0.018;

export const CABIN_HEARTH_GLOW_POSITION: readonly [number, number, number] = [-0.86, 0.68, -2.68];
export const CABIN_HEARTH_GLOW_RADIUS = 0.16;
export const CABIN_HEARTH_GLOW_REST_OPACITY = 0.16;
export const CABIN_HEARTH_GLOW_MIN_OPACITY = 0.12;
export const CABIN_HEARTH_GLOW_MAX_OPACITY = 0.22;

export type CabinFireplaceMotionGate = WorryFireMotionGate;
export type CabinFlameFlicker = WorryFireFlameFlicker;

export type CabinEmberSystem = {
    mesh: THREE.InstancedMesh;
    dummy: THREE.Object3D;
    positions: Float32Array;
    phases: Float32Array;
    speeds: Float32Array;
    update: (elapsed: number, delta: number, animate: boolean) => void;
    dispose: () => void;
};

export type CabinHearthGlow = {
    mesh: THREE.Mesh;
    update: (elapsed: number, animate: boolean) => void;
    dispose: () => void;
};

const EMBER_COLORS = ["#F59E0B", "#FB923C", "#FBBF24", "#F97316"] as const;

const LIVING_FIRE_SCENE_IDS = new Set(["companion_cabin", "worry_fire"]);

function unitHash(index: number, salt: number): number {
    const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
    return value - Math.floor(value);
}

/** Living fire FX belong only on sanctuaries that visibly contain a fire. */
export function sceneHasVisibleLivingFire(sceneId: string): boolean {
    return LIVING_FIRE_SCENE_IDS.has(sceneId);
}

export function shouldAnimateCabinFireplace(gate: CabinFireplaceMotionGate): boolean {
    return shouldAnimateWorryFireCampfire(gate);
}

export function resolveCabinFlameFlicker(
    elapsed: number,
    animate: boolean
): CabinFlameFlicker {
    return resolveWorryFireFlameFlicker(elapsed, animate);
}

/**
 * Parent the SK_flame card under a pivot at the flame base so scale and sway
 * stay grounded in the firebox. The SK_fireplace mantel mesh is never moved.
 */
export function ensureCabinFlamePivot(root: THREE.Object3D): THREE.Object3D | null {
    const existing = root.getObjectByName(CABIN_FLAME_PIVOT_NAME);
    if (existing) return existing;

    const fire = root.getObjectByName(CABIN_FLAME_NODE);
    if (!fire?.parent) return null;

    root.updateMatrixWorld(true);
    const parent = fire.parent;
    const pivot = new THREE.Group();
    pivot.name = CABIN_FLAME_PIVOT_NAME;
    const pivotLocal = new THREE.Vector3(
        CABIN_FLAME_PIVOT[0],
        CABIN_FLAME_PIVOT[1],
        CABIN_FLAME_PIVOT[2]
    );
    parent.worldToLocal(pivotLocal);
    pivot.position.copy(pivotLocal);
    parent.add(pivot);
    pivot.attach(fire);
    return pivot;
}

export function applyCabinFlameFlicker(
    root: THREE.Object3D,
    elapsed: number,
    animate: boolean
): void {
    const fireplace = root.getObjectByName(CABIN_FIREPLACE_NODE);
    const fireplaceScale = fireplace
        ? { x: fireplace.scale.x, y: fireplace.scale.y, z: fireplace.scale.z }
        : null;
    const fireplaceRotation = fireplace
        ? { x: fireplace.rotation.x, y: fireplace.rotation.y, z: fireplace.rotation.z }
        : null;

    const pivot = ensureCabinFlamePivot(root);
    if (!pivot) return;
    const flicker = resolveCabinFlameFlicker(elapsed, animate);
    pivot.scale.set(flicker.scaleX, flicker.scaleY, flicker.scaleZ);
    pivot.rotation.x = flicker.swayX;
    pivot.rotation.z = flicker.swayZ;

    if (fireplace && fireplaceScale && fireplaceRotation) {
        fireplace.scale.set(fireplaceScale.x, fireplaceScale.y, fireplaceScale.z);
        fireplace.rotation.set(fireplaceRotation.x, fireplaceRotation.y, fireplaceRotation.z);
    }
}

function spawnEmber(
    positions: Float32Array,
    phases: Float32Array,
    speeds: Float32Array,
    index: number,
    recycleSalt: number
): void {
    const offset = index * 3;
    const angle = unitHash(index, recycleSalt) * Math.PI * 2;
    const radius = unitHash(index, recycleSalt + 1) * CABIN_EMBER_SPAWN_RADIUS;
    positions[offset] = CABIN_EMBER_SPAWN[0] + Math.cos(angle) * radius;
    positions[offset + 1] =
        CABIN_EMBER_SPAWN[1] + unitHash(index, recycleSalt + 2) * 0.06;
    positions[offset + 2] = CABIN_EMBER_SPAWN[2] + Math.sin(angle) * radius * 0.18;
    phases[index] = unitHash(index, recycleSalt + 3) * Math.PI * 2;
    speeds[index] = 0.07 + unitHash(index, recycleSalt + 4) * 0.04;
}

function writeEmberMatrix(
    system: Pick<CabinEmberSystem, "mesh" | "dummy" | "positions" | "phases">,
    index: number,
    elapsed: number
): void {
    const offset = index * 3;
    const y = system.positions[offset + 1];
    const life = THREE.MathUtils.clamp(
        (y - CABIN_EMBER_SPAWN[1]) / (CABIN_EMBER_FADE_Y - CABIN_EMBER_SPAWN[1]),
        0,
        1
    );
    const fade = 1 - life;
    const sway = Math.sin(elapsed * 1.15 + system.phases[index]) * 0.028 * (0.35 + life);
    const scale = CABIN_EMBER_BASE_SCALE * (0.55 + 0.45 * fade) * fade;

    system.dummy.position.set(
        system.positions[offset] + sway,
        y,
        system.positions[offset + 2] + Math.cos(elapsed * 0.9 + system.phases[index]) * 0.012
    );
    system.dummy.scale.setScalar(Math.max(scale, 0.0001));
    system.dummy.updateMatrix();
    system.mesh.setMatrixAt(index, system.dummy.matrix);
}

export function createCabinEmberSystem(): CabinEmberSystem {
    const geometry = new THREE.SphereGeometry(1, 5, 4);
    const material = new THREE.MeshBasicMaterial({
        color: "#FBBF24",
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        toneMapped: false,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, CABIN_EMBER_COUNT);
    mesh.name = "CabinFireplaceEmbers";
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const dummy = new THREE.Object3D();
    const positions = new Float32Array(CABIN_EMBER_COUNT * 3);
    const phases = new Float32Array(CABIN_EMBER_COUNT);
    const speeds = new Float32Array(CABIN_EMBER_COUNT);
    const color = new THREE.Color();

    mesh.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(CABIN_EMBER_COUNT * 3),
        3
    );

    const system: CabinEmberSystem = {
        mesh,
        dummy,
        positions,
        phases,
        speeds,
        update: () => undefined,
        dispose: () => undefined,
    };

    for (let index = 0; index < CABIN_EMBER_COUNT; index += 1) {
        spawnEmber(positions, phases, speeds, index, 1);
        const riseSpan = CABIN_EMBER_FADE_Y - CABIN_EMBER_SPAWN[1];
        positions[index * 3 + 1] =
            CABIN_EMBER_SPAWN[1] + (index / CABIN_EMBER_COUNT) * riseSpan * 0.82;
        color.set(EMBER_COLORS[index % EMBER_COLORS.length]);
        mesh.setColorAt(index, color);
        writeEmberMatrix(system, index, 0);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    system.update = (elapsed: number, delta: number, animate: boolean) => {
        if (!animate) return;

        const step = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), 0.05) : 0.016;
        for (let index = 0; index < CABIN_EMBER_COUNT; index += 1) {
            const offset = index * 3;
            positions[offset + 1] += speeds[index] * step;
            if (positions[offset + 1] >= CABIN_EMBER_FADE_Y) {
                spawnEmber(positions, phases, speeds, index, elapsed + index + 7);
            }
            writeEmberMatrix(system, index, elapsed);
        }
        mesh.instanceMatrix.needsUpdate = true;
    };

    system.dispose = () => {
        geometry.dispose();
        material.dispose();
        mesh.dispose();
    };

    return system;
}

export function resolveCabinHearthGlowOpacity(elapsed: number, animate: boolean): number {
    if (!animate) return CABIN_HEARTH_GLOW_REST_OPACITY;
    const pulse = (Math.sin(elapsed * 1.18) + 1) * 0.5;
    return (
        CABIN_HEARTH_GLOW_MIN_OPACITY +
        (CABIN_HEARTH_GLOW_MAX_OPACITY - CABIN_HEARTH_GLOW_MIN_OPACITY) * pulse
    );
}

/** Small additive hearth light that stays inside the firebox, clear of the mantel. */
export function createCabinHearthGlow(): CabinHearthGlow {
    const geometry = new THREE.SphereGeometry(CABIN_HEARTH_GLOW_RADIUS, 10, 8);
    const material = new THREE.MeshBasicMaterial({
        color: "#F59E0B",
        transparent: true,
        opacity: CABIN_HEARTH_GLOW_REST_OPACITY,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = CABIN_HEARTH_GLOW_NAME;
    mesh.position.set(
        CABIN_HEARTH_GLOW_POSITION[0],
        CABIN_HEARTH_GLOW_POSITION[1],
        CABIN_HEARTH_GLOW_POSITION[2]
    );
    mesh.frustumCulled = false;

    return {
        mesh,
        update: (elapsed: number, animate: boolean) => {
            material.opacity = resolveCabinHearthGlowOpacity(elapsed, animate);
        },
        dispose: () => {
            geometry.dispose();
            material.dispose();
        },
    };
}
