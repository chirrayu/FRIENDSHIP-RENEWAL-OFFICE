"use client";

/**
 * Lightweight, zero-asset Web Audio synthesizer for optional FRO interface sounds.
 * Disabled by default; never autoplays without explicit user toggle + interaction.
 */

export type SoundEffect =
  | "click"
  | "stamp"
  | "notification"
  | "success"
  | "reject"
  | "copy";

export const SOUND_STORAGE_KEY = "fro_sound_enabled";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundEnabledStored(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setSoundEnabledStored(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage restriction errors
  }
}

/**
 * Plays a short, restrained synthesized UI sound effect when enabled.
 */
export function playFROSounds(effect: SoundEffect, force = false): void {
  if (typeof window === "undefined") return;
  if (!force && !isSoundEnabledStored()) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches && !force) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  try {
    switch (effect) {
      case "click": {
        tone(ctx, 520, 280, now, 0.045, "triangle", 0.05);
        break;
      }
      case "copy": {
        tone(ctx, 740, 920, now, 0.05, "sine", 0.045);
        tone(ctx, 980, 1180, now + 0.055, 0.05, "sine", 0.04);
        break;
      }
      case "stamp": {
        tone(ctx, 170, 58, now, 0.12, "triangle", 0.14);
        tone(ctx, 420, 190, now + 0.02, 0.06, "square", 0.04);
        break;
      }
      case "notification": {
        tone(ctx, 660, 660, now, 0.07, "sine", 0.05);
        tone(ctx, 880, 880, now + 0.08, 0.09, "sine", 0.055);
        break;
      }
      case "success": {
        tone(ctx, 523.25, 523.25, now, 0.08, "triangle", 0.06);
        tone(ctx, 659.25, 659.25, now + 0.08, 0.08, "triangle", 0.06);
        tone(ctx, 783.99, 1046.5, now + 0.16, 0.18, "triangle", 0.07);
        break;
      }
      case "reject": {
        tone(ctx, 320, 210, now, 0.11, "sawtooth", 0.045);
        tone(ctx, 210, 145, now + 0.11, 0.14, "sawtooth", 0.04);
        break;
      }
    }
  } catch {
    // Ignore audio context edge failures
  }
}

function tone(
  ctx: AudioContext,
  startFreq: number,
  endFreq: number,
  startTime: number,
  duration: number,
  type: OscillatorType,
  peakGain: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(20, endFreq),
    startTime + duration
  );

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}
