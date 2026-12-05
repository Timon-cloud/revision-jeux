// Test navigateur du jeu ANALYSE (S1-39) — site lancé avec npm run dev.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const glisser = require('./glisser.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const ANALYSE = D.jeux.filter(j => j.type === 'ANALYSE');
const URL = 'http://localhost:5173/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const etiquette = (page, t) => page.locator('.carte-trier', { hasText: t.slice(0, 40) });
const caseNommee = (page, nom) => page.locator('.categorie').filter({ has: page.locator('.categorie-nom', { hasText: new RegExp(`^${nom}$`) }) });

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  for (const j of ANALYSE) {
    console.log(`${j.id} (${j.etapes.length} cases)`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await page.click('text=Commencer');
    const noms = await page.$$eval('.categorie-nom', e => e.map(x => x.textContent));
    ok(noms.join(' → ') === 'Problème → Cause → Solution → Résultat', `cases dans l'ordre : ${noms.join(' → ')}`);
    ok((await page.textContent('.indication')).includes('dans sa case'), 'indication adaptée (« case »)');
    await page.screenshot({ path: os.tmpdir() + '/analyse-debut.png', fullPage: true });
    // Erreur volontaire : l'étiquette « Problème » dans la case « Résultat »
    await etiquette(page, j.etapes[0].etiquette).click();
    await caseNommee(page, 'Résultat').locator('.categorie-nom').click();
    ok(await page.locator('.pioche .carte-trier').count() === 4, 'mauvaise case : l\'étiquette revient dans la pioche');
    for (const e of j.etapes) {
      await etiquette(page, e.etiquette).click();
      await caseNommee(page, e.case).locator('.categorie-nom').click();
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin-score')).includes('3 / 4'), 'score 3 / 4 (une erreur)');
    ok((await page.textContent('.erreurs')).includes('Résultat'), 'détail : la mauvaise case est indiquée');
    await page.click('text=Rejouer seulement mes erreurs (1)');
    await page.click('text=Commencer');
    ok(await page.locator('.pioche .carte-trier').count() === 1, 'rejouer : une seule étiquette');
    await etiquette(page, j.etapes[0].etiquette).click();
    await caseNommee(page, 'Problème').locator('.categorie-nom').click();
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin-score')).includes('1 / 1'), 'erreur rejouée : 1 / 1');

    console.log('Glisser-déposer sur ordinateur');
    const bureau = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
    bureau.on('pageerror', e => erreursJs.push(e.message));
    await bureau.goto(`${URL}#/j/economie/S1/${j.id}`);
    await bureau.click('text=Commencer');
    for (const e of j.etapes) await glisser(bureau, etiquette(bureau, e.etiquette), caseNommee(bureau, e.case).locator('.depot'));
    await bureau.waitForSelector('.fin', { timeout: 5000 }).catch(() => {});
    ok((await bureau.textContent('.fin h2').catch(() => '')).includes('Bravo'), '4 étiquettes glissées : « Bravo »');
    await bureau.screenshot({ path: os.tmpdir() + '/analyse-bureau.png' });
  }

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
