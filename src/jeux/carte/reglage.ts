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
}
