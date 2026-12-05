// Ce que chaque type de jeu (CITER, RELIER…) doit fournir au cadre commun.
//
// Le cadre commun (pages/partie.ts) s'occupe du chrono, du score affiché,
// du bouton « J'abandonne », de l'écran de fin et de la sauvegarde.
// Le moteur, lui, ne s'occupe que de la mécanique de son jeu.

import type { Jeu, Resultat, Seance } from "../types";

export interface Contexte {
  /** À appeler à chaque progrès : met à jour « 3 / 5 » dans la barre. */
  score(points: number): void;
  /** À appeler quand le joueur a tout trouvé : la partie se termine. */
  fini(): void;
  /** La séance du jeu (CALCUL y lit ses recettes et les tableaux du cours). */
  seance: Seance;
}

export interface Partie {
  /** Nombre total de points à gagner. */
  total: number;
  /** Donne la main au joueur (focus du champ…), appelé au clic sur « Commencer ». */
  demarrer?(): void;
  /**
   * Arrête la partie (fin normale, abandon ou temps écoulé) : bloque le jeu,
   * montre les réponses manquées et renvoie le résultat détaillé.
   */
  arreter(): Resultat;
}

export interface Moteur<J extends Jeu = Jeu> {
  /** Consigne affichée si le jeu n'en a pas. */
  consigneParDefaut: string;
  /** Compte à rebours en secondes (null = chrono qui monte). `cles` : voir monter(). */
  chrono?(jeu: J, cles: string[] | null): number | null;
  /** Un réglage choisi avant de commencer (ex. TROUS : saisie libre ou choix). */
  reglage?: { libelle: string; options: { valeur: string; libelle: string }[] };
  /**
   * Construit le jeu dans `zone`.
   * `cles` : si non nul, ne garder que ces éléments (« Rejouer seulement mes erreurs »).
   * `reglage` : la valeur choisie pour le réglage, s'il y en a un.
   */
  monter(zone: HTMLElement, jeu: J, ctx: Contexte, cles: string[] | null, reglage?: string): Partie;
}
