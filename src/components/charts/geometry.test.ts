import { describe, expect, it } from "vitest";
import { compactVND, niceMax, smoothPath } from "./geometry";

describe("geometry", () => {
  it("niceMax rounds up to friendly values", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(730)).toBe(1000);
    expect(niceMax(1200)).toBe(2000);
    expect(niceMax(4100000)).toBe(5000000);
  });
  it("compactVND abbreviates", () => {
    expect(compactVND(1_500_000)).toBe("1.5tr");
    expect(compactVND(350_000)).toBe("350k");
    expect(compactVND(2_100_000_000)).toBe("2.1tỷ");
    expect(compactVND(900)).toBe("900");
  });
  it("smoothPath handles tiny inputs", () => {
    expect(smoothPath([])).toBe("");
    expect(smoothPath([{ x: 1, y: 2 }])).toBe("M1,2");
    expect(smoothPath([{ x: 0, y: 0 }, { x: 10, y: 10 }])).toMatch(/^M0\.0,0\.0 C/);
  });
});
