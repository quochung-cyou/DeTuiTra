import { describe, expect, it } from "vitest";
import { shortNames } from "./names";

const p = (id: string, displayName: string, email = "") => ({ id, displayName, email });

describe("shortNames", () => {
  it("uses the given name (last word)", () => {
    expect(shortNames([p("a", "Nguyễn Văn Hùng"), p("b", "Trần Thị Lan")])).toEqual({ a: "Hùng", b: "Lan" });
  });

  it("is not fooled by a shared family name (the 'everyone is Nguyễn' case)", () => {
    const r = shortNames([p("a", "Nguyễn Quốc Hùng"), p("b", "Nguyễn Thị Lan"), p("c", "Nguyễn Minh Tâm")]);
    expect(new Set(Object.values(r)).size).toBe(3);
    expect(Object.values(r).join(" ")).not.toMatch(/^Nguyễn$/);
  });

  it("grows only the colliding names", () => {
    const r = shortNames([p("a", "Nguyễn Văn Hùng"), p("b", "Lê Quốc Hùng"), p("c", "Trần Lan")]);
    expect(r.c).toBe("Lan");
    expect(r.a).not.toBe(r.b);
    expect(r.a.endsWith("Hùng") && r.b.endsWith("Hùng")).toBe(true);
  });

  it("handles one-word vs two-word collisions", () => {
    const r = shortNames([p("a", "Hùng"), p("b", "Nguyễn Hùng")]);
    expect(r).toEqual({ a: "Hùng", b: "Nguyễn Hùng" });
  });

  it("falls back to the e-mail prefix for identical full names, and survives empty names", () => {
    const r = shortNames([p("a", "Lan", "lan.a@x.dev"), p("b", "Lan", "lan.b@x.dev")]);
    expect(r.a).toBe("Lan (lan.a)");
    expect(r.b).toBe("Lan (lan.b)");
    expect(shortNames([p("a", "  ")])).toEqual({ a: "Thành viên" });
    expect(shortNames([])).toEqual({});
  });
});
