// Lecture et écriture des nombres « à la française » (virgule, espaces, €…).
// Dans une séance en anglais : point décimal et virgule des milliers.

import { langueActuelle } from "./langue";

/**
 * Lit un nombre tapé par le joueur : « 15 000 € », « 0,04 », « −1,87 », « 4 c ».
 * Renvoie null si ce n'est pas un nombre.
 */
export function lireNombre(saisie: string): number | null {
  let t = saisie
    .replace(/[−–—]/g, "-") // les différents tirets « moins »
    .replace(/[\s\u00a0\u202f]/g, "") // espaces, y compris insécables (séparateur des milliers)
    .replace(/(€|euros?|centimes?|c|%|\$|£)$/i, "") // une unité en fin de saisie
    .replace(/^[$£€]/, "");
  // En anglais, « 15,000 » : la virgule suivie de 3 chiffres sépare les milliers.
  if (langueActuelle() === "en") t = t.replace(/,(?=\d{3}(?!\d))/g, "");
  t = t.replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  return Number(t);
}

/**
 * 15000 → « 15 000 » ; 0.04 → « 0,04 » ; au plus `decimales` chiffres après la virgule
 * (exactement `decimales` si `fixe`, ex. un montant au centime : « 22 848,00 »).
 */
export function ecrireNombre(n: number, decimales = 2, fixe = false): string {
  return new Intl.NumberFormat(langueActuelle() === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: decimales, minimumFractionDigits: fixe ? decimales : 0 })
    .format(n)
    .replace(/[\u00a0\u202f]/g, " ") // espaces ordinaires, plus simples à tester
    .replace(/^-/, "−");
}

export interface Tolerance {
  valeur: number;
  relative: boolean; // vrai : en % de la bonne réponse ; faux : écart absolu
}

/** La réponse est-elle acceptée ? (tolérance nulle ou absente = valeur exacte) */
export function accepte(donne: number, attendu: number, tolerance: Tolerance | null, signeLibre = false): boolean {
  if (signeLibre) {
    donne = Math.abs(donne);
    attendu = Math.abs(attendu);
  }
  const marge = !tolerance ? 0 : tolerance.relative ? Math.abs(attendu) * tolerance.valeur / 100 : tolerance.valeur;
  return Math.abs(donne - attendu) <= marge + 1e-9; // 1e-9 : arrondis du calcul en virgule flottante
}
