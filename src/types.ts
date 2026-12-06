// Types des données produites par scripts/extract.py.
// Ils décrivent le contenu des fichiers public/data/.../seance.json.

export interface Index {
  matieres: { id: string; nom: string; seances: ResumeSeance[] }[];
}

export interface ResumeSeance {
  id: string;
  titre: string | null;
  titre_cours: string | null;
  chemin: string;
  langue?: string;
  jeux: { id: string; type: string; titre: string | null; hors_cours: boolean; valide: boolean }[];
}

export type BlocCours =
  | { type: "paragraphe" | "citation" | "legende" | "numero"; texte: string }
  | { type: "puce"; niveau: number; texte: string }
  | { type: "image"; fichier: string }
  | { type: "tableau"; lignes: string[][] };

export interface Section {
  id: string;
  titre: string;
  niveau: number;
  chemin: string[];
  contenu: BlocCours[];
}

/** Champs présents dans tous les jeux. */
export interface JeuBase {
  id: string;
  type: string;
  titre: string | null;
  consigne: string | null;
  origine: string | null;
  hors_cours: boolean;
  section: string | null;
  valide: boolean;
  bonus: string | null;
  question_suite: string | null;
  rappel?: string | null;
}

export interface JeuCiter extends JeuBase {
  type: "CITER";
  chrono: number | null;
  ordre: boolean;
  reponses: { reponse: string; variantes: string[] }[];
}

export interface JeuRelier extends JeuBase {
  type: "RELIER";
  paires: { gauche: string; droite: string }[];
}

export interface JeuTrier extends JeuBase {
  type: "TRIER";
  categories: string[];
  cartes: { texte: string; categorie: string; precision?: string }[];
  // Options d'affichage utilisées quand ANALYSE réutilise TRIER :
  nomCase?: string; // « case » au lieu de « catégorie » dans l'indication
  enchainement?: boolean; // catégories reliées par des flèches (problème → cause → …)
}

export interface JeuTrous extends JeuBase {
  type: "TROUS";
  textes: ({ texte: string } | { trou: string })[][];
  distracteurs: string[];
}

export interface JeuClasser extends JeuBase {
  type: "CLASSER";
  critere: string | null;
  sens: string | null;
  // Dans l'ordre attendu (celui du .docx) ; rang identique = ex aequo.
  elements: { element: string; valeur: number | null; valeur_texte: string; rang: number }[];
}

export interface JeuCas extends JeuBase {
  type: "CAS";
  enonce: string | null;
  choix: { lettre: string; texte: string }[];
  bonne: string;
  explication: string | null;
}

export interface JeuAnalyse extends JeuBase {
  type: "ANALYSE";
  etapes: { case: string; etiquette: string }[];
}

export interface JeuErreur extends JeuBase {
  type: "ERREUR";
  texte: string | null;
  erreurs: { passage: string; correction: string; trouve_dans_texte: boolean }[];
}

export interface JeuCalcul extends JeuBase {
  type: "CALCUL";
  formule: string | null;
  exemple: string | null;
  generateur: string | null;
  reponse: string | null;
  tolerance: { valeur: number; relative: boolean } | null;
  paires?: { gauche: string; droite: string }[]; // étape « relier » facultative
  recette: boolean; // une recette existe dans recettes/<séance>.ts
}

export interface JeuGraphique extends JeuBase {
  type: "GRAPHIQUE";
  image: string | null;
  images?: string[]; // plusieurs images (la première est aussi dans `image`)
  trace?: boolean; // graphique tracé à la main : graphiques/<id>.svg
  questions: { question: string; reponse: string }[];
  distracteurs: boolean; // des mauvaises réponses existent dans graphiques/<séance>.ts
}

export interface JeuCarte extends JeuBase {
  type: "CARTE";
  niveau: "pays" | "ville";
  lieux: { element: string; groupe: string | null; reponses: string[]; reponse_texte: string; indice: string | null }[];
}

export interface JeuSchema extends JeuBase {
  type: "SCHEMA";
  image: string | null;
  conseil: string | null;
  etiquettes: { etiquette: string; emplacement: string }[];
  svg: string | null; // schemas/<id>.svg, s'il est dessiné
}

// Les autres types seront détaillés au fur et à mesure.
export type Jeu = JeuCiter | JeuRelier | JeuTrier | JeuTrous | JeuClasser | JeuCas | JeuAnalyse | JeuErreur | JeuCalcul | JeuGraphique | JeuCarte | JeuSchema | (JeuBase & Record<string, unknown>);

export interface Seance {
  matiere: string;
  matiere_id: string;
  seance: string;
  titre_cours: string | null;
  titre_seance: string | null;
  legende?: { langue?: string | null };
  sections: Section[];
  jeux: Jeu[];
}

/** Une ligne de la correction affichée à la fin d'une partie. */
export interface LigneCorrection {
  cle: string; // identifiant stable de l'élément (sert à « Rejouer mes erreurs »)
  attendu: string;
  donne?: string;
  ok: boolean;
}

export interface Resultat {
  score: number;
  total: number;
  lignes: LigneCorrection[];
}
