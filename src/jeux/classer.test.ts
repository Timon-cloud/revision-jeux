import { describe, expect, it } from "vitest";
import { placesAcceptees } from "./classer";

describe("placesAcceptees", () => {
  it("sans ex aequo : une seule place par élément", () => {
    expect(placesAcceptees([3, 2, 1])).toEqual([{ debut: 1, fin: 1 }, { debut: 2, fin: 2 }, { debut: 3, fin: 3 }]);
  });
  it("ex aequo : toutes les places du groupe sont acceptées (S1-28)", () => {
    const csko = [0.16, 0.14, 0.13, 0.1, 0.1, 0.08, 0.07, 0.06, 0.04, 0.04, 0.04];
    const p = placesAcceptees(csko);
    expect(p[3]).toEqual({ debut: 4, fin: 5 });
    expect(p[4]).toEqual({ debut: 4, fin: 5 });
    expect(p[8]).toEqual({ debut: 9, fin: 11 });
    expect(p[10]).toEqual({ debut: 9, fin: 11 });
  });
});
