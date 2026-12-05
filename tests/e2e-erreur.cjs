// Test navigateur du jeu ERREUR (S1-14) — site lancé avec npm run dev.
const { chromium, devices } = require('playwright');
const os = require('os');
const URL = 'http://localhost:5173/#/j/economie/S1/S1-14';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const mot = (page, t, n = 0) => page.locator('.texte-erreur span', { hasText: new RegExp(`^${t}$`) }).nth(n);

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  console.log('Les deux erreurs trouvées');
  await page.goto(URL);
  await page.click('text=Commencer');
  ok((await page.textContent('.indication')).startsWith('2 erreurs à trouver'), 'nombre d\'erreurs annoncé');
  await mot(page, 'forte').click(); await mot(page, 'forte').click();
  ok(await page.locator('.selectionne').count() === 0, 'second clic : mot désélectionné');
  await mot(page, 'forte').click(); await mot(page, 'RSKO').click();
  await page.click('text=Valider');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin h2')).includes('Bravo'), 'un mot par passage suffit : 2 / 2');
  ok(await page.locator('.corrections li').count() === 2, 'les 2 corrections s\'affichent');
  ok(await page.locator('.texte-erreur .passage-trouve').count() > 10, 'passages entiers surlignés en vert');

  console.log('Une erreur trouvée + une fausse alerte');
  await page.click('text=Rejouer'); await page.click('text=Commencer');
  await mot(page, 'baisse').click();
  await mot(page, 'low').click(); await mot(page, 'cost').click(); // une seule fausse alerte : « low cost »
  await page.click('text=Valider');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('0 / 2'), 'score : 1 trouvée − 1 fausse alerte = 0 / 2');
  ok(await page.locator('.fausse-alerte').count() === 2, '« low cost » barré en orange');
  const detail = await page.textContent('.erreurs');
  ok(detail.includes('« low cost » n\'était pas faux'), 'détail : la fausse alerte est expliquée');
  ok(detail.includes('rentable dès que'), 'détail : le passage manqué est listé');
  ok(await page.locator('.texte-erreur .passage-manque').count() > 5, 'passage manqué surligné en rouge');
  await page.screenshot({ path: os.tmpdir() + '/erreur-fin.png', fullPage: true });

  console.log('Rejouer seulement mes erreurs');
  await page.click('text=Rejouer seulement mes erreurs');
  await page.click('text=Commencer');
  ok((await page.textContent('.indication')).startsWith('1 erreur à trouver'), 'il ne reste que le passage manqué');
  ok(await page.locator('.mot-deja-su').count() > 5, 'le passage déjà trouvé est affiché barré, non cliquable');
  await mot(page, 'élevé').click();
  await page.click('text=Valider');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('1 / 1'), 'erreur rejouée : 1 / 1');

  console.log('Seulement une fausse alerte, puis rejouer : texte entier');
  await page.click('text=Rejouer'); await page.click('text=Commencer');
  await mot(page, 'forte').click(); await mot(page, 'RSKO').click(); await mot(page, 'modèle').click();
  await page.click('text=Valider');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('1 / 2'), '2 trouvées − 1 fausse alerte = 1 / 2');
  await page.click('text=Rejouer seulement mes erreurs'); await page.click('text=Commencer');
  ok((await page.textContent('.indication')).startsWith('2 erreurs à trouver'), 'on rejoue tout le texte');

  console.log('Abandon');
  await page.click("text=J'abandonne");
  ok(await page.locator('.corrections li.passage-manque').count() === 2, 'les 2 corrections s\'affichent en rouge');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
