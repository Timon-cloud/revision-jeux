// Test navigateur du jeu GRAPHIQUE sur S1-20 et S1-56 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const URL = 'http://localhost:5173/#/j/economie/S1/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };

/** Répond aux questions une par une ; `fausses` : rangs des questions ratées exprès. */
async function jouer(page, jeu, fausses = [], cles = null) {
  const qs = jeu.questions.filter((_, i) => !cles || cles.includes(i));
  for (let k = 0; k < qs.length; k++) {
    const bloc = page.locator('.question-graphique').nth(k);
    const boutons = bloc.locator('button.choix-cas');
    const textes = await boutons.allTextContents();
    const cible = fausses.includes(k) ? textes.find((t) => t !== qs[k].reponse) : qs[k].reponse;
    await boutons.nth(textes.indexOf(cible)).click();
  }
  await page.waitForSelector('.fin');
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));

  for (const id of ['S1-20', 'S1-56']) {
    const jeu = D.jeux.find((j) => j.id === id);
    console.log(id);
    await page.goto(URL + id); await page.reload();
    await page.click('text=Commencer');
    ok(await page.locator('.graphique-image img').evaluate((img) => img.complete && img.naturalWidth > 0), 'le graphique s\'affiche');
    ok(await page.locator('.question-graphique:not([hidden])').count() === 1, 'une seule question visible au départ');
    const textes = await page.locator('.question-graphique').first().locator('button').allTextContents();
    ok(textes.includes(jeu.questions[0].reponse) && textes.length >= 2, `QCM : la bonne réponse du .docx parmi ${textes.length} choix`);
    await jouer(page, jeu);
    ok((await page.textContent('.fin h2')).includes('Bravo'), `tout juste : ${jeu.questions.length} / ${jeu.questions.length}`);

    await page.click('text=Rejouer'); await page.click('text=Commencer');
    await jouer(page, jeu, [1, 4]);
    ok((await page.textContent('.fin-score')).includes(`${jeu.questions.length - 2} / ${jeu.questions.length}`), '2 questions ratées');
    ok(await page.locator('.choix-cas.faux-choix').count() === 2, 'choix faux en rouge');
    ok((await page.textContent('.erreurs')).includes(jeu.questions[1].reponse), 'détail : la bonne réponse');
    if (id === 'S1-20') await page.screenshot({ path: os.tmpdir() + '/graphique-fin.png', fullPage: true });
    await page.click('text=Rejouer seulement mes erreurs (2)'); await page.click('text=Commencer');
    ok((await page.textContent('.score')).includes('0 / 2'), 'erreurs seulement : 2 questions');
    await jouer(page, jeu, [], [1, 4]);
    ok((await page.textContent('.fin-score')).includes('2 / 2'), 'erreurs rejouées : 2 / 2');
  }

  console.log('Mélange et abandon (S1-56)');
  const places = new Set();
  const bonne = D.jeux.find((j) => j.id === 'S1-56').questions[1].reponse;
  for (let i = 0; i < 10; i++) {
    await page.goto(URL + 'S1-56'); await page.reload(); await page.click('text=Commencer');
    await page.locator('.question-graphique').first().locator('button').first().click();
    places.add((await page.locator('.question-graphique').nth(1).locator('button').allTextContents()).indexOf(bonne));
  }
  ok(places.size >= 2, `la bonne réponse change de place (${[...places].sort().join(', ')})`);
  await page.click("text=J'abandonne");
  ok(await page.locator('.question-graphique[hidden]').count() === 0, 'abandon : toutes les questions dévoilées');
  ok(await page.locator('.choix-cas.juste').count() === 6, 'abandon : les 6 bonnes réponses en vert');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
