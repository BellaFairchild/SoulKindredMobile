import {
    SANCTUARY_AMBIENT_DEFAULT_VOLUME,
    clampSanctuaryAmbientVolume,
    resolveSanctuaryAmbientLoop,
    type SanctuaryAmbientLoopId,
} from "./sanctuaryAmbientCatalog";
import type { SanctuaryAmbientStopReason } from "./sanctuaryAmbientLifecycle";

export type SanctuaryAmbientHandle = {
    stop: () => Promise<void>;
    unload: () => Promise<void>;
    setVolume: (volume: number) => Promise<void>;
};

export type SanctuaryAmbientAdapter = {
    configure: () => Promise<void>;
    loadAndPlay: (moduleId: number, volume: number) => Promise<SanctuaryAmbientHandle>;
};

export type SanctuaryAmbientState = {
    playing: boolean;
    sceneId: string | null;
    loopId: SanctuaryAmbientLoopId | null;
    volume: number;
    lastError: "unavailable" | null;
    lastStopReason: SanctuaryAmbientStopReason | null;
};

type ModuleLoader = (loopId: SanctuaryAmbientLoopId) => number;

const CALM_FOREGROUND_AUDIO_MODE = {
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: false,
    playThroughEarpieceAndroid: false,
} as const;

function createExpoAvAdapter(): SanctuaryAmbientAdapter {
    return {
        async configure() {
            const { Audio, InterruptionModeAndroid, InterruptionModeIOS } = require("expo-av") as typeof import("expo-av");
            await Audio.setAudioModeAsync({
                ...CALM_FOREGROUND_AUDIO_MODE,
                interruptionModeIOS: InterruptionModeIOS.DoNotMix,
                interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
            });
        },
        async loadAndPlay(moduleId, volume) {
            const { Audio } = require("expo-av") as typeof import("expo-av");
            const { sound } = await Audio.Sound.createAsync(moduleId, {
                isLooping: true,
                volume,
                shouldPlay: true,
            });
            return {
                async stop() {
                    await sound.stopAsync();
                },
                async unload() {
                    await sound.unloadAsync();
                },
                async setVolume(nextVolume) {
                    await sound.setVolumeAsync(nextVolume);
                },
            };
        },
    };
}

function loadBundledModule(loopId: SanctuaryAmbientLoopId): number {
    const { SANCTUARY_AMBIENT_MODULES } = require("./sanctuaryAmbientModules") as typeof import("./sanctuaryAmbientModules");
    return SANCTUARY_AMBIENT_MODULES[loopId];
}

async function unloadHandle(handle: SanctuaryAmbientHandle | null): Promise<void> {
    if (!handle) return;
    try {
        await handle.stop();
    } catch {
        // Keep unloading even if stop fails.
    }
    try {
        await handle.unload();
    } catch {
        // Ignore cleanup errors so a later stop still completes.
    }
}

export class SanctuaryAmbientController {
    private adapter: SanctuaryAmbientAdapter;
    private loadModule: ModuleLoader;
    private handle: SanctuaryAmbientHandle | null = null;
    private generation = 0;
    private configured = false;
    private state: SanctuaryAmbientState = {
        playing: false,
        sceneId: null,
        loopId: null,
        volume: SANCTUARY_AMBIENT_DEFAULT_VOLUME,
        lastError: null,
        lastStopReason: null,
    };

    constructor(adapter?: SanctuaryAmbientAdapter, loadModule: ModuleLoader = loadBundledModule) {
        this.adapter = adapter ?? createExpoAvAdapter();
        this.loadModule = loadModule;
    }

    getState(): SanctuaryAmbientState {
        return { ...this.state };
    }

    async play(sceneId: string, volume = this.state.volume): Promise<boolean> {
        const loop = resolveSanctuaryAmbientLoop(sceneId);
        const nextVolume = clampSanctuaryAmbientVolume(volume);
        const generation = ++this.generation;
        await this.unloadCurrent();
        if (generation !== this.generation) return false;

        this.state = {
            ...this.state,
            playing: false,
            sceneId: null,
            loopId: null,
            volume: nextVolume,
            lastError: null,
        };

        if (!loop) return false;

        try {
            if (!this.configured) {
                await this.adapter.configure();
                this.configured = true;
            }
            if (generation !== this.generation) return false;

            const moduleId = this.loadModule(loop.id);
            const handle = await this.adapter.loadAndPlay(moduleId, nextVolume);
            if (generation !== this.generation) {
                await unloadHandle(handle);
                return false;
            }
            this.handle = handle;
            const latestVolume = this.state.volume;
            this.state = {
                playing: true,
                sceneId,
                loopId: loop.id,
                volume: latestVolume,
                lastError: null,
                lastStopReason: null,
            };
            if (latestVolume !== nextVolume) {
                await handle.setVolume(latestVolume);
            }
            if (generation !== this.generation) {
                await unloadHandle(handle);
                if (this.handle === handle) this.handle = null;
                return false;
            }
            return true;
        } catch {
            if (generation !== this.generation) return false;
            await this.unloadCurrent();
            this.state = {
                ...this.state,
                playing: false,
                sceneId: null,
                loopId: null,
                lastError: "unavailable",
                lastStopReason: "audio_error",
            };
            return false;
        }
    }

    async setVolume(volume: number): Promise<void> {
        const nextVolume = clampSanctuaryAmbientVolume(volume);
        this.state = { ...this.state, volume: nextVolume };
        const handle = this.handle;
        const generation = this.generation;
        if (!handle) return;
        try {
            await handle.setVolume(nextVolume);
        } catch {
            if (generation !== this.generation || this.handle !== handle) return;
            await this.stop("audio_error");
            this.state = { ...this.state, lastError: "unavailable" };
        }
    }

    async stop(reason: SanctuaryAmbientStopReason = "scene_exit"): Promise<void> {
        this.generation += 1;
        this.state = {
            ...this.state,
            playing: false,
            sceneId: null,
            loopId: null,
            lastStopReason: reason,
        };
        await this.unloadCurrent();
    }

    private async unloadCurrent(): Promise<void> {
        const current = this.handle;
        this.handle = null;
        await unloadHandle(current);
    }
}

let sharedController: SanctuaryAmbientController | null = null;

export function getSharedSanctuaryAmbientController(): SanctuaryAmbientController {
    if (!sharedController) {
        sharedController = new SanctuaryAmbientController();
    }
    return sharedController;
}

export function resetSharedSanctuaryAmbientControllerForTests(
    adapter: SanctuaryAmbientAdapter,
    loadModule: ModuleLoader = () => 1,
): SanctuaryAmbientController {
    sharedController = new SanctuaryAmbientController(adapter, loadModule);
    return sharedController;
}

export async function stopSanctuaryAmbient(
    reason: SanctuaryAmbientStopReason = "scene_exit",
): Promise<void> {
    await getSharedSanctuaryAmbientController().stop(reason);
}

export async function playSanctuaryAmbient(sceneId: string, volume?: number): Promise<boolean> {
    return getSharedSanctuaryAmbientController().play(sceneId, volume);
}
