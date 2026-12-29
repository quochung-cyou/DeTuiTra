/**
 * Sound + haptic feedback, synthesised with the Web Audio API (no audio files).
 * Design rules: quiet (master 0.2 into a limiter), short (20-500ms), 1-6.5kHz sparkle, click-free envelopes
 * (fast attack + exponential decay), never repeats faster than MIN_GAP, and always optional (settings below).
 * Everything is a silent no-op when AudioContext / navigator.vibrate are missing (tests, SSR, iOS vibrate).
 */
export type FeedbackName = "tap" | "select" | "success" | "coin" | "error" | "undo";

const SOUND_KEY = "detuitra.sound";
const HAPTICS_KEY = "detuitra.haptics";
const MIN_GAP_MS = 40;
const MASTER_GAIN = 0.2;

const listeners = new Set<() => void>();
const readFlag = (key: string): boolean => {
  try { return localStorage.getItem(key) !== "off"; } catch { return true; }
};
const writeFlag = (key: string, on: boolean): void => {
  try { localStorage.setItem(key, on ? "on" : "off"); } catch { /* storage blocked: keep going */ }
  listeners.forEach((l) => l());
};

export const isSoundOn = (): boolean => readFlag(SOUND_KEY);
export const isHapticsOn = (): boolean => readFlag(HAPTICS_KEY);
export const setSoundOn = (on: boolean): void => writeFlag(SOUND_KEY, on);
export const setHapticsOn = (on: boolean): void => writeFlag(HAPTICS_KEY, on);
export const subscribeFeedback = (cb: () => void): (() => void) => { listeners.add(cb); return () => listeners.delete(cb); };
export const canVibrate = (): boolean => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

const HAPTIC: Record<FeedbackName, number | number[]> = {
  tap: 8,
  select: 10,
  success: [12, 40, 18],
  coin: [6, 30, 6, 30, 10],
  error: [30, 40, 30],
  undo: 14,
};

const reducedMotion = (): boolean =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- audio engine (one shared context, created lazily) ----
interface Engine { ctx: AudioContext; out: GainNode }
let engine: Engine | null = null;
let unlocked = false;
let pendingCoin = false;

function getEngine(): Engine | null {
  if (engine) return engine;
  if (typeof window === "undefined") return null;
  const Ctor: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    const ctx = new Ctor();
    const limiter = ctx.createDynamicsCompressor(); // brick-wall-ish limiter: nothing can clip
    limiter.threshold.value = -10; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.002; limiter.release.value = 0.1;
    const out = ctx.createGain();
    out.gain.value = MASTER_GAIN;
    out.connect(limiter).connect(ctx.destination);
    engine = { ctx, out };
    return engine;
  } catch { return null; }
}

/** First user gesture unlocks audio (autoplay policy; iOS also needs resume() inside the gesture). */
function unlock(): void {
  unlocked = true;
  const e = getEngine();
  if (e && e.ctx.state !== "running") e.ctx.resume().catch(() => undefined);
  if (pendingCoin) { pendingCoin = false; feedback.coin(); }
}
if (typeof window !== "undefined") {
  for (const ev of ["pointerdown", "keydown", "touchend"] as const) window.addEventListener(ev, unlock, { passive: true, capture: true });
}

interface Tone { f: number; at?: number; dur: number; peak: number; type?: OscillatorType; glideTo?: number }

/** One enveloped oscillator: 3ms linear attack, exponential decay to silence (no clicks). */
function tone(e: Engine, t0: number, { f, at = 0, dur, peak, type = "sine", glideTo }: Tone): void {
  const { ctx, out } = e;
  const start = t0 + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, start + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** A struck-metal note: fundamental + inharmonic partials (2.76x, 5.4x) that die faster. */
const bell = (e: Engine, t0: number, f: number, at: number, dur: number, peak: number): void => {
  tone(e, t0, { f, at, dur, peak });
  tone(e, t0, { f: f * 2.76, at, dur: dur * 0.45, peak: peak * 0.35, type: "triangle" });
  tone(e, t0, { f: f * 5.4, at, dur: dur * 0.18, peak: peak * 0.18 });
};

const jitter = (cents: number): number => 2 ** (((Math.random() * 2 - 1) * cents) / 1200);

const VOICES: Record<FeedbackName, (e: Engine, t: number) => void> = {
  // 28ms soft tick
  tap: (e, t) => tone(e, t, { f: 1500, dur: 0.028, peak: 0.28, type: "triangle" }),
  // short rising blip (on); select(false) uses the descending pair
  select: (e, t) => { tone(e, t, { f: 740, dur: 0.05, peak: 0.3 }); tone(e, t, { f: 988, at: 0.045, dur: 0.07, peak: 0.3 }); },
  // coin-chime C6 E6 G6, ~480ms
  success: (e, t) => { bell(e, t, 1046.5, 0, 0.26, 0.34); bell(e, t, 1318.5, 0.09, 0.26, 0.34); bell(e, t, 1568, 0.18, 0.34, 0.38); },
  // three quick coin plinks with slight random pitch, ~260ms
  coin: (e, t) => {
    [0, 0.075, 0.15].forEach((at, i) => {
      const f = (2300 + i * 380) * jitter(60);
      tone(e, t, { f, at, dur: 0.11, peak: 0.26 });
      tone(e, t, { f: f * 1.51 * jitter(25), at, dur: 0.08, peak: 0.14, type: "triangle" });
      tone(e, t, { f: f * 2.42 * jitter(25), at, dur: 0.05, peak: 0.08 });
    });
  },
  // soft low double blip
  error: (e, t) => { tone(e, t, { f: 330, dur: 0.07, peak: 0.34, type: "triangle" }); tone(e, t, { f: 294, at: 0.095, dur: 0.09, peak: 0.34, type: "triangle" }); },
  // soft descending glide
  undo: (e, t) => tone(e, t, { f: 720, glideTo: 420, dur: 0.15, peak: 0.3 }),
};
const VOICE_OFF = (e: Engine, t: number): void => { tone(e, t, { f: 988, dur: 0.05, peak: 0.28 }); tone(e, t, { f: 740, at: 0.045, dur: 0.07, peak: 0.28 }); };

const lastAt: Partial<Record<FeedbackName, number>> = {};

function fire(name: FeedbackName, voice?: (e: Engine, t: number) => void): void {
  try {
    const now = Date.now();
    if (now - (lastAt[name] ?? 0) < MIN_GAP_MS) return;
    lastAt[name] = now;

    if (isHapticsOn() && canVibrate() && !reducedMotion()) navigator.vibrate(HAPTIC[name]);

    if (!isSoundOn()) return;
    if (!unlocked) { // browsers refuse audio before the first gesture: the welcome coin waits for it, the rest just skip
      if (name === "coin") { pendingCoin = true; delete lastAt.coin; }
      return;
    }
    const e = getEngine();
    if (!e) return;
    const play = () => (voice ?? VOICES[name])(e, e.ctx.currentTime + 0.005);
    if (e.ctx.state === "running") play();
    else e.ctx.resume().then(play).catch(() => undefined);
  } catch { /* feedback must never break the app */ }
}

export const feedback = {
  tap: (): void => fire("tap"),
  /** Pitched on/off pair for switches and checkboxes. */
  select: (on = true): void => fire("select", on ? undefined : VOICE_OFF),
  success: (): void => fire("success"),
  coin: (): void => fire("coin"),
  error: (): void => fire("error"),
  undo: (): void => fire("undo"),
};

/** Test helper: forget throttle/engine state. */
export function resetFeedbackForTests(): void {
  engine = null; unlocked = false; pendingCoin = false;
  (Object.keys(lastAt) as FeedbackName[]).forEach((k) => delete lastAt[k]);
}
