// Noms français des pays de la carte (les données Natural Earth sont en anglais).
// Europe et voisins, Amérique du Nord, et les pays cités dans les cours de géopolitique ;
// les autres gardent leur nom anglais.

import { langueActuelle } from "../../commun/langue";

export const NOMS_FR: Record<string, string> = {
  "Albania": "Albanie", "Andorra": "Andorre", "Austria": "Autriche", "Belarus": "Biélorussie",
  "Belgium": "Belgique", "Bosnia and Herz.": "Bosnie-Herzégovine", "Bulgaria": "Bulgarie",
  "Croatia": "Croatie", "Cyprus": "Chypre", "N. Cyprus": "Chypre du Nord", "Czechia": "Tchéquie",
  "Denmark": "Danemark", "Estonia": "Estonie", "Finland": "Finlande", "France": "France",
  "Germany": "Allemagne", "Greece": "Grèce", "Hungary": "Hongrie", "Iceland": "Islande",
  "Ireland": "Irlande", "Italy": "Italie", "Latvia": "Lettonie", "Liechtenstein": "Liechtenstein",
  "Lithuania": "Lituanie", "Luxembourg": "Luxembourg", "Malta": "Malte", "Moldova": "Moldavie",
  "Monaco": "Monaco", "Montenegro": "Monténégro", "Netherlands": "Pays-Bas", "Macedonia": "Macédoine du Nord",
  "Norway": "Norvège", "Poland": "Pologne", "Portugal": "Portugal", "Romania": "Roumanie",
  "Russia": "Russie", "San Marino": "Saint-Marin", "Serbia": "Serbie", "Slovakia": "Slovaquie",
  "Slovenia": "Slovénie", "Spain": "Espagne", "Sweden": "Suède", "Switzerland": "Suisse",
  "Turkey": "Turquie", "Ukraine": "Ukraine", "United Kingdom": "Royaume-Uni", "Vatican": "Vatican",
  "Kosovo": "Kosovo", "Faeroe Is.": "Îles Féroé", "Isle of Man": "Île de Man", "Jersey": "Jersey",
  "Guernsey": "Guernesey", "Greenland": "Groenland",
  "Morocco": "Maroc", "Algeria": "Algérie", "Tunisia": "Tunisie", "Libya": "Libye", "Egypt": "Égypte",
  "Georgia": "Géorgie", "Armenia": "Arménie", "Azerbaijan": "Azerbaïdjan", "Kazakhstan": "Kazakhstan",
  "Syria": "Syrie", "Lebanon": "Liban", "Israel": "Israël", "Palestine": "Palestine", "Jordan": "Jordanie",
  "Iraq": "Irak", "Iran": "Iran", "Saudi Arabia": "Arabie saoudite",
  "Canada": "Canada", "Mexico": "Mexique", "United States of America": "États-Unis",
  "Cuba": "Cuba", "Bahamas": "Bahamas", "Guatemala": "Guatemala", "Belize": "Belize",
  "China": "Chine", "Japan": "Japon", "South Korea": "Corée du Sud", "North Korea": "Corée du Nord",
  "Taiwan": "Taïwan", "Philippines": "Philippines", "Thailand": "Thaïlande", "Vietnam": "Viêt Nam",
  "Malaysia": "Malaisie", "Indonesia": "Indonésie", "Singapore": "Singapour", "India": "Inde",
  "Pakistan": "Pakistan", "Afghanistan": "Afghanistan", "Mongolia": "Mongolie",
  "Australia": "Australie", "New Zealand": "Nouvelle-Zélande",
  "Sudan": "Soudan", "S. Sudan": "Soudan du Sud", "Ethiopia": "Éthiopie", "Eritrea": "Érythrée",
  "Somalia": "Somalie", "Somaliland": "Somaliland", "Dem. Rep. Congo": "RDC", "Nigeria": "Nigeria",
  "Mali": "Mali", "Burkina Faso": "Burkina Faso", "Niger": "Niger", "Chad": "Tchad", "Mauritania": "Mauritanie",
  "Yemen": "Yémen", "Oman": "Oman", "Djibouti": "Djibouti", "South Africa": "Afrique du Sud",
  "Panama": "Panama", "Brazil": "Brésil",
};

// Dans une séance en anglais, on garde le nom anglais de la carte.
export const nomFr = (nomAnglais: string) =>
  langueActuelle() === "en" ? nomAnglais : (NOMS_FR[nomAnglais] ?? nomAnglais);

/** Noms courts usuels des pays dont le nom Natural Earth est long. */
export const ALIAS_PAYS: Record<string, string> = {
  "United States of America": "United States",
};
