// Test navigateur du jeu CLASSER sur les vrais jeux de la séance 1 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const glisser = require('./glisser.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const CLASSER = D.jeux.filter(j => j.type === 'CLASSER');
const URL = 'http://localhost:5173/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };

const ordreAffiche = page => page.$$eval('.ligne-classer .classer-texte', els => els.map(e => e.firstChild.textContent.trim()));
// Range la liste dans l'ordre voulu, uniquement avec les flèches ▲
async function ranger(page, voulu) {
  for (let i = 0; i < voulu.length; i++) {
    let pos = (await ordreAffiche(page)).indexOf(voulu[i]);
    while (pos > i) {
      await page.locator('.ligne-classer').nth(pos).locator('.monter').click();
      pos--;
    }
  }
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  for (const j of CLASSER) {
    const attendu = j.elements.map(e => e.element);
    console.log(`${j.id} (${attendu.length} éléments)`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await page.click('text=Commencer');
    const depart = await ordreAffiche(page);
    ok(depart.join() !== attendu.join(), 'la liste de départ est mélangée');
    await ranger(page, attendu);
    ok((await ordreAffiche(page)).join() === attendu.join(), 'liste remise dans l\'ordre avec les flèches');
    await page.click('text=Valider');
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `écran de fin « Bravo » (${(await page.textContent('.fin-score')).trim()})`);
    const valeurs = await page.$$eval('.liste-classer .classer-valeur', els => els.map(e => e.textContent));
    ok(valeurs.join('|') === j.elements.map(e => e.valeur_texte).join('|'), 'valeurs affichées à la correction');
    if (j.bonus) ok((await page.textContent('.plus-loin')).includes(j.bonus), 'bonus affiché');
  }

  console.log('Ex aequo acceptés dans les deux ordres');
  for (const [id, echanges] of [['S1-09', [['Lidl', 'Southwest Airlines']]], ['S1-28', [['British Airways', 'Iberia'], ['Ryanair', 'Wizz Air']]], ['S1-21', [['Catering', 'Carburant']]]]) {
    const j = CLASSER.find(x => x.id === id);
    const voulu = j.elements.map(e => e.element);
    for (const [a, b] of echanges) { const ia = voulu.indexOf(a), ib = voulu.indexOf(b); [voulu[ia], voulu[ib]] = [voulu[ib], voulu[ia]]; }
    await page.goto(`${URL}#/j/economie/S1/${id}`);
    await page.click('text=Commencer');
    await ranger(page, voulu);
    await page.click('text=Valider');
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin-score')).includes(`${voulu.length} / ${voulu.length}`), `${id} : ${echanges.map(e => e.join(' ⇄ ')).join(', ')} → tout juste`);
  }

  console.log('S1-26 : valider sans rien changer, puis rejouer mes erreurs');
  const j = CLASSER.find(x => x.id === 'S1-26');
  await page.goto(`${URL}#/j/economie/S1/S1-26`);
  await page.click('text=Commencer');
  await page.click('text=Valider');
  await page.waitForSelector('.fin');
  const nbFaux = await page.locator('.ligne-classer.faux-place').count();
  ok(nbFaux >= 2, `${nbFaux} éléments mal placés, en rouge avec leur place attendue`);
  ok(await page.locator('.place-attendue').count() === nbFaux, 'place attendue indiquée sur chaque ligne fausse');
  ok(await page.locator('.ordre-attendu li').count() === 6, 'ordre attendu affiché');
  await page.screenshot({ path: os.tmpdir() + '/classer-fin.png', fullPage: true });
  await page.click(`text=Rejouer seulement mes erreurs (${nbFaux})`);
  await page.click('text=Commencer');
  ok(await page.locator('.ligne-classer').count() === nbFaux, `la partie ne contient plus que les ${nbFaux} éléments mal placés`);
  const restants = await ordreAffiche(page);
  await ranger(page, j.elements.map(e => e.element).filter(e => restants.includes(e)));
  await page.click('text=Valider');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes(`${nbFaux} / ${nbFaux}`), 'erreurs rejouées : tout juste');

  console.log('Abandon (S1-41)');
  await page.goto(`${URL}#/j/economie/S1/S1-41`);
  await page.click('text=Commencer');
  await page.screenshot({ path: os.tmpdir() + '/classer-debut.png' });
  await page.click("text=J'abandonne");
  ok(await page.locator('.ordre-attendu li').count() === 5, 'ordre attendu affiché après abandon');

  console.log('Glisser-déposer (écran d\'ordinateur, S1-38)');
  const bureau = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
  bureau.on('pageerror', e => erreursJs.push(e.message));
  await bureau.goto(`${URL}#/j/economie/S1/S1-38`);
  await bureau.click('text=Commencer');
  const avant = await ordreAffiche(bureau);
  await glisser(bureau, bureau.locator('.ligne-classer').nth(2), bureau.locator('.ligne-classer').nth(0), { y: 4 });
  const apres = await ordreAffiche(bureau);
  ok(apres[0] === avant[2], `la 3e ligne glissée en tête (${avant.join(', ')} → ${apres.join(', ')})`);

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
