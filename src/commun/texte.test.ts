import { describe, expect, it } from "vitest";
import { candidats, correspond, distance, ecartTrou, normaliser } from "./texte";

describe("normaliser", () => {
  it("ignore la casse, les accents, la ponctuation et les articles en tête", () => {
    expect(normaliser("  Entrée NON-frontale ! ")).toBe("entree non frontale");
    expect(normaliser("La courbe en S")).toBe("courbe en s");
    expect(normaliser("l'offre")).toBe("offre");
    expect(normaliser("Maîtrise d’un hub")).toBe("maitrise d un hub");
  });
});

describe("distance", () => {
  it("compte les fautes de frappe (Levenshtein)", () => {
    expect(distance("niche", "niche")).toBe(0);
    expect(distance("niche", "nichr")).toBe(1);
    expect(distance("outsiders", "outsidres")).toBe(2);
  });
});

describe("candidats", () => {
  it("accepte la réponse sans sa partie entre parenthèses", () => {
    const c = candidats({ reponse: "Innovateurs (2,5 %)", variantes: ["innovants"] });
    expect(c).toContain("innovateurs 2 5");
    expect(c).toContain("innovateurs");
    expect(c).toContain("innovants");
  });
});

describe("correspond", () => {
  const critere = { reponse: "Entrée non frontale", variantes: ["niche", "niche de marché", "non frontale"] };
  const cask = { reponse: "Baisse du coût unitaire (CSKO)", variantes: ["baisse des coûts", "CASK", "CSKO"] };

  it("accepte la réponse exacte et les variantes", () => {
    expect(correspond("entree non frontale", critere)).toBe(true);
    expect(correspond("Niche de marche", critere)).toBe(true);
    expect(correspond("NICHE", critere)).toBe(true);
  });
  it("tolère une petite faute de frappe sur les réponses longues", () => {
    expect(correspond("entré non frontal", critere)).toBe(true);
    expect(correspond("baise du cout unitaire", cask)).toBe(true);
  });
  it("aucune tolérance sur les réponses très courtes", () => {
    expect(correspond("CASK", cask)).toBe(true);
    expect(correspond("CAS", cask)).toBe(false);
    expect(correspond("CSK", cask)).toBe(false);
  });
  it("refuse les réponses trop différentes", () => {
    expect(correspond("frontale", critere)).toBe(false);
    expect(correspond("baisse des prix", cask)).toBe(false);
    expect(correspond("", critere)).toBe(false);
  });
});

describe("ecartTrou", () => {
  it("compare les symboles tels quels", () => {
    expect(ecartTrou("<", "<")).toBe(0);
    expect(ecartTrou(" < ", "<")).toBe(0);
    expect(ecartTrou(">", "<")).toBe(Infinity);
    expect(ecartTrou("", "<")).toBe(Infinity);
  });
  it("lettres seules et nombres : sans tolérance", () => {
    expect(ecartTrou("A", "a")).toBe(0);
    expect(ecartTrou("b", "a")).toBe(Infinity);
    expect(ecartTrou("1995", "1995")).toBe(0);
    expect(ecartTrou("1996", "1995")).toBe(Infinity);
  });
  it("mots : casse, accents et petite faute", () => {
    expect(ecartTrou("numerique", "numérique")).toBe(0);
    expect(ecartTrou("numeriqe", "numérique")).toBe(1);
    expect(ecartTrou("Oui souvent", "Oui, souvent")).toBe(0);
  });
});
