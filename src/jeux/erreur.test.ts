import { describe, expect, it } from "vitest";
import { decouper } from "./erreur";

const texte = "« Le low cost commence par une forte baisse des coûts, qui permet ensuite de simplifier l'offre. Le modèle est rentable dès que le RSKO de la compagnie est élevé. »";
const passages = [
  "commence par une forte baisse des coûts, qui permet ensuite de simplifier l'offre",
  "rentable dès que le RSKO de la compagnie est élevé",
];

describe("decouper (S1-14)", () => {
  const { morceaux, introuvables } = decouper(texte, passages);
  const mots = morceaux.filter((m) => m.mot);
  it("retrouve les deux passages", () => expect(introuvables).toEqual([]));
  it("reconstitue le texte à l'identique", () => expect(morceaux.map((m) => m.texte).join("")).toBe(texte));
  it("rattache chaque mot à son passage", () => {
    expect(mots.find((m) => m.texte === "commence")!.erreur).toBe(0);
    expect(mots.find((m) => m.texte === "l'offre")!.erreur).toBe(0);
    expect(mots.find((m) => m.texte === "RSKO")!.erreur).toBe(1);
    expect(mots.filter((m) => m.erreur === null).map((m) => m.texte)).toEqual(["Le", "low", "cost", "Le", "modèle", "est"]);
  });
  it("signale un passage introuvable", () => expect(decouper(texte, ["n'existe pas"]).introuvables).toEqual([0]));
});
