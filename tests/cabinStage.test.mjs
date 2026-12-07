import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { companionModel } from "../src/components/home/companionModel.ts";
import {
  DPR_MAX,
  DPR_MIN,
  IDLE_FADE_SECONDS,
  SLOW_FRAME_THRESHOLD,
  TARGET_FPS,
  canvasDrawScale,
  canvasFrameloop,
  clampDpr,
  isFrameRateTooSlow,
  pickIdleClipName,
  resolveStageMode,
  shouldForceFallback,
} from "../src/components/home/stagePolicy.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

describe("stage policy", () => {
  it("keeps the pixel ratio between 1 and 1.5", () => {
    assert.equal(DPR_MIN, 1);
    assert.equal(DPR_MAX, 1.5);
    assert.equal(clampDpr(3), 1.5);
    assert.equal(clampDpr(2), 1.5);
    assert.equal(clampDpr(1.25), 1.25);
    assert.equal(clampDpr(1), 1);
    assert.equal(clampDpr(0.5), 1);
    assert.equal(clampDpr(Number.NaN), 1);
  });

  it("shrinks the drawing view on sharp screens and never enlarges it", () => {
    assert.equal(canvasDrawScale(3), 0.5);
    assert.equal(canvasDrawScale(2), 0.75);
    assert.equal(canvasDrawScale(1.5), 1);
    assert.equal(canvasDrawScale(1), 1);
    assert.equal(canvasDrawScale(0.5), 1);
  });

  it("aims the 3D view at 30 frames and pauses it when the screen is not active", () => {
    assert.equal(TARGET_FPS, 30);
    assert.equal(canvasFrameloop(true), "demand");
    assert.equal(canvasFrameloop(false), "never");
    assert.ok(SLOW_FRAME_THRESHOLD < TARGET_FPS);
    assert.equal(isFrameRateTooSlow(60, 2), false);
    assert.equal(isFrameRateTooSlow(10, 2), true);
    assert.equal(isFrameRateTooSlow(1, 0.2), false);
  });

  it("fades idle clips within a third to a half of a second", () => {
    assert.ok(IDLE_FADE_SECONDS >= 0.3);
    assert.ok(IDLE_FADE_SECONDS <= 0.5);
  });

  it("plays an idle clip only when the model has one", () => {
    assert.equal(pickIdleClipName(["Walk", "Idle"]), "Idle");
    assert.equal(pickIdleClipName(["mixamo.com|idle"]), "mixamo.com|idle");
    assert.equal(pickIdleClipName(["Wave", "Talk"]), null);
    assert.equal(pickIdleClipName([]), null);
  });

  it("shows only the painted cabin when 3D is unsafe or missing", () => {
    const ready = {
      forceFallback: false,
      reducedMotion: false,
      glFailed: false,
      modelFailed: false,
      deviceSlow: false,
      hasModel: true,
    };
    assert.equal(resolveStageMode(ready), "avatar");
    for (const key of ["forceFallback", "reducedMotion", "glFailed", "modelFailed", "deviceSlow"]) {
      assert.equal(resolveStageMode({ ...ready, [key]: true }), "cabin");
    }
    assert.equal(resolveStageMode({ ...ready, hasModel: false }), "cabin");
  });

  it("lets a developer force the cabin, and ignores that switch in a release build", () => {
    assert.equal(shouldForceFallback(true, true, false), true);
    assert.equal(shouldForceFallback(true, false, true), true);
    assert.equal(shouldForceFallback(true, false, false), false);
    assert.equal(shouldForceFallback(false, true, true), false);
  });
});

describe("companion model source", () => {
  it("does not point at a downloaded avatar", () => {
    assert.equal(companionModel, null);
    const source = read("src/components/home/companionModel.ts");
    assert.equal(/https?:\/\//.test(source), false);
    assert.equal(/readyplayer/i.test(source), false);
    assert.match(source, /require\(/);
  });
});

describe("home screen wiring", () => {
  it("puts the stage on the home screen and drops the grey debug cover", () => {
    const home = read("app/(drawer)/(tabs)/index.tsx");
    assert.match(home, /CompanionStage/);
    assert.equal(home.includes("CabinScene"), false);
    assert.equal(home.includes("DISABLED for Debugging Grey Screen"), false);
    assert.equal(home.includes("backgroundColor: theme.primary"), false);
    assert.equal(/readyplayer|models\.readyplayer/i.test(home), false);
  });

  it("describes the stage for screen readers", () => {
    const stage = read("src/components/home/CompanionStage.tsx");
    const web = read("src/components/home/CompanionStage.web.tsx");
    assert.match(stage, /Your companion is waiting in the cabin/);
    assert.match(web, /Your companion is waiting in the cabin/);
  });

  it("keeps the browser cabin as a simple picture", () => {
    const webCabin = read("src/components/livingWorld/CabinScene.web.tsx");
    assert.match(webCabin, /cabin_final\.png/);
    assert.equal(webCabin.includes("@react-three"), false);
    const webStage = read("src/components/home/CompanionStage.web.tsx");
    assert.match(webStage, /cabin_final\.png|CabinBackdrop/);
    assert.equal(webStage.includes("@react-three"), false);
  });
});

describe("voice code stays clear of three.js", () => {
  it("reads the volume helper from its own file", () => {
    const voice = read("src/utils/voiceService.ts");
    const analyzer = read("src/components/chat/VoiceAnalyzer.ts");
    const companion = read("src/components/chat/Companion3D.tsx");
    assert.match(voice, /VoiceAnalyzer/);
    assert.equal(voice.includes("Companion3D"), false);
    assert.equal(voice.includes("three"), false);
    assert.equal(/from ['"]three['"]/.test(analyzer), false);
    assert.equal(/@react-three/.test(analyzer), false);
    assert.equal(companion.includes("export const VoiceAnalyzer"), false);
  });
});
