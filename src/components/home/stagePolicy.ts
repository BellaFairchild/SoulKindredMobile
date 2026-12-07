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
 * A gap this long is a pause (the app went to the background) or a one-time hitch.
 * It is not a frame the phone failed to draw.
 */
export const FRAME_GAP_SECONDS = 1;

/** Two slow stretches in a row, with no healthy stretch between them, mean the phone should drop 3D. */
export const SLOW_WINDOWS_REQUIRED = 2;

export type FrameWindow = { frames: number; elapsed: number };

export type SlowWatch = FrameWindow & {
  slowWindows: number;
  settled: boolean;
};

export function createSlowWatch(): SlowWatch {
  return { frames: 0, elapsed: 0, slowWindows: 0, settled: false };
}

/** Drop the current stretch when a single gap is a pause, so that time is not scored as slowness. */
export function noteFrame(window: FrameWindow, deltaSeconds: number): FrameWindow {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || deltaSeconds > FRAME_GAP_SECONDS) {
    return { frames: 0, elapsed: 0 };
  }
  return { frames: window.frames + 1, elapsed: window.elapsed + deltaSeconds };
}

/**
 * Watch a stream of frame gaps.
 * A healthy two-second stretch keeps the avatar.
 * One slow stretch is not enough, because loading the model can hitch once.
 * Time spent paused is thrown out and the stretch starts over.
 */
export function observeFrame(watch: SlowWatch, deltaSeconds: number): { watch: SlowWatch; tooSlow: boolean } {
  if (watch.settled) return { watch, tooSlow: false };

  const next = noteFrame(watch, deltaSeconds);
  if (next.elapsed < SLOW_FRAME_WINDOW_SECONDS) {
    return { watch: { ...watch, frames: next.frames, elapsed: next.elapsed }, tooSlow: false };
  }

  if (!isFrameRateTooSlow(next.frames, next.elapsed)) {
    return { watch: { frames: 0, elapsed: 0, slowWindows: 0, settled: true }, tooSlow: false };
  }

  const slowWindows = watch.slowWindows + 1;
  const tooSlow = slowWindows >= SLOW_WINDOWS_REQUIRED;
  return {
    watch: { frames: 0, elapsed: 0, slowWindows, settled: tooSlow },
    tooSlow,
  };
}

type GraphicsContext = {
  isContextLost?: () => boolean;
  drawingBufferWidth?: number;
} | null | undefined;

/**
 * One reading of the live graphics context.
 * The phone canvas stand-in does not emit webglcontextlost.
 * A lost context, or a drawing size that drops to nothing after it had pixels, is one bad reading.
 * One reading is not enough to give up. See `noteContextSample`.
 */
export function graphicsContextIsLost(context: GraphicsContext, seenPixels: boolean): boolean {
  if (!context) return seenPixels;
  try {
    if (typeof context.isContextLost === "function" && context.isContextLost()) return true;
  } catch {
    return true;
  }
  const width = context.drawingBufferWidth;
  return seenPixels && typeof width === "number" && width <= 0;
}

/** How often to ask the graphics context if it is still alive. Asking flushes the phone's draw queue. */
export const CONTEXT_SAMPLE_SECONDS = 0.5;

/** Lost readings in a row, while the screen is actually on, before we drop the 3D view. */
export const CONTEXT_LOST_STREAK = 3;

export type ContextWatch = {
  sinceSample: number;
  lostStreak: number;
  reported: boolean;
};

export function createContextWatch(): ContextWatch {
  return { sinceSample: 0, lostStreak: 0, reported: false };
}

/**
 * Decide whether this frame should ask the graphics context anything.
 * A pause, a hitch, or the screen being off resets the streak and does not ask.
 * Phones drop the graphics surface in the background. That is normal and must not stick.
 */
export function advanceContextWatch(
  watch: ContextWatch,
  deltaSeconds: number,
  screenActive: boolean,
): { watch: ContextWatch; shouldSample: boolean } {
  if (watch.reported) return { watch, shouldSample: false };
  if (!screenActive || !Number.isFinite(deltaSeconds) || deltaSeconds > FRAME_GAP_SECONDS) {
    return { watch: { ...watch, sinceSample: 0, lostStreak: 0 }, shouldSample: false };
  }
  if (deltaSeconds <= 0) return { watch, shouldSample: false };
  const sinceSample = watch.sinceSample + deltaSeconds;
  if (sinceSample < CONTEXT_SAMPLE_SECONDS) {
    return { watch: { ...watch, sinceSample }, shouldSample: false };
  }
  return { watch: { ...watch, sinceSample: 0 }, shouldSample: true };
}

/** Fold one reading into the streak. A healthy reading clears it. */
export function noteContextSample(watch: ContextWatch, lost: boolean): { watch: ContextWatch; failed: boolean } {
  if (watch.reported) return { watch, failed: false };
  if (!lost) return { watch: { ...watch, lostStreak: 0 }, failed: false };
  const lostStreak = watch.lostStreak + 1;
  const failed = lostStreak >= CONTEXT_LOST_STREAK;
  return { watch: { ...watch, lostStreak, reported: failed }, failed };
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
