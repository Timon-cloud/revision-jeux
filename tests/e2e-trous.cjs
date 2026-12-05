// Test navigateur du jeu TROUS sur les vrais jeux de la séance 1 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const TROUS = D.jeux.filter(j => j.type === 'TROUS');
const trousDe = j => j.textes.flat().filter(s => 'trou' in s).map(s => s.trou);
const URL = 'http://localhost:5173/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const exact = t => new RegExp('^\\s*' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
// Une faute de frappe (lettre doublée) sur les mots assez longs
const faute = s => s.length > 8 ? s.slice(0, 3) + 'x' + s.slice(3) : null;

async function choisirMode(page, mode) {
  await page.click(`.reglage label:has-text("${mode}")`);
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  for (const j of TROUS) {
    const mots = trousDe(j);
    console.log(`${j.id} (${mots.length} trous) — saisie libre`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await choisirMode(page, 'Saisie libre');
    await page.click('text=Commencer');
    let fautes = 0;
    for (const [i, mot] of mots.entries()) {
      const champ = page.locator('.trou-saisie').first();
      const f = faute(mot);
      if (f && fautes === 0) { // une faute de frappe par jeu : validée avec Entrée
        await champ.type(f);
        ok(await page.locator('.trou.juste').count() === i, `« ${f} » n'est pas validée seule`);
        await champ.press('Enter'); fautes++;
      } else {
        await champ.type(mot);
      }
      ok(await page.locator('.trou.juste').count() === i + 1, `trou ${i + 1} : « ${mot} »`);
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `écran de fin « Bravo » (${(await page.textContent('.fin-score')).trim()})`);

    console.log(`${j.id} — choix parmi des mots`);
    await page.click('text=Rejouer');
    await choisirMode(page, 'Choix');
    await page.click('text=Commencer');
    ok(await page.locator('.mot').count() === mots.length + j.distracteurs.length, `banque : ${mots.length} mots + ${j.distracteurs.length} distracteurs`);
    for (const [i, mot] of mots.entries()) {
      await page.locator('.mot', { hasText: exact(mot) }).first().click();
      ok(await page.locator('.trou.juste').count() === i + 1, `trou ${i + 1} : « ${mot} » choisi`);
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), 'écran de fin « Bravo »');
  }

  console.log('Mode mémorisé');
  await page.goto(`${URL}#/j/economie/S1/S1-12`);
  ok(await page.locator('.reglage input[value="choix"]').isChecked(), 'le mode « choix » est resté sélectionné');

  console.log('S1-17 en mode choix : erreur, rejouer mes erreurs');
  const j = TROUS.find(x => x.id === 'S1-17');
  const mots = trousDe(j);
  await page.goto(`${URL}#/j/economie/S1/S1-17`);
  await page.click('text=Commencer');
  await page.locator('.mot', { hasText: exact(j.distracteurs[0]) }).click();
  ok(await page.locator('.trou.juste').count() === 0, 'distracteur refusé');
  ok(await page.locator('.mot', { hasText: exact(j.distracteurs[0]) }).count() === 1, 'le distracteur reste dans la banque');
  await page.locator('.trou-choix').nth(2).click(); // on choisit une autre case
  await page.locator('.mot', { hasText: exact(mots[2]) }).click();
  ok(await page.locator('.trou.juste').count() === 1, 'case choisie à la main, puis remplie');
  for (const mot of [mots[0], mots[1], ...mots.slice(3)]) {
    await page.locator('.trou-choix:not(.juste):not(.apres-erreur)').first().click(); // la première case vide
    await page.locator('.mot', { hasText: exact(mot) }).click();
  }
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes(`${mots.length - 1} / ${mots.length}`), 'score : un trou perdu');
  ok(await page.locator('.trou.apres-erreur').count() === 1, 'le trou raté apparaît en orange');
  ok((await page.textContent('.erreurs')).includes(j.distracteurs[0]), 'détail : le mauvais mot choisi est indiqué');
  await page.screenshot({ path: os.tmpdir() + '/trous-fin.png', fullPage: true });
  await page.click('text=Rejouer seulement mes erreurs (1)');
  await page.click('text=Commencer');
  ok(await page.locator('.trou.deja-su').count() === mots.length - 1, 'les autres trous sont affichés d\'office');
  ok(await page.locator('.mot').count() === 1 + j.distracteurs.length, 'banque : le mot raté + les distracteurs');
  await page.locator('.mot', { hasText: exact(mots[0]) }).click();
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('1 / 1'), 'erreur rejouée : 1 / 1');

  console.log('S1-27 en saisie libre : symbole « < », erreur, abandon');
  await page.goto(`${URL}#/j/economie/S1/S1-27`);
  await choisirMode(page, 'Saisie libre');
  await page.click('text=Commencer');
  await page.locator('.trou-saisie').first().type('mauvaise réponse');
  await page.locator('.trou-saisie').first().press('Enter');
  ok(await page.locator('.trou.juste').count() === 0, 'mauvaise réponse refusée avec Entrée');
  const motsS27 = trousDe(TROUS.find(x => x.id === 'S1-27'));
  await page.locator('.trou-saisie').first().fill('');
  await page.locator('.trou-saisie').first().type(motsS27[0]);
  for (const mot of motsS27.slice(1)) await page.locator('.trou-saisie').first().type(mot);
  await page.waitForSelector('.fin');
  ok(await page.locator('.trou.juste, .trou.apres-erreur').count() === motsS27.length, `le symbole « < » est accepté (${motsS27.at(-1)})`);
  await page.goto(`${URL}#/j/economie/S1/S1-54`);
  await page.click('text=Commencer');
  await page.screenshot({ path: os.tmpdir() + '/trous-saisie.png' });
  await page.click("text=J'abandonne");
  ok(await page.locator('.trou.manquee').count() === 7, 'abandon : 7 trous montrés en rouge');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
