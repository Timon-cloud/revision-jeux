// Test navigateur du cours de marketing (CM1 à CM4, en anglais) — site lancé avec npm run dev.
//  1. Chaque jeu s'ouvre en anglais, démarre et se termine (« I give up ») sans erreur JavaScript.
//  2. Les jeux qui ont un réglage propre au marketing se jouent en entier : la carte,
//     les 3 schémas, les 2 graphiques (QCM) et les 2 calculs.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const SEANCES = ['CM1', 'CM2', 'CM3', 'CM4'];
const lire = (s) => JSON.parse(fs.readFileSync(path.join(__dirname, `../public/data/marketing/${s}/seance.json`)));
const JEUX = SEANCES.flatMap((s) => lire(s).jeux.map((j) => ({ ...j, seance: s })));
const jeu = (id) => JEUX.find((j) => j.id === id);
const url = (j) => `http://localhost:5173/#/j/marketing/${j.seance}/${j.id}`;
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const casesDe = (id) => [...fs.readFileSync(path.join(__dirname, `../schemas/${id}.svg`), 'utf-8')
  .matchAll(/data-etiquettes="([^"]+)"/g)].map((m) => m[1].split(' ').map(Number));

async function ouvrir(page, j) {
  await page.goto(url(j)); await page.reload();
  await page.click('text=Start');
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));

  console.log('Accueil et pages de séance');
  await page.goto('http://localhost:5173/#/'); await page.waitForSelector('.carte-seance');
  ok(await page.locator('.carte-seance', { hasText: 'CM4' }).count() === 1, 'les 4 séances de marketing sont sur l\'accueil (en français)');
  await page.goto('http://localhost:5173/#/s/marketing/CM2'); await page.waitForSelector('.liste-jeux');
  ok(await page.locator('text=Full session').count() === 1 && await page.locator('.puce-filtre', { hasText: /^All / }).count() === 1,
    'page de séance en anglais (Full session, All)');
  ok(await page.evaluate(() => document.documentElement.lang) === 'en', '<html lang="en">');
  await page.goto('http://localhost:5173/#/s/economie/S1'); await page.waitForSelector('.liste-jeux');
  ok(await page.locator('text=Séance complète').count() === 1, 'la séance d\'économie reste en français');

  console.log(`Les ${JEUX.length} jeux s'ouvrent, démarrent et se terminent`);
  for (const j of JEUX) {
    const avant = erreursJs.length;
    await ouvrir(page, j);
    await page.waitForTimeout(150);
    await page.click('text=I give up');
    await page.waitForSelector('.fin');
    const fin = await page.textContent('.fin');
    if (erreursJs.length > avant || !/Play again/.test(fin) || /introuvable|pas encore/.test(await page.textContent('.partie')))
      ok(false, `${j.id} (${j.type}) : ${erreursJs.slice(avant).join(' ; ') || fin.slice(0, 120)}`);
  }
  ok(true, 'fin de la revue des jeux');

  console.log('MK-CM1-07 : le rappel s\'affiche sous la consigne');
  await page.goto(url(jeu('MK-CM1-07'))); await page.reload();
  ok((await page.textContent('.rappel')).startsWith('Reminder: S and W'), 'Reminder: S and W come from…');

  console.log('MK-CM2-07 : la précision entre parenthèses apparaît dans la correction');
  await ouvrir(page, jeu('MK-CM2-07'));
  await page.click('text=I give up');
  ok(/\(risk: /.test(await page.textContent('.fin')), '« (risk: …) » dans « To review »');

  console.log('MK-CM4-02 : la carte (le pays à toucher est le marché lui-même)');
  const NOM_CARTE = { 'United States': 'United States of America' };
  const C = jeu('MK-CM4-02');
  await ouvrir(page, C);
  await page.waitForSelector('path[data-pays]');
  for (let k = 0; k < C.lieux.length; k++) {
    const el = (await page.textContent('.carte-element')).trim();
    await page.locator(`path[data-pays="${NOM_CARTE[el] ?? el}"]`).first().dispatchEvent('click');
    if (k === 0) ok((await page.textContent('.carte-message')).includes(': yes! — '), 'message en anglais, avec les chiffres du marché');
  }
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin h2')).includes('Well done'), `${C.lieux.length} / ${C.lieux.length} : « Well done, all correct! »`);
  await page.locator('.carte-cadre').screenshot({ path: os.tmpdir() + '/mk-carte.png' });

  for (const id of ['MK-CM2-08', 'MK-CM3-04', 'MK-CM4-04']) {
    const S = jeu(id);
    const cases = casesDe(id);
    const n = S.etiquettes.length;
    console.log(`${id} : le schéma`);
    ok(cases.length === n && S.etiquettes.every((_, i) => cases.some((a) => a.includes(i))), `${n} cases, une pour chaque étiquette`);
    await ouvrir(page, S);
    for (let i = 0; i < n; i++) {
      await page.locator('.etiquette-schema').filter({ hasText: new RegExp(`^${S.etiquettes[i].etiquette.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
      const libres = await page.$$eval('.case-schema', (els) => els.map((e) => !e.classList.contains('occupee')));
      await page.locator('.case-schema').nth(cases.findIndex((a, k) => libres[k] && a.includes(i))).click();
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Well done'), `tout juste : ${n} / ${n}`);
    await page.locator('.schema-cadre').screenshot({ path: `${os.tmpdir()}/${id}.png` });
  }

  for (const id of ['MK-CM2-09', 'MK-CM3-08']) {
    const G = jeu(id);
    console.log(`${id} : le graphique en QCM`);
    await ouvrir(page, G);
    for (const q of G.questions) {
      const n = await page.locator('.question-graphique:not([hidden]) button').count();
      await page.locator('.question-graphique:not([hidden]) button:not([disabled])').filter({ hasText: new RegExp(`^${q.reponse.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
      if (q === G.questions[0]) ok(n === 4, 'la 1re question propose 4 réponses');
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Well done'), `${G.questions.length} / ${G.questions.length}`);
  }

  for (const id of ['MK-CM3-06', 'MK-CM4-12']) {
    const K = jeu(id);
    console.log(`${id} : le calcul`);
    await ouvrir(page, K);
    const tirages = await page.locator('.calcul-tirage').count();
    for (let t = 0; t < tirages; t++) {
      const donnees = await page.locator('.calcul-tirage').nth(t).innerText();
      const attendus = calculer(id, donnees);
      for (const a of attendus) {
        const champ = page.locator('.calcul-tirage').nth(t).locator('input:not([disabled])').first();
        await champ.fill(String(a)); await champ.press('Enter');
      }
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Well done'), `${tirages} tirages, tout juste (nombres tapés à l'anglaise)`);
    if (id === 'MK-CM4-12') await page.locator('.zone-jeu').screenshot({ path: os.tmpdir() + '/mk-calcul.png' });
  }

  ok(erreursJs.length === 0, `aucune erreur JavaScript${erreursJs.length ? ' : ' + erreursJs.join(' ; ') : ''}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est bon.');
  process.exit(echecs ? 1 : 0);
})();

/** Les réponses attendues, recalculées à partir de l'énoncé affiché. */
function calculer(id, texte) {
  const nombre = (s) => Number(s.replace(/,/g, ''));
  if (id === 'MK-CM3-06') {
    const lignes = [...texte.matchAll(/Line (\d+): (.*)/g)].map((m) => m[2].split(' · ').length);
    const k = Number(/Depth of Line (\d+)/.exec(texte)?.[1] ?? 0);
    return [lignes.length, k ? lignes[k - 1] : null, lignes.reduce((a, b) => a + b, 0)].filter((x) => x !== null);
  }
  const total = nombre(/([\d,]+) answers/.exec(texte)[1]);
  const p = nombre(/9 or 10: ([\d,]+)/.exec(texte)[1]);
  const d = nombre(/0 to 6: ([\d,]+)/.exec(texte)[1]);
  const depense = nombre(/€([\d,]+)/.exec(texte)[1]);
  const clients = nombre(/for ([\d,]+) new/.exec(texte)[1]);
  return [(((p - d) / total) * 100).toFixed(1), (depense / clients).toFixed(2)];
}
