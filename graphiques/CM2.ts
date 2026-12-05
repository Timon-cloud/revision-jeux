// Mauvaises réponses des QCM des jeux GRAPHIQUE du CM2 de marketing (non encore validées).
// Une liste par question, dans l'ordre des questions du .docx (voir graphiques/S1.ts).

const distracteurs: Record<string, string[][]> = {
  "MK-CM2-09": [
    ["Price (cheap ↔ premium) and taste (neutral ↔ bold)", "Format (classic ↔ convenient) and brand awareness (low ↔ high)", "Taste (neutral ↔ bold) and target (children ↔ adults)"],
    ["St Môret, Philadelphia", "Paysan Breton, Boursin", "Président Professionnel, Chavroux"],
    ["Neutral taste + convenient format", "Neutral taste + classic format", "Bold taste + classic format"],
    ["It is the cheapest brand on the map", "It sits in the most crowded quadrant, where demand is proven", "It copies the positioning of the leader, La Vache qui rit"],
  ],
};

export default distracteurs;
