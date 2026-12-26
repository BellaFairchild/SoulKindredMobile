/**
 * Owner-approved CC0 sanctuary ambient loops. Pure metadata so tests and UI
 * can resolve tracks without booting native audio.
 */

export const SANCTUARY_AMBIENT_DEFAULT_VOLUME = 0.22;

export type SanctuaryAmbientLoopId =
    | "companion_cabin"
    | "worry_fire"
    | "reflection_lake"
    | "cozy_desk";

export type SanctuaryAmbientLoop = {
    id: SanctuaryAmbientLoopId;
    sceneIds: readonly string[];
    title: string;
    fileName: string;
    relativePath: string;
    durationSeconds: number;
    bytes: number;
    sha256: string;
};

export const SANCTUARY_AMBIENT_LOOPS: readonly SanctuaryAmbientLoop[] = [
    {
        id: "companion_cabin",
        sceneIds: ["companion_cabin", "focus_hearth"],
        title: "Focus Hearth",
        fileName: "Focus_Hearth_Cabin_Ganilder_Loop.mp3",
        relativePath: "assets/audio/sanctuaries/Focus_Hearth_Cabin_Ganilder_Loop.mp3",
        durationSeconds: 82.625,
        bytes: 1653595,
        sha256: "c8e4e23dec085cb6eba32fd5ac335b7509d477538b4c685c19c95be9dcfe2dca",
    },
    {
        id: "worry_fire",
        sceneIds: ["worry_fire"],
        title: "Lakeside Embers",
        fileName: "Worry_Fire_Lakeside_Embers_v3.mp3",
        relativePath: "assets/audio/sanctuaries/Worry_Fire_Lakeside_Embers_v3.mp3",
        durationSeconds: 81.621,
        bytes: 1633742,
        sha256: "1fe9ec928385882bc9acf8624beb4bb291f5259f3e0dbdaf3eb0a9c788319914",
    },
    {
        id: "reflection_lake",
        sceneIds: ["reflection_lake"],
        title: "Quiet Dock",
        fileName: "Reflection_Lake_Quiet_Dock_v1.mp3",
        relativePath: "assets/audio/sanctuaries/Reflection_Lake_Quiet_Dock_v1.mp3",
        durationSeconds: 76,
        bytes: 1521415,
        sha256: "3458d5e6f8848b0dedbd3f1c1ff034855de45d42fcb270be92b257cd24434c29",
    },
    {
        id: "cozy_desk",
        sceneIds: ["cozy_desk", "rainlight-study", "rainlight_study"],
        title: "Rainlight Study",
        fileName: "Cozy_Desk_MaxOnStims_Rain_Loop.mp3",
        relativePath: "assets/audio/sanctuaries/Cozy_Desk_MaxOnStims_Rain_Loop.mp3",
        durationSeconds: 118,
        bytes: 1889218,
        sha256: "236d26ca1c8aba9bb745261bb54903985dccc1b79e3f69cc946e68582af26adc",
    },
];

const LOOP_BY_SCENE_ID: Record<string, SanctuaryAmbientLoop> = {};
for (const loop of SANCTUARY_AMBIENT_LOOPS) {
    for (const sceneId of loop.sceneIds) {
        LOOP_BY_SCENE_ID[sceneId] = loop;
    }
}

export function resolveSanctuaryAmbientLoop(
    sceneId: string | null | undefined,
): SanctuaryAmbientLoop | null {
    if (!sceneId) return null;
    return LOOP_BY_SCENE_ID[sceneId] ?? null;
}

export function sanctuaryHasApprovedAmbientLoop(sceneId: string | null | undefined): boolean {
    return resolveSanctuaryAmbientLoop(sceneId) !== null;
}

export function clampSanctuaryAmbientVolume(volume: number): number {
    if (!Number.isFinite(volume)) return SANCTUARY_AMBIENT_DEFAULT_VOLUME;
    return Math.min(1, Math.max(0, volume));
}
