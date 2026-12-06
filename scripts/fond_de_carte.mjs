// Fond de carte pour les schémas dessinés par scripts/dessiner_schemas.py.
// Entrée (JSON en argument) : { vue: [ouest, sud, est, nord], l, h, points: [[lon, lat], …] }
// Sortie (JSON) : { d: tracé SVG de tous les pays, points: positions [x, y] des points }.
// Même projection que le jeu CARTE (azimutale équivalente centrée sur la vue).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-110m.json"), "utf-8"));
const { vue: [o, s, e, n], l, h, points = [] } = JSON.parse(process.argv[2]);
const pays = feature(topo, topo.objects.countries);
const cadre = { type: "MultiPoint", coordinates: [[o, s], [e, s], [e, n], [o, n], [(o + e) / 2, s], [(o + e) / 2, n], [o, (s + n) / 2], [e, (s + n) / 2]] };
const proj = geoAzimuthalEqualArea().rotate([-(o + e) / 2, -(s + n) / 2]).fitExtent([[0, 0], [l, h]], cadre);
const chemin = geoPath(proj).digits(1);
console.log(JSON.stringify({ d: chemin(pays), points: points.map((p) => proj(p).map((v) => Math.round(v * 10) / 10)) }));
