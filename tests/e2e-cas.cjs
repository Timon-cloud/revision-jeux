// Test navigateur du jeu CAS sur les vrais jeux de la séance 1 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const CAS = D.jeux.filter(j => j.type === 'CAS');
const URL = 'http://localhost:5173/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const choix = (page, texte) => page.locator('.choix-cas', { hasText: texte });

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  for (const j of CAS) {
    const bonne = j.choix.find(c => c.lettre === j.bonne);
    const fausse = j.choix.find(c => c.lettre !== j.bonne);
    console.log(`${j.id} (bonne réponse : ${j.bonne})`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await page.click('text=Commencer');
    ok((await page.textContent('.enonce')).trim() === j.enonce, 'énoncé affiché');
    ok(await page.locator('.lettre-cas:not(:empty)').count() === 0, 'pas de lettre pendant la question');
    ok(await page.locator('.explication').isHidden(), 'explication cachée avant la réponse');
    await choix(page, bonne.texte).click();
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), 'bonne réponse : « Bravo », 1 / 1');
    ok(await page.locator('.explication').isVisible(), 'explication affichée après la réponse');
    ok((await choix(page, bonne.texte).locator('.lettre-cas').textContent()) === `${j.bonne})`, 'lettre d\'origine rendue à la correction');

    await page.click('text=Rejouer');
    await page.click('text=Commencer');
    await choix(page, fausse.texte).click();
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin-score')).includes('0 / 1'), `mauvaise réponse (${fausse.lettre}) : 0 / 1`);
    ok(await page.locator('.choix-cas.faux-choix').count() === 1 && await page.locator('.choix-cas.juste').count() === 1, 'mauvais choix en rouge, bon choix en vert');
    ok((await page.textContent('.erreurs')).includes(`${fausse.lettre})`), 'détail : le choix fait et la bonne réponse');
    if (j.id === 'S1-05') await page.screenshot({ path: os.tmpdir() + '/cas-faux.png', fullPage: true });
  }

  console.log('Mélange des choix (S1-05, 12 parties)');
  const positions = new Set();
  const bonne = CAS[0].choix.find(c => c.lettre === CAS[0].bonne).texte;
  for (let i = 0; i < 12; i++) {
    await page.goto(`${URL}#/j/economie/S1/S1-05`);
    await page.reload();
    const textes = await page.$$eval('.choix-cas', els => els.map(e => e.textContent));
    positions.add(textes.findIndex(t => t.includes(bonne)));
  }
  ok(positions.size >= 2, `la bonne réponse change de place (positions vues : ${[...positions].sort().join(', ')})`);

  console.log('Rejouer mes erreurs et abandon (S1-42)');
  const j = CAS.find(x => x.id === 'S1-42');
  await page.goto(`${URL}#/j/economie/S1/S1-42`);
  await page.click('text=Commencer');
  await choix(page, j.choix.find(c => c.lettre !== j.bonne).texte).click();
  await page.click('text=Rejouer seulement mes erreurs (1)');
  await page.click('text=Commencer');
  await choix(page, j.choix.find(c => c.lettre === j.bonne).texte).click();
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('1 / 1'), 'erreur rejouée : 1 / 1');
  await page.click('text=Rejouer'); await page.click('text=Commencer'); await page.click("text=J'abandonne");
  ok(await page.locator('.choix-cas.juste').count() === 1 && await page.locator('.explication').isVisible(), 'abandon : bonne réponse et explication affichées');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
