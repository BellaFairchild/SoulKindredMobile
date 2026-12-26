export const SANCTUARY_AMBIENT_STOP_REASONS = [
    "scene_exit",
    "get_help",
    "app_background",
    "sign_out",
    "account_switch",
    "audio_error",
] as const;

export type SanctuaryAmbientStopReason = (typeof SANCTUARY_AMBIENT_STOP_REASONS)[number];

export function shouldStopSanctuaryAmbientForAppState(nextState: string | null | undefined): boolean {
    return nextState !== "active";
}
