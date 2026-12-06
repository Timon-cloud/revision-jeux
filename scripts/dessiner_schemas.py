"""Dessine les schémas SVG des jeux SCHEMA (sans leurs textes), dans schemas/<id>.svg.

Chaque emplacement d'étiquette est un <rect class="zone" data-etiquettes="…">,
où data-etiquettes liste les numéros (dans l'ordre du .docx) des étiquettes
acceptées : plusieurs numéros quand des étiquettes sont interchangeables
(les 10 pétales de la fleur). Les courbes sont calculées ici, puis le fichier
SVG est écrit ; on peut ensuite le retoucher à la main.
"""
import json
import math
import subprocess
from pathlib import Path

DOSSIER = Path(__file__).resolve().parent.parent / "schemas"

TETE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {l} {h}" font-family="system-ui, sans-serif">
<defs>
  <marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker>
  <pattern id="hachures" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M4 0 V8" stroke="#555" stroke-width="1.2"/></pattern>
</defs>
"""


def zone(etiquettes, x, y, l, h):
    return f'<rect class="zone" data-etiquettes="{etiquettes}" x="{x:.0f}" y="{y:.0f}" width="{l:.0f}" height="{h:.0f}"/>\n'


def trace(points):
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in points)


def ecrire(nom, l, h, corps):
    (DOSSIER / f"{nom}.svg").write_text(TETE.format(l=l, h=h) + corps + "</svg>\n", encoding="utf-8")


# S1-04 : innovations continues vs disruptives (Christensen)
c = '<g fill="none" stroke-width="3">\n'
c += '<path d="M60 40 V455 H840" stroke="#777" stroke-width="2"/>\n'
c += '<path d="M90 350 L580 150" stroke="#1f6f8b" marker-end="url(#fl)"/>\n'
c += '<path d="M125 398 L620 196" stroke="#3aa655" marker-end="url(#fl)"/>\n'
c += '<path d="M90 330 L700 255" stroke="#d7263d" stroke-dasharray="12 8" marker-end="url(#fl)"/>\n'
c += '<g stroke="#1f6f8b" stroke-width="2.2" stroke-dasharray="2 4">'
c += '<path d="M100 342 Q112 292 165 318" marker-end="url(#fl)"/><path d="M190 312 Q212 258 268 276" marker-end="url(#fl)"/><path d="M300 262 Q330 175 430 212" marker-end="url(#fl)"/></g>\n'
c += '<path d="M95 360 Q85 395 118 400" stroke="#3aa655" marker-end="url(#fl)"/>\n'
c += '<path d="M640 128 Q700 175 640 222" stroke="#f07c22"/>\n'
c += '</g>\n'
c += '<text x="30" y="250" transform="rotate(-90 30 250)" text-anchor="middle" font-size="18" fill="#555">Performance</text>\n'
c += '<text x="70" y="478" font-size="18" fill="#555">Temps</text>\n'
c += zone(0, 565, 282, 230, 48) + zone(1, 665, 110, 185, 70) + zone(2, 62, 205, 185, 55)
c += zone(3, 100, 405, 200, 40) + zone(4, 230, 55, 300, 55) + zone(5, 330, 352, 220, 50)
ecrire("S1-04", 860, 490, c)

# S1-07 : courbe de diffusion de Rogers
x0, x1, mu, sd = 80, 760, 440, 85
def cloche(x):
    return math.exp(-((x - mu) / sd) ** 2 / 2)
def cumul(x):
    return 0.5 * (1 + math.erf((x - mu) / (sd * math.sqrt(2))))
haut = [(x, 250 - 190 * cumul(x)) for x in range(x0, x1 + 1, 4)]
bas = [(x, 540 - 175 * cloche(x)) for x in range(x0, x1 + 1, 4)]
c = '<g fill="none" stroke="#222" stroke-width="2">\n'
c += f'<path d="M{x0} 250 V22" marker-end="url(#fl)"/><path d="M{x0} 250 H{x1 + 25}" marker-end="url(#fl)"/>\n'
c += f'<path d="M{x0 + 10} 60 H{x1}" stroke-dasharray="14 10"/>\n'
c += f'<path d="{trace(haut)}" stroke-width="3"/>\n'
c += f'<path d="M{x0} 540 V300" marker-end="url(#fl)"/><path d="M{x0} 540 H{x1 + 25}" marker-end="url(#fl)"/>\n'
c += f'<path d="{trace(bas)}" stroke-width="3"/>\n'
for xs in (mu - 2 * sd, mu - sd, mu, mu + sd):
    c += f'<path d="M{xs} 540 V{540 - 175 * cloche(xs):.1f}" stroke-width="1.2"/>\n'
c += '</g>\n<g font-size="17" fill="#333" text-anchor="middle">\n'
for i, xm in enumerate(((x0 + mu - 2 * sd) / 2, mu - 1.5 * sd, mu - 0.5 * sd, mu + 0.5 * sd, (mu + sd + x1) / 2)):
    c += f'<text x="{xm:.0f}" y="565">({i + 1})</text>'
c += '\n</g>\n'
c += '<text x="790" y="272" font-size="16" fill="#555" text-anchor="end">temps</text><text x="790" y="585" font-size="16" fill="#555" text-anchor="end">temps</text>\n'
leaders = [((40, 300, 170, 44), (205, 532)), ((120, 395, 170, 44), (305, 520)), ((240, 300, 170, 44), (400, 470)),
           ((475, 300, 170, 44), (482, 470)), ((600, 400, 170, 44), (600, 520)), ((525, 140, 150, 44), (452, 146))]
c += '<g stroke="#999" stroke-width="1.5">' + "".join(
    f'<line x1="{x + l / 2}" y1="{y + h}" x2="{px}" y2="{py}"/>' if py > y else f'<line x1="{x}" y1="{y + h / 2}" x2="{px}" y2="{py}"/>'
    for (x, y, l, h), (px, py) in leaders) + '</g>\n'
for i, ((x, y, l, h), _) in enumerate(leaders):
    c += zone(i, x, y, l, h)
ecrire("S1-07", 800, 595, c)

# S1-16 : la fleur du billet classique (10 pétales + cœur)
cx, cy = 430, 320
c = '<g stroke="#c9a227" stroke-width="2">\n'
zones = ""
for k in range(10):
    a = -math.pi / 2 + k * 2 * math.pi / 10
    px, py = cx + 285 * math.cos(a), cy + 235 * math.sin(a)
    deg = math.degrees(a)
    c += f'<ellipse cx="{cx + 160 * math.cos(a):.1f}" cy="{cy + 135 * math.sin(a):.1f}" rx="95" ry="38" transform="rotate({deg:.1f} {cx + 160 * math.cos(a):.1f} {cy + 135 * math.sin(a):.1f})" fill="#fdf3c4"/>\n'
    zones += zone("0 1 2 3 4 5 6 7 8 9", px - 80, py - 27, 160, 54)
c += f'<circle cx="{cx}" cy="{cy}" r="78" fill="#f4b942"/>\n</g>\n'
c += zones + zone(10, cx - 72, cy - 28, 144, 56)
ecrire("S1-16", 860, 640, c)

# S1-30 : les 4 groupes de compagnies européennes
c = '<g stroke="#222" stroke-width="1.6">\n'
c += '<ellipse cx="290" cy="150" rx="150" ry="95" fill="#c8c8c8"/>\n'
c += '<ellipse cx="320" cy="335" rx="155" ry="80" fill="#fff"/>\n'
c += '<ellipse cx="540" cy="430" rx="130" ry="45" fill="#dcdcdc"/>\n'
c += '<ellipse cx="715" cy="135" rx="135" ry="55" transform="rotate(-18 715 135)" fill="#a9a9a9"/>\n'
c += '<path d="M330 40 V480 M110 255 H850" fill="none" stroke-width="2"/>\n</g>\n'
c += zone(0, 10, 10, 220, 66) + zone(1, 580, 465, 270, 50)
c += zone(2, 610, 110, 200, 52) + zone(3, 170, 105, 250, 92) + zone(4, 440, 405, 200, 50) + zone(5, 195, 290, 260, 92)
ecrire("S1-30", 860, 580, c)

# S1-33 : une baisse de prix sur la courbe de demande
ox, oy = 150, 450
def yd(x):  # droite de demande
    return 120 + (x - ox) * 0.46
x200 = ox + (300 - 120) / 0.46
x180 = ox + (330 - 120) / 0.46
c = '<g fill="none" stroke-width="2">\n'
c += f'<path d="M{ox} {oy} V25" stroke="#666" marker-end="url(#fl)"/><path d="M{ox} {oy} H830" stroke="#666" marker-end="url(#fl)"/>\n'
c += f'<path d="M{ox} 120 L790 {yd(790):.0f}" stroke="#e00" stroke-width="3.5"/>\n'
c += f'<path d="M{ox} 300 H{x200:.0f} V{oy} M{ox} 330 H{x180:.0f} V{oy}" stroke="#e00" stroke-dasharray="3 4"/>\n'
c += f'<path d="M{ox} 200 Q{ox + 55} 190 {ox + 62} 148" stroke="#555"/>\n'
c += f'<path d="M260 302 V326" stroke="#e00" stroke-width="5" marker-end="url(#fl)"/><path d="M{x200 + 8:.0f} 400 H{x180 - 4:.0f}" stroke="#e00" stroke-width="5" marker-end="url(#fl)"/>\n'
c += '</g>\n<g font-size="26" fill="#222"><text x="120" y="30">P</text><text x="815" y="488">Q</text><text x="135" y="485">0</text></g>\n'
c += zone(0, 25, 95, 115, 48) + zone(1, ox + 10, 208, 62, 40) + zone(2, 15, 290, 125, 52) + zone(3, x200 - 40, 460, 190, 46)
ecrire("S1-33", 860, 520, c)

# S1-44 : la dynamique du prix prédateur
ax, yc, yp, ym, ts, tf = 210, 330, 400, 170, 470, 720
c = '<g stroke="#222" stroke-width="2" fill="none">\n'
c += f'<path d="M{ax} 480 V30" marker-end="url(#fl)"/><path d="M{ax} {yc} H{tf + 40}" marker-end="url(#fl)"/>\n'
c += f'<rect x="{ax}" y="{yc}" width="{ts - ax}" height="{yp - yc}" fill="#eee"/>\n'
c += f'<rect x="{ts}" y="{ym}" width="{tf - ts}" height="{yc - ym}" fill="url(#hachures)"/>\n'
c += f'<path d="M{ax} {ym} H{ts}" stroke-width="1.2" stroke-dasharray="2 3"/>\n</g>\n'
c += f'<g font-size="24" font-style="italic" fill="#222"><text x="{ax - 32}" y="40">Π</text><text x="{tf + 45}" y="{yc + 40}">t</text></g>\n'
c += zone(0, 10, yc - 25, 190, 50) + zone(1, 10, yp - 10, 190, 50) + zone(2, 10, ym - 25, 190, 50)
c += zone(3, ts + 4, yc + 8, 70, 40) + zone(4, ax + 70, yc + 12, 130, 46) + zone(5, ts + 60, 225, 130, 46)
ecrire("S1-44", 860, 490, c)

# --- Marketing (non encore validés) ------------------------------------------------

# MK-CM2-08 : combien de segments cibler ? L'échelle de 6 stratégies, de gauche à droite.
ROUGE, ROSE, PALE = "#e8453c", "#f4cccc", "#fae6e6"
colonnes = [  # (hauteur relative, couleur, texte) de chaque bloc, de haut en bas
    [(3, ROUGE, "Market")],
    [(1, ROUGE, "A"), (1, ROSE, "B"), (1, PALE, "C")],
    [(1, ROUGE, "A"), (1, ROSE, "B"), (1, PALE, "")],
    [(1, ROUGE, ""), (1, ROSE, ""), (1, PALE, "C")],
    [(1, ROUGE, ""), (1, ROSE, ""), (0.5, PALE, ""), (0.6, ROSE, "C2")],
    [(0.6, ROUGE, "A1"), (0.6, ROSE, "A2"), (0.6, PALE, "B1"), (0.6, ROSE, "B2"), (0.6, PALE, "C1"), (0.6, ROSE, "C2")],
]
c = f'<path d="M80 150 H880" stroke="{ROUGE}" stroke-width="4" fill="none"/>\n'
for i, blocs in enumerate(colonnes):
    x = 80 + 160 * i
    c += f'<path d="M{x} 132 V150" stroke="{ROUGE}" stroke-width="4"/>\n'
    y = 170
    for hauteur, couleur, texte in blocs:
        hh = 100 * hauteur
        c += f'<rect x="{x - 55}" y="{y}" width="110" height="{hh - 3:.0f}" fill="{couleur}"/>\n'
        if texte:
            blanc = couleur == ROUGE
            c += (f'<text x="{x}" y="{y + hh / 2 + 6:.0f}" text-anchor="middle" font-size="17" font-weight="600" '
                  f'fill="{"#fff" if blanc else "#222"}">{texte}</text>\n')
        y += hh
    c += zone(i, x - 78, 10, 156, 110)
ecrire("MK-CM2-08", 960, 545, c)

# MK-CM3-04 : les 5 niveaux de produit de Kotler. Cercles emboîtés, tangents en bas ;
# à gauche le nom du niveau (dans son anneau), à droite l'exemple de l'hôtel.
cx, bas = 290, 550
rayons = [265, 218, 171, 124, 77]  # Potential → Core
couleurs = ["#7030a0", "#002060", "#0070c0", "#92d050", "#ffc000"]
c = ""
for r, coul in zip(rayons, couleurs):
    c += f'<circle cx="{cx}" cy="{bas - r}" r="{r}" fill="{coul}" stroke="#fff" stroke-width="2"/>\n'
c += '<text x="770" y="24" text-anchor="middle" font-size="18" font-style="italic" fill="#555">e.g. a hotel</text>\n'
for k, r in enumerate(rayons):
    niveau = 4 - k  # 0 = Core … 4 = Potential (ordre du .docx)
    interieur = rayons[k + 1] if k + 1 < len(rayons) else 0
    haut = bas - 2 * r
    yz = haut + 18 if interieur else bas - r - 25
    hz = 2 * (r - interieur) - 36 if interieur else 50
    c += zone(niveau, cx - 85, yz, 170, hz)
    # Trait de rappel de l'anneau vers la case de l'exemple.
    ym = yz + hz / 2
    xa = cx + math.sqrt(max(r * r - (bas - r - ym) ** 2, 0)) - 12
    ye = 40 + 102 * k
    c += f'<path d="M{xa:.0f} {ym:.0f} L585 {ye + 40}" stroke="#888" stroke-width="2" stroke-dasharray="5 4" fill="none"/>\n'
    c += f'<circle cx="{xa:.0f}" cy="{ym:.0f}" r="5" fill="#fff" stroke="#333" stroke-width="2"/>\n'
    c += zone(5 + niveau, 590, ye, 380, 80)
ecrire("MK-CM3-04", 990, 560, c)

# MK-CM4-04 : le processus de communication (Shannon & Weaver), à dessiner :
# une chaîne de 5 cases fléchées, le bruit sur la transmission, le retour.
c = '<g fill="none" stroke="#333" stroke-width="2.5">\n'
for i in range(4):
    x = 15 + 200 * i + 170
    c += f'<path d="M{x + 2} 175 H{x + 28}" marker-end="url(#fl)"/>\n'
c += '<path d="M500 95 L485 108 L512 118 L497 136" stroke="#d7263d" marker-end="url(#fl)"/>\n'
c += '<path d="M900 212 V300 H100 V218" marker-end="url(#fl)" stroke-dasharray="9 6"/>\n'
c += '</g>\n'
for i in range(5):
    c += zone(i, 15 + 200 * i, 140, 170, 70)
c += zone(5, 405, 15, 190, 70) + zone(6, 330, 310, 340, 60)
ecrire("MK-CM4-04", 1000, 385, c)

# --- Géopolitique (non encore validés) -----------------------------------------------

def fond_de_carte(vue, l, h, points):
    """Tracé des pays (Natural Earth) et position des points, avec la projection du jeu CARTE."""
    sortie = subprocess.run(["node", str(Path(__file__).parent / "fond_de_carte.mjs"),
                             json.dumps({"vue": vue, "l": l, "h": h, "points": points})],
                            capture_output=True, text=True, check=True)
    return json.loads(sortie.stdout)


def zone_centree(etiquettes, x, y, l, h):
    return zone(etiquettes, x - l / 2, y - h / 2, l, h)


# GEO-C1-02 : Heartland et Rimland. Fond de carte de l'Eurasie sans aucun nom ;
# le Heartland en pointillés, le Rimland en bande côtière, l'Europe orientale en tirets.
heartland = [[30, 60], [40, 68], [60, 72], [90, 73], [115, 70], [122, 60], [115, 50], [100, 45], [80, 42],
             [62, 40], [48, 45], [35, 52], [30, 60]]
rimland = [[-8, 43], [0, 48], [12, 47], [24, 41], [34, 36], [44, 31], [54, 26], [64, 25], [74, 19], [84, 22],
           [94, 20], [101, 14], [107, 18], [113, 23], [119, 30], [122, 38], [128, 44]]
europe_or = [[20, 55], [33, 55], [35, 47], [22, 45], [20, 55]]
reperes = [[82, 61], [80, 21.5], [27, 50.5]]
f = fond_de_carte([-12, 5, 150, 75], 960, 620, heartland + rimland + europe_or + reperes)
pts = f["points"]
ph, pr, pe, pz = pts[:len(heartland)], pts[len(heartland):len(heartland) + len(rimland)], \
    pts[len(heartland) + len(rimland):-3], pts[-3:]
c = '<clipPath id="cadre-carte"><rect x="0" y="0" width="960" height="620"/></clipPath>\n'
c += '<g clip-path="url(#cadre-carte)"><rect x="0" y="0" width="960" height="620" fill="#dfe9f3"/>\n'
c += f'<path d="{f["d"]}" fill="#f3f1ea" stroke="#9a968c" stroke-width="0.7"/>\n'
c += f'<path d="{trace(pr)}" fill="none" stroke="#e8893a" stroke-opacity="0.45" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>\n'
c += f'<path d="{trace(ph)} Z" fill="#7a5c99" fill-opacity="0.12" stroke="#222" stroke-width="6" stroke-dasharray="0.1 13" stroke-linecap="round"/>\n'
c += f'<path d="{trace(pe)} Z" fill="#2a7f62" fill-opacity="0.15" stroke="#2a7f62" stroke-width="3" stroke-dasharray="9 6"/>\n'
c += '</g>\n'
c += zone_centree(0, *pz[0], 210, 54) + zone_centree(1, *pz[1], 210, 54) + zone_centree(2, *pz[2], 170, 50)
ecrire("GEO-C1-02", 960, 620, c)

# GEO-C2-03 : le spectre de la puissance (Nye). Un axe du hard (à gauche) au soft (à droite),
# 4 graduations ; sous le schéma, Force (Aron) à gauche et Puissance (Nye) à droite.
c = '<rect x="150" y="20" width="790" height="250" fill="#fff" stroke="#333" stroke-width="2"/>\n'
c += '<g stroke="#333" stroke-width="2" fill="none">\n'
c += '<path d="M200 70 H900"/><path d="M550 50 V255" stroke-dasharray="5 5"/>\n'
c += '<path d="M205 200 H895" marker-start="url(#fl)" marker-end="url(#fl)" stroke-width="3"/>\n'
for x in (270, 430, 660, 820):
    c += f'<path d="M{x} 190 V210" stroke-width="5"/>\n'
c += '</g>\n'
c += '<g font-size="22" font-style="italic" fill="#333" text-anchor="middle"><text x="375" y="60">Hard</text><text x="725" y="60">Soft</text></g>\n'
for i, x in enumerate((270, 430, 660, 820)):
    c += zone_centree(i, x, 132, 150, 70)
c += '<g fill="none" stroke="#c0392b" stroke-width="2"><path d="M160 290 Q160 310 260 310 Q330 310 335 330 Q340 310 410 310 Q510 310 510 290"/>'
c += '<path d="M590 290 Q590 310 690 310 Q760 310 765 330 Q770 310 840 310 Q930 310 930 290"/></g>\n'
c += zone(4, 150, 340, 370, 90) + zone(5, 585, 340, 370, 90)
ecrire("GEO-C2-03", 960, 445, c)

# GEO-C2-05 : graphique « à tracer » à partir du tableau du cours (Pew, médiane de 20 pays).
# Écrit dans graphiques/ : c'est un graphique de jeu GRAPHIQUE, pas un schéma à compléter.
ANNEES = [2023, 2024, 2025, 2026]
SERIES = [  # (nom, valeurs, couleur, tirets, étiquettes)
    ("Opinion favorable des États-Unis", [58, 54, 48, 36], "#1f5fbf", "", None),
    ("Opinion favorable de la Chine", [32, 33, 38, 46], "#d7263d", "", None),
    ("Confiance dans le président américain", [54, 47, 32, 21], "#1f5fbf", "8 6", ["Biden", "Biden", "Trump", "Trump"]),
    ("Confiance dans Xi Jinping", [19, 19, 25, 31], "#d7263d", "8 6", None),
]
gx = lambda i: 150 + 230 * i
gy = lambda v: 450 - v * 5.2
c = '<rect x="0" y="0" width="960" height="560" fill="#fff"/>\n'
c += '<text x="480" y="28" text-anchor="middle" font-size="22" font-weight="700" fill="#222">Image des États-Unis et de la Chine dans le monde (Pew, 2023-2026)</text>\n'
c += '<text x="480" y="52" text-anchor="middle" font-size="15" fill="#666">Médiane de 20 pays, en %</text>\n'
for v in range(0, 71, 10):
    c += f'<path d="M90 {gy(v):.0f} H880" stroke="#e3e3e3"/><text x="80" y="{gy(v) + 5:.0f}" text-anchor="end" font-size="14" fill="#777">{v} %</text>\n'
for i, a in enumerate(ANNEES):
    c += f'<text x="{gx(i)}" y="468" text-anchor="middle" font-size="16" fill="#333">{a}</text>\n'
for k, (nom, vals, coul, tirets, etiq) in enumerate(SERIES):
    pts = [(gx(i), gy(v)) for i, v in enumerate(vals)]
    c += f'<path d="{trace(pts)}" fill="none" stroke="{coul}" stroke-width="3.5"' + (f' stroke-dasharray="{tirets}"' if tirets else "") + '/>\n'
    for i, (x, y) in enumerate(pts):
        dessus = k in (0, 1)  # séries du haut : étiquette au-dessus ; du bas : en dessous
        texte = f'{vals[i]} %' + (f' ({etiq[i]})' if etiq else "")
        c += f'<circle cx="{x}" cy="{y:.0f}" r="5" fill="{coul}"/>'
        c += f'<text x="{x}" y="{y + (-12 if dessus else 22):.0f}" text-anchor="middle" font-size="14" font-weight="600" fill="{coul}">{texte}</text>\n'
    lx, ly = 70 + 450 * (k % 2), 500 + 28 * (k // 2)
    c += f'<path d="M{lx} {ly} H{lx + 40}" stroke="{coul}" stroke-width="3.5"' + (f' stroke-dasharray="{tirets}"' if tirets else "") + '/>'
    c += f'<text x="{lx + 50}" y="{ly + 5}" font-size="15" fill="#333">{nom}</text>\n'
graphique = TETE.format(l=960, h=560) + c + "</svg>\n"
(DOSSIER.parent / "graphiques" / "GEO-C2-05.svg").write_text(graphique, encoding="utf-8")

# FIN-CM1-08 : le lien entre les états financiers. Deux bilans (début et fin d'exercice) ;
# le tableau des flux relie la trésorerie, le compte de résultat relie les réserves.
# Les postes entourés du bilan d'ouverture sont masqués (« … »), ceux de clôture sont les cases.
ACTIF = ["*Cash", "Account receivable", "Inventories", "Other current assets", "=Current assets", "",
         "Intangible assets", "Tangible assets", "Financial assets", "=Non current assets", "", "", "=Total assets"]
PASSIF = ["Accounts payable", "Notes payable", "Other payable", "Short term financial debt", "=Current liabilities", "",
          "Long term financial debt", "", "", "=Non current liabilities", "Share capital", "*Retained earnings",
          "=Equity", "=Total liabilities and equity"]
ROUGE, BLEU = "#e8231a", "#1a5f86"


def colonne(x, lignes, titre, cases, numero, couleur):
    """Une colonne de bilan ; renvoie (svg, centre de la case entourée)."""
    c = f'<text x="{x + 90}" y="96" text-anchor="middle" font-size="14" font-weight="700" fill="#222">{titre}</text>'
    c += f'<path d="M{x} 102 H{x + 180}" stroke="#222"/>\n'
    y, centre = 122, None
    for l in lignes:
        if l.startswith("*"):
            if cases:
                c += zone(numero, x - 4, y - 18, 186, 40)
            else:
                c += f'<rect x="{x - 4}" y="{y - 18}" width="186" height="40" rx="18" fill="#f3f3f3" stroke="{couleur}" stroke-width="2.5"/>'
                c += f'<text x="{x + 89}" y="{y + 7}" text-anchor="middle" font-size="18" fill="#888">…</text>\n'
            centre = (x + 89, y + 2)
            y += 46
            continue
        if l.startswith("="):
            gras = ' font-weight="700"' if l.startswith("=Total") else ""
            c += f'<path d="M{x} {y - 15} H{x + 180}" stroke="#222"/><text x="{x + 3}" y="{y}" font-size="13"{gras} fill="#222">{l[1:]}</text>'
            c += f'<path d="M{x} {y + 6} H{x + 180}" stroke="#222"/>\n'
            y += 30
        else:
            c += f'<text x="{x + 3}" y="{y}" font-size="13" fill="#222">{l}</text>\n'
            y += 21
    return c, centre


def bilan(x, titre, cases):
    c = f'<path d="M{x} 50 H{x + 380}" stroke="#222"/><text x="{x + 190}" y="70" text-anchor="middle" font-size="14.5" font-weight="700" fill="#222">{titre}</text>'
    c += f'<path d="M{x} 78 H{x + 380}" stroke="#222" stroke-width="2"/>\n'
    a, cash = colonne(x, ACTIF, "Assets", cases, 2, ROUGE)
    p, reserves = colonne(x + 200, PASSIF, "Liabilities", cases, 3, BLEU)
    return c + a + p, cash, reserves


c = '<rect x="0" y="0" width="1000" height="470" fill="#fff"/>\n'
g, cash1, res1 = bilan(10, "Balance sheet at the beginning of the period", False)
d, cash2, res2 = bilan(610, "Balance sheet at the end of the period", True)
c += g + d
c += f'<path d="M{cash1[0] - 70} {cash1[1] - 20} V28 H420" fill="none" stroke="{ROUGE}" stroke-width="2.5"/>\n'
c += f'<path d="M580 28 H{cash2[0] - 60} V{cash2[1] - 22}" fill="none" stroke="{ROUGE}" stroke-width="2.5" marker-end="url(#fl)"/>\n'
c += f'<path d="M{res1[0] + 93} {res1[1]} H420" fill="none" stroke="{BLEU}" stroke-width="2.5"/>\n'
c += f'<path d="M580 {res1[1]} H{res2[0] - 95}" fill="none" stroke="{BLEU}" stroke-width="2.5" marker-end="url(#fl)"/>\n'
c += f'<rect x="420" y="8" width="160" height="90" fill="none" stroke="{ROUGE}" stroke-width="4"/>' + zone(0, 424, 12, 152, 82)
c += f'<rect x="420" y="{res1[1] - 45}" width="160" height="90" fill="none" stroke="{BLEU}" stroke-width="4"/>' + zone(1, 424, res1[1] - 41, 152, 82)
ecrire("FIN-CM1-08", 1000, 470, c)

print("Schémas écrits dans", DOSSIER)
