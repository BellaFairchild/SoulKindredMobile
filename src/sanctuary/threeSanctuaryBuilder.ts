import * as THREE from "three";
import type { AppearancePreset } from "../../convex/lib/companionCatalog";
import type {
    CompanionVisualState,
    SceneManifest,
    TimeOfDayLighting,
} from "@/sanctuary/sceneManifest";

/**
 * Pure Three.js stylized low-poly 3D sanctuary & companion scene builder.
 *
 * Shared cleanly between Web (<canvas> WebGLRenderer) and Native iOS/Android (Expo GL).
 * Designed for <= 2,000 triangles and <= 30 draw calls (well under mobile 60 FPS budgets),
 * with full GPU geometry/material disposal on cleanup.
 */

export type Sanctuary3DRuntime = {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    update: (params: {
        elapsedSec: number;
        lighting: TimeOfDayLighting;
        visualState: CompanionVisualState;
        yawOffset: number;
        reducedMotion: boolean;
    }) => void;
    triggerRitualBurst: (state: CompanionVisualState) => void;
    dispose: () => void;
};

function makeMat(
    color: string | number,
    opts?: {
        roughness?: number;
        metalness?: number;
        emissive?: string | number;
        emissiveIntensity?: number;
        transparent?: boolean;
        opacity?: number;
        flatShading?: boolean;
    }
): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
        color,
        roughness: opts?.roughness ?? 0.82,
        metalness: opts?.metalness ?? 0.06,
        emissive: opts?.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
        flatShading: opts?.flatShading ?? true,
    });
}

function buildCompanionRig(preset: AppearancePreset, equippedItemIds: readonly string[]) {
    const root = new THREE.Group();
    const accent = preset.accentColor || "#F59E0B";
    const glow = preset.glowColor || "#FDE68A";

    // Soft cushion/shadow base
    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 0.14, 16),
        makeMat("#1E293B", { roughness: 0.9 })
    );
    base.position.y = 0.07;
    root.add(base);

    // Stylized cloak torso
    const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 0.92, 12),
        makeMat(preset.badgeBg || "#2A2438", { roughness: 0.78 })
    );
    body.position.y = 0.56;
    root.add(body);

    // Warm collar / scarf accent (upgraded when Stargazer Scarf or Sage Knit Throw is equipped)
    const hasScarf = equippedItemIds.includes("stargazer_scarf");
    const hasThrow = equippedItemIds.includes("knit_throw_sage");
    const collarColor = hasScarf ? "#6366F1" : hasThrow ? "#10B981" : accent;
    const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.065, 10, 18),
        makeMat(collarColor, {
            roughness: 0.65,
            emissive: hasScarf ? "#4F46E5" : accent,
            emissiveIntensity: hasScarf ? 0.45 : 0.15,
        })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.96;
    root.add(collar);

    // Head group
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.24;
    const head = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.24, 2),
        makeMat("#F8E8D8", { roughness: 0.65, flatShading: false })
    );
    headGroup.add(head);

    // Expressive dark eyes
    const eyeMat = makeMat("#0F172A", { roughness: 0.3 });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    leftEye.position.set(-0.08, 0.02, 0.21);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    rightEye.position.set(0.08, 0.02, 0.21);
    headGroup.add(leftEye, rightEye);

    // Soft floating motif halo above companion
    const halo = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        makeMat(glow, { emissive: accent, emissiveIntensity: 0.85, roughness: 0.25 })
    );
    halo.position.set(0, 0.42, 0);
    headGroup.add(halo);
    root.add(headGroup);

    // Articulated arms (pivoted at shoulders for waving / pebble toss / worry release)
    const armGeo = new THREE.CapsuleGeometry(0.06, 0.28, 4, 8);
    const armMat = makeMat(accent, { roughness: 0.72 });

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.28, 0.88, 0);
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.y = -0.14;
    leftArmPivot.add(leftArm);
    root.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.28, 0.88, 0);
    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.y = -0.14;
    rightArmPivot.add(rightArm);
    root.add(rightArmPivot);

    return { root, headGroup, halo, leftArmPivot, rightArmPivot };
}

function buildBoutiqueProps(equippedItemIds: readonly string[], anchor: readonly [number, number, number]) {
    const group = new THREE.Group();
    group.position.set(anchor[0], anchor[1], anchor[2]);
    const fireflies: THREE.Mesh[] = [];

    if (equippedItemIds.includes("lantern_amber")) {
        const lantern = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.14, 0.26, 8),
            makeMat("#FDE68A", { emissive: "#F59E0B", emissiveIntensity: 1.1, roughness: 0.3 })
        );
        const cap = new THREE.Mesh(
            new THREE.ConeGeometry(0.16, 0.12, 8),
            makeMat("#451A03", { metalness: 0.35 })
        );
        cap.position.y = 0.18;
        lantern.add(body, cap);
        lantern.position.set(0, 0.14, 0);
        group.add(lantern);
    }

    if (equippedItemIds.includes("tea_kettle_clay")) {
        const kettle = new THREE.Group();
        const pot = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 10, 10),
            makeMat("#C2410C", { roughness: 0.85 })
        );
        pot.scale.set(1.1, 0.82, 1.1);
        const lid = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.1, 0.05, 8),
            makeMat("#9A3412")
        );
        lid.position.y = 0.14;
        kettle.add(pot, lid);
        kettle.position.set(0.32, 0.13, 0.08);
        group.add(kettle);
    }

    if (equippedItemIds.includes("firefly_jar")) {
        const jar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10),
            makeMat("#BAE6FD", {
                transparent: true,
                opacity: 0.35,
                emissive: "#38BDF8",
                emissiveIntensity: 0.35,
            })
        );
        jar.position.set(-0.34, 0.13, 0.1);
        group.add(jar);
        for (let i = 0; i < 4; i++) {
            const orb = new THREE.Mesh(
                new THREE.SphereGeometry(0.022, 6, 6),
                makeMat("#7DD3FC", { emissive: "#38BDF8", emissiveIntensity: 1.4 })
            );
            orb.position.set(-0.34, 0.25 + i * 0.08, 0.1);
            group.add(orb);
            fireflies.push(orb);
        }
    }

    if (equippedItemIds.includes("rain_chime_copper")) {
        const bar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6),
            makeMat("#B45309", { metalness: 0.65, roughness: 0.3 })
        );
        bar.rotation.z = Math.PI / 2;
        bar.position.set(0, 1.6, -0.2);
        group.add(bar);
        for (let i = -1; i <= 1; i++) {
            const rod = new THREE.Mesh(
                new THREE.CylinderGeometry(0.018, 0.018, 0.34 - Math.abs(i) * 0.06, 6),
                makeMat("#D97706", { metalness: 0.7, roughness: 0.25 })
            );
            rod.position.set(i * 0.12, 1.42, -0.2);
            group.add(rod);
        }
    }

    return { group, fireflies };
}

export function createSanctuary3DRuntime(params: {
    manifest: SceneManifest;
    preset: AppearancePreset;
    equippedItemIds?: readonly string[];
    aspect: number;
}): Sanctuary3DRuntime {
    const { manifest, preset, aspect } = params;
    const equippedItemIds = params.equippedItemIds ?? [];
    const rig = manifest.cameraRig ?? {
        position: [0.1, 2.0, 5.2] as const,
        target: [0, 0.9, 0] as const,
        fov: 45,
        maxYawRadians: 0.38,
    };
    const anchors = manifest.worldAnchors ?? {
        companion: [1.25, 0, 0.35] as const,
        focalPoint: [-1.1, 0.55, -0.35] as const,
        propSlot: [-0.2, 0.35, 0.75] as const,
    };

    const scene = new THREE.Scene();
    const initialLight = manifest.lighting.dusk;
    scene.background = new THREE.Color(initialLight.skyHex);
    scene.fog = new THREE.FogExp2(initialLight.fogHex, 0.065);

    const camera = new THREE.PerspectiveCamera(rig.fov, Math.max(0.5, aspect), 0.1, 45);
    camera.position.set(rig.position[0], rig.position[1], rig.position[2]);
    camera.lookAt(rig.target[0], rig.target[1], rig.target[2]);

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight(
        initialLight.ambientHex,
        "#1E1B2E",
        initialLight.ambientIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
        initialLight.keyLightHex,
        initialLight.keyLightIntensity
    );
    keyLight.position.set(3.2, 5.4, 3.8);
    scene.add(keyLight);

    const focalLight = new THREE.PointLight(
        manifest.glowColor ?? "#F59E0B",
        initialLight.focalLightIntensity,
        9,
        1.6
    );
    focalLight.position.set(
        anchors.focalPoint[0],
        anchors.focalPoint[1] + 0.45,
        anchors.focalPoint[2] + 0.35
    );
    scene.add(focalLight);

    // Animated references shared with update()
    const flames: THREE.Mesh[] = [];
    const embers: { mesh: THREE.Mesh; speed: number; radius: number; phase: number }[] = [];
    const ripples: { mesh: THREE.Mesh; phase: number }[] = [];
    const foliage: THREE.Mesh[] = [];
    let ritualBurstTime = -10;
    let lastElapsed = 0;

    // Build sanctuary-specific stylized 3D world
    const kind = manifest.backdropKind ?? "cabin_plate";

    if (kind === "cabin_plate") {
        // Cozy timber floor + woven rug
        const floor = new THREE.Mesh(
            new THREE.CylinderGeometry(4.4, 4.6, 0.24, 24),
            makeMat("#3E2723", { roughness: 0.9 })
        );
        floor.position.y = -0.12;
        scene.add(floor);

        const rug = new THREE.Mesh(
            new THREE.CylinderGeometry(1.65, 1.65, 0.03, 24),
            makeMat("#7C2D12", { roughness: 0.95 })
        );
        rug.position.set(0.1, 0.015, 0.45);
        scene.add(rug);

        // Back timber wall + moonlit window frame
        const backWall = new THREE.Mesh(
            new THREE.BoxGeometry(7.2, 3.4, 0.24),
            makeMat("#2E1D1B", { roughness: 0.88 })
        );
        backWall.position.set(0, 1.6, -1.85);
        scene.add(backWall);

        const windowPane = new THREE.Mesh(
            new THREE.PlaneGeometry(1.45, 1.3),
            makeMat("#1E3A5F", { emissive: "#38BDF8", emissiveIntensity: 0.45, roughness: 0.2 })
        );
        windowPane.position.set(0.35, 1.65, -1.7);
        scene.add(windowPane);

        // Stone hearth & warm animated flame cones
        const hearthBase = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 1.75, 0.9),
            makeMat("#475569", { roughness: 0.95 })
        );
        hearthBase.position.set(anchors.focalPoint[0], 0.85, anchors.focalPoint[2] - 0.35);
        scene.add(hearthBase);

        const flameOuter = new THREE.Mesh(
            new THREE.ConeGeometry(0.32, 0.72, 7),
            makeMat("#F97316", { emissive: "#FB923C", emissiveIntensity: 1.25 })
        );
        flameOuter.position.set(anchors.focalPoint[0], 0.44, anchors.focalPoint[2] + 0.1);
        const flameInner = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.48, 7),
            makeMat("#FEF08A", { emissive: "#FDE047", emissiveIntensity: 1.5 })
        );
        flameInner.position.set(anchors.focalPoint[0], 0.36, anchors.focalPoint[2] + 0.14);
        scene.add(flameOuter, flameInner);
        flames.push(flameOuter, flameInner);

        // Cozy wooden side table for equipped Boutique props
        const tableTop = new THREE.Mesh(
            new THREE.CylinderGeometry(0.48, 0.44, 0.08, 12),
            makeMat("#5D4037", { roughness: 0.85 })
        );
        tableTop.position.set(anchors.propSlot[0], anchors.propSlot[1] - 0.04, anchors.propSlot[2]);
        const tableLeg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.12, anchors.propSlot[1], 8),
            makeMat("#4E342E")
        );
        tableLeg.position.set(anchors.propSlot[0], anchors.propSlot[1] * 0.5, anchors.propSlot[2]);
        scene.add(tableTop, tableLeg);
    } else if (kind === "reflection_lake") {
        // Still twilight lake water plane
        const water = new THREE.Mesh(
            new THREE.CircleGeometry(6.5, 28),
            makeMat("#0C4A6E", { roughness: 0.22, metalness: 0.35, flatShading: false })
        );
        water.rotation.x = -Math.PI / 2;
        scene.add(water);

        // Wooden dock planks beneath companion
        const dock = new THREE.Mesh(
            new THREE.BoxGeometry(2.3, 0.16, 2.2),
            makeMat("#4E342E", { roughness: 0.9 })
        );
        dock.position.set(1.2, 0.04, 0.75);
        scene.add(dock);

        // Distant pine silhouettes & glowing moon
        const pinePositions: [number, number, number][] = [
            [-2.8, 0.8, -2.9],
            [-1.9, 1.0, -3.2],
            [2.4, 0.9, -3.0],
            [3.2, 0.75, -2.6],
        ];
        for (const [px, py, pz] of pinePositions) {
            const pine = new THREE.Mesh(
                new THREE.ConeGeometry(0.55, py * 2.1, 6),
                makeMat("#0F2937", { roughness: 0.92 })
            );
            pine.position.set(px, py, pz);
            scene.add(pine);
        }

        const moon = new THREE.Mesh(
            new THREE.SphereGeometry(0.52, 16, 16),
            makeMat("#E0F2FE", { emissive: "#7DD3FC", emissiveIntensity: 0.95, flatShading: false })
        );
        moon.position.set(-1.3, 2.45, -4.4);
        scene.add(moon);

        // Expanding 3D water ripples at focal point
        for (let i = 0; i < 3; i++) {
            const ring = new THREE.Mesh(
                new THREE.RingGeometry(0.18, 0.25, 24),
                makeMat("#7DD3FC", {
                    emissive: "#38BDF8",
                    emissiveIntensity: 0.9,
                    transparent: true,
                    opacity: 0.55,
                })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(anchors.focalPoint[0], 0.03, anchors.focalPoint[2]);
            scene.add(ring);
            ripples.push({ mesh: ring, phase: i * 0.33 });
        }
    } else if (kind === "worry_fire") {
        // Starry forest clearing
        const ground = new THREE.Mesh(
            new THREE.CircleGeometry(5.5, 24),
            makeMat("#1C1917", { roughness: 0.96 })
        );
        ground.rotation.x = -Math.PI / 2;
        scene.add(ground);

        // Stone firepit ring
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const stone = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.19, 0),
                makeMat("#57534E", { roughness: 0.95 })
            );
            stone.position.set(
                anchors.focalPoint[0] + Math.cos(angle) * 0.62,
                0.12,
                anchors.focalPoint[2] + Math.sin(angle) * 0.62
            );
            scene.add(stone);
        }

        // Stylized campfire cones
        const flameOuter = new THREE.Mesh(
            new THREE.ConeGeometry(0.38, 0.92, 7),
            makeMat("#EA580C", { emissive: "#FB923C", emissiveIntensity: 1.3 })
        );
        flameOuter.position.set(anchors.focalPoint[0], 0.46, anchors.focalPoint[2]);
        const flameInner = new THREE.Mesh(
            new THREE.ConeGeometry(0.21, 0.56, 7),
            makeMat("#FEF08A", { emissive: "#FDE047", emissiveIntensity: 1.6 })
        );
        flameInner.position.set(anchors.focalPoint[0], 0.34, anchors.focalPoint[2]);
        scene.add(flameOuter, flameInner);
        flames.push(flameOuter, flameInner);

        // Rising 3D ember motes
        for (let i = 0; i < 14; i++) {
            const ember = new THREE.Mesh(
                new THREE.OctahedronGeometry(0.036, 0),
                makeMat("#FDBA74", { emissive: "#FB923C", emissiveIntensity: 1.5 })
            );
            scene.add(ember);
            embers.push({
                mesh: ember,
                speed: 0.38 + (i % 5) * 0.14,
                radius: 0.14 + (i % 4) * 0.11,
                phase: i * 0.61,
            });
        }

        // Cedar silhouettes around clearing
        const trees: [number, number][] = [
            [-2.9, -2.5],
            [-1.7, -3.1],
            [2.5, -2.8],
        ];
        for (const [tx, tz] of trees) {
            const tree = new THREE.Mesh(
                new THREE.ConeGeometry(0.65, 2.2, 6),
                makeMat("#14221F", { roughness: 0.92 })
            );
            tree.position.set(tx, 1.1, tz);
            scene.add(tree);
        }
    } else if (kind === "serenity_garden") {
        // Mossy botanical terrace
        const lawn = new THREE.Mesh(
            new THREE.CircleGeometry(5.2, 24),
            makeMat("#064E3B", { roughness: 0.92 })
        );
        lawn.rotation.x = -Math.PI / 2;
        scene.add(lawn);

        // Stepping stones
        for (let i = 0; i < 4; i++) {
            const pad = new THREE.Mesh(
                new THREE.CylinderGeometry(0.32, 0.36, 0.08, 10),
                makeMat("#94A3B8", { roughness: 0.85 })
            );
            pad.position.set(-0.6 + i * 0.6, 0.04, 0.8 - i * 0.25);
            scene.add(pad);
        }

        // Layered low-poly fern fronds swaying gently
        const fernSpecs: [number, number, number, number][] = [
            [-1.2, 0.45, -0.35, -0.35],
            [-0.85, 0.52, -0.15, 0.28],
            [-1.55, 0.38, 0.12, -0.55],
            [-0.4, 0.42, -1.2, 0.2],
            [2.1, 0.5, -0.7, 0.4],
        ];
        for (const [fx, fy, fz, tilt] of fernSpecs) {
            const leaf = new THREE.Mesh(
                new THREE.ConeGeometry(0.36, 1.1, 5),
                makeMat("#10B981", { roughness: 0.72, emissive: "#059669", emissiveIntensity: 0.2 })
            );
            leaf.position.set(fx, fy, fz);
            leaf.rotation.z = tilt;
            scene.add(leaf);
            foliage.push(leaf);
        }

        // Glowing garden stone lantern
        const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.18, 0.9, 6),
            makeMat("#64748B", { roughness: 0.9 })
        );
        post.position.set(-1.7, 0.45, -1.1);
        const lamp = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.22, 0),
            makeMat("#A7F3D0", { emissive: "#34D399", emissiveIntensity: 1.15 })
        );
        lamp.position.set(-1.7, 1.05, -1.1);
        scene.add(post, lamp);
    } else {
        // resting_room: ultra-calm dim moonlit window nook
        const floor = new THREE.Mesh(
            new THREE.CircleGeometry(4.6, 24),
            makeMat("#1E1B3A", { roughness: 0.92 })
        );
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor);

        const wall = new THREE.Mesh(
            new THREE.BoxGeometry(6.8, 3.2, 0.22),
            makeMat("#151733", { roughness: 0.9 })
        );
        wall.position.set(0, 1.55, -1.75);
        scene.add(wall);

        const archWindow = new THREE.Mesh(
            new THREE.CircleGeometry(0.85, 20),
            makeMat("#312E81", { emissive: "#818CF8", emissiveIntensity: 0.55 })
        );
        archWindow.position.set(anchors.focalPoint[0], 1.45, -1.62);
        scene.add(archWindow);

        const cushion = new THREE.Mesh(
            new THREE.CylinderGeometry(0.75, 0.82, 0.22, 16),
            makeMat("#312E81", { roughness: 0.95 })
        );
        cushion.position.set(anchors.companion[0], 0.11, anchors.companion[2]);
        scene.add(cushion);

        const candle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.09, 0.28, 10),
            makeMat("#EDE9FE", { emissive: "#A78BFA", emissiveIntensity: 0.9 })
        );
        candle.position.set(anchors.propSlot[0], 0.14, anchors.propSlot[2]);
        scene.add(candle);
        flames.push(candle);
    }

    // Companion 3D rig placed at worldAnchors.companion
    const companion = buildCompanionRig(preset, equippedItemIds);
    companion.root.position.set(
        anchors.companion[0],
        anchors.companion[1],
        anchors.companion[2]
    );
    companion.root.rotation.y = -0.35;
    scene.add(companion.root);

    // Equipped Boutique 3D props
    const boutiqueProps = buildBoutiqueProps(equippedItemIds, anchors.propSlot);
    scene.add(boutiqueProps.group);

    let activeLightingKey: TimeOfDayLighting = "dusk";
    const applyLighting = (key: TimeOfDayLighting) => {
        if (key === activeLightingKey) return;
        activeLightingKey = key;
        const pal = manifest.lighting[key];
        scene.background = new THREE.Color(pal.skyHex);
        if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.set(pal.fogHex);
        }
        hemiLight.color.set(pal.ambientHex);
        hemiLight.intensity = pal.ambientIntensity;
        keyLight.color.set(pal.keyLightHex);
        keyLight.intensity = pal.keyLightIntensity;
        focalLight.intensity = pal.focalLightIntensity;
    };

    const update: Sanctuary3DRuntime["update"] = ({
        elapsedSec,
        lighting,
        visualState,
        yawOffset,
        reducedMotion,
    }) => {
        lastElapsed = elapsedSec;
        applyLighting(lighting);

        // Safe bounded camera orbit around target
        const clampedYaw = Math.max(
            -rig.maxYawRadians,
            Math.min(rig.maxYawRadians, yawOffset)
        );
        const dx = rig.position[0] - rig.target[0];
        const dz = rig.position[2] - rig.target[2];
        const radius = Math.hypot(dx, dz);
        const baseAngle = Math.atan2(dx, dz);
        const autoDrift = reducedMotion ? 0 : Math.sin(elapsedSec * 0.22) * 0.04;
        const angle = baseAngle + clampedYaw + autoDrift;
        camera.position.set(
            rig.target[0] + Math.sin(angle) * radius,
            rig.position[1],
            rig.target[2] + Math.cos(angle) * radius
        );
        camera.lookAt(rig.target[0], rig.target[1], rig.target[2]);

        const t = reducedMotion ? 0 : elapsedSec;
        const burstElapsed = elapsedSec - ritualBurstTime;
        const burstFactor = burstElapsed >= 0 && burstElapsed < 2.6 ? 1 - burstElapsed / 2.6 : 0;

        // Flicker flames & focal light softly
        const flicker = reducedMotion ? 0 : Math.sin(t * 6.2) * 0.08 + Math.cos(t * 9.5) * 0.04;
        focalLight.intensity =
            manifest.lighting[lighting].focalLightIntensity + flicker * 2.2 + burstFactor * 1.1;

        for (let i = 0; i < flames.length; i++) {
            const f = flames[i];
            const scaleY = 1 + flicker * (i === 0 ? 1.4 : 1.9) + burstFactor * 0.35;
            f.scale.set(1 - flicker * 0.3, scaleY, 1 - flicker * 0.3);
        }

        // Rising Worry Fire embers
        for (const e of embers) {
            const cycle = ((t * (e.speed + burstFactor * 0.9) + e.phase) % 1);
            const y = 0.25 + cycle * (1.85 + burstFactor * 0.85);
            const swirl = e.phase + t * 1.3;
            e.mesh.position.set(
                anchors.focalPoint[0] + Math.cos(swirl) * e.radius * (1 + cycle * 0.8),
                y,
                anchors.focalPoint[2] + Math.sin(swirl) * e.radius * (1 + cycle * 0.8)
            );
            const s = Math.max(0.15, 1 - cycle * 0.85);
            e.mesh.scale.setScalar(s);
        }

        // Reflection Lake concentric ripples
        for (const r of ripples) {
            const speed = 0.32 + burstFactor * 0.55;
            const cycle = (t * speed + r.phase) % 1;
            const scale = 0.55 + cycle * 3.8;
            r.mesh.scale.set(scale, scale, 1);
            const mat = r.mesh.material as THREE.MeshStandardMaterial;
            mat.opacity = Math.max(0.04, (1 - cycle) * (0.55 + burstFactor * 0.35));
        }

        // Serenity Garden gentle frond sway
        for (let i = 0; i < foliage.length; i++) {
            foliage[i].rotation.x = reducedMotion ? 0 : Math.sin(t * 1.1 + i) * 0.06;
        }

        // Boutique firefly jar gentle orbit
        for (let i = 0; i < boutiqueProps.fireflies.length; i++) {
            const orb = boutiqueProps.fireflies[i];
            const a = t * 1.4 + i * 1.6;
            orb.position.x = -0.34 + Math.cos(a) * 0.07;
            orb.position.z = 0.1 + Math.sin(a) * 0.07;
            orb.position.y = 0.18 + ((i * 0.07 + Math.sin(a * 0.7) * 0.05) % 0.22);
        }

        // Companion rig gentle breathing & manifest-validated state animations
        const breathe = reducedMotion ? 0 : Math.sin(t * 2.1) * 0.035;
        companion.root.position.y =
            anchors.companion[1] + (visualState === "rest" ? -0.05 : breathe);
        companion.halo.rotation.y = t * 1.2;
        companion.halo.position.y = 0.42 + breathe * 1.2;

        if (!reducedMotion && visualState === "greet") {
            companion.rightArmPivot.rotation.z = 2.25 + Math.sin(t * 12) * 0.35;
            companion.leftArmPivot.rotation.z = -0.18;
            companion.headGroup.rotation.z = Math.sin(t * 6) * 0.08;
        } else if (!reducedMotion && (visualState === "toss_pebble" || visualState === "release_worry")) {
            companion.rightArmPivot.rotation.x = -0.85 - burstFactor * 0.7;
            companion.leftArmPivot.rotation.x = visualState === "release_worry" ? -0.85 : 0;
            companion.rightArmPivot.rotation.z = 0.25;
            companion.leftArmPivot.rotation.z = -0.25;
        } else if (visualState === "rest") {
            companion.rightArmPivot.rotation.set(0.15, 0, 0.1);
            companion.leftArmPivot.rotation.set(0.15, 0, -0.1);
            companion.headGroup.rotation.set(0.12, 0, 0);
        } else {
            companion.rightArmPivot.rotation.set(0, 0, 0.12 + breathe);
            companion.leftArmPivot.rotation.set(0, 0, -0.12 - breathe);
            companion.headGroup.rotation.set(0, 0, 0);
        }
    };

    const triggerRitualBurst = () => {
        ritualBurstTime = lastElapsed;
    };

    const dispose = () => {
        scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
                obj.geometry.dispose();
                if (Array.isArray(obj.material)) {
                    obj.material.forEach((m) => m.dispose());
                } else {
                    obj.material.dispose();
                }
            }
        });
    };

    return { scene, camera, update, triggerRitualBurst, dispose };
}
