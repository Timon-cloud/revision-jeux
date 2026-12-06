// Forme des réglages de carte (fichiers cartes/<séance>.ts).

/** [longitude ouest, latitude sud, longitude est, latitude nord] */
export type Cadre = [number, number, number, number];

export interface Ville {
  nom: string;
  lat: number;
  lon: number;
  alias?: string[];
}

export interface ReglageCarte {
  vue: Cadre;
  encart?: { titre: string; vue: Cadre };
  villes?: Ville[];
  /**
   * Niveau « pays » : le pays à toucher est l'élément lui-même (« - Spain → €54.5bn… »),
   * et ce qui suit la flèche est une information affichée une fois le pays trouvé.
   */
  lieuEstElement?: boolean;
  /** Garder l'ordre du .docx (jeux en plusieurs étapes) au lieu de mélanger les éléments. */
  ordre?: boolean;
  /**
   * Ce qu'il faut toucher pour chaque élément (clé = texte à gauche de la flèche dans le .docx),
   * quand le texte du .docx n'est pas un simple nom de pays ou de ville.
   * Chaque entrée de la liste est un lieu à trouver : un des pays listés (noms anglais de la carte),
   * ou un point de `villes`. Liste vide : l'élément n'est pas joué.
   */
  cibles?: Record<string, CibleReglage[]>;
}

export type CibleReglage = { pays: string[]; nom?: string } | { ville: string };
