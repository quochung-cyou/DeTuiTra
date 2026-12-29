import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canVibrate, feedback, isHapticsOn, isSoundOn, resetFeedbackForTests, setHapticsOn, setSoundOn, subscribeFeedback } from "./feedback";

function stubStorage() {
  const m = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) });
  return m;
}

describe("feedback", () => {
  beforeEach(() => { vi.useFakeTimers(); resetFeedbackForTests(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("defaults sound and haptics to on, persists and notifies changes", () => {
    const store = stubStorage();
    expect(isSoundOn()).toBe(true);
    expect(isHapticsOn()).toBe(true);
    const cb = vi.fn();
    const off = subscribeFeedback(cb);
    setSoundOn(false);
    setHapticsOn(false);
    expect(store.get("detuitra.sound")).toBe("off");
    expect(store.get("detuitra.haptics")).toBe("off");
    expect(isSoundOn()).toBe(false);
    expect(cb).toHaveBeenCalledTimes(2);
    off();
    setSoundOn(true);
    expect(cb).toHaveBeenCalledTimes(2);
    expect(store.get("detuitra.sound")).toBe("on");
  });

  it("never throws without AudioContext, window or vibrate", () => {
    stubStorage();
    expect(canVibrate()).toBe(false);
    expect(() => { feedback.tap(); feedback.select(false); feedback.success(); feedback.coin(); feedback.error(); feedback.undo(); }).not.toThrow();
  });

  it("vibrates with the right pattern, throttles repeats and honours the haptics switch", () => {
    stubStorage();
    const vibrate = vi.fn();
    vi.stubGlobal("navigator", { vibrate });
    feedback.success();
    expect(vibrate).toHaveBeenLastCalledWith([12, 40, 18]);
    feedback.tap();
    feedback.tap(); // inside the 40ms gap
    expect(vibrate).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(50);
    feedback.tap();
    expect(vibrate).toHaveBeenCalledTimes(3);
    setHapticsOn(false);
    vi.advanceTimersByTime(50);
    feedback.error();
    expect(vibrate).toHaveBeenCalledTimes(3);
  });
});
