// Test navigateur du cours de management financier (comptabilité, CM1 à CM3) — site lancé avec npm run dev.
//  1. Chaque jeu s'ouvre, démarre et se termine (« J'abandonne ») sans erreur JavaScript.
//  2. Les jeux qui ont un réglage propre se jouent en entier : le schéma et les 12 calculs
//     (les réponses sont recalculées à partir de l'énoncé affiché).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const SEANCES = ['CM1', 'CM2', 'CM3'];
const lire = (s) => JSON.parse(fs.readFileSync(path.join(__dirname, `../public/data/comptabilite/${s}/seance.json`)));
const JEUX = SEANCES.flatMap((s) => lire(s).jeux.map((j) => ({ ...j, seance: s })));
const jeu = (id) => JEUX.find((j) => j.id === id);
const url = (j) => `http://localhost:5173/#/j/comptabilite/${j.seance}/${j.id}`;
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const exact = (t) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const casesDe = (id) => [...fs.readFileSync(path.join(__dirname, `../schemas/${id}.svg`), 'utf-8')
  .matchAll(/data-etiquettes="([^"]+)"/g)].map((m) => m[1].split(' ').map(Number));
const nombre = (s) => Number(s.replace(/[\s  ]/g, '').replace('−', '-').replace(',', '.'));
/** Le nombre qui suit `avant` dans le texte. */
const apres = (texte, avant) => {
  const m = new RegExp(avant + '\\s*:?\\s*(−?[\\d  ]+(?:,\\d+)?)').exec(texte);
  if (!m) throw new Error(`« ${avant} » introuvable dans : ${texte}`);
  return nombre(m[1]);
};

async function ouvrir(page, j) {
  await page.goto(url(j)); await page.reload();
  await page.click('text=Commencer');
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));

  console.log('Accueil');
  await page.goto('http://localhost:5173/#/'); await page.waitForSelector('.carte-seance');
  ok(await page.locator('.carte-seance[href="#/s/comptabilite/CM3"]').count() === 1, 'les 3 cours de comptabilité sont sur l\'accueil');
  await page.goto('http://localhost:5173/#/s/comptabilite/CM1'); await page.waitForSelector('.liste-jeux');
  ok(await page.locator('text=Séance complète').count() === 1, 'interface en français');

  console.log(`Les ${JEUX.length} jeux s'ouvrent, démarrent et se terminent`);
  for (const j of JEUX) {
    const avant = erreursJs.length;
    await ouvrir(page, j);
    await page.waitForTimeout(150);
    await page.click("text=J'abandonne");
    await page.waitForSelector('.fin');
    const texte = await page.textContent('.partie');
    if (erreursJs.length > avant || /introuvable|pas encore jouable|Impossible d/.test(texte))
      ok(false, `${j.id} (${j.type}) : ${erreursJs.slice(avant).join(' ; ') || texte.slice(0, 160)}`);
  }
  ok(true, 'fin de la revue des jeux');

  {
    const id = 'FIN-CM1-08';
    const S = jeu(id);
    const cases = casesDe(id);
    const n = S.etiquettes.length;
    console.log(`${id} : le schéma`);
    ok(cases.length === n && S.etiquettes.every((_, i) => cases.some((a) => a.includes(i))), `${n} cases, une pour chaque étiquette`);
    await ouvrir(page, S);
    for (let i = 0; i < n; i++) {
      await page.locator('.etiquette-schema').filter({ hasText: exact(S.etiquettes[i].etiquette) }).click();
      const libres = await page.$$eval('.case-schema', (els) => els.map((e) => !e.classList.contains('occupee')));
      await page.locator('.case-schema').nth(cases.findIndex((a, k) => libres[k] && a.includes(i))).click();
    }
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `tout juste : ${n} / ${n}`);
    await page.locator('.schema-cadre').screenshot({ path: `${os.tmpdir()}/${id}.png` });
  }

  const CALCULS = process.env.SEUL ? [process.env.SEUL] : JEUX.filter((j) => j.type === 'CALCUL').map((j) => j.id);
  for (const id of CALCULS) {
    const K = jeu(id);
    console.log(`${id} : le calcul`);
    await ouvrir(page, K);
    let n = 0;
    while (!(await page.locator('.fin').count()) && n++ < 60) {
      const tirage = page.locator('.calcul-tirage:not([hidden])').last();
      const texte = await tirage.innerText();
      const champ = tirage.locator('input:not([disabled])');
      if (await champ.count()) {
        const libelle = await champ.getAttribute('aria-label');
        await champ.fill(String(reponseNombre(id, libelle, texte))); await champ.press('Enter');
      } else {
        const boutons = tirage.locator('.calcul-question:has(button:not([disabled]))').first();
        const libelle = (await boutons.locator('label, .calcul-libelle').first().innerText()).trim();
        await boutons.locator('button').filter({ hasText: exact(reponseChoix(K, libelle, texte)) }).click();
      }
    }
    await page.waitForSelector('.fin');
    const bravo = (await page.textContent('.fin h2')).includes('Bravo');
    ok(bravo, `tout juste (${await page.textContent('.fin-score strong')})`);
    if (!bravo) console.log((await page.textContent('.fin')).slice(0, 600));
    if (id === 'FIN-CM3-07') await page.locator('.zone-jeu').screenshot({ path: os.tmpdir() + '/FIN-CM3-07.png' });
  }

  ok(erreursJs.length === 0, `aucune erreur JavaScript${erreursJs.length ? ' : ' + erreursJs.join(' ; ') : ''}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est bon.');
  process.exit(echecs ? 1 : 0);
})();

/** Plan d'amortissement (dégressif : taux double sur la valeur nette, passage au linéaire à mi-vie). */
function plan(cout, vr, duree, degressif) {
  if (!degressif) return Array.from({ length: duree }, () => (cout - vr) / duree);
  const res = []; let vnc = cout; const ddb = Math.floor(duree / 2);
  for (let i = 0; i < ddb; i++) { const d = Math.min(vnc * 2 / duree, vnc - vr); res.push(d); vnc -= d; }
  for (let i = ddb; i < duree; i++) res.push((vnc - vr) / (duree - ddb));
  return res;
}

/** Réponse attendue à une question numérique, recalculée à partir de l'énoncé affiché. */
function reponseNombre(id, libelle, texte) {
  const a = (x) => apres(texte, x);
  switch (id) {
    case 'FIN-CM1-05': {
      const depart = a('apportent') + a('emprunte');
      const achats = [...texte.matchAll(/\(([\d  ]+)\)/g)].reduce((s, m) => s + nombre(m[1]), 0);
      return libelle.startsWith('Trésorerie restante') ? depart - achats : depart;
    }
    case 'FIN-CM1-07': {
      const ligne = /Charges d'exploitation : (.*)/.exec(texte)[1];
      const charges = [...ligne.matchAll(/(\d[\d  ]*)/g)].reduce((s, m) => s + nombre(m[1]), 0);
      const amort = a('amortissement du navire');
      const pv = a('revendu') - (a('acheté') - amort);
      const res = a("Chiffre d'affaires") - charges - a('banquier') + pv;
      if (libelle.startsWith('Plus-value')) return pv;
      return libelle.startsWith('Résultat') ? res : a('Capitaux propres au départ') + res;
    }
    case 'FIN-CM1-09': {
      if (libelle.startsWith('Current')) return (a('Actifs courants') / a('passifs courants')).toFixed(2);
      if (libelle.startsWith('Dette')) return ((a('court terme') + a('long terme')) / a('Capitaux propres')).toFixed(2);
      return (a('court terme') / a('long terme')).toFixed(2);
    }
    case 'FIN-CM2-02': return a('Stock initial') + a('achats de l\'exercice') - a('coût des marchandises vendues de');
    case 'FIN-CM2-04': {
      const cout = a('achetée'); const vr = a('valeur résiduelle'); const duree = a('durée d\'utilité');
      const annee = Number(/année (\d+)/.exec(libelle)[1]);
      const p = plan(cout, vr, duree, /Méthode dégressive/.test(texte));
      const cumul = p.slice(0, annee).reduce((s, x) => s + x, 0);
      if (libelle.startsWith('Dotation')) return Math.round(p[annee - 1]);
      return Math.round(libelle.startsWith('Amortissements') ? cumul : cout - cumul);
    }
    case 'FIN-CM2-05': {
      const vnc = a('coût brut de') - a('amortie de');
      return libelle.startsWith('Valeur') ? vnc : a('vendue') - vnc;
    }
    case 'FIN-CM2-08': {
      const prix = a('pour'), vc = a('valeur comptable'), jv = a('juste valeur');
      return libelle.startsWith('Écart de') ? prix - vc : libelle.startsWith('Écarts') ? jv - vc : prix - jv;
    }
    case 'FIN-CM2-10': {
      const d = a('développement de'), duree = a('sur');
      return (/année 1 /.test(libelle) ? d - d / duree : -d / duree).toFixed(1);
    }
    case 'FIN-CM3-03': {
      const det = [...texte.matchAll(/(M|F\d) détient (\d+) % de (F\d)/g)].map((m) => ({ de: m[1], pct: Number(m[2]), dans: m[3] }));
      const cible = /dans (F\d)/.exec(libelle)[1];
      const controle = { M: 100 }, interet = { M: 100 };
      for (const s of [...new Set(det.map((d) => d.dans))].sort()) {
        const e = det.filter((d) => d.dans === s);
        controle[s] = e.filter((d) => d.de === 'M' || controle[d.de] > 50).reduce((x, d) => x + d.pct, 0);
        interet[s] = e.reduce((x, d) => x + d.pct * interet[d.de] / 100, 0);
      }
      return (libelle.startsWith('% de contrôle') ? controle[cible] : interet[cible]).toFixed(4);
    }
    case 'FIN-CM3-05': {
      const pct = a('achète'), cout = a('pour');
      const r = /perte/.test(texte) ? -a('perte de') : a('bénéfice de');
      return libelle.startsWith('Valeur') ? cout + pct * r / 100 : pct * r / 100;
    }
    case 'FIN-CM3-07': {
      const [m, f] = texte.split('Bilan de F');
      const pct = apres(texte, 'détient'), titres = apres(texte, 'titres'), x = apres(texte, 'créance de');
      const marque = apres(texte, 'de juste valeur');
      if (libelle.startsWith('Capitaux')) return apres(m, 'passif : capitaux propres') + apres(f, 'capitaux propres') - titres;
      if (libelle.startsWith('Créances')) return apres(m, 'créances clients') + apres(f, 'créances clients') - x;
      if (libelle.startsWith('Fournisseurs')) return apres(m, 'fournisseurs') + apres(f, 'fournisseurs') - x;
      return titres - pct / 100 * (apres(f, 'capitaux propres') + apres(f, 'résultat') + marque);
    }
    case 'FIN-CM3-08': {
      const pct = a('détient'), rM = a('Résultat de M'), rF = a('résultat de F');
      const kF = a('Capitaux propres de F \\(hors résultat\\)'), total = a('capitaux propres consolidés \\(hors résultat\\)');
      const nciR = (100 - pct) * rF / 100, nciK = (100 - pct) * kF / 100;
      if (libelle.startsWith('Intérêts minoritaires dans le résultat')) return nciR;
      if (libelle.startsWith('Résultat')) return rM + rF - nciR;
      return libelle.startsWith('Intérêts') ? nciK : total - nciK;
    }
  }
  throw new Error(`question inconnue : ${id} / ${libelle}`);
}

/** Bonne réponse à une question à choix. */
function reponseChoix(K, libelle, texte) {
  if (K.id === 'FIN-CM3-03') {
    const c = nombre(reponseNombre(K.id, `% de contrôle de M dans ${/entre M et (F\d)/.exec(libelle)[1]}`, texte));
    return c > 50 ? 'Contrôle (consolidation)' : c >= 20 ? 'Influence notable (mise en équivalence)' : 'Minorité passive (juste valeur)';
  }
  // Questions de suite du .docx : « question → réponse ; question → réponse ».
  for (const partie of (K.question_suite ?? '').split(' ; ')) {
    const [q, r] = partie.split('→').map((x) => x.trim());
    if (q && r && libelle.toLowerCase().startsWith(q.toLowerCase().slice(0, 20))) return r;
  }
  throw new Error(`choix inconnu : ${K.id} / ${libelle}`);
}
