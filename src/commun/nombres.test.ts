import { describe, expect, it } from "vitest";
import { accepte, ecrireNombre, lireNombre } from "./nombres";

describe("lireNombre", () => {
  it("lit les écritures françaises", () => {
    expect(lireNombre("15 000 €")).toBe(15000);
    expect(lireNombre("15 000")).toBe(15000);
    expect(lireNombre("0,04")).toBe(0.04);
    expect(lireNombre("0.04")).toBe(0.04);
    expect(lireNombre("−1,87")).toBe(-1.87);
    expect(lireNombre("-0,03")).toBe(-0.03);
    expect(lireNombre("4 c")).toBe(4);
    expect(lireNombre("+0,01")).toBe(0.01);
  });
  it("refuse ce qui n'est pas un nombre", () => {
    expect(lireNombre("abc")).toBeNull();
    expect(lireNombre("1,2,3")).toBeNull();
    expect(lireNombre("")).toBeNull();
  });
});

describe("ecrireNombre", () => {
  it("écrit à la française", () => {
    expect(ecrireNombre(15000)).toBe("15 000");
    expect(ecrireNombre(0.04)).toBe("0,04");
    expect(ecrireNombre(-28 / 15)).toBe("−1,87");
    expect(ecrireNombre(22848, 2, true)).toBe("22 848,00");
  });
});

describe("accepte", () => {
  it("tolérance relative de 1 %", () => {
    expect(accepte(321780 * 1.009, 321780, { valeur: 1, relative: true })).toBe(true);
    expect(accepte(321780 * 1.02, 321780, { valeur: 1, relative: true })).toBe(false);
  });
  it("tolérance absolue et signe libre", () => {
    expect(accepte(1.87, -28 / 15, { valeur: 0.1, relative: false }, true)).toBe(true);
    expect(accepte(1.87, -28 / 15, { valeur: 0.1, relative: false })).toBe(false);
    expect(accepte(-1.96, -28 / 15, { valeur: 0.1, relative: false })).toBe(true);
  });
  it("valeur exacte sans tolérance", () => {
    expect(accepte(-0.03, -0.03, null)).toBe(true);
    expect(accepte(4, 4, { valeur: 0, relative: false })).toBe(true);
    expect(accepte(4.01, 4, null)).toBe(false);
  });
});
