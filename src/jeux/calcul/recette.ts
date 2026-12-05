// Ce qu'une recette de CALCUL doit produire, et des outils pour l'écrire.
//
// Une recette (dans recettes/<séance>.ts) tire des nombres au hasard et fabrique
// une partie : quelques « tirages » (des données + des questions), puis
// éventuellement une question finale. Le moteur (calcul.ts) ne fait qu'afficher
// et corriger ce que la recette a préparé.

import type { Tolerance } from "../../commun/nombres";
import type { JeuCalcul, Seance } from "../../types";

export interface QuestionNombre {
  type: "nombre";
  id: string; // le même dans chaque tirage (sert à « Rejouer seulement mes erreurs »)
  libelle: string;
  attendu: number;
  unite?: string; // affichée après le champ et dans la correction (« € », « c »)
  /** Par défaut, la tolérance du jeu (champ « tolérance » du .docx). */
  tolerance?: Tolerance | null;
  signeLibre?: boolean; // −1,87 et 1,87 acceptés
  negatif?: boolean; // la réponse peut être négative : clavier avec le signe « − »
  decimales?: number; // chiffres après la virgule dans la correction (2 par défaut)
}

export interface QuestionChoix {
  type: "choix";
  id: string;
  libelle: string;
  choix: string[];
  bonne: string;
  melanger?: boolean; // faux par défaut : l'ordre logique (low cost → réseau) est gardé
}

export type Question = QuestionNombre | QuestionChoix;

export interface Tirage {
  /** Les données de l'énoncé ; **gras** possible. Une ligne par élément. */
  donnees: string[];
  questions: Question[];
  /** Phrase affichée une fois le tirage corrigé (ex. « elle sort de la ligne »). */
  conclusion?: string;
}

export interface PartieCalcul {
  tirages: Tirage[];
  /** Question posée une seule fois, après tous les tirages. */
  finale?: QuestionChoix;
}

export type Recette = (outils: { jeu: JeuCalcul; seance: Seance }) => PartieCalcul;

/** Nombre de tirages par partie (décision du 1er CALCUL : 3). */
export const NB_TIRAGES = 3;

// --- Hasard ------------------------------------------------------------------

/** Un entier de `min` à `max` (inclus), par pas de `pas`. */
export function entier(min: number, max: number, pas = 1): number {
  const n = Math.floor((max - min) / pas) + 1;
  return min + pas * Math.floor(Math.random() * n);
}

export function auHasard<T>(liste: T[]): T {
  return liste[Math.floor(Math.random() * liste.length)];
}

/** Répète `tirer` jusqu'à obtenir une valeur que `garder` accepte. */
export function tirerJusqua<T>(tirer: () => T, garder: (x: T) => boolean): T {
  for (let i = 0; i < 1000; i++) {
    const x = tirer();
    if (garder(x)) return x;
  }
  throw new Error("Aucun tirage valable trouvé");
}

// --- Lecture du .docx ------------------------------------------------------------

/**
 * Coupe une question de suite du .docx « question ? → réponse » en deux.
 * La première lettre de la question passe en majuscule.
 */
export function questionEtReponse(texte: string | null): { question: string; reponse: string | null } {
  const [q, r] = (texte ?? "").split("→").map((x) => x.trim());
  return { question: q.charAt(0).toUpperCase() + q.slice(1), reponse: r || null };
}

/** Les tableaux d'une section du cours (lignes de cellules, en-tête compris). */
export function tableaux(seance: Seance, idSection: string | null): string[][][] {
  const section = seance.sections.find((s) => s.id === idSection);
  return (section?.contenu ?? []).flatMap((b) => (b.type === "tableau" ? [b.lignes] : []));
}
