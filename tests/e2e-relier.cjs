// Test navigateur du jeu RELIER sur les vrais jeux de la séance 1 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const RELIER = D.jeux.filter(j => j.type === 'RELIER');
const URL = 'http://localhost:5173/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const bouton = (page, cote, texte) => page.locator(`.colonne.${cote} .etiquette-relier`).filter({ has: page.locator('span', { hasText: new RegExp('^' + texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) });

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  for (const j of RELIER) {
    console.log(`${j.id} (${j.paires.length} paires)`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await page.click('text=Commencer');
    // Les colonnes sont mélangées : l'ordre affiché diffère de l'ordre d'origine
    const ordreAffiche = await page.locator('.colonne.gauche .etiquette-relier').allInnerTexts();
    ok(ordreAffiche.length === j.paires.length, 'toutes les paires sont affichées');
    for (const [i, p] of j.paires.entries()) {
      if (i % 2) { // une fois sur deux, on commence par la colonne de droite
        await bouton(page, 'droite', p.droite).click(); await bouton(page, 'gauche', p.gauche).click();
      } else {
        await bouton(page, 'gauche', p.gauche).click(); await bouton(page, 'droite', p.droite).click();
      }
      ok(await page.locator('.colonne.gauche .trouvee').count() === i + 1, `paire ${i + 1} : ${p.gauche} ⇄ ${p.droite.slice(0, 40)}`);
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `écran de fin « Bravo » (${await page.textContent('.fin-score')})`);
  }

  console.log('S1-57 : désélection, erreur, rejouer mes erreurs');
  const j = RELIER.find(x => x.id === 'S1-57');
  await page.goto(`${URL}#/j/economie/S1/S1-57`);
  await page.click('text=Commencer');
  const [a, b] = j.paires;
  await bouton(page, 'gauche', a.gauche).click();
  await bouton(page, 'gauche', a.gauche).click();
  ok(await page.locator('.choisie').count() === 0, 'second clic sur le même élément : désélectionné');
  await bouton(page, 'gauche', a.gauche).click();
  await bouton(page, 'droite', b.droite).click(); // mauvais partenaire
  ok(await page.locator('.trouvee, .trouvee-apres-erreur').count() === 0, 'mauvaise paire refusée');
  ok((await page.textContent('.score')).startsWith('0 /'), 'score inchangé');
  for (const p of j.paires) { await bouton(page, 'gauche', p.gauche).click(); await bouton(page, 'droite', p.droite).click(); }
  await page.waitForSelector('.fin');
  ok(await page.locator('.colonne.gauche .trouvee-apres-erreur').count() === 1, 'la paire ratée apparaît en orange');
  ok((await page.textContent('.fin-score')).includes(`${j.paires.length - 1} / ${j.paires.length}`), 'score : une paire perdue');
  const detail = await page.textContent('.erreurs');
  ok(detail.includes(b.droite) && detail.includes(a.droite), 'détail : mauvais choix barré et bonne réponse');
  await page.screenshot({ path: require('os').tmpdir() + '/relier-fin.png', fullPage: true });
  await page.click('text=Rejouer seulement mes erreurs (1)');
  await page.click('text=Commencer');
  ok(await page.locator('.colonne.gauche .etiquette-relier').count() === 1, 'la partie ne contient plus que la paire ratée');
  await bouton(page, 'droite', a.droite).click(); await bouton(page, 'gauche', a.gauche).click();
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('1 / 1'), 'erreur rejouée : 1 / 1');

  console.log('S1-58 : abandon');
  await page.goto(`${URL}#/j/economie/S1/S1-58`);
  await page.click('text=Commencer');
  const k = RELIER.find(x => x.id === 'S1-58');
  await bouton(page, 'gauche', k.paires[0].gauche).click(); await bouton(page, 'droite', k.paires[0].droite).click();
  await page.click("text=J'abandonne");
  ok(await page.locator('.colonne.gauche .manquee').count() === 11, '11 paires manquées montrées en rouge');
  const pastilles = await page.locator('.colonne.gauche .pastille').allInnerTexts();
  ok(new Set(pastilles).size === 12, 'chaque paire porte un numéro distinct pour voir qui va avec qui');
  ok((await page.textContent('.fin-score')).includes('1 / 12'), 'score 1 / 12');
  await page.screenshot({ path: require('os').tmpdir() + '/relier-abandon.png', fullPage: true });

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
