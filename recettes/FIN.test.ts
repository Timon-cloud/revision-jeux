// Vérifie les calculs des recettes de management financier sur les exemples du cours.
import { describe, expect, test } from "vitest";
import { plan } from "./FIN-CM2";
import { pourcentages } from "./FIN-CM3";
import recettesCM1 from "./FIN-CM1";
import recettesCM2 from "./FIN-CM2";
import recettesCM3 from "./FIN-CM3";
import type { JeuCalcul, Seance } from "../src/types";

describe("exemples du cours", () => {
  test("amortissement : 6 000, 5 ans", () => {
    expect(plan(6000, 0, 5, false)).toEqual([1200, 1200, 1200, 1200, 1200]);
    expect(plan(6000, 0, 5, true).map(Math.round)).toEqual([2400, 1440, 720, 720, 720]);
  });
  test("contrôle et intérêt (organigramme M, F1 à F5)", () => {
    const { controle, interet } = pourcentages(["F1", "F2", "F3", "F4", "F5"], [
      { de: "M", dans: "F1", pct: 70 }, { de: "F1", dans: "F2", pct: 30 }, { de: "M", dans: "F2", pct: 25 },
      { de: "M", dans: "F3", pct: 51 }, { de: "F3", dans: "F4", pct: 30 },
      { de: "F4", dans: "F5", pct: 60 }, { de: "M", dans: "F5", pct: 15 },
    ]);
    expect([controle.F2, interet.F2]).toEqual([55, 46]);
    expect([controle.F4, interet.F4]).toEqual([30, 15.3]);
    expect(controle.F5).toBe(15);
    expect(interet.F5).toBeCloseTo(24.18, 9);
  });
});

describe("chaque recette produit des tirages valables", () => {
  const jeu = { question_suite: "a → le compte de résultat ; b → le tableau des flux de trésorerie" } as unknown as JeuCalcul;
  const toutes = { ...recettesCM1, ...recettesCM2, ...recettesCM3 };
  for (const [id, recette] of Object.entries(toutes)) {
    test(id, () => {
      for (let k = 0; k < 200; k++) {
        const { tirages } = recette({ jeu, seance: {} as Seance });
        expect(tirages).toHaveLength(3);
        for (const t of tirages) for (const q of t.questions) {
          if (q.type === "nombre") expect(Number.isFinite(q.attendu)).toBe(true);
          else expect(q.choix).toContain(q.bonne);
        }
      }
    });
  }
});
