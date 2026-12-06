// Test navigateur du cours de géopolitique (C1 à C6) — site lancé avec npm run dev.
//  1. Chaque jeu s'ouvre, démarre et se termine (« J'abandonne ») sans erreur JavaScript.
//  2. Les jeux qui ont un réglage propre se jouent en entier : les 4 cartes, les 2 schémas,
//     les 4 graphiques (QCM) et les 3 calculs.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const SEANCES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const lire = (s) => JSON.parse(fs.readFileSync(path.join(__dirname, `../public/data/geopolitique/${s}/seance.json`)));
const JEUX = SEANCES.flatMap((s) => lire(s).jeux.map((j) => ({ ...j, seance: s })));
const jeu = (id) => JEUX.find((j) => j.id === id);
const url = (j) => `http://localhost:5173/#/j/geopolitique/${j.seance}/${j.id}`;
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const exact = (t) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const casesDe = (id) => [...fs.readFileSync(path.join(__dirname, `../schemas/${id}.svg`), 'utf-8')
  .matchAll(/data-etiquettes="([^"]+)"/g)].map((m) => m[1].split(' ').map(Number));

/** Les réglages de cartes/<séance>.ts, sans leurs annotations de types. */
function reglagesCartes(seance) {
  const ts = fs.readFileSync(path.join(__dirname, `../cartes/${seance}.ts`), 'utf-8')
    .replace(/^import .*$/gm, '').replace(/: Record<string, ReglageCarte>/, '').replace('export default reglages;', 'return reglages;');
  return new Function(ts)();
}

const nombre = (s) => Number(s.replace(/[\s  ]/g, '').replace(',', '.'));

async function ouvrir(page, j) {
  await page.goto(url(j)); await page.reload();
  await page.click('text=Commencer');
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));

  console.log('Accueil');
  await page.goto('http://localhost:5173/#/'); await page.waitForSelector('.carte-seance');
  ok(await page.locator('.carte-seance[href="#/s/geopolitique/C6"]').count() === 1, 'les 6 cours de géopolitique sont sur l\'accueil');
  await page.goto('http://localhost:5173/#/s/geopolitique/C1'); await page.waitForSelector('.liste-jeux');
  ok(await page.locator('text=Séance complète').count() === 1, 'interface en français');

  console.log(`Les ${JEUX.length} jeux s'ouvrent, démarrent et se terminent`);
  for (const j of JEUX) {
    const avant = erreursJs.length;
    await ouvrir(page, j);
    await page.waitForTimeout(150);
    await page.click("text=J'abandonne");
    await page.waitForSelector('.fin');
    const texte = await page.textContent('.partie');
    if (erreursJs.length > avant || /introuvable|pas encore|Impossible/.test(texte))
      ok(false, `${j.id} (${j.type}) : ${erreursJs.slice(avant).join(' ; ') || texte.slice(0, 160)}`);
  }
  ok(true, 'fin de la revue des jeux');

  console.log('Plusieurs questions bonus : chacune dans « Pour aller plus loin »');
  await ouvrir(page, jeu('GEO-C1-02')); await page.click("text=J'abandonne");
  ok(await page.locator('.plus-loin p').count() === 2, 'GEO-C1-02 : 2 questions bonus');

  for (const id of ['GEO-C1-03', 'GEO-C1-07', 'GEO-C4-15', 'GEO-C6-03']) {
    const C = jeu(id);
    const R = reglagesCartes(C.seance)[id];
    console.log(`${id} : la carte`);
    await ouvrir(page, C);
    await page.waitForSelector('path[data-pays]');
    let coups = 0;
    while (!(await page.locator('.fin').count()) && coups++ < 200) {
      const el = (await page.textContent('.carte-element')).replace(/\s*\([^)]*\)$/, '').trim();
      const cibles = R.cibles?.[el] ?? [{ ville: el }];
      // On touche le premier lieu de chaque cible pas encore trouvée (les trouvées ne comptent pas comme erreur).
      for (const c of cibles) {
        if (await page.locator('.fin').count()) break;
        if ((await page.textContent('.carte-element')).replace(/\s*\([^)]*\)$/, '').trim() !== el) break;
        if (c.ville) await page.locator(`.ville[data-ville="${c.ville}"]`).dispatchEvent('click');
        else await page.locator(`path[data-pays="${c.pays[0]}"]`).first().dispatchEvent('click');
      }
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `${await page.textContent('.fin-score strong')} : « Bravo, tout est juste ! »`);
    await page.locator('.carte-cadre').screenshot({ path: `${os.tmpdir()}/${id}.png` });
  }

  for (const id of ['GEO-C1-02', 'GEO-C2-03']) {
    const S = jeu(id);
    const cases = casesDe(id);
    const n = S.etiquettes.length;
    console.log(`${id} : le schéma`);
    ok(cases.length === n && S.etiquettes.every((_, i) => cases.some((a) => a.includes(i))), `${n} cases, une pour chaque étiquette`);
    await ouvrir(page, S);
    for (let i = 0; i < n; i++) {
      await page.locator('.etiquette-schema').filter({ hasText: exact(S.etiquettes[i].etiquette) }).click();
      const libres = await page.$$eval('.case-schema', (els) => els.map((e) => !e.classList.contains('occupee')));
      await page.locator('.case-schema').nth(cases.findIndex((a, k) => libres[k] && a.includes(i))).click();
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `tout juste : ${n} / ${n}`);
    await page.locator('.schema-cadre').screenshot({ path: `${os.tmpdir()}/${id}.png` });
  }

  for (const id of ['GEO-C2-05', 'GEO-C4-07', 'GEO-C5-12', 'GEO-C6-16']) {
    const G = jeu(id);
    console.log(`${id} : le graphique en QCM`);
    await ouvrir(page, G);
    if (id === 'GEO-C2-05') ok(await page.locator('.graphique-trace svg').count() === 1, 'le graphique tracé à la main s\'affiche');
    if (id === 'GEO-C4-07') ok(await page.locator('.graphique-image img').count() === 2, 'les 2 images du .docx s\'affichent');
    for (const q of G.questions) {
      await page.locator('.question-graphique:not([hidden]) button:not([disabled])').filter({ hasText: exact(q.reponse) }).click();
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `${G.questions.length} / ${G.questions.length}`);
    if (id === 'GEO-C2-05') await page.locator('.graphique-trace').screenshot({ path: os.tmpdir() + '/GEO-C2-05.png' });
  }

  for (const id of ['GEO-C2-11', 'GEO-C2-14', 'GEO-C4-11']) {
    const K = jeu(id);
    console.log(`${id} : le calcul`);
    await ouvrir(page, K);
    let n = 0;
    while (!(await page.locator('.fin').count()) && n++ < 60) {
      const tirage = page.locator('.calcul-tirage:not([hidden])').last();
      const texte = await tirage.innerText();
      const champ = tirage.locator('input:not([disabled])');
      if (await champ.count()) {
        const libelle = await champ.getAttribute('aria-label');
        await champ.fill(String(reponseNombre(id, libelle, texte))); await champ.press('Enter');
      } else {
        const boutons = tirage.locator('.calcul-question:has(button:not([disabled]))').first();
        const libelle = (await boutons.locator('label, .calcul-libelle').first().innerText()).trim();
        await boutons.locator('button').filter({ hasText: exact(reponseChoix(K, libelle, texte)) }).click();
      }
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `tout juste (${await page.textContent('.fin-score strong')})`);
  }

  ok(erreursJs.length === 0, `aucune erreur JavaScript${erreursJs.length ? ' : ' + erreursJs.join(' ; ') : ''}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est bon.');
  process.exit(echecs ? 1 : 0);
})();

/** Réponse attendue à une question numérique, recalculée à partir de l'énoncé affiché. */
function reponseNombre(id, libelle, texte) {
  if (id === 'GEO-C2-11') {
    const parts = [...texte.matchAll(/[A-Z]{3,4} (\d+) %/g)].map((m) => Number(m[1]));
    return (parts.reduce((a, b) => a + b, 0) / 6).toFixed(2);
  }
  if (id === 'GEO-C2-14') {
    if (libelle.startsWith('Rapport')) return Math.exp(nombre(/de log \(népérien\) entre deux puissances : ([\d,]+)/.exec(texte)[1])).toFixed(2);
    const nom = /Indice de (\w)/.exec(libelle)[1];
    const m = new RegExp(`Pays ${nom} : PIB ([\\d\\s]+) Md\\$, population ([\\d\\s]+) millions`).exec(texte);
    const [pib, pop] = [nombre(m[1]), nombre(m[2])];
    return Math.round(pib * ((pib * 1e9) / (pop * 1e6) / 1000));
  }
  const x = nombre(/A exporte ([\d\s]+) vers B/.exec(texte)[1]);
  const m = nombre(/importe ([\d\s]+) de B/.exec(texte)[1]);
  const total = nombre(/vaut ([\d\s]+)/.exec(texte)[1]);
  return (((x + m) / total) * 100).toFixed(2);
}

/** Bonne réponse à une question à choix. */
function reponseChoix(K, libelle, texte) {
  const paire = (K.paires ?? []).find((p) => p.gauche === libelle);
  if (paire) return paire.droite;
  if (libelle.startsWith('Le plus puissant')) {
    const indice = (nom) => {
      const m = new RegExp(`Pays ${nom} : PIB ([\\d\\s]+) Md\\$, population ([\\d\\s]+) millions`).exec(texte);
      return nombre(m[1]) ** 2 / nombre(m[2]);
    };
    return indice('A') >= indice('B') ? 'A' : 'B';
  }
  return 'il augmente';
}
