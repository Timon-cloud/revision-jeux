"""Extraction des jeux de révision à partir des cours annotés (.docx).

Usage :  python3 scripts/extract.py

Lit tous les fichiers cours/<Matière>/*.docx (ou cours/*.docx), et écrit pour
chaque séance :
    public/data/<matiere>/<seance>/seance.json   (cours découpé en sections + jeux)
    public/data/<matiere>/<seance>/images/...     (images du .docx)
puis un sommaire public/data/index.json.

Les blocs mal formés sont signalés (erreurs et avertissements) ; le script
se termine avec le code 1 s'il y a au moins une erreur.
Rien ici n'est propre à une séance : tout vient du .docx.
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

import docx
from docx.table import Table
from docx.text.paragraph import Paragraph

RACINE = Path(__file__).resolve().parent.parent
DOSSIER_COURS = RACINE / "cours"
DOSSIER_SORTIE = RACINE / "public" / "data"
DOSSIER_SCHEMAS = RACINE / "schemas"
DOSSIER_RECETTES = RACINE / "recettes"
DOSSIER_GRAPHIQUES = RACINE / "graphiques"
DOSSIER_CARTES = RACINE / "cartes"

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

# ---------------------------------------------------------------------------
# Description des types de jeux (d'après la légende)
# ---------------------------------------------------------------------------
# "requis" : champs obligatoires ; "items" : le bloc doit contenir des lignes « - ».
TYPES = {
    "CITER": {"requis": ["chrono", "ordre"], "items": True},
    "TROUS": {"requis": ["texte"], "items": False},
    "RELIER": {"requis": [], "items": True},
    "TRIER": {"requis": ["catégories"], "items": True},
    "CLASSER": {"requis": ["critère", "sens"], "items": True},
    "CAS": {"requis": ["énoncé", "choix", "bonne", "explication"], "items": False},
    "ANALYSE": {"requis": [], "items": True},
    "CALCUL": {"requis": ["formule", "exemple", "générateur"], "items": False},
    "ERREUR": {"requis": ["texte"], "items": True},
    "CARTE": {"requis": ["niveau"], "items": True},
    "SCHEMA": {"requis": ["image"], "items": True},
    "GRAPHIQUE": {"requis": ["image"], "items": True},
}
CHAMPS_COMMUNS_REQUIS = ["titre", "origine"]
CHAMPS_CONNUS = {
    "titre", "consigne", "origine", "chrono", "ordre", "texte", "distracteurs",
    "catégories", "critère", "sens", "bonus", "énoncé", "choix", "bonne",
    "explication", "formule", "exemple", "générateur", "réponse", "tolérance",
    "question suite", "question bonus", "niveau", "image", "conseil", "rappel",
}
# Noms différents pour le même champ : on garde un seul nom dans le JSON.
ALIAS = {"question bonus": "question suite"}
ETAPES_ANALYSE = ["Problème", "Cause", "Solution", "Résultat"]

RE_DEBUT_JEU = re.compile(r"^\[\[JEU\s+(?P<id>[^|\]]+?)\s*\|\s*(?P<type>[^\]]+?)\s*\]\]$")
RE_FIN_JEU = re.compile(r"^\[\[/JEU\]\]$")
RE_CHAMP = re.compile(r"^(?P<cle>[^\W\d_][\w' ]{0,29}?)\s*:\s*(?P<val>.*)$")
RE_NOMBRE = re.compile(r"[-+]?\d+(?:[.,]\d+)?")


# ---------------------------------------------------------------------------
# Outils
# ---------------------------------------------------------------------------
def slug(texte: str) -> str:
    t = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-") or "x"


def nettoyer(texte: str) -> str:
    """Espaces insécables -> espaces normales, espaces multiples réduites."""
    return re.sub(r"\s+", " ", texte.replace(" ", " ").replace(" ", " ")).strip()


def comparable(texte: str) -> str:
    """Forme simplifiée pour comparer deux textes (apostrophes, guillemets, espaces)."""
    t = nettoyer(texte).replace("’", "'").replace("«", "").replace("»", "")
    return re.sub(r"\s+", " ", t).strip().lower()


def nombre(texte: str) -> float | None:
    t = texte.replace("−", "-").replace("–", "-").replace(" ", "").replace(" ", "").replace(" ", "")
    m = RE_NOMBRE.search(t)
    return float(m.group().replace(",", ".")) if m else None


def couper(texte: str, separateur: str) -> list[str]:
    return [nettoyer(x) for x in texte.split(separateur) if nettoyer(x)]


def couper_fleche(ligne: str, fleche: str) -> tuple[str, str] | None:
    if fleche not in ligne:
        return None
    gauche, droite = ligne.split(fleche, 1)
    return nettoyer(gauche), nettoyer(droite)


# ---------------------------------------------------------------------------
# Lecture du .docx dans l'ordre (paragraphes et tableaux)
# ---------------------------------------------------------------------------
def blocs_du_document(document):
    """Renvoie la suite des éléments du corps du document, dans l'ordre."""
    for enfant in document.element.body.iterchildren():
        balise = enfant.tag.split("}")[-1]
        if balise == "p":
            yield Paragraph(enfant, document)
        elif balise == "tbl":
            yield Table(enfant, document)


def images_du_paragraphe(paragraphe: Paragraph) -> list[str]:
    noms = []
    for blip in paragraphe._p.findall(".//a:blip", NS):
        rid = blip.get(f"{{{NS['r']}}}embed")
        if rid and rid in paragraphe.part.related_parts:
            noms.append(Path(str(paragraphe.part.related_parts[rid].partname)).name)
    return noms


def niveau_titre(style: str) -> int | None:
    m = re.match(r"^(?:Heading|Titre)\s*(\d)$", style)
    return int(m.group(1)) if m else None


# ---------------------------------------------------------------------------
# Analyse d'un bloc de jeu
# ---------------------------------------------------------------------------
class Rapport:
    def __init__(self, fichier: str):
        self.fichier = fichier
        self.erreurs: list[dict] = []
        self.avertissements: list[dict] = []

    def erreur(self, jeu: str | None, message: str):
        self.erreurs.append({"jeu": jeu, "message": message})

    def avert(self, jeu: str | None, message: str):
        self.avertissements.append({"jeu": jeu, "message": message})


def lire_champs(id_jeu: str, lignes: list[str], rapport: Rapport):
    """Sépare les lignes du bloc en champs « clé : valeur » et éléments « - ... »."""
    champs: dict[str, list[str]] = {}
    sous_listes: dict[str, list[str]] = {}
    items: list[str] = []
    cle_liste = None  # champ vide (« choix : ») qui reçoit les lignes « - » suivantes
    derniere_cle = None
    for ligne in lignes:
        if ligne.startswith("- ") or ligne == "-":
            element = nettoyer(ligne[1:])
            (sous_listes.setdefault(cle_liste, []) if cle_liste else items).append(element)
            continue
        m = RE_CHAMP.match(ligne)
        if m and m.group("cle").strip().lower() in CHAMPS_CONNUS:
            cle = m.group("cle").strip().lower()
            cle = ALIAS.get(cle, cle)
            val = nettoyer(m.group("val"))
            champs.setdefault(cle, []).append(val)
            cle_liste = cle if val == "" else None
            derniere_cle = cle
            continue
        if m and len(m.group("cle")) <= 20:
            rapport.avert(id_jeu, f"champ inconnu « {m.group('cle')} » (ligne : {ligne[:60]})")
            champs.setdefault(m.group("cle").strip().lower(), []).append(nettoyer(m.group("val")))
            continue
        # Ligne sans clé ni tiret : on la rattache au champ précédent.
        rapport.avert(id_jeu, f"ligne non reconnue, rattachée au champ précédent : « {ligne[:60]} »")
        if derniere_cle:
            champs[derniere_cle][-1] = nettoyer(champs[derniere_cle][-1] + " " + ligne)
    return champs, sous_listes, items


def un(champs: dict, cle: str) -> str | None:
    vals = champs.get(cle)
    return vals[-1] if vals else None


def analyser_jeu(id_jeu: str, type_jeu: str, lignes: list[str], section: str | None,
                 images: set[str], seance: str, rapport: Rapport) -> dict:
    champs, sous_listes, items = lire_champs(id_jeu, lignes, rapport)
    for cle, vals in champs.items():
        if len(vals) > 1 and not (type_jeu == "TROUS" and cle == "texte") and cle != "question suite":
            rapport.avert(id_jeu, f"champ « {cle} » présent {len(vals)} fois : seule la dernière valeur est gardée")

    jeu = {
        "id": id_jeu,
        "type": type_jeu,
        "titre": un(champs, "titre"),
        "consigne": un(champs, "consigne"),
        "origine": un(champs, "origine"),
        "hors_cours": False,
        "section": section,
        "valide": True,
    }
    # Badge « hors cours » dès qu'une partie du jeu est ajoutée
    # (ex. « ajouté (…) » ou « cours (exemple) ; générateur ajouté »).
    jeu["hors_cours"] = "ajouté" in (jeu["origine"] or "").lower()
    # Champs facultatifs, acceptés pour tous les types, affichés après la correction.
    jeu["bonus"] = un(champs, "bonus")
    # Plusieurs questions bonus possibles : une par ligne.
    jeu["question_suite"] = "\n".join(champs.get("question suite", [])) or None
    jeu["rappel"] = un(champs, "rappel")  # aide-mémoire affiché sous la consigne

    nb_erreurs_avant = len(rapport.erreurs)

    if type_jeu not in TYPES:
        rapport.erreur(id_jeu, f"type inconnu « {type_jeu} »")
        jeu["valide"] = False
        jeu["brut"] = "\n".join(lignes)
        return jeu
    regle = TYPES[type_jeu]
    for cle in CHAMPS_COMMUNS_REQUIS + regle["requis"]:
        if cle not in champs and cle not in sous_listes:
            rapport.erreur(id_jeu, f"champ obligatoire manquant : « {cle} »")
    if regle["items"] and not items:
        rapport.erreur(id_jeu, "aucun élément « - ... » dans le bloc")
    if section is None:
        rapport.erreur(id_jeu, "jeu placé avant tout titre de partie : impossible de le relier au cours")

    donnees = analyser_selon_type(id_jeu, type_jeu, champs, sous_listes, items, images, seance, rapport)
    jeu.update(donnees)
    # Champs présents mais non exploités par ce type : on les garde, et on le signale.
    utilises = {"titre", "consigne", "origine", "bonus", "question suite", "rappel"} | set(donnees.get("_champs_utilises", []))
    jeu.pop("_champs_utilises", None)
    autres = {c: (v if len(v) > 1 else v[0]) for c, v in champs.items() if c not in utilises}
    if autres:
        jeu["autres_champs"] = autres
        rapport.avert(id_jeu, f"champ(s) non prévu(s) pour {type_jeu} : {', '.join(autres)} (gardés tels quels)")
    if len(rapport.erreurs) > nb_erreurs_avant:
        jeu["valide"] = False
    jeu["brut"] = "\n".join(lignes)
    return jeu


# Dernière image rencontrée dans le texte du cours (mise à jour pendant la lecture).
DERNIERE_IMAGE: dict = {"nom": None, "vues": set(), "ordre": []}


def reglage_present(dossier: Path, id_jeu: str) -> bool:
    """Le jeu a-t-il ses réglages (recette, QCM, carte) dans un des fichiers .ts du dossier ?"""
    return dossier.exists() and any(f'"{id_jeu}"' in f.read_text(encoding="utf-8") for f in dossier.glob("*.ts"))


def ref_image(id_jeu, valeur, images, rapport):
    if not valeur:
        return None
    # « image2.png (CM2) » : la précision entre parenthèses est ignorée.
    propre = re.sub(r"\s*\(.*\)\s*$", "", valeur).strip()
    # « image3.png (CM2) » : numérotation propre à la séance (avant la fusion des fichiers),
    # donc la 3e image du cours de cette séance.
    m = re.match(r"^image(\d+)(\.\w+)?$", propre)
    if m and propre != valeur.strip() and 0 < int(m.group(1)) <= len(DERNIERE_IMAGE["ordre"]):
        return DERNIERE_IMAGE["ordre"][int(m.group(1)) - 1]
    nom = next((f for f in sorted(images) if propre in (f, Path(f).stem)), None)
    # Une image d'une autre séance du même fichier (« image2.png (CM2) » quand Word a renuméroté
    # les images en fusionnant les fichiers) n'est pas la bonne : on se rabat sur le cours.
    if nom is not None and DERNIERE_IMAGE["vues"] and nom not in DERNIERE_IMAGE["vues"]:
        nom = None
    if nom is None and DERNIERE_IMAGE["nom"]:
        # Fichiers fusionnés : Word renomme les images. On prend celle du cours juste au-dessus du jeu.
        nom = DERNIERE_IMAGE["nom"]
        rapport.avert(id_jeu, f"image « {valeur} » introuvable : remplacée par l'image du cours juste au-dessus ({nom})")
    elif nom is None:
        rapport.erreur(id_jeu, f"image « {valeur} » introuvable dans word/media/")
    return nom


def analyser_selon_type(id_jeu, t, champs, sous_listes, items, images, seance, rapport) -> dict:
    d: dict = {}

    if t == "CITER":
        chrono = un(champs, "chrono")
        d["chrono"] = int(nombre(chrono)) if chrono and nombre(chrono) is not None else None
        if chrono and d["chrono"] is None:
            rapport.erreur(id_jeu, f"chrono illisible : « {chrono} »")
        ordre = (un(champs, "ordre") or "").lower()
        if ordre and ordre not in ("oui", "non"):
            rapport.erreur(id_jeu, f"ordre doit valoir oui ou non (lu : « {ordre} »)")
        d["ordre"] = ordre == "oui"
        d["reponses"] = []
        for it in items:
            principal, _, variantes = it.partition("||")
            d["reponses"].append({"reponse": nettoyer(principal), "variantes": couper(variantes, "/")})
        d["_champs_utilises"] = ["chrono", "ordre"]

    elif t == "TROUS":
        d["textes"] = []
        for texte in champs.get("texte", []):
            segments, pos = [], 0
            for m in re.finditer(r"\{([^{}]*)\}", texte):
                if m.start() > pos:
                    segments.append({"texte": texte[pos:m.start()]})
                segments.append({"trou": m.group(1).strip()})
                pos = m.end()
            if pos < len(texte):
                segments.append({"texte": texte[pos:]})
            if "{" in re.sub(r"\{[^{}]*\}", "", texte) or "}" in re.sub(r"\{[^{}]*\}", "", texte):
                rapport.erreur(id_jeu, "accolade non refermée dans le texte")
            if not any("trou" in s for s in segments):
                rapport.erreur(id_jeu, "texte sans aucun mot entre {accolades}")
            d["textes"].append(segments)
        d["distracteurs"] = couper(un(champs, "distracteurs") or "", ",")
        d["_champs_utilises"] = ["texte", "distracteurs"]

    elif t == "RELIER":
        d["paires"] = []
        for it in items:
            p = couper_fleche(it, "⇄")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « ⇄ » : « {it[:60]} »")
                continue
            d["paires"].append({"gauche": p[0], "droite": p[1]})

    elif t == "TRIER":
        cats = couper(un(champs, "catégories") or "", "/")
        d["categories"] = cats
        d["cartes"] = []
        for it in items:
            p = couper_fleche(it, "→")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « → » : « {it[:60]} »")
                continue
            categorie, precision = p[1], None
            # « catégorie (précision) » : la précision s'affiche à la correction.
            m = re.match(r"^(.*?)\s*\(([^)]*)\)$", p[1])
            if p[1] not in cats and m and m.group(1) in cats:
                categorie, precision = m.group(1), m.group(2)
            if categorie not in cats:
                rapport.erreur(id_jeu, f"catégorie « {p[1]} » absente de la liste des catégories")
            carte = {"texte": p[0], "categorie": categorie}
            if precision:
                carte["precision"] = precision
            d["cartes"].append(carte)
        vides = [c for c in cats if c not in {x["categorie"] for x in d["cartes"]}]
        if vides:
            rapport.avert(id_jeu, f"catégorie(s) sans aucune carte : {', '.join(vides)}")
        d["_champs_utilises"] = ["catégories"]

    elif t == "CLASSER":
        d["critere"] = un(champs, "critère")
        d["sens"] = un(champs, "sens")
        d["elements"] = []
        for it in items:
            p = couper_fleche(it, "=")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « = » : « {it[:60]} »")
                continue
            v = nombre(p[1])
            if v is None:
                rapport.erreur(id_jeu, f"valeur non numérique : « {p[1]} »")
            elif re.search(r"\bmilliards?\b|\bMd", p[1]):
                v *= 1e9
            elif re.search(r"\bmillions?\b", p[1]):
                v *= 1e6
            d["elements"].append({"element": p[0], "valeur": v, "valeur_texte": p[1]})
        # L'ordre de la liste dans le .docx est l'ordre attendu : on vérifie qu'il est cohérent.
        vals = [e["valeur"] for e in d["elements"] if e["valeur"] is not None]
        croissant = all(a <= b for a, b in zip(vals, vals[1:]))
        decroissant = all(a >= b for a, b in zip(vals, vals[1:]))
        if not (croissant or decroissant):
            rapport.erreur(id_jeu, "les valeurs ne sont ni croissantes ni décroissantes dans l'ordre de la liste")
        # Rang de chaque élément : les ex aequo partagent le même rang.
        rang, precedent = 0, object()
        for i, e in enumerate(d["elements"]):
            if e["valeur"] != precedent:
                rang = i + 1
                precedent = e["valeur"]
            e["rang"] = rang
        d["_champs_utilises"] = ["critère", "sens"]

    elif t == "CAS":
        d["enonce"] = un(champs, "énoncé")
        d["choix"] = []
        for it in sous_listes.get("choix", []):
            m = re.match(r"^([A-Z])\)\s*(.*)$", it)
            if not m:
                rapport.erreur(id_jeu, f"choix mal formé (attendu « A) … ») : « {it[:60]} »")
                continue
            d["choix"].append({"lettre": m.group(1), "texte": m.group(2)})
        d["bonne"] = (un(champs, "bonne") or "").strip().upper()
        if d["bonne"] and d["bonne"] not in {c["lettre"] for c in d["choix"]}:
            rapport.erreur(id_jeu, f"la bonne réponse « {d['bonne']} » ne fait pas partie des choix")
        d["explication"] = un(champs, "explication")
        if items:
            rapport.avert(id_jeu, "lignes « - » hors du champ choix : ignorées")
        d["_champs_utilises"] = ["énoncé", "choix", "bonne", "explication"]

    elif t == "ANALYSE":
        d["etapes"] = []
        for it in items:
            m = RE_CHAMP.match(it)
            if not m:
                rapport.erreur(id_jeu, f"étiquette sans « Étape : » : « {it[:60]} »")
                continue
            d["etapes"].append({"case": m.group("cle").strip(), "etiquette": nettoyer(m.group("val"))})
        cases = [e["case"] for e in d["etapes"]]
        if cases != ETAPES_ANALYSE:
            rapport.erreur(id_jeu, f"cases attendues {ETAPES_ANALYSE}, trouvées {cases}")

    elif t == "CALCUL":
        for cle in ("formule", "exemple", "générateur", "réponse", "tolérance"):
            d[slug(cle).replace("-", "_")] = un(champs, cle)
        # Étape « relier » facultative avant le calcul : « - sigle ⇄ définition ».
        d["paires"] = [{"gauche": p[0], "droite": p[1]} for p in (couper_fleche(it, "⇄") for it in items) if p]
        tol = d.pop("tolerance")
        d["tolerance_texte"] = tol
        if tol is None:
            d["tolerance"] = None  # pas de tolérance : réponse exacte
        else:
            v = nombre(tol)
            if v is None:
                rapport.erreur(id_jeu, f"tolérance illisible : « {tol} »")
            d["tolerance"] = {"valeur": v, "relative": "%" in tol}
        d["recette"] = reglage_present(DOSSIER_RECETTES, id_jeu)
        if not d["recette"]:
            rapport.avert(id_jeu, f"recette de calcul à écrire dans recettes/{seance}.ts")
        d["_champs_utilises"] = ["formule", "exemple", "générateur", "réponse", "tolérance"]

    elif t == "ERREUR":
        d["texte"] = un(champs, "texte")
        d["erreurs"] = []
        for it in items:
            p = couper_fleche(it, "→")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « → » : « {it[:60]} »")
                continue
            passage = p[0].strip("«» ").strip()
            trouve = comparable(passage) in comparable(d["texte"] or "")
            if not trouve:
                rapport.erreur(id_jeu, f"passage fautif introuvable tel quel dans le texte : « {passage} »")
            d["erreurs"].append({"passage": passage, "correction": p[1], "trouve_dans_texte": trouve})
        d["_champs_utilises"] = ["texte"]

    elif t == "CARTE":
        niveau_brut = un(champs, "niveau") or ""
        # « pays », « zone » (un ensemble de pays) → on touche des pays ;
        # « ville », « point » (un détroit, un canal…) → on touche des points.
        # « pays / ville », « zone / pays »… : niveau mixte, décrit lieu par lieu dans cartes/<séance>.ts.
        mots = set(re.findall(r"pays|zone|ville|point", niveau_brut.lower()))
        niveau = "pays" if mots & {"pays", "zone"} else "ville" if mots else None
        if niveau is None:
            rapport.erreur(id_jeu, f"niveau inconnu : « {niveau_brut} » (attendu pays, zone, ville ou point)")
        d["niveau"] = niveau
        d["niveau_texte"] = niveau_brut
        d["lieux"] = []
        for it in items:
            p = couper_fleche(it, "→")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « → » : « {it[:60]} »")
                continue
            element, groupe = p[0], None
            m = re.match(r"^(.*?)\s*\(([^)]*)\)$", element)
            if m:
                element, groupe = m.group(1), m.group(2)
            cible, indice = p[1], None
            m = re.match(r"^(.*?)\s*\(([^)]*)\)$", cible)
            if m:
                cible, indice = m.group(1), m.group(2)
            noms = [x for x in re.split(r",\s*|\s+et\s+", cible) if x]
            d["lieux"].append({"element": element, "groupe": groupe, "reponses": noms,
                               "reponse_texte": p[1], "indice": indice})
        d["reglage_carte"] = reglage_present(DOSSIER_CARTES, id_jeu)
        if not d["reglage_carte"]:
            rapport.avert(id_jeu, f"réglage de carte (zone, villes) à écrire dans cartes/{seance}.ts")
        d["_champs_utilises"] = ["niveau"]

    elif t == "SCHEMA":
        # « image : aucune » (ou « à dessiner ») est permis : le schéma n'existe alors qu'en SVG.
        valeur_image = un(champs, "image") or ""
        sans_image = valeur_image.lower().startswith(("aucune", "à dessiner", "a dessiner"))
        d["image"] = None if sans_image else ref_image(id_jeu, valeur_image, images, rapport)
        d["conseil"] = un(champs, "conseil")
        if not d["conseil"]:
            rapport.avert(id_jeu, "pas de champ conseil")
        d["etiquettes"] = []
        for it in items:
            p = couper_fleche(it, "→")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « → » : « {it[:60]} »")
                continue
            d["etiquettes"].append({"etiquette": p[0], "emplacement": p[1]})
        svg = DOSSIER_SCHEMAS / f"{id_jeu}.svg"
        d["svg"] = f"schemas/{id_jeu}.svg" if svg.exists() else None
        if not svg.exists():
            rapport.avert(id_jeu, f"schéma SVG à dessiner : schemas/{id_jeu}.svg"
                          + (" (obligatoire : ce schéma n'a pas d'image)" if sans_image else ""))
        d["_champs_utilises"] = ["image", "conseil"]

    elif t == "GRAPHIQUE":
        valeur_image = un(champs, "image") or ""
        d["images"] = []
        if valeur_image.lower().startswith(("à tracer", "a tracer")):
            # Graphique sans image dans le cours : il est tracé à la main dans graphiques/<id>.svg.
            d["image"] = None
            d["trace"] = (DOSSIER_GRAPHIQUES / f"{id_jeu}.svg").exists()
            if not d["trace"]:
                rapport.avert(id_jeu, f"graphique à tracer : graphiques/{id_jeu}.svg")
        else:
            # Plusieurs images possibles : « image12.png et image13.png ».
            refs = re.findall(r"image\d+\.\w+", valeur_image) if re.search(r"\bet\b|,", valeur_image) else []
            if len(refs) > 1:
                d["images"] = [n for n in (ref_image(id_jeu, r, images, rapport) for r in refs) if n]
                d["image"] = d["images"][0] if d["images"] else None
            else:
                d["image"] = ref_image(id_jeu, valeur_image, images, rapport)
        d["questions"] = []
        for it in items:
            p = couper_fleche(it, "→")
            if p is None:
                rapport.erreur(id_jeu, f"élément sans « → » : « {it[:60]} »")
                continue
            d["questions"].append({"question": p[0], "reponse": p[1]})
        d["distracteurs"] = reglage_present(DOSSIER_GRAPHIQUES, id_jeu)
        if not d["distracteurs"]:
            rapport.avert(id_jeu, f"pas de mauvaises réponses dans graphiques/{seance}.ts : questions en auto-évaluation")
        d["_champs_utilises"] = ["image"]

    return d


# ---------------------------------------------------------------------------
# Lecture d'un fichier de cours
# ---------------------------------------------------------------------------
def lire_legende(lignes: list[str], rapport: Rapport) -> dict:
    types = []
    for l in lignes:
        m = re.match(r"^([A-ZÉÈ]+)\s*=", l)
        if m:
            types.append(m.group(1))
    for t in types:
        if t not in TYPES:
            rapport.erreur(None, f"la légende décrit le type « {t} », que le site ne sait pas encore jouer")
    for t in TYPES:
        if types and t not in types:
            rapport.avert(None, f"le type « {t} » n'est pas décrit dans la légende de ce fichier")
    langue = "fr"
    for l in lignes:
        m = re.match(r"^Langue des jeux\s*:\s*(\w+)", l, re.IGNORECASE)
        if m and m.group(1).lower().startswith(("anglais", "english")):
            langue = "en"
    return {"texte": lignes, "types": types, "langue": langue}


def identifier(fichier: Path) -> tuple[str, str]:
    """(matière, séance) d'après le dossier et le nom du fichier."""
    rel = fichier.relative_to(DOSSIER_COURS)
    m = re.search(r"s[ée]ance\s*_?(\d+)", fichier.stem, re.IGNORECASE)
    seance = f"S{m.group(1)}" if m else slug(fichier.stem)
    if len(rel.parts) > 1:
        matiere = rel.parts[0]
    else:
        matiere = re.split(r"_s[ée]ance", fichier.stem, flags=re.IGNORECASE)[0]
    return matiere, seance


RE_SEANCE_SOUS_TITRE = re.compile(r"^(CM|TD|TP|S[ée]ance|S|Cours)\s*(\d+)", re.IGNORECASE)


def traiter_fichier(fichier: Path) -> list[tuple[dict, Rapport]]:
    """Un fichier peut contenir plusieurs séances : chacune commence par un Titre
    (puis son Sous-titre, qui donne l'identifiant : « CM 1 — … » → CM1)."""
    matiere, seance_fichier = identifier(fichier)
    document = docx.Document(str(fichier))

    # Images : toutes celles de word/media/
    images: dict[str, bytes] = {}
    for rel in document.part.rels.values():
        if "image" in rel.reltype:
            part = rel.target_part
            images[Path(str(part.partname)).name] = part.blob

    blocs = list(blocs_du_document(document))
    est_titre = lambda b: isinstance(b, Paragraph) and b.style is not None and b.style.name == "Title" and nettoyer(b.text)
    debuts = [i for i, b in enumerate(blocs) if est_titre(b)]
    if len(debuts) <= 1:
        return [traiter_seance(fichier, matiere, seance_fichier, blocs, images, None)]
    resultats = []
    legende = None
    for k, debut in enumerate(debuts):
        morceau = blocs[(0 if k == 0 else debut):(debuts[k + 1] if k + 1 < len(debuts) else len(blocs))]
        sous_titre = next((nettoyer(b.text) for b in morceau if isinstance(b, Paragraph) and b.style is not None
                           and b.style.name == "Subtitle"), "")
        m = RE_SEANCE_SOUS_TITRE.match(sous_titre)
        seance = (m.group(1).upper().replace("SÉANCE", "S").replace("SEANCE", "S").replace("COURS", "C") + m.group(2)) if m else f"{seance_fichier}-{k + 1}"
        res, rapport = traiter_seance(fichier, matiere, seance, morceau, images, legende)
        legende = legende or res["legende"]
        resultats.append((res, rapport))
    return resultats


def traiter_seance(fichier: Path, matiere: str, seance: str, blocs: list, images_fichier: dict[str, bytes],
                   legende_commune: dict | None) -> tuple[dict, Rapport]:
    rapport = Rapport(f"{fichier.relative_to(RACINE)} [{seance}]")
    images = images_fichier
    DERNIERE_IMAGE["nom"] = None
    DERNIERE_IMAGE["vues"] = set()
    DERNIERE_IMAGE["ordre"] = [n for b in blocs if isinstance(b, Paragraph) for n in images_du_paragraphe(b)]

    resultat = {
        "matiere": matiere,
        "matiere_id": slug(matiere),
        "seance": seance,
        "fichier": fichier.name,
        "titre_cours": None,
        "titre_seance": None,
        "legende": legende_commune,
        "sections": [],
        "jeux": [],
    }

    chemin: list[str] = []        # titres de niveau 1, 2, 3 en cours
    section = None                # section courante (dict)
    ids_sections: set[str] = set()
    dans_legende, legende = False, []
    jeu_ouvert = None             # (id, type, lignes, section_id)
    ids_jeux: set[str] = set()

    def nouvelle_section(titre: str, niveau: int):
        nonlocal section, chemin
        chemin = chemin[: niveau - 1] + [titre]
        base = slug(titre)[:40].strip("-")
        sid, n = base, 2
        while sid in ids_sections:
            sid, n = f"{base}-{n}", n + 1
        ids_sections.add(sid)
        section = {"id": sid, "titre": titre, "niveau": niveau, "chemin": list(chemin), "contenu": []}
        resultat["sections"].append(section)

    for bloc in blocs:
        if isinstance(bloc, Table):
            lignes_tab = [[nettoyer(c.text) for c in row.cells] for row in bloc.rows]
            if jeu_ouvert:
                rapport.erreur(jeu_ouvert[0], "tableau à l'intérieur d'un bloc de jeu : non pris en charge")
            elif section is not None:
                section["contenu"].append({"type": "tableau", "lignes": lignes_tab})
            continue

        texte = nettoyer(bloc.text)
        style = bloc.style.name if bloc.style is not None else ""

        # Légende
        if texte == "[[LÉGENDE JEUX]]":
            dans_legende = True
            continue
        if texte == "[[/LÉGENDE JEUX]]":
            dans_legende = False
            resultat["legende"] = lire_legende(legende, rapport)
            continue
        if dans_legende:
            if texte:
                legende.append(texte)
            continue

        # Jeux
        m = RE_DEBUT_JEU.match(texte)
        if m:
            if jeu_ouvert:
                rapport.erreur(jeu_ouvert[0], "bloc non refermé par [[/JEU]] avant le jeu suivant")
            jeu_ouvert = (m.group("id").strip(), m.group("type").strip().upper(), [], section["id"] if section else None)
            continue
        if texte.startswith("[[JEU"):
            rapport.erreur(None, f"ligne d'ouverture de jeu mal formée : « {texte[:60]} »")
            continue
        if RE_FIN_JEU.match(texte):
            if not jeu_ouvert:
                rapport.erreur(None, "[[/JEU]] sans ouverture correspondante")
                continue
            id_jeu, type_jeu, lignes, sid = jeu_ouvert
            if id_jeu in ids_jeux:
                rapport.erreur(id_jeu, "identifiant de jeu en double")
            ids_jeux.add(id_jeu)
            resultat["jeux"].append(analyser_jeu(id_jeu, type_jeu, lignes, sid, set(images), seance, rapport))
            jeu_ouvert = None
            continue
        if jeu_ouvert:
            if texte:
                jeu_ouvert[2].append(texte)
            continue

        # Texte du cours
        if style == "Title":
            resultat["titre_cours"] = texte
            continue
        if style == "Subtitle":
            resultat["titre_seance"] = texte
            continue
        niveau = niveau_titre(style)
        if niveau and texte:
            nouvelle_section(texte, niveau)
            continue
        if section is None:
            if texte:
                rapport.avert(None, f"texte avant le premier titre, ignoré : « {texte[:60]} »")
            continue
        for nom in images_du_paragraphe(bloc):
            section["contenu"].append({"type": "image", "fichier": nom})
            DERNIERE_IMAGE["nom"] = nom
            DERNIERE_IMAGE["vues"].add(nom)
        if not texte:
            continue
        if style.startswith("List Bullet"):
            niv = 2 if style.endswith("2") else 1
            section["contenu"].append({"type": "puce", "niveau": niv, "texte": texte})
        elif style.startswith("List Number"):
            section["contenu"].append({"type": "numero", "texte": texte})
        elif style == "Quote":
            section["contenu"].append({"type": "citation", "texte": texte})
        elif style == "Caption":
            section["contenu"].append({"type": "legende", "texte": texte})
        else:
            section["contenu"].append({"type": "paragraphe", "texte": texte})

    if jeu_ouvert:
        rapport.erreur(jeu_ouvert[0], "bloc non refermé par [[/JEU]] en fin de document")
    if resultat["legende"] is None:
        rapport.erreur(None, "pas de légende [[LÉGENDE JEUX]] … [[/LÉGENDE JEUX]] au début du fichier")

    resultat["alertes"] = {"erreurs": rapport.erreurs, "avertissements": rapport.avertissements}

    # Écriture
    # On réécrit les fichiers sans supprimer le dossier : si le site tourne
    # (npm run dev), il continue de les trouver. Seules les images disparues
    # du .docx sont effacées.
    # Seulement les images de cette séance (celles du cours et celles des jeux).
    utilisees = {b["fichier"] for sec in resultat["sections"] for b in sec["contenu"] if b["type"] == "image"}
    utilisees |= {j.get("image") for j in resultat["jeux"] if j.get("image")}
    images = {nom: contenu for nom, contenu in images_fichier.items() if nom in utilisees}
    dossier = DOSSIER_SORTIE / resultat["matiere_id"] / seance
    (dossier / "images").mkdir(parents=True, exist_ok=True)
    for ancienne in (dossier / "images").iterdir():
        if ancienne.name not in images:
            ancienne.unlink()
    for nom, contenu in images.items():
        (dossier / "images" / nom).write_bytes(contenu)
    (dossier / "seance.json").write_text(json.dumps(resultat, ensure_ascii=False, indent=2), encoding="utf-8")
    return resultat, rapport


def main() -> int:
    fichiers = sorted(p for p in DOSSIER_COURS.rglob("*.docx") if not p.name.startswith("~$"))
    if not fichiers:
        print("Aucun fichier .docx dans cours/")
        return 1
    index: dict[str, dict] = {}
    total_erreurs = 0
    for res, rapport in (r for f in fichiers for r in traiter_fichier(f)):
        mat = index.setdefault(res["matiere_id"], {"id": res["matiere_id"], "nom": res["matiere"], "seances": []})
        mat["seances"].append({
            "id": res["seance"],
            "titre": res["titre_seance"],
            "titre_cours": res["titre_cours"],
            "langue": (res["legende"] or {}).get("langue", "fr"),
            "chemin": f"data/{res['matiere_id']}/{res['seance']}/seance.json",
            "jeux": [{"id": j["id"], "type": j["type"], "titre": j["titre"],
                      "hors_cours": j["hors_cours"], "valide": j["valide"]} for j in res["jeux"]],
        })
        # Rapport console
        compte: dict[str, int] = {}
        for j in res["jeux"]:
            compte[j["type"]] = compte.get(j["type"], 0) + 1
        print(f"\n=== {rapport.fichier} → {res['matiere']} / {res['seance']} ===")
        print(f"{len(res['jeux'])} jeux, {len(res['sections'])} sections")
        for t, n in sorted(compte.items(), key=lambda x: -x[1]):
            print(f"  {t:<10} {n}")
        for e in rapport.erreurs:
            print(f"  \033[31mERREUR\033[0m [{e['jeu'] or '-'}] {e['message']}")
        for a in rapport.avertissements:
            print(f"  \033[33mattention\033[0m [{a['jeu'] or '-'}] {a['message']}")
        total_erreurs += len(rapport.erreurs)
    # Matières dans l'ordre alphabétique, sans tenir compte des accents (Économie avant Marketing).
    def sans_accents(t):
        return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")

    for mat in index.values():
        mat["seances"].sort(key=lambda s: (re.sub(r"\d+$", "", s["id"]), int(re.search(r"(\d+)$", s["id"]).group(1)) if re.search(r"\d+$", s["id"]) else 0))
    (DOSSIER_SORTIE / "index.json").write_text(
        json.dumps({"matieres": sorted(index.values(), key=lambda m: sans_accents(m["nom"]).lower())},
                   ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n{total_erreurs} erreur(s).")
    return 1 if total_erreurs else 0


if __name__ == "__main__":
    sys.exit(main())
