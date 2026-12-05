// Glisser-déposer « comme un humain » pour les tests : déplacement progressif de la
// souris, puis une pause (SortableJS ignore un nouveau glisser pendant son animation).
module.exports = async function glisser(page, source, cible, { x = 30, y = null } = {}) {
  const a = await source.boundingBox();
  const c = await cible.boundingBox();
  await page.mouse.move(a.x + 20, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(c.x + x, c.y + (y ?? c.height / 2), { steps: 15 });
  await page.mouse.move(c.x + x + 2, c.y + (y ?? c.height / 2) + 2, { steps: 2 });
  await page.mouse.up();
  await page.waitForTimeout(300);
};
