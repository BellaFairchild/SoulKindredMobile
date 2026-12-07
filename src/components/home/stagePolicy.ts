/**
 * Rules for the light home-screen cabin.
 * These functions stay free of React and three.js so they can be tested on their own.
 */

export const DPR_MIN = 1;
export const DPR_MAX = 1.5;

/** The 3D view aims for this many frames each second. It is a target, not a measurement. */
export const TARGET_FPS = 30;

/** Below this, for a couple of seconds, the phone is treated as too slow for the 3D view. */
export const SLOW_FRAME_THRESHOLD = 12;

export const SLOW_FRAME_WINDOW_SECONDS = 2;

/** How long an idle animation takes to fade in or out. Kept between 0.3 and 0.5 seconds. */
export const IDLE_FADE_SECONDS = 0.4;

/** If the graphics view never draws a frame, give up and keep the painted cabin. */
export const GL_START_TIMEOUT_MS = 8000;

export type StageMode = "avatar" | "cabin";

export type StageInput = {
  forceFallback: boolean;
  reducedMotion: boolean;
  glFailed: boolean;
  modelFailed: boolean;
  deviceSlow: boolean;
  hasModel: boolean;
};

/** Clamp a screen's pixel ratio so the 3D view stays between 1 and 1.5. */
export function clampDpr(deviceDpr: number): number {
  if (!Number.isFinite(deviceDpr)) return DPR_MIN;
  return Math.min(DPR_MAX, Math.max(DPR_MIN, deviceDpr));
}

/**
 * The phone canvas always draws at the screen's own pixel ratio.
 * Returning a number below 1 means "lay the canvas out smaller, then scale it up"
 * so a sharp phone does not render more pixels than the 1.5 cap.
 * The number is never above 1, so we do not make the picture larger than the screen.
 */
export function canvasDrawScale(nativeDpr: number): number {
  if (!Number.isFinite(nativeDpr) || nativeDpr <= 0) return 1;
  return Math.min(1, clampDpr(nativeDpr) / nativeDpr);
}

/** `demand` draws only when we ask (about 30 times a second). `never` draws nothing. */
export function canvasFrameloop(active: boolean): "demand" | "never" {
  return active ? "demand" : "never";
}

/** True when the recent frames are too slow to keep the 3D view. */
export function isFrameRateTooSlow(frames: number, elapsedSeconds: number): boolean {
  if (elapsedSeconds < SLOW_FRAME_WINDOW_SECONDS) return false;
  if (frames <= 0) return true;
  return frames / elapsedSeconds < SLOW_FRAME_THRESHOLD;
}

/**
 * Idle clips are the ones whose name contains "idle".
 * Other clips (a wave, a walk) are left alone until we know they are wanted.
 */
export function pickIdleClipName(names: readonly string[]): string | null {
  const idle = names.find((name) => name.toLowerCase().includes("idle"));
  return idle ?? null;
}

/**
 * `avatar` mounts the transparent 3D view.
 * `cabin` keeps only the painted picture, with a slow brightness pulse.
 * Reduced motion uses the painted picture so the only movement is that slow pulse.
 */
export function resolveStageMode(input: StageInput): StageMode {
  if (
    input.forceFallback ||
    input.reducedMotion ||
    input.glFailed ||
    input.modelFailed ||
    input.deviceSlow ||
    !input.hasModel
  ) {
    return "cabin";
  }
  return "avatar";
}

/** Release builds never take the developer shortcut. Either the flag or the on-screen switch counts. */
export function shouldForceFallback(isDev: boolean, flag: boolean, devToggle = false): boolean {
  return isDev && (flag || devToggle);
}
