import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";
import { convexTest } from "convex-test";
import * as THREE from "three";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";
import {
    BOUTIQUE_CATALOG,
    DAILY_ROUTINE_SPARKS_CAP,
    KEEPSAKE_CATALOG,
    KEEPSAKE_IDS,
} from "../convex/lib/journeys";
import { VOICE_ENABLED, BETA_PAYMENTS_ENABLED } from "../src/constants/features";
import {
    PRIVATE_LOCAL_ASSET_DIR,
    PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE,
    PRIVATE_LOCAL_WARM_HEARTH_EMBER_REQUEST,
    probePrivateLocalWarmHearthEmber,
    resolvePrivateLocalMetroRequest,
} from "../src/sanctuary/privateLocalAssetOverlay";
import {
    CABIN_FLAME_MAX_Y,
    CABIN_MANTEL_SHELF_BOUNDS,
    WARM_HEARTH_EMBER_KEEPSAKE_ID,
    WARM_HEARTH_EMBER_PLACEMENT,
    accountDisplaysWarmHearthEmber,
    accountOwnsWarmHearthEmber,
    cabinMantelKeepsFireplaceStill,
    isWarmHearthEmberCabinScene,
    isWarmHearthEmberClearOfLivingFire,
    resolveWarmHearthEmberCabinDisplay,
    shouldRenderWarmHearthEmberInCabin,
} from "../src/sanctuary/warmHearthEmberCabin";
import {
    WARM_HEARTH_EMBER_UNLIT_LIFT,
    calibrateWarmHearthEmberMaterialsForUnlitCabin,
    disposeWarmHearthEmberRuntime,
} from "../src/sanctuary/warmHearthEmberMaterials";
import {
    CABIN_EMBER_FADE_Y,
    CABIN_FIREPLACE_NODE,
    CABIN_FLAME_NODE,
    CABIN_HEARTH_GLOW_POSITION,
    CABIN_HEARTH_GLOW_RADIUS,
} from "../src/sanctuary/cabinFireplaceMotion";
import { COZY_CABIN_GLB_REF, WORRY_FIRE_MANIFEST } from "../src/sanctuary/sceneManifest";
import { COZY_PET_PIP } from "../src/sanctuary/gizmoCabinPreview";

const modules = import.meta.glob("../convex/**/*.{ts,js}");
const setup = () => convexTest(schema, modules);
const tester = (t, subject) => t.withIdentity({ subject, email: subject + "@example.invalid" });

const setupUser = async (user, name = "Alex") => {
    await user.mutation(api.users.storeUser);
    await user.mutation(api.users.attestAdult);
    await user.mutation(api.companions.completeCreator, {
        userName: name,
        name: "Kindred",
        appearancePresetId: "hearthlight",
        voiceProfileId: "inworld_serenity",
        personaPreset: "Best Friend",
        memoryConsent: true,
    });
};

function readGlbJson(glbPath) {
    const data = readFileSync(glbPath);
    expect(data.subarray(0, 4).toString("utf8")).toBe("glTF");
    let offset = 12;
    while (offset + 8 <= data.length) {
        const chunkLength = data.readUInt32LE(offset);
        const chunkType = data.subarray(offset + 4, offset + 8).toString("utf8");
        offset += 8;
        const chunk = data.subarray(offset, offset + chunkLength);
        offset += chunkLength;
        if (chunkType === "JSON") {
            return JSON.parse(chunk.toString("utf8"));
        }
    }
    throw new Error(`No JSON chunk in ${glbPath}`);
}

function ownedAccount(userId, extras = {}) {
    return {
        signedInUserId: userId,
        hubUserId: userId,
        keepsakes: [
            { id: "smooth_lake_pebble", earned: false },
            { id: WARM_HEARTH_EMBER_KEEPSAKE_ID, earned: true, ...extras },
        ],
    };
}

test("canonical Warm Hearth Ember id is warm_ember_ash and display stays server-owned", async () => {
    expect(WARM_HEARTH_EMBER_KEEPSAKE_ID).toBe("warm_ember_ash");
    expect(KEEPSAKE_IDS).toContain("warm_ember_ash");
    expect(KEEPSAKE_CATALOG.warm_ember_ash.title).toBe("Warm Hearth Ember");
    expect(KEEPSAKE_CATALOG.warm_ember_ash.destinationId).toBe("worry_fire");

    const t = setup();
    const owner = tester(t, "ember-owner");
    const other = tester(t, "ember-other");
    await setupUser(owner, "Owner");
    await setupUser(other, "Other");

    const before = await owner.query(api.journeys.getHubSummary, { timeZone: "UTC" });
    expect(before.userId).toBe("ember-owner");
    expect(before.keepsakes.find((item) => item.id === "warm_ember_ash")?.earned).toBe(false);
    expect(
        shouldRenderWarmHearthEmberInCabin(
            resolveWarmHearthEmberCabinDisplay({
                sceneId: "companion_cabin",
                assetAvailable: true,
                account: {
                    signedInUserId: before.userId,
                    hubUserId: before.userId,
                    keepsakes: before.keepsakes,
                },
            })
        )
    ).toBe(false);

    const award = await owner.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "worry_fire",
        eventId: "evt_warm_hearth_ember_once",
        timeZone: "UTC",
    });
    expect(award.unlockedKeepsakeId).toBe("warm_ember_ash");

    const replay = await owner.mutation(api.journeys.recordJourneyRitual, {
        destinationId: "worry_fire",
        eventId: "evt_warm_hearth_ember_once",
        timeZone: "UTC",
    });
    expect(replay.replayed).toBe(true);
    expect(replay.unlockedKeepsakeId).toBe(null);

    const ownedHub = await owner.query(api.journeys.getHubSummary, { timeZone: "UTC" });
    const ownedRecord = ownedHub.keepsakes.find((item) => item.id === "warm_ember_ash");
    expect(ownedRecord?.earned).toBe(true);
    expect(ownedHub.keepsakes.filter((item) => item.id === "warm_ember_ash" && item.earned)).toHaveLength(1);

    const ownedDisplay = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: {
            signedInUserId: ownedHub.userId,
            hubUserId: ownedHub.userId,
            keepsakes: ownedHub.keepsakes,
        },
    });
    expect(ownedDisplay.owned).toBe(true);
    expect(ownedDisplay.displayed).toBe(true);
    expect(shouldRenderWarmHearthEmberInCabin(ownedDisplay)).toBe(true);

    const otherHub = await other.query(api.journeys.getHubSummary, { timeZone: "UTC" });
    expect(otherHub.keepsakes.find((item) => item.id === "warm_ember_ash")?.earned).toBe(false);
    expect(
        shouldRenderWarmHearthEmberInCabin(
            resolveWarmHearthEmberCabinDisplay({
                sceneId: "companion_cabin",
                assetAvailable: true,
                account: {
                    signedInUserId: otherHub.userId,
                    hubUserId: otherHub.userId,
                    keepsakes: otherHub.keepsakes,
                },
            })
        )
    ).toBe(false);

    const keepsakeRows = await t.run(async (ctx) =>
        ctx.db
            .query("userKeepsakes")
            .withIndex("by_user_keepsake", (q) =>
                q.eq("userId", "ember-owner").eq("keepsakeId", "warm_ember_ash")
            )
            .collect()
    );
    expect(keepsakeRows).toHaveLength(1);
});

test("Warm Hearth Ember stays hidden without confirmed account ownership and resets on account switch", () => {
    const unauthenticated = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: { signedInUserId: null, hubUserId: null, keepsakes: null },
    });
    expect(unauthenticated.owned).toBe(false);
    expect(shouldRenderWarmHearthEmberInCabin(unauthenticated)).toBe(false);

    const mismatchedHub = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: {
            signedInUserId: "account-b",
            hubUserId: "account-a",
            keepsakes: [{ id: "warm_ember_ash", earned: true }],
        },
    });
    expect(accountOwnsWarmHearthEmber(mismatchedHubAccount())).toBe(false);
    expect(shouldRenderWarmHearthEmberInCabin(mismatchedHub)).toBe(false);

    const unowned = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: {
            signedInUserId: "account-a",
            hubUserId: "account-a",
            keepsakes: [{ id: "warm_ember_ash", earned: false }],
        },
    });
    expect(unowned.owned).toBe(false);
    expect(shouldRenderWarmHearthEmberInCabin(unowned)).toBe(false);

    const owned = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: ownedAccount("account-a"),
    });
    expect(shouldRenderWarmHearthEmberInCabin(owned)).toBe(true);

    const putAway = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: ownedAccount("account-a", { equipped: false }),
    });
    expect(accountDisplaysWarmHearthEmber(ownedAccount("account-a", { equipped: false }))).toBe(false);
    expect(putAway.owned).toBe(true);
    expect(putAway.displayed).toBe(false);
    expect(shouldRenderWarmHearthEmberInCabin(putAway)).toBe(false);

    const switched = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: true,
        account: {
            signedInUserId: "account-b",
            hubUserId: undefined,
            keepsakes: undefined,
        },
    });
    expect(shouldRenderWarmHearthEmberInCabin(switched)).toBe(false);

    const worryFire = resolveWarmHearthEmberCabinDisplay({
        sceneId: WORRY_FIRE_MANIFEST.sceneId,
        assetAvailable: true,
        account: ownedAccount("account-a"),
    });
    expect(isWarmHearthEmberCabinScene("companion_cabin")).toBe(true);
    expect(worryFire.visible).toBe(false);

    const missingAsset = resolveWarmHearthEmberCabinDisplay({
        sceneId: "companion_cabin",
        assetAvailable: false,
        account: ownedAccount("account-a"),
    });
    expect(missingAsset.owned).toBe(true);
    expect(missingAsset.visible).toBe(false);
    expect(shouldRenderWarmHearthEmberInCabin(missingAsset)).toBe(false);
});

function mismatchedHubAccount() {
    return {
        signedInUserId: "account-b",
        hubUserId: "account-a",
        keepsakes: [{ id: "warm_ember_ash", earned: true }],
    };
}

test("Warm Hearth Ember sits on the approved SK_fireplace mantel and keeps the fireplace still", () => {
    expect(CABIN_MANTEL_SHELF_BOUNDS.node).toBe(CABIN_FIREPLACE_NODE);
    expect(CABIN_FIREPLACE_NODE).toBe("SK_fireplace");
    expect(isWarmHearthEmberClearOfLivingFire()).toBe(true);

    const [x, y, z] = WARM_HEARTH_EMBER_PLACEMENT.position;
    expect(y).toBeCloseTo(CABIN_MANTEL_SHELF_BOUNDS.maxY);
    expect(x).toBeGreaterThan(CABIN_MANTEL_SHELF_BOUNDS.minX);
    expect(x).toBeLessThan(CABIN_MANTEL_SHELF_BOUNDS.maxX);
    expect(z).toBeGreaterThan(CABIN_MANTEL_SHELF_BOUNDS.minZ);
    expect(z).toBeLessThan(CABIN_MANTEL_SHELF_BOUNDS.maxZ);
    expect(y).toBeGreaterThan(CABIN_FLAME_MAX_Y + 0.3);
    expect(y).toBeGreaterThan(CABIN_EMBER_FADE_Y + 0.5);
    expect(y).toBeGreaterThan(CABIN_HEARTH_GLOW_POSITION[1] + CABIN_HEARTH_GLOW_RADIUS + 0.5);

    const still = cabinMantelKeepsFireplaceStill();
    expect(still.movesFireplace).toBe(false);
    expect(still.fireplaceNode).toBe("SK_fireplace");
    expect(still.flameNode).toBe(CABIN_FLAME_NODE);

    const cabinGlb = readGlbJson(resolve(COZY_CABIN_GLB_REF));
    const nodeNames = (cabinGlb.nodes ?? []).map((node) => node.name);
    expect(nodeNames).toContain("SK_fireplace");
    expect(nodeNames).toContain("SK_flame");

    const fireplace = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.4), new THREE.MeshBasicMaterial());
    fireplace.name = CABIN_FIREPLACE_NODE;
    fireplace.position.set(-0.86, 1.4, -2.9);
    const mantelPositionBefore = fireplace.position.clone();
    const mantelRotationBefore = fireplace.rotation.clone();
    const mantelScaleBefore = fireplace.scale.clone();

    const keepsake = new THREE.Group();
    keepsake.name = "warm-hearth-ember-keepsake";
    keepsake.position.set(...WARM_HEARTH_EMBER_PLACEMENT.position);
    expect(fireplace.position.equals(mantelPositionBefore)).toBe(true);
    expect(fireplace.rotation.x).toBeCloseTo(mantelRotationBefore.x);
    expect(fireplace.scale.equals(mantelScaleBefore)).toBe(true);
    expect(keepsake.position.y).toBeGreaterThan(fireplace.position.y);

    const canvas3d = readFileSync(resolve("src/sanctuary/LivingSanctuary3DCanvas.tsx"), "utf8");
    expect(canvas3d).toContain("WarmHearthEmberKeepsake");
    expect(canvas3d).toContain("from \"./WarmHearthEmberKeepsake\"");
    expect(canvas3d.match(/<Canvas/g)?.length).toBe(1);
    expect(canvas3d).toContain("CabinFireplaceFx");
    expect(canvas3d).toContain("GizmoCabinPet");
    expect(canvas3d).not.toContain("pip.glb");
    expect(canvas3d).not.toMatch(/SK_fireplace.*(position|rotation|scale)\s*=/);

    const keepsakeSource = readFileSync(resolve("src/sanctuary/WarmHearthEmberKeepsake.tsx"), "utf8");
    expect(keepsakeSource).toContain("WARM_HEARTH_EMBER_PLACEMENT");
    expect(keepsakeSource).not.toContain("SK_fireplace");
    expect(keepsakeSource).not.toContain("CabinFireplaceFx");

    fireplace.geometry.dispose();
    fireplace.material.dispose();
});

test("private Warm Hearth Ember overlay fails safely when the GLB is missing and stays gitignored", () => {
    const missing = probePrivateLocalWarmHearthEmber({
        rootDir: process.cwd(),
        fileExists: () => false,
    });
    expect(missing.available).toBe(false);
    expect(missing.assetId).toBe("warm_hearth_ember");
    expect(missing.reason).toBe("missing");
    expect(missing.localFileName).toBe(PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE);
    expect(missing.relativePath).toBe(
        `${PRIVATE_LOCAL_ASSET_DIR}/${PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE}`
    );

    const liveProbe = probePrivateLocalWarmHearthEmber({ rootDir: process.cwd() });
    expect(liveProbe.available).toBe(
        existsSync(resolve(PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE))
    );
    if (!liveProbe.available) {
        expect(liveProbe.reason).toBe("missing");
    }

    const metroMissing = resolvePrivateLocalMetroRequest({
        moduleName: PRIVATE_LOCAL_WARM_HEARTH_EMBER_REQUEST,
        rootDir: process.cwd(),
        fileExists: () => false,
    });
    expect(metroMissing).toEqual({
        handled: true,
        available: false,
        type: "sourceFile",
        filePath: resolve("src/sanctuary/privateWarmHearthEmberUnavailable.js"),
    });

    const fixtureRoot = mkdtempSync(join(tmpdir(), "sk-private-ember-"));
    try {
        const present = resolvePrivateLocalMetroRequest({
            moduleName: PRIVATE_LOCAL_WARM_HEARTH_EMBER_REQUEST,
            rootDir: fixtureRoot,
            fileExists: (filePath) => filePath.endsWith(PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE),
        });
        expect(present.handled).toBe(true);
        expect(present.available).toBe(true);
        expect(present.type).toBe("asset");
        expect(present.filePath).toBe(
            resolve(fixtureRoot, PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE)
        );
    } finally {
        rmSync(fixtureRoot, { recursive: true, force: true });
    }

    const gitignore = readFileSync(resolve(".gitignore"), "utf8");
    expect(gitignore).toContain("assets/private-local/*");
    expect(gitignore).toContain("!assets/private-local/README.md");
    expect(gitignore).toContain("!assets/private-local/manifest.json");

    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
        .split("\n")
        .filter(Boolean);
    expect(tracked.some((file) => file.startsWith("assets/private-local/") && file.endsWith(".glb"))).toBe(
        false
    );
    expect(() =>
        execFileSync("git", ["check-ignore", "-q", "assets/private-local/warm_hearth_ember.glb"])
    ).not.toThrow();

    const readme = readFileSync(resolve("assets/private-local/README.md"), "utf8");
    expect(readme).toContain("warm_hearth_ember.glb");
    expect(readme).toContain("gizmo.glb");
    expect(readme).toContain("assets\\private-local");
    expect(readme).toContain("Geekett");
    expect(readme).not.toMatch(/https?:\/\//);
    expect(readme).not.toContain("—");
    expect(readme).not.toMatch(/Fairchild/i);

    const manifest = JSON.parse(readFileSync(resolve("assets/private-local/manifest.json"), "utf8"));
    expect(manifest.assets.map((asset) => asset.localFileName)).toEqual([
        "gizmo.glb",
        "warm_hearth_ember.glb",
        "aria_cabin.glb",
    ]);
    expect(manifest.assets[1].canonicalKeepsakeId).toBe("warm_ember_ash");
    expect(JSON.stringify(manifest)).not.toMatch(/https?:\/\//);

    const metro = readFileSync(resolve("metro.config.js"), "utf8");
    expect(metro).toContain("soulkindred-private-warm-hearth-ember");
    expect(metro).toContain("warm_hearth_ember.glb");
    expect(metro).toContain("privateWarmHearthEmberUnavailable.js");
});

test("Warm Hearth Ember materials brighten for the unlit cabin and dispose GPU resources", () => {
    const darkMap = new THREE.Texture();
    const darkPbr = new THREE.MeshStandardMaterial({
        map: darkMap,
        color: new THREE.Color(0.22, 0.16, 0.1),
        metalness: 0.4,
        roughness: 0.7,
    });
    const geometry = new THREE.SphereGeometry(0.08, 8, 8);
    const mesh = new THREE.Mesh(geometry, darkPbr);
    const root = new THREE.Group();
    root.add(mesh);

    calibrateWarmHearthEmberMaterialsForUnlitCabin(root);

    expect(mesh.material.isMeshBasicMaterial).toBe(true);
    expect(mesh.material.toneMapped).toBe(false);
    expect(mesh.material.map).toBe(darkMap);
    expect(mesh.material.color.r).toBeGreaterThan(0.22);
    expect(mesh.material.color.g).toBeGreaterThan(0.16);
    expect(mesh.material.color.b).toBeGreaterThan(0.1);
    expect(mesh.material.color.r).toBeGreaterThan(mesh.material.color.b);
    expect(mesh.material.color.r).toBeLessThanOrEqual(WARM_HEARTH_EMBER_UNLIT_LIFT.maxChannel);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.receiveShadow).toBe(false);

    let geometryDisposed = false;
    let materialDisposed = false;
    let mapDisposed = false;
    geometry.dispose = () => {
        geometryDisposed = true;
    };
    mesh.material.dispose = () => {
        materialDisposed = true;
    };
    darkMap.dispose = () => {
        mapDisposed = true;
    };

    disposeWarmHearthEmberRuntime(root);
    expect(geometryDisposed).toBe(true);
    expect(materialDisposed).toBe(true);
    expect(mapDisposed).toBe(true);

    const keepsakeSource = readFileSync(resolve("src/sanctuary/WarmHearthEmberKeepsake.tsx"), "utf8");
    expect(keepsakeSource).toContain("disposeWarmHearthEmberRuntime");
    expect(keepsakeSource).toContain("cloneWarmHearthEmberForRuntime");
});

test("Warm Hearth Ember display never writes rewards or changes feature flags", () => {
    expect(KEEPSAKE_IDS).toEqual([
        "smooth_lake_pebble",
        "warm_ember_ash",
        "pressed_fern_leaf",
        "soft_starlight_bell",
    ]);
    expect(DAILY_ROUTINE_SPARKS_CAP).toBe(40);
    expect(BOUTIQUE_CATALOG.map((item) => item.id)).toEqual([
        "lantern_amber",
        "tea_kettle_clay",
        "knit_throw_sage",
        "firefly_jar",
        "rain_chime_copper",
        "stargazer_scarf",
    ]);
    expect(VOICE_ENABLED).toBe(false);
    expect(BETA_PAYMENTS_ENABLED).toBe(false);
    expect(COZY_PET_PIP).toEqual({
        id: "pip",
        name: "Pip",
        status: "coming-soon",
        active: false,
    });

    const sources = [
        "src/sanctuary/warmHearthEmberCabin.ts",
        "src/sanctuary/WarmHearthEmberKeepsake.tsx",
        "src/sanctuary/warmHearthEmberMaterials.ts",
        "src/sanctuary/privateWarmHearthEmberModule.ts",
        "src/sanctuary/privateLocalAssetOverlay.ts",
        "src/sanctuary/LivingSanctuary3DCanvas.tsx",
        "src/sanctuary/LivingSanctuaryViewport.tsx",
        "src/components/journeys/JourneysHubScreen.tsx",
    ]
        .map((path) => readFileSync(resolve(path), "utf8"))
        .join("\n");
    expect(sources).toContain("useAuroraAccountData");
    expect(sources).toContain("warm_ember_ash");
    expect(sources).not.toMatch(/maybeAwardKeepsake|insert\(\"userKeepsakes\"\)/);
    expect(sources).not.toMatch(/redeemBoutiqueItem|grantSparks/);
    expect(sources).not.toMatch(/pip\.glb|activatePip|PIP_ENABLED\s*=\s*true/);

    const journeys = readFileSync(resolve("src/components/journeys/JourneysHubScreen.tsx"), "utf8");
    expect(journeys).toContain("account.hub?.keepsakes");
    expect(journeys).toContain("signedInUserId={account.userId}");
    expect(journeys).toContain("hubUserId={account.hub?.userId ?? null}");
});
