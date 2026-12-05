// Test navigateur du jeu CALCUL sur les 6 jeux de la séance 1 (site lancé avec npm run dev).
// Les nombres changent à chaque partie : le test relit l'énoncé affiché et refait le calcul.
const { chromium, devices } = require('playwright');
const os = require('os');
const URL = 'http://localhost:5173/#/j/economie/S1/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };

// « 35 395,80 » → 35395.8
const nb = (s) => Number(s.replace(/[\s  ]/g, '').replace(',', '.'));
const N = '([\\d\\s\\u00a0\\u202f]+(?:,\\d+)?)';
const lire = (texte, motif) => [...texte.match(new RegExp(motif.replaceAll('#', N)))].slice(1).map(nb);
const fr = (x) => String(Math.round(x * 10000) / 10000).replace('.', ',');

// Pour chaque jeu : les réponses attendues, à partir du texte de l'énoncé.
const SOLUTIONS = {
  'S1-19': (t) => {
    const [s, km, cout] = lire(t, '# sièges.*?sur # km.*?de # €');
    const cask = cout / (s * km);
    return [fr(s * km), fr(cask), cask <= 0.0600001 ? 'low cost' : cask >= 0.1299999 ? 'compagnie de réseau' : 'entre les deux'];
  },
  'S1-29': (t) => {
    const [csko, rsko] = lire(t, 'CSKO # ; RSKO #');
    const m = Math.round((rsko - csko) * 100) / 100;
    return [fr(m).replace('-', '−'), m > 0 ? 'rentable' : m < 0 ? 'déficitaire' : "à l'équilibre"];
  },
  'S1-32': (t) => {
    const [p0, p1, q0, q1] = lire(t, 'de # € à # €.*?de # à #');
    const e = ((q1 - q0) / q0) / ((p1 - p0) / p0);
    // Saisi sans le signe : il ne compte pas.
    return [fr(Math.abs(e)), e === 0 ? "d'élasticité nulle" : Math.abs(e) > 1 ? 'élastique' : 'peu élastique'];
  },
  'S1-40': (t) => { const [a, c, n] = lire(t, 'a = # ; .*?c = # ; N = #'); return [fr((a + n * c) / (n + 1))]; },
  'S1-43': (t) => { const [, h, p] = lire(t, 'entrant : # c.*?historique : # c.*?entrant : # c'); return [`${h - p} c`]; },
  'S1-55': (t) => { const [a, p, q] = lire(t, 'a = # €.*?payé # €.*?Q = #'); return [`${fr((a - p) * q / 2)} €`]; },
};
const FINALES = { 'S1-40': 'vers le coût marginal c', 'S1-43': 'innovation « drastique » (Tirole)' };

/** La question en cours : son bloc, sa place dans le bloc, son genre. */
async function questionActive(page) {
  return page.evaluate(() => {
    const qs = [...document.querySelectorAll('.calcul-question')];
    const i = qs.findIndex((q) => q.querySelector('input:not([disabled]), button:not([disabled])'));
    if (i < 0) return null;
    const bloc = qs[i].closest('.calcul-tirage');
    return {
      i,
      rang: [...bloc.querySelectorAll('.calcul-question')].indexOf(qs[i]),
      enonce: bloc.querySelector('.enonce')?.textContent ?? '',
      finale: !bloc.querySelector('.enonce'),
      saisie: !!qs[i].querySelector('input'),
    };
  });
}

/** Répond à la question en cours ; `fausse` : réponse volontairement fausse. */
async function repondre(page, id, fausse = false) {
  const q = await questionActive(page);
  const question = page.locator('.calcul-question').nth(q.i);
  const bonne = q.finale ? FINALES[id] : SOLUTIONS[id](q.enonce)[q.rang];
  if (q.saisie) {
    await question.locator('input').fill(fausse ? '999999' : bonne);
    await question.locator('input').press('Enter');
  } else {
    const boutons = question.locator('button');
    const textes = await boutons.allTextContents();
    await boutons.nth(textes.indexOf(fausse ? textes.find((x) => x !== bonne) : bonne)).click();
  }
}

async function jouerTout(page, id, fausses = []) {
  for (let k = 0; await questionActive(page); k++) await repondre(page, id, fausses.includes(k));
  await page.waitForSelector('.fin');
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));

  for (const id of Object.keys(SOLUTIONS)) {
    console.log(id);
    for (let partie = 0; partie < 3; partie++) { // 3 parties : 9 tirages différents
      await page.goto(URL + id); await page.reload();
      await page.click('text=Commencer');
      ok(await page.locator('.calcul-tirage:not([hidden])').count() === 1, 'un seul tirage visible au départ');
      await jouerTout(page, id);
      const score = await page.textContent('.fin-score');
      ok((await page.textContent('.fin h2')).includes('Bravo'), `partie ${partie + 1} juste : ${score.split('(')[0].trim()}`);
    }
    ok(await page.locator('.plus-loin').count() === 0 || !(await page.textContent('.plus-loin')).includes('→'),
      'la question de suite n\'est pas répétée dans « Pour aller plus loin »');
  }

  console.log('Réponse fausse, saisie invalide, rejouer mes erreurs, abandon (S1-19)');
  await page.goto(URL + 'S1-19'); await page.reload();
  await page.click('text=Commencer');
  const champ = page.locator('.calcul-saisie').first();
  await champ.fill('abc'); await champ.press('Enter');
  ok((await page.textContent('.calcul-message')).includes('Écris un nombre'), 'saisie invalide : message, sans perdre la question');
  await jouerTout(page, 'S1-19', [0]);
  ok((await page.textContent('.fin-score')).includes('8 / 9'), 'ASK du tirage 1 faux : 8 / 9');
  ok(await page.locator('.faux-calcul').count() === 1, 'réponse fausse barrée en rouge');
  ok((await page.locator('.calcul-message').first().textContent()).startsWith('Réponse :'), 'la bonne réponse s\'affiche');
  ok((await page.textContent('.erreurs')).includes('Tirage 1 — ASK'), 'détail : tirage et question');
  await page.screenshot({ path: os.tmpdir() + '/calcul-fin.png', fullPage: true });
  await page.click('text=Rejouer seulement mes erreurs (1)');
  await page.click('text=Commencer');
  ok((await page.textContent('.score')).includes('0 / 3'), 'erreurs seulement : 3 nouveaux ASK à calculer');
  ok(await page.locator('.calcul-question').count() === 3, 'seule la question ASK est posée');
  await jouerTout(page, 'S1-19');
  ok((await page.textContent('.fin-score')).includes('3 / 3'), 'erreurs rejouées : 3 / 3');
  await page.click('text=Rejouer'); await page.click('text=Commencer');
  await repondre(page, 'S1-19');
  await page.click("text=J'abandonne");
  ok(await page.locator('.calcul-tirage[hidden]').count() === 0, 'abandon : tous les tirages dévoilés');
  ok(await page.locator('.calcul-message:has-text("Réponse :")').count() >= 4, 'abandon : réponses numériques affichées');
  ok((await page.textContent('.fin-score')).includes('1 / 9'), 'abandon : 1 / 9');

  console.log('S1-43 : conclusion ; S1-29 : nombre négatif');
  await page.goto(URL + 'S1-43'); await page.reload();
  await page.click('text=Commencer');
  await repondre(page, 'S1-43');
  ok((await page.textContent('.calcul-conclusion')).includes('elle sort de la ligne'), 'conclusion affichée après la réponse');
  let negatif = false;
  for (let essai = 0; essai < 15 && !negatif; essai++) {
    await page.goto(URL + 'S1-29'); await page.reload();
    await page.click('text=Commencer');
    await jouerTout(page, 'S1-29');
    negatif = (await page.textContent('.zone-jeu')).includes('Air France');
    if (negatif) ok((await page.textContent('.fin h2')).includes('Bravo'), 'marge négative (Air France, −0,03) acceptée');
  }
  ok(negatif, 'Air France tirée au moins une fois');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(URL + 'S1-32'); await page.reload(); await page.click('text=Commencer');
  await page.screenshot({ path: os.tmpdir() + '/calcul-debut.png' });
  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
