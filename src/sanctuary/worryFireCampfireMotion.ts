/**
 * Gentle Worry Fire campfire motion helpers. Flame flicker and rising embers
 * stay calm, freeze in battery-saver / reduced-motion, and keep ember drawing
 * to a single InstancedMesh call.
 */

import * as THREE from "three";

export const WORRY_FIRE_FLAME_NODE = "Fire";
export const WORRY_FIRE_FLAME_PIVOT_NAME = "WorryFireFlamePivot";
export const WORRY_FIRE_FLAME_PIVOT_Y = 0.15;
export const WORRY_FIRE_FLAME_PIVOT: readonly [number, number, number] = [
    0.0589,
    WORRY_FIRE_FLAME_PIVOT_Y,
    0.4001,
];

export const WORRY_FIRE_EMBER_COUNT = 16;
export const WORRY_FIRE_EMBER_DRAW_CALLS = 1;
export const WORRY_FIRE_EMBER_SPAWN: readonly [number, number, number] = [
    0.0589, 0.19, 0.403,
];
export const WORRY_FIRE_EMBER_SPAWN_RADIUS = 0.05;
export const WORRY_FIRE_EMBER_FADE_Y = 0.45;
export const WORRY_FIRE_EMBER_BASE_SCALE = 0.0075;

export type WorryFireMotionGate = {
    reducedMotion?: boolean;
    lowPowerMode?: boolean;
};

export type WorryFireFlameFlicker = {
    scaleX: number;
    scaleY: number;
    scaleZ: number;
    swayX: number;
    swayZ: number;
};

export type WorryFireEmberSystem = {
    mesh: THREE.InstancedMesh;
    dummy: THREE.Object3D;
    positions: Float32Array;
    phases: Float32Array;
    speeds: Float32Array;
    update: (elapsed: number, delta: number, animate: boolean) => void;
    dispose: () => void;
};

const REST_FLICKER: WorryFireFlameFlicker = {
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    swayX: 0,
    swayZ: 0,
};

const EMBER_COLORS = ["#F59E0B", "#FB923C", "#FBBF24", "#F97316"] as const;

function unitHash(index: number, salt: number): number {
    const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
    return value - Math.floor(value);
}

/** Flame flicker and rising embers run only when motion is allowed. */
export function shouldAnimateWorryFireCampfire(gate: WorryFireMotionGate): boolean {
    return !gate.reducedMotion && !gate.lowPowerMode;
}

export function resolveWorryFireFlameFlicker(
    elapsed: number,
    animate: boolean
): WorryFireFlameFlicker {
    if (!animate) return REST_FLICKER;

    const slow = Math.sin(elapsed * 1.28);
    const mid = Math.sin(elapsed * 1.94 + 0.65);
    const softNoise =
        Math.sin(elapsed * 2.7 + 1.3) * 0.28 + Math.sin(elapsed * 3.6 + 0.4) * 0.12;

    return {
        scaleX: 1 + mid * 0.018,
        scaleY: 1 + slow * 0.032 + softNoise * 0.01,
        scaleZ: 1 + Math.sin(elapsed * 1.62 + 0.35) * 0.016,
        swayX: Math.sin(elapsed * 0.92 + 0.2) * 0.018,
        swayZ: Math.sin(elapsed * 1.08) * 0.022,
    };
}

/**
 * Parent the Fire cards under a pivot at the flame base so scale and sway
 * stay grounded on the logs.
 */
export function ensureWorryFireFlamePivot(root: THREE.Object3D): THREE.Object3D | null {
    const existing = root.getObjectByName(WORRY_FIRE_FLAME_PIVOT_NAME);
    if (existing) return existing;

    const fire = root.getObjectByName(WORRY_FIRE_FLAME_NODE);
    if (!fire?.parent) return null;

    root.updateMatrixWorld(true);
    const parent = fire.parent;
    const pivot = new THREE.Group();
    pivot.name = WORRY_FIRE_FLAME_PIVOT_NAME;
    const pivotLocal = new THREE.Vector3(
        WORRY_FIRE_FLAME_PIVOT[0],
        WORRY_FIRE_FLAME_PIVOT[1],
        WORRY_FIRE_FLAME_PIVOT[2]
    );
    parent.worldToLocal(pivotLocal);
    pivot.position.copy(pivotLocal);
    parent.add(pivot);
    pivot.attach(fire);
    return pivot;
}

export function applyWorryFireFlameFlicker(
    root: THREE.Object3D,
    elapsed: number,
    animate: boolean
): void {
    const pivot = ensureWorryFireFlamePivot(root);
    if (!pivot) return;
    const flicker = resolveWorryFireFlameFlicker(elapsed, animate);
    pivot.scale.set(flicker.scaleX, flicker.scaleY, flicker.scaleZ);
    pivot.rotation.x = flicker.swayX;
    pivot.rotation.z = flicker.swayZ;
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
    const radius = unitHash(index, recycleSalt + 1) * WORRY_FIRE_EMBER_SPAWN_RADIUS;
    positions[offset] = WORRY_FIRE_EMBER_SPAWN[0] + Math.cos(angle) * radius;
    positions[offset + 1] =
        WORRY_FIRE_EMBER_SPAWN[1] + unitHash(index, recycleSalt + 2) * 0.03;
    positions[offset + 2] = WORRY_FIRE_EMBER_SPAWN[2] + Math.sin(angle) * radius;
    phases[index] = unitHash(index, recycleSalt + 3) * Math.PI * 2;
    speeds[index] = 0.045 + unitHash(index, recycleSalt + 4) * 0.03;
}

function writeEmberMatrix(
    system: Pick<WorryFireEmberSystem, "mesh" | "dummy" | "positions" | "phases">,
    index: number,
    elapsed: number
): void {
    const offset = index * 3;
    const y = system.positions[offset + 1];
    const life = THREE.MathUtils.clamp(
        (y - WORRY_FIRE_EMBER_SPAWN[1]) /
            (WORRY_FIRE_EMBER_FADE_Y - WORRY_FIRE_EMBER_SPAWN[1]),
        0,
        1
    );
    const fade = 1 - life;
    const sway = Math.sin(elapsed * 1.15 + system.phases[index]) * 0.012 * (0.35 + life);
    const scale = WORRY_FIRE_EMBER_BASE_SCALE * (0.55 + 0.45 * fade) * fade;

    system.dummy.position.set(
        system.positions[offset] + sway,
        y,
        system.positions[offset + 2] + Math.cos(elapsed * 0.9 + system.phases[index]) * 0.008
    );
    system.dummy.scale.setScalar(Math.max(scale, 0.0001));
    system.dummy.updateMatrix();
    system.mesh.setMatrixAt(index, system.dummy.matrix);
}

export function createWorryFireEmberSystem(): WorryFireEmberSystem {
    const geometry = new THREE.SphereGeometry(1, 5, 4);
    const material = new THREE.MeshBasicMaterial({
        color: "#FBBF24",
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        toneMapped: false,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, WORRY_FIRE_EMBER_COUNT);
    mesh.name = "WorryFireEmbers";
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const dummy = new THREE.Object3D();
    const positions = new Float32Array(WORRY_FIRE_EMBER_COUNT * 3);
    const phases = new Float32Array(WORRY_FIRE_EMBER_COUNT);
    const speeds = new Float32Array(WORRY_FIRE_EMBER_COUNT);
    const color = new THREE.Color();

    mesh.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(WORRY_FIRE_EMBER_COUNT * 3),
        3
    );

    const system: WorryFireEmberSystem = {
        mesh,
        dummy,
        positions,
        phases,
        speeds,
        update: () => undefined,
        dispose: () => undefined,
    };

    for (let index = 0; index < WORRY_FIRE_EMBER_COUNT; index += 1) {
        spawnEmber(positions, phases, speeds, index, 1);
        const riseSpan = WORRY_FIRE_EMBER_FADE_Y - WORRY_FIRE_EMBER_SPAWN[1];
        positions[index * 3 + 1] =
            WORRY_FIRE_EMBER_SPAWN[1] + (index / WORRY_FIRE_EMBER_COUNT) * riseSpan * 0.82;
        color.set(EMBER_COLORS[index % EMBER_COLORS.length]);
        mesh.setColorAt(index, color);
        writeEmberMatrix(system, index, 0);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    system.update = (elapsed: number, delta: number, animate: boolean) => {
        if (!animate) return;

        const step = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), 0.05) : 0.016;
        for (let index = 0; index < WORRY_FIRE_EMBER_COUNT; index += 1) {
            const offset = index * 3;
            positions[offset + 1] += speeds[index] * step;
            if (positions[offset + 1] >= WORRY_FIRE_EMBER_FADE_Y) {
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
