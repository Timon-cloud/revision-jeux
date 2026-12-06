// Mauvaises réponses des QCM des jeux GRAPHIQUE du cours 2 de géopolitique (non encore validées).
// Une liste par question, dans l'ordre des questions du .docx (voir graphiques/S1.ts).

const distracteurs: Record<string, string[][]> = {
  "GEO-C2-05": [
    ["54 % → 48 %", "58 % → 48 %", "36 % → 58 %"],
    ["33 % → 38 %", "19 % → 31 %", "46 % → 32 %"],
    ["2025 (48 % contre 38 %)", "2024 (54 % contre 33 %)", "Jamais : les États-Unis restent mieux perçus"],
    ["32 % (Trump), contre 47 % pour Biden en 2024", "36 % (Trump), contre 58 % pour Biden en 2023", "31 % (Trump), contre 19 % pour Biden en 2023"],
    ["19 %", "25 %", "46 %"],
  ],
};

export default distracteurs;
