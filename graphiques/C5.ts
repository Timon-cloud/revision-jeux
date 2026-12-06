// Mauvaises réponses des QCM des jeux GRAPHIQUE du cours 5 de géopolitique (non encore validées).
// Une liste par question, dans l'ordre des questions du .docx (voir graphiques/S1.ts).

const distracteurs: Record<string, string[][]> = {
  "GEO-C5-12": [
    ["28,81 % (6,3 % en 2008)", "40 % (8,5 % en 2008)", "50 % (10,2 % en 2008)"],
    ["45,94 % (8,5 % en 2008)", "19,53 % (6,3 % en 2008)", "40 % (6,3 % en 2008)"],
    ["la loi Copé-Zimmermann (2011) vise aussi les Comex, mais elle n'est pas respectée",
      "les conseils sont plus petits, donc plus faciles à féminiser, sans aucune contrainte légale",
      "la loi Rixain (2021) impose 40 % de femmes dans les Comex dès 2022"],
    ["28,81 % (5 PDG)", "15 % (3 PDG)", "0 % (aucune dirigeante)"],
    ["LVMH (0 femme dans sa plus haute instance)", "TotalEnergies (0 femme dans sa plus haute instance)", "Airbus (0 femme dans sa plus haute instance)"],
  ],
};

export default distracteurs;
