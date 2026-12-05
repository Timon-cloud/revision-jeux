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
}
