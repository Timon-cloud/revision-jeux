// Mauvaises réponses des QCM des jeux GRAPHIQUE du cours 4 de géopolitique (non encore validées).
// Une liste par question, dans l'ordre des questions du .docx (voir graphiques/S1.ts).

const distracteurs: Record<string, string[][]> = {
  "GEO-C4-07": [
    ["2005 (95 conflits)", "1989 (120 conflits)", "2016 (150 conflits)"],
    ["130 : une hausse de moitié depuis 2010", "87 : le même niveau qu'en 2010", "390 : un quadruplement depuis 2010"],
    ["les guerres interétatiques, qui ont doublé depuis 2010", "les guerres extrasystémiques (coloniales)", "la seule violence unilatérale contre les civils ; les autres types reculent"],
    ["la guerre civile syrienne, à son pic en 2022", "le retrait américain d'Afghanistan en 2021", "les conflits du Sahel, devenus interétatiques"],
    ["≈ 390 000, dont la moitié au Moyen-Orient", "≈ 3,9 millions, dont la moitié en Asie", "≈ 39 millions, dont la moitié en Afrique"],
  ],
};

export default distracteurs;
