// Test navigateur du jeu CARTE sur S1-10 (pays) et S1-49 (villes) — site lancé avec npm run dev.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const URL = 'http://localhost:5173/#/j/economie/S1/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };

const EN = { 'Irlande': 'Ireland', 'Royaume-Uni': 'United Kingdom', 'Hongrie': 'Hungary', 'Espagne': 'Spain', 'Pays-Bas': 'Netherlands',
  'France': 'France', 'Norvège': 'Norway', 'Allemagne': 'Germany', 'États-Unis': 'United States of America', 'Portugal': 'Portugal',
  'Belgique': 'Belgium', 'Autriche': 'Austria', 'Finlande': 'Finland', 'Suède': 'Sweden', 'Danemark': 'Denmark' };
const VILLE = { 'Orly': 'Paris (Orly)', 'Londres Heathrow': 'Londres (Heathrow)', 'Londres': 'Londres (Heathrow)' };
const nomVille = (r) => VILLE[r] ?? r;

const elementCourant = async (page) => (await page.textContent('.carte-element')).replace(/\s*\([^)]*\)$/, '');
const pays = (page, nom) => page.locator(`path[data-pays="${nom}"]`).first();
const ville = (page, nom) => page.locator(`.ville[data-ville="${nom}"]`);

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));
  const S10 = D.jeux.find((j) => j.id === 'S1-10');
  const S49 = D.jeux.find((j) => j.id === 'S1-49');
  const lieu10 = (el) => S10.lieux.find((l) => l.element === el);

  console.log('S1-10 : tout juste');
  await page.goto(URL + 'S1-10'); await page.reload();
  await page.click('text=Commencer');
  await page.waitForSelector('path[data-pays]');
  // Un vrai clic sur l'Allemagne si c'est elle qu'on cherche, sinon par événement.
  for (let k = 0; k < S10.lieux.length; k++) {
    const l = lieu10(await elementCourant(page));
    await pays(page, EN[l.reponses.at(-1)]).dispatchEvent('click'); // pour Transavia et SAS, le dernier pays listé suffit
  }
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin h2')).includes('Bravo'), `${S10.lieux.length} / ${S10.lieux.length}`);
  ok(await page.locator('.pastille.bleu').count() === 12 && await page.locator('.pastille.rouge').count() === 10
    && await page.locator('.pastille.gris').count() === 1, 'pastilles : 12 bleues (low cost), 10 rouges (historiques), 1 grise (Aldi et Lidl)');
  ok(await page.locator('.encart .pastille').count() === 3, 'Southwest, Spirit et Frontier dans l\'encart Amérique du Nord');
  await page.locator('.carte-cadre').screenshot({ path: os.tmpdir() + '/carte-pays.png' });

  console.log('S1-10 : erreurs, essais, indice');
  await page.click('text=Rejouer'); await page.click('text=Commencer');
  await page.waitForSelector('path[data-pays]');
  let premier = lieu10(await elementCourant(page));
  // 1er élément : 1 erreur puis juste → orange ; un vrai clic au doigt sur la Pologne.
  const pologne = await pays(page, 'Poland').boundingBox();
  await page.mouse.click(pologne.x + pologne.width / 2, pologne.y + pologne.height / 2);
  ok((await page.textContent('.carte-message')).includes('Pologne : non (essai 1 / 3)'), 'clic au doigt sur un mauvais pays : « Pologne : non (essai 1 / 3) »');
  await pays(page, EN[premier.reponses[0]]).dispatchEvent('click');
  // 2e élément : 3 erreurs → raté.
  const second = lieu10(await elementCourant(page));
  for (let i = 0; i < 3; i++) await pays(page, 'Italy').dispatchEvent('click');
  ok((await page.textContent('.carte-message')).startsWith('Raté'), '3 erreurs : raté, on passe à la suite');
  // Puis tout juste, avec l'indice sur la première compagnie qui en a un.
  let indiceUtilise = null;
  while (!(await page.locator('.fin').count())) {
    const l = lieu10(await elementCourant(page));
    if (l.indice && !indiceUtilise) {
      await page.click('text=Indice');
      ok((await page.textContent('.carte-message')).includes(l.indice), `indice affiché : ${l.indice}`);
      indiceUtilise = l.element;
    }
    await pays(page, EN[l.reponses[0]]).dispatchEvent('click');
  }
  const n = S10.lieux.length;
  ok((await page.textContent('.fin-score')).includes(`${n - 3} / ${n}`), `score : ${n - 3} / ${n} (1 erreur, 1 raté, 1 indice)`);
  ok(await page.locator('.pastille.manquee').count() === 1 && await page.locator('.pastille.apres-erreur').count() === 2, 'pastilles : 1 ratée, 2 orange');
  const detail = await page.textContent('.erreurs');
  ok(detail.includes(`${second.element} → ${second.reponses.join(' ou ')}`) && detail.includes('Italie'), 'détail : le pays attendu et le pays cliqué');
  await page.click('text=Rejouer seulement mes erreurs (3)'); await page.click('text=Commencer');
  await page.waitForSelector('path[data-pays]');
  ok((await page.textContent('.score')).includes('0 / 3'), 'erreurs seulement : 3 compagnies');
  ok(await page.locator('.pastille.deja-su').count() === n - 3, 'les autres pastilles sont déjà posées');
  for (let k = 0; k < 3; k++) await pays(page, EN[lieu10(await elementCourant(page)).reponses[0]]).dispatchEvent('click');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('3 / 3'), 'erreurs rejouées : 3 / 3');

  console.log('S1-49 : tout juste');
  // Joue S1-49 ; `rater` : élément raté exprès (3 clics sur Marseille) ; `doigt` : 1er clic au doigt.
  const jouer49 = async ({ rater = null, doigt = false } = {}) => {
    await page.waitForSelector('.ville');
    const faits = new Set();
    while (!(await page.locator('.fin').count())) {
      const el = await elementCourant(page);
      const l = S49.lieux.find((x) => x.element === el);
      if (rater === el) {
        for (let i = 0; i < 3; i++) await ville(page, 'Marseille').dispatchEvent('click');
        rater = null; continue;
      }
      const r = l.reponses.find((x) => !faits.has(el + x));
      faits.add(el + r);
      for (const bout of r.split('–')) {
        const cible = ville(page, nomVille(bout));
        if (doigt) {
          const b = await cible.locator('.ville-point').boundingBox();
          await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
          ok(await cible.evaluate((g) => g.matches('.juste, .touchee')), `clic au doigt sur le point de ${nomVille(bout)}`);
          doigt = false;
        } else await cible.dispatchEvent('click');
      }
    }
  };
  await page.goto(URL + 'S1-49'); await page.reload();
  await page.click('text=Commencer');
  await page.waitForSelector('.ville');
  ok(await page.locator('.ville text').count() === 0, 'les villes n\'ont pas de nom pendant la partie');
  await jouer49({ doigt: true });
  ok((await page.textContent('.fin-score')).includes('8 / 8'), '8 / 8 (4 bases, Heathrow, 2 hubs, la ligne)');
  ok(await page.locator('.ligne.juste').count() === 1, 'la ligne Londres–Barcelone est tracée');
  ok(await page.locator('.ville text').count() === await page.locator('.ville').count(), 'à la fin, le nom de toutes les villes s\'affiche');
  await page.locator('.carte-cadre').screenshot({ path: os.tmpdir() + '/carte-villes.png' });

  console.log('S1-49 : bases Transavia ratées');
  await page.click('text=Rejouer'); await page.click('text=Commencer');
  await jouer49({ rater: 'Bases Transavia citées' });
  ok((await page.textContent('.fin-score')).includes('4 / 8'), '3 erreurs sur les bases : les 4 bases ratées, 4 / 8');
  await page.click('text=Rejouer seulement mes erreurs (4)'); await page.click('text=Commencer');
  ok((await page.textContent('.score')).includes('0 / 4'), 'erreurs seulement : les 4 bases');
  await jouer49();
  ok((await page.textContent('.fin-score')).includes('4 / 4'), 'erreurs rejouées : 4 / 4');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
