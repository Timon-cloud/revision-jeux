// Test navigateur du jeu TRIER sur les vrais jeux de la séance 1 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const glisser = require('./glisser.cjs');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const TRIER = D.jeux.filter(j => j.type === 'TRIER');
const URL = 'http://localhost:5173/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const exact = t => new RegExp('^\\s*' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
const carte = (page, texte) => page.locator('.carte-trier', { hasText: exact(texte) });
const categorie = (page, nom) => page.locator('.categorie').filter({ has: page.locator('.categorie-nom', { hasText: exact(nom) }) });

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  for (const j of TRIER) {
    console.log(`${j.id} (${j.cartes.length} cartes, ${j.categories.length} catégories)`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await page.click('text=Commencer');
    for (const [i, c] of j.cartes.entries()) {
      await carte(page, c.texte).click();
      await categorie(page, c.categorie).locator('.categorie-nom').click();
      const dedans = await categorie(page, c.categorie).locator('.carte-trier.juste', { hasText: exact(c.texte) }).count();
      ok(dedans === 1, `carte ${i + 1} rangée dans « ${c.categorie} »`);
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `écran de fin « Bravo » (${(await page.textContent('.fin-score')).trim()})`);
    if (j.bonus) ok((await page.textContent('.plus-loin')).includes(j.bonus), 'bonus affiché dans « Pour aller plus loin »');
  }

  console.log('S1-18 : erreur, puis rejouer mes erreurs');
  const j = TRIER.find(x => x.id === 'S1-18');
  await page.goto(`${URL}#/j/economie/S1/S1-18`);
  await page.click('text=Commencer');
  const c0 = j.cartes[0];
  const fausse = j.categories.find(c => c !== c0.categorie);
  await carte(page, c0.texte).click();
  await carte(page, c0.texte).click();
  ok(await page.locator('.carte-trier.choisie').count() === 0, 'second toucher : carte désélectionnée');
  await carte(page, c0.texte).click();
  await categorie(page, fausse).locator('.categorie-nom').click();
  ok(await page.locator('.pioche .carte-trier', { hasText: exact(c0.texte) }).count() === 1, 'carte mal rangée : revenue dans la pioche');
  ok((await page.textContent('.score')).startsWith('0 /'), 'score inchangé');
  for (const c of j.cartes) { await carte(page, c.texte).click(); await categorie(page, c.categorie).locator('.categorie-nom').click(); }
  await page.waitForSelector('.fin');
  ok(await page.locator('.carte-trier.apres-erreur').count() === 1, 'la carte ratée apparaît en orange');
  ok((await page.textContent('.fin-score')).includes(`${j.cartes.length - 1} / ${j.cartes.length}`), 'score : une carte perdue');
  ok((await page.textContent('.erreurs')).includes(fausse), 'détail : la mauvaise catégorie choisie est indiquée');
  await page.screenshot({ path: os.tmpdir() + '/trier-fin.png', fullPage: true });
  await page.click('text=Rejouer seulement mes erreurs (1)');
  await page.click('text=Commencer');
  ok(await page.locator('.pioche .carte-trier').count() === 1, 'la partie ne contient plus que la carte ratée');
  await carte(page, c0.texte).click(); await categorie(page, c0.categorie).locator('.categorie-nom').click();
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('1 / 1'), 'erreur rejouée : 1 / 1');

  console.log('S1-23 : abandon');
  await page.goto(`${URL}#/j/economie/S1/S1-23`);
  await page.click('text=Commencer');
  await page.screenshot({ path: os.tmpdir() + '/trier-debut.png' });
  await page.click("text=J'abandonne");
  ok(await page.locator('.carte-trier.manquee').count() === 11, '11 cartes manquées rangées en rouge dans leur catégorie');
  ok(await page.locator('.pioche-cadre').isHidden(), 'pioche masquée');

  console.log('Glisser-déposer (écran d\'ordinateur, S1-35)');
  const bureau = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
  bureau.on('pageerror', e => erreursJs.push(e.message));
  const k = TRIER.find(x => x.id === 'S1-35');
  await bureau.goto(`${URL}#/j/economie/S1/S1-35`);
  await bureau.click('text=Commencer');
  for (const c of k.cartes) {
    await glisser(bureau, carte(bureau, c.texte), categorie(bureau, c.categorie).locator('.depot'));
    ok(await categorie(bureau, c.categorie).locator('.carte-trier.juste', { hasText: exact(c.texte) }).count() === 1, `glissée dans « ${c.categorie.slice(0, 30)} »`);
  }
  await bureau.waitForSelector('.fin', { timeout: 5000 }).catch(() => {});
  ok(await bureau.locator('.fin').count() === 1, 'partie terminée par glisser-déposer');
  // Une carte glissée dans la mauvaise catégorie revient dans la pioche
  await bureau.click('text=Rejouer'); await bureau.click('text=Commencer');
  const m = k.cartes[0]; const mauvaise = k.categories.find(c => c !== m.categorie);
  await glisser(bureau, carte(bureau, m.texte), categorie(bureau, mauvaise).locator('.depot'));
  ok(await bureau.locator('.pioche .carte-trier', { hasText: exact(m.texte) }).count() === 1, 'glissée dans la mauvaise catégorie : revenue dans la pioche');
  await bureau.screenshot({ path: os.tmpdir() + '/trier-bureau.png' });

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
