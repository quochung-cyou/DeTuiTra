import { describe, expect, it } from "vitest";
import { categoryById, guessCategory } from "./categories";

describe("guessCategory", () => {
  it.each([
    ["Ăn trưa cơm tấm", "food"],
    ["Grab về nhà", "transport"],
    ["Tiền nhà tháng 3", "home"],
    ["Xem phim Avengers", "fun"],
    ["Khách sạn Đà Lạt", "travel"],
  ])("%s -> %s", (text, id) => expect(guessCategory(text)).toBe(id));

  it("returns undefined for unknown text", () => {
    expect(guessCategory("abc xyz")).toBeUndefined();
    expect(guessCategory("")).toBeUndefined();
  });
  it("looks up by id", () => {
    expect(categoryById("food")?.label).toBe("Ăn uống");
    expect(categoryById("nope")).toBeUndefined();
  });
});
