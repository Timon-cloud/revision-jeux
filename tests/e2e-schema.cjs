// Test navigateur du jeu SCHEMA sur les 6 schémas de la séance 1 (site lancé avec npm run dev).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/data/economie/S1/seance.json')));
const SCHEMAS = D.jeux.filter((j) => j.type === 'SCHEMA');
const URL = 'http://localhost:5173/#/j/economie/S1/';
let echecs = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) echecs++; };
const svgDe = (id) => fs.readFileSync(path.join(__dirname, `../schemas/${id}.svg`), 'utf-8');
/** Pour chaque case (dans l'ordre du SVG) : les numéros d'étiquettes acceptés. */
const casesDe = (id) => [...svgDe(id).matchAll(/data-etiquettes="([^"]+)"/g)].map((m) => m[1].split(' ').map(Number));

const etiquette = (page, texte) => page.locator('.etiquette-schema', { hasText: texte }).filter({ hasText: new RegExp(`^${texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) });
/** Toucher l'étiquette puis la première case libre qui l'accepte. */
async function placer(page, jeu, i, cases, faux = false) {
  await etiquette(page, jeu.etiquettes[i].etiquette).click();
  const libres = await page.$$eval('.case-schema', (els) => els.map((e) => !e.classList.contains('occupee')));
  const k = cases.findIndex((acc, k) => libres[k] && (faux ? !acc.includes(i) : acc.includes(i)));
  await page.locator('.case-schema').nth(k).click();
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const erreursJs = [];
  page.on('pageerror', (e) => erreursJs.push(e.message));

  for (const jeu of SCHEMAS) {
    const cases = casesDe(jeu.id);
    const n = jeu.etiquettes.length;
    console.log(jeu.id);
    ok(cases.length === n && jeu.etiquettes.every((_, i) => cases.some((a) => a.includes(i))), `${n} cases, une pour chaque étiquette`);
    await page.goto(URL + jeu.id); await page.reload();
    await page.click('text=Commencer');
    for (let i = 0; i < n; i++) await placer(page, jeu, i, cases);
    await page.waitForSelector('.fin');
    ok((await page.textContent('.fin h2')).includes('Bravo'), `tout juste au toucher : ${n} / ${n}`);
    ok(!jeu.image || await page.waitForFunction(() => { const i = document.querySelector('.schema-origine img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 5000 }).then(() => true, () => false),
      jeu.image ? 'le schéma du cours s\'affiche pour comparer' : 'pas d\'image d\'origine (schéma sans image)');
    await page.locator('.schema-cadre').screenshot({ path: `${os.tmpdir()}/schema-${jeu.id}.png` });
  }

  console.log('Glisser, erreur, rejouer mes erreurs, abandon (S1-44)');
  const jeu = SCHEMAS.find((j) => j.id === 'S1-44');
  const cases = casesDe('S1-44');
  await page.goto(URL + 'S1-44'); await page.reload();
  await page.click('text=Commencer');
  // Glisser au doigt (souris) l'étiquette 0 sur sa case.
  const src = await etiquette(page, jeu.etiquettes[0].etiquette).boundingBox();
  const dst = await page.locator('.case-schema').nth(cases.findIndex((a) => a.includes(0))).boundingBox();
  await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2); await page.mouse.down();
  for (let t = 1; t <= 12; t++) await page.mouse.move(src.x + src.width / 2 + (dst.x + dst.width / 2 - src.x - src.width / 2) * t / 12, src.y + src.height / 2 + (dst.y + dst.height / 2 - src.y - src.height / 2) * t / 12);
  await page.mouse.up();
  ok(await page.locator('.case-schema.juste').count() === 1, 'glisser : l\'étiquette se pose dans sa case');
  ok(await page.locator('.etiquette-volante').count() === 0, 'plus de copie volante après le lâcher');
  // Étiquette 1 d'abord sur une mauvaise case.
  await placer(page, jeu, 1, cases, true);
  ok(await etiquette(page, jeu.etiquettes[1].etiquette).count() === 1, 'mauvaise case : l\'étiquette reste dans la réserve');
  await placer(page, jeu, 1, cases);
  ok(await page.locator('.case-schema.apres-erreur').count() === 1, 'bien placée ensuite : orange, sans point');
  await page.click("text=J'abandonne");
  ok((await page.textContent('.fin-score')).includes('1 / 6'), 'abandon : 1 / 6');
  ok(await page.locator('.case-schema.manquee').count() === 4, 'abandon : les 4 étiquettes restantes en rouge à leur place');
  ok((await page.textContent('.erreurs')).includes(`${jeu.etiquettes[1].etiquette} →`), 'détail des erreurs');
  await page.click('text=Rejouer seulement mes erreurs (5)'); await page.click('text=Commencer');
  ok(await page.locator('.case-schema.deja-su').count() === 1 && await page.locator('.etiquette-schema').count() === 5,
    'erreurs seulement : 5 étiquettes, la 6e déjà posée');
  for (let i = 1; i < 6; i++) await placer(page, jeu, i, cases);
  await page.waitForSelector('.fin');
  ok((await page.textContent('.fin-score')).includes('5 / 5'), 'erreurs rejouées : 5 / 5');

  console.log('Pétales interchangeables (S1-16)');
  const fleur = SCHEMAS.find((j) => j.id === 'S1-16');
  const casesFleur = casesDe('S1-16');
  await page.goto(URL + 'S1-16'); await page.reload(); await page.click('text=Commencer');
  await etiquette(page, fleur.etiquettes[9].etiquette).click();
  await page.locator('.case-schema').nth(0).click(); // la 1re case-pétale prend n'importe quel pétale
  ok(await page.locator('.case-schema.juste').count() === 1, 'un pétale va dans n\'importe quelle case-pétale');
  await etiquette(page, fleur.etiquettes[10].etiquette).click();
  await page.locator('.case-schema').nth(1).click();
  ok(await page.locator('.case-schema.juste').count() === 1, 'le cœur ne va pas dans un pétale');
  ok(casesFleur[10].join() === '10', 'une seule case-cœur');

  ok(erreursJs.length === 0, `aucune erreur JavaScript ${erreursJs.join(' | ')}`);
  await browser.close();
  console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT EST OK');
  process.exit(echecs ? 1 : 0);
})();
