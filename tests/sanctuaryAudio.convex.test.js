import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import { VOICE_ENABLED, BETA_PAYMENTS_ENABLED } from "../src/constants/features";
import {
    SANCTUARY_AMBIENT_DEFAULT_VOLUME,
    SANCTUARY_AMBIENT_LOOPS,
    resolveSanctuaryAmbientLoop,
    sanctuaryHasApprovedAmbientLoop,
} from "../src/audio/sanctuaryAmbientCatalog";
import {
    SanctuaryAmbientController,
    getSharedSanctuaryAmbientController,
    resetSharedSanctuaryAmbientControllerForTests,
} from "../src/audio/sanctuaryAmbientPlayer";
import {
    SANCTUARY_AMBIENT_STOP_REASONS,
    shouldStopSanctuaryAmbientForAppState,
} from "../src/audio/sanctuaryAmbientLifecycle";

const ROOT = resolve(".");
const AUDIO_DIR = resolve("assets/audio/sanctuaries");
const catalogSource = readFileSync(resolve("src/audio/sanctuaryAmbientCatalog.ts"), "utf8");
const modulesSource = readFileSync(resolve("src/audio/sanctuaryAmbientModules.ts"), "utf8");
const playerSource = readFileSync(resolve("src/audio/sanctuaryAmbientPlayer.ts"), "utf8");
const hubSource = readFileSync(resolve("src/components/journeys/JourneysHubScreen.tsx"), "utf8");
const widgetSource = readFileSync(resolve("src/components/journeys/QuietTogetherWidget.tsx"), "utf8");
const controlsSource = readFileSync(resolve("src/components/journeys/SanctuaryAmbientControls.tsx"), "utf8");
const helpSource = readFileSync(resolve("src/components/help/GetHelpScreen.tsx"), "utf8");
const authSource = readFileSync(resolve("src/context/AuthContext.tsx"), "utf8");
const layoutSource = readFileSync(resolve("app/_layout.tsx"), "utf8");
const scenesSource = readFileSync(resolve("app/(drawer)/scenes.tsx"), "utf8");
const appJson = readFileSync(resolve("app.json"), "utf8");
const inventory = readFileSync(resolve("assets/audio/sanctuaries/INVENTORY.md"), "utf8");

const EXPECTED_LOOPS = [
    {
        sceneIds: ["companion_cabin", "focus_hearth"],
        fileName: "Focus_Hearth_Cabin_Ganilder_Loop.mp3",
        bytes: 1653595,
        sha256: "c8e4e23dec085cb6eba32fd5ac335b7509d477538b4c685c19c95be9dcfe2dca",
        source: "https://freesound.org/people/ganilder/sounds/875072/",
    },
    {
        sceneIds: ["worry_fire"],
        fileName: "Worry_Fire_Lakeside_Embers_v3.mp3",
        bytes: 1633742,
        sha256: "1fe9ec928385882bc9acf8624beb4bb291f5259f3e0dbdaf3eb0a9c788319914",
        source: "https://freesound.org/people/SKrafft/sounds/681366/",
    },
    {
        sceneIds: ["reflection_lake"],
        fileName: "Reflection_Lake_Quiet_Dock_v1.mp3",
        bytes: 1521415,
        sha256: "3458d5e6f8848b0dedbd3f1c1ff034855de45d42fcb270be92b257cd24434c29",
        source: "https://freesound.org/people/TRP/sounds/573191/",
    },
    {
        sceneIds: ["cozy_desk", "rainlight-study", "rainlight_study"],
        fileName: "Cozy_Desk_MaxOnStims_Rain_Loop.mp3",
        bytes: 1889218,
        sha256: "236d26ca1c8aba9bb745261bb54903985dccc1b79e3f69cc946e68582af26adc",
        source: "https://freesound.org/people/MaxOnStims/sounds/885002/",
    },
];

function sha256File(path) {
    return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function createFakeAdapter(options = {}) {
    const loads = [];
    const handles = [];
    let nextId = 1;
    const adapter = {
        configured: false,
        async configure() {
            adapter.configured = true;
        },
        async loadAndPlay(moduleId, volume) {
            const load = {
                id: nextId++,
                moduleId,
                volume,
                stopped: false,
                unloaded: false,
            };
            loads.push(load);
            if (options.failLoad) {
                throw new Error("load failed");
            }
            if (options.delayMs) {
                await new Promise((resolveDelay) => setTimeout(resolveDelay, options.delayMs));
            }
            if (options.hold) {
                await options.hold;
            }
            const handle = {
                id: load.id,
                async play() {
                    load.started = true;
                },
                async stop() {
                    load.stopped = true;
                },
                async unload() {
                    load.unloaded = true;
                },
                async setVolume(nextVolume) {
                    if (options.holdVolume) {
                        await options.holdVolume;
                    }
                    if (options.failVolume) {
                        throw new Error("volume failed");
                    }
                    load.volume = nextVolume;
                },
            };
            handles.push(handle);
            return handle;
        },
    };
    return { adapter, loads, handles };
}

test("all four approved sanctuary loops are bundled, hashed, and mapped", () => {
    expect(SANCTUARY_AMBIENT_LOOPS).toHaveLength(4);
    for (const expected of EXPECTED_LOOPS) {
        const filePath = resolve(AUDIO_DIR, expected.fileName);
        expect(existsSync(filePath)).toBe(true);
        expect(statSync(filePath).size).toBe(expected.bytes);
        expect(sha256File(filePath)).toBe(expected.sha256);
        expect(modulesSource).toContain(
            `require("../../assets/audio/sanctuaries/${expected.fileName}")`,
        );
        expect(inventory).toContain(expected.fileName);
        expect(inventory).toContain(expected.sha256);
        expect(inventory).toContain(expected.source);
        expect(inventory).toContain("CC0 1.0");
        for (const sceneId of expected.sceneIds) {
            const loop = resolveSanctuaryAmbientLoop(sceneId);
            expect(loop?.fileName).toBe(expected.fileName);
            expect(loop?.sha256).toBe(expected.sha256);
            expect(sanctuaryHasApprovedAmbientLoop(sceneId)).toBe(true);
        }
    }
    expect(inventory).toContain("https://freesound.org/people/LizzBitzz/sounds/766127/");
    expect(inventory).toContain("https://freesound.org/people/TRP/sounds/573163/");
    expect(inventory).not.toMatch(/—/);
    expect(inventory).not.toMatch(/\/Users\/|\/home\/|C:\\\\/);
});

test("sanctuaries without an approved loop stay silent and never fake a track", () => {
    for (const sceneId of [
        "serenity_garden",
        "resting_room",
        "moonflower-nook",
        "twilight_garden",
        "forest",
        "unknown",
        "",
        null,
        undefined,
    ]) {
        expect(resolveSanctuaryAmbientLoop(sceneId)).toBe(null);
        expect(sanctuaryHasApprovedAmbientLoop(sceneId)).toBe(false);
    }
});

test("controller starts silent and does not load audio until play is requested", async () => {
    const { adapter, loads } = createFakeAdapter();
    const controller = new SanctuaryAmbientController(adapter, () => 1);
    expect(controller.getState()).toMatchObject({
        playing: false,
        sceneId: null,
        volume: SANCTUARY_AMBIENT_DEFAULT_VOLUME,
    });
    expect(loads).toHaveLength(0);
    expect(adapter.configured).toBe(false);
});

test("switching tracks stops the previous loop so only one owner plays", async () => {
    const { adapter, loads } = createFakeAdapter();
    const controller = new SanctuaryAmbientController(adapter, () => 1);

    expect(await controller.play("companion_cabin")).toBe(true);
    expect(controller.getState().playing).toBe(true);
    expect(controller.getState().sceneId).toBe("companion_cabin");
    expect(loads).toHaveLength(1);

    expect(await controller.play("worry_fire")).toBe(true);
    expect(loads).toHaveLength(2);
    expect(loads[0].stopped).toBe(true);
    expect(loads[0].unloaded).toBe(true);
    expect(loads[1].unloaded).toBe(false);
    expect(controller.getState().sceneId).toBe("worry_fire");
});

test("cancelled play does not record an audio error", async () => {
    let release;
    const hold = new Promise((resolveHold) => {
        release = resolveHold;
    });
    const { adapter, loads } = createFakeAdapter({ hold });
    const controller = new SanctuaryAmbientController(adapter, () => 1);

    const playPromise = controller.play("companion_cabin");
    for (let i = 0; i < 20 && loads.length === 0; i += 1) {
        await Promise.resolve();
    }
    await controller.stop("scene_exit");
    release();
    expect(await playPromise).toBe(false);
    expect(controller.getState()).toMatchObject({
        playing: false,
        lastError: null,
        lastStopReason: "scene_exit",
    });
});

test("stale volume failure does not stop a newer loop", async () => {
    let releaseVolume;
    const holdVolume = new Promise((resolveHold) => {
        releaseVolume = resolveHold;
    });
    const { adapter, loads } = createFakeAdapter({ holdVolume, failVolume: true });
    const controller = new SanctuaryAmbientController(adapter, () => 1);

    expect(await controller.play("companion_cabin")).toBe(true);
    const staleVolume = controller.setVolume(0.4);
    expect(await controller.play("worry_fire")).toBe(true);
    releaseVolume();
    await staleVolume;
    expect(controller.getState()).toMatchObject({
        playing: true,
        sceneId: "worry_fire",
        lastError: null,
    });
    expect(loads[1].unloaded).toBe(false);
});

test("volume set before playback is kept for the next opt-in", async () => {
    const { adapter, loads } = createFakeAdapter();
    const controller = new SanctuaryAmbientController(adapter, () => 1);
    await controller.setVolume(0.4);
    expect(controller.getState().volume).toBe(0.4);
    expect(await controller.play("reflection_lake")).toBe(true);
    expect(loads[0].volume).toBe(0.4);
});

test("stop during an in-flight load cancels stale playback", async () => {
    let release;
    const hold = new Promise((resolveHold) => {
        release = resolveHold;
    });
    const { adapter, loads } = createFakeAdapter({ hold });
    const controller = new SanctuaryAmbientController(adapter, () => 1);

    const playPromise = controller.play("reflection_lake");
    for (let i = 0; i < 20 && loads.length === 0; i += 1) {
        await Promise.resolve();
    }
    expect(loads).toHaveLength(1);
    await controller.stop("scene_exit");
    release();
    expect(await playPromise).toBe(false);
    expect(controller.getState().playing).toBe(false);
    expect(loads).toHaveLength(1);
    expect(loads[0].unloaded).toBe(true);
    expect(loads[0].started).not.toBe(true);
});

test("play without an approved loop stays silent and does not load audio", async () => {
    const { adapter, loads } = createFakeAdapter();
    const controller = new SanctuaryAmbientController(adapter, () => 1);
    expect(await controller.play("serenity_garden")).toBe(false);
    expect(controller.getState().playing).toBe(false);
    expect(loads).toHaveLength(0);
});

test("load or play rejection leaves the controller off", async () => {
    const { adapter } = createFakeAdapter({ failLoad: true });
    const controller = new SanctuaryAmbientController(adapter, () => 1);
    expect(await controller.play("companion_cabin")).toBe(false);
    expect(controller.getState()).toMatchObject({
        playing: false,
        sceneId: null,
        lastError: "unavailable",
    });
});

test("intentional stop clears a previous audio error", async () => {
    const { adapter } = createFakeAdapter({ failLoad: true });
    const controller = new SanctuaryAmbientController(adapter, () => 1);
    expect(await controller.play("companion_cabin")).toBe(false);
    expect(controller.getState().lastError).toBe("unavailable");
    await controller.stop("scene_exit");
    expect(controller.getState()).toMatchObject({
        playing: false,
        lastError: null,
        lastStopReason: "scene_exit",
    });
});

test("lifecycle helpers stop for scene exit, Get Help, background, and sign-out", async () => {
    expect(SANCTUARY_AMBIENT_STOP_REASONS).toEqual([
        "scene_exit",
        "get_help",
        "app_background",
        "sign_out",
        "account_switch",
        "audio_error",
    ]);
    expect(shouldStopSanctuaryAmbientForAppState("active")).toBe(false);
    expect(shouldStopSanctuaryAmbientForAppState("background")).toBe(true);
    expect(shouldStopSanctuaryAmbientForAppState("inactive")).toBe(true);

    const { adapter, loads } = createFakeAdapter();
    resetSharedSanctuaryAmbientControllerForTests(adapter);
    const shared = getSharedSanctuaryAmbientController();
    expect(await shared.play("cozy_desk")).toBe(true);

    for (const reason of ["scene_exit", "get_help", "app_background", "sign_out", "account_switch"]) {
        expect(await shared.play("companion_cabin")).toBe(true);
        await shared.stop(reason);
        expect(shared.getState().playing).toBe(false);
        expect(loads.at(-1).unloaded).toBe(true);
    }
});

test("Journeys, Get Help, auth, and app layout wire silence-by-default lifecycle", () => {
    expect(hubSource).toContain("useSanctuaryAmbient");
    expect(hubSource).toContain("selectedDest");
    expect(hubSource).not.toContain('play("beach_waves"');
    expect(hubSource).toContain("stopSanctuaryAmbient");
    expect(controlsSource).toContain("Ambient sound");
    expect(widgetSource).toContain("SanctuaryAmbientControls");
    expect(widgetSource).not.toContain("Ambient waves");
    expect(controlsSource).toContain("accessibilityRole=\"switch\"");
    expect(controlsSource).toContain("minHeight: 48");
    expect(controlsSource).toContain("volume");
    expect(helpSource).toContain("stopSanctuaryAmbient");
    expect(helpSource).toContain("get_help");
    expect(authSource).toContain("stopSanctuaryAmbient");
    expect(authSource).toContain("sign_out");
    expect(layoutSource).toContain("SanctuaryAmbientLifecycle");
    expect(scenesSource).toContain("rainlight-study");
    expect(scenesSource).toContain("cozy_desk");
    const hookSource = readFileSync(resolve("src/hooks/useSanctuaryAmbient.ts"), "utf8");
    expect(hookSource).toContain('lastError === "unavailable"');
    expect(hookSource).toContain('lastStopReason === "audio_error"');
    expect(playerSource).toContain('reason === "audio_error" ? this.state.lastError : null');
    expect(hookSource).toContain("pendingRef");
    expect(hookSource).toContain("state.sceneId !== sceneIdRef.current");
    expect(hookSource).toContain("subscribe(syncFromController)");
    expect(authSource).toContain("Promise.race");
    expect(playerSource).toContain("generation");
    expect(playerSource).toContain("this.handle !== handle");
    expect(playerSource).toContain("shouldPlay: false");
    expect(playerSource).toContain("await handle.play()");
    expect(playerSource).toContain("staysActiveInBackground: false");
    expect(playerSource).toContain("allowsRecordingIOS: false");
    expect(catalogSource).not.toMatch(/https?:\/\/freesound\.org\/.*\.mp3/);
    expect(modulesSource).not.toContain("http");
});

test("feature flags stay off and app config adds no mic or background audio permissions", () => {
    expect(VOICE_ENABLED).toBe(false);
    expect(BETA_PAYMENTS_ENABLED).toBe(false);
    expect(appJson).not.toMatch(/RECORD_AUDIO|MICROPHONE|UIBackgroundModes|FOREGROUND_SERVICE_MEDIA/);
    expect(appJson).not.toContain("expo-av");
    const parsed = JSON.parse(appJson);
    expect(parsed.expo.android.permissions).toEqual(["android.permission.INTERNET"]);
    expect(parsed.expo.ios?.infoPlist?.UIBackgroundModes).toBeUndefined();
    expect(parsed.expo.ios?.infoPlist?.NSMicrophoneUsageDescription).toBeUndefined();
});

test("UI copy for sanctuary audio stays free of em-dashes", () => {
    const sources = [hubSource, widgetSource, controlsSource, inventory].join("\n");
    expect(sources).not.toMatch(/—/);
});
