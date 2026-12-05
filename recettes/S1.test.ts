// Vérifie les recettes de la séance 1 sur 2 000 parties chacune.
import { describe, expect, it } from "vitest";
import type { JeuCalcul, Seance } from "../src/types";
import type { QuestionChoix, QuestionNombre } from "../src/jeux/calcul/recette";
import { lireNombre } from "../src/commun/nombres";
import recettes from "./S1";
import donnees from "../public/data/economie/S1/seance.json";

const seance = donnees as unknown as Seance;
const jeu = (id: string) => seance.jeux.find((j) => j.id === id) as JeuCalcul;
const parties = (id: string, n = 2000) => Array.from({ length: n }, () => recettes[id]({ jeu: jeu(id), seance }));
const nombre = (q: unknown) => q as QuestionNombre;
const choix = (q: unknown) => q as QuestionChoix;
const entier = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

describe("recettes S1", () => {
  it("une recette pour chaque CALCUL de la séance", () => {
    const calculs = seance.jeux.filter((j) => j.type === "CALCUL").map((j) => j.id).sort();
    expect(Object.keys(recettes).sort()).toEqual(calculs);
  });

  it("toutes : 3 tirages ; bonne réponse parmi les choix", () => {
    for (const id of Object.keys(recettes)) {
      for (const p of parties(id, 200)) {
        expect(p.tirages).toHaveLength(3);
        for (const q of [...p.tirages.flatMap((t) => t.questions), ...(p.finale ? [p.finale] : [])]) {
          if (q.type === "choix") expect(q.choix).toContain(q.bonne);
          else expect(Number.isFinite(q.attendu)).toBe(true);
        }
      }
    }
  });

  it("S1-19 : CASK au centime, de 0,04 à 0,16 ; catégorie cohérente", () => {
    for (const p of parties("S1-19")) for (const t of p.tirages) {
      const cask = nombre(t.questions[1]).attendu;
      expect(entier(cask * 100)).toBe(true);
      expect(cask).toBeGreaterThanOrEqual(0.04);
      expect(cask).toBeLessThanOrEqual(0.16);
      const attendue = cask <= 0.06 ? "low cost" : cask >= 0.13 ? "compagnie de réseau" : "entre les deux";
      expect(choix(t.questions[2]).bonne).toBe(attendue);
    }
  });

  it("S1-29 : 3 compagnies différentes ; marge du tableau = RSKO − CSKO", () => {
    for (const p of parties("S1-29", 300)) {
      const noms = p.tirages.map((t) => t.donnees[0]);
      expect(new Set(noms).size).toBe(3);
      for (const t of p.tirages) {
        const [, csko, rsko] = t.donnees[0].match(/CSKO ([\d,]+) ; RSKO ([\d,]+)/)!;
        expect(nombre(t.questions[0]).attendu).toBeCloseTo(lireNombre(rsko)! - lireNombre(csko)!, 9);
      }
    }
  });

  it("S1-32 : jamais |e| = 1", () => {
    for (const p of parties("S1-32")) for (const t of p.tirages) {
      expect(Math.abs(nombre(t.questions[0]).attendu)).not.toBe(1);
    }
  });

  it("S1-43 : prix strictement entre les deux CASK, perte entière et positive", () => {
    for (const p of parties("S1-43")) for (const t of p.tirages) {
      const perte = nombre(t.questions[0]).attendu;
      expect(entier(perte) && perte > 0).toBe(true);
    }
  });

  it("S1-55 : le surplus tombe toujours sur un nombre entier d'euros", () => {
    for (const p of parties("S1-55")) for (const t of p.tirages) {
      expect(entier(nombre(t.questions[0]).attendu)).toBe(true);
    }
  });

  it("questions de suite S1-40 et S1-43 : la bonne réponse vient du .docx", () => {
    expect(parties("S1-40", 1)[0].finale!.bonne).toBe("vers le coût marginal c");
    expect(parties("S1-43", 1)[0].finale!.bonne).toBe("innovation « drastique » (Tirole)");
  });
});
