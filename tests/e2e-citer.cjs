const { chromium, devices } = require('playwright');
const fs = require('fs');
const D = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../public/data/economie/S1/seance.json')));
const CITER = D.jeux.filter(j => j.type === 'CITER');
const URL = 'http://localhost:5173/';
const SHOTS = require('os').tmpdir() + '/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
// Ajoute une faute de frappe (lettre doublée) aux réponses longues
const faute = s => s.length > 8 ? s.slice(0, 4) + s[3] + s.slice(4) : s;
async function taper(page, txt) { await page.fill('.saisie', ''); await page.type('.saisie', txt, { delay: 5 }); }

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const erreursJs = [];
  page.on('pageerror', e => erreursJs.push(e.message));

  console.log('Accueil et séance');
  await page.goto(URL);
  await page.waitForSelector('.carte-seance');
  await page.screenshot({ path: SHOTS + '1-accueil.png' });
  await page.click('.carte-seance[href="#/s/economie/S1"]');
  await page.waitForSelector('.liste-jeux li');
  ok(await page.locator('.liste-jeux li').count() === 58, '58 jeux listés');
  await page.click('.puce-filtre:has-text("Citer")');
  ok(await page.locator('.liste-jeux li').count() === 6, 'filtre Citer : 6 jeux');
  await page.click('.puce-filtre:has-text("Tous")');
  const nbBientot = D.jeux.filter(j => !['CITER', 'RELIER', 'TRIER', 'TROUS', 'CLASSER', 'CAS', 'ANALYSE', 'ERREUR', 'CALCUL', 'GRAPHIQUE', 'CARTE', 'SCHEMA'].includes(j.type)).length;
  ok(await page.locator('.jeu.indisponible').count() === nbBientot, `${nbBientot} jeux marqués « bientôt »`);
  ok(await page.locator('.badge.hors-cours').count() === 17, '17 badges hors cours');

  for (const j of CITER) {
    console.log(`${j.id} (${j.ordre ? 'ordre' : 'sans ordre'}, ${j.chrono}s)`);
    await page.goto(`${URL}#/j/economie/S1/${j.id}`);
    await page.click('text=Commencer');
    const reps = j.reponses;
    if (j.ordre) {
      await taper(page, reps[2].variantes[0]); await page.press('.saisie', 'Enter');
      ok((await page.textContent('.message')).includes("respecte l'ordre"), 'réponse hors ordre refusée avec message');
    }
    await taper(page, 'pas du tout ça'); await page.press('.saisie', 'Enter');
    ok((await page.textContent('.message')).includes('Pas dans la liste'), 'mauvaise réponse refusée');
    // Réponse 0 : la réponse principale avec une faute ; les autres : une variante, ou la principale sans casse/accents
    for (let i = 0; i < reps.length; i++) {
      const r = reps[i];
      const txt = i === 0 ? faute(r.reponse) : (i % 2 ? (r.variantes[0] || r.reponse) : r.reponse.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase());
      await taper(page, txt);
      if (i === 0) {
        ok(await page.locator('.case.trouvee').count() === 0, `faute de frappe « ${txt} » pas validée seule`);
        await page.press('.saisie', 'Enter');
      } else if (await page.locator('.case.trouvee').count() === i) {
        console.log(`    (« ${txt} » attend Entrée : début d'une réponse plus longue)`);
        await page.press('.saisie', 'Enter');
      }
      const n = await page.locator('.case.trouvee').count();
      ok(n === i + 1, `« ${txt} » acceptée`);
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), 'écran de fin « Bravo »');
    if (j.id === 'S1-02') await page.screenshot({ path: SHOTS + '2-citer-fin.png', fullPage: true });
  }

  console.log('Abandon + rejouer mes erreurs (S1-50)');
  await page.goto(`${URL}#/j/economie/S1/S1-50`);
  await page.click('text=Commencer');
  await taper(page, 'adaptation'); await taper(page, 'predation');
  ok(await page.inputValue('.saisie') === '', 'champ vide après une réponse tapée en entier (pas de lettres résiduelles)');
  await page.click('text=J\'abandonne');
  ok(await page.locator('.case.manquee').count() === 2, '2 réponses manquées affichées en rouge');
  ok((await page.textContent('.fin-score')).includes('2 / 4'), 'score 2 / 4');
  await page.click('text=Revoir le cours');
  ok((await page.textContent('.cours-chemin')).includes('Stratégie 4'), 'Revoir le cours montre la bonne partie');
  await page.screenshot({ path: SHOTS + '3-abandon.png', fullPage: true });
  await page.click('text=Rejouer seulement mes erreurs (2)');
  await page.click('text=Commencer');
  ok(await page.locator('.case').count() === 2, 'la partie ne contient plus que 2 cases');
  await taper(page, 'differenciation'); await page.press('.saisie', 'Enter'); await taper(page, 'dedoublement');
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('2 / 2'), 'erreurs rejouées : 2 / 2');

  console.log('Temps écoulé (S1-52, 60 s, horloge simulée)');
  await page.clock.install();
  await page.goto(`${URL}#/j/economie/S1/S1-52`);
  await page.click('text=Commencer');
  await taper(page, 'cout unitaire de production');
  ok(await page.locator('.case.trouvee').count() === 1 && await page.inputValue('.saisie') === '', 'réponse longue tapée en entier sans être coupée à « cout »');
  await page.clock.runFor(61000);
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin h2')).includes('Temps écoulé'), 'fin « Temps écoulé »');
  ok((await page.textContent('.chrono')) === '0:00', 'chrono à 0:00');

  console.log('Sauvegarde');
  await page.goto(`${URL}#/s/economie/S1`);
  const stats = await page.textContent('.liste-jeux li:has-text("Les 4 stratégies") .jeu-stats');
  ok(stats.includes('100 %'), `meilleur score sauvegardé (« ${stats.trim()} »)`);

  console.log('Séance complète');
  await page.click('text=Séance complète');
  const nbJouables = D.jeux.filter(j => ['CITER', 'RELIER', 'TRIER', 'TROUS', 'CLASSER', 'CAS', 'ANALYSE', 'ERREUR', 'CALCUL', 'GRAPHIQUE', 'CARTE', 'SCHEMA'].includes(j.type)).length;
  for (let i = 0; i < nbJouables; i++) {
    ok((await page.textContent('.position')).includes(`Jeu ${i + 1} / ${nbJouables}`), `jeu ${i + 1}/${nbJouables} affiché`);
    await page.click('text=Commencer'); await page.click("text=J'abandonne");
    await page.click('text=Jeu suivant');
  }
  ok((await page.textContent('h1')).includes('Bilan'), 'bilan de séance affiché');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
