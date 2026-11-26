const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8765/index.html'); await p.click('#btn-start');
  const shot = async (name, map, x, y, facing = 'down') => {
    await p.evaluate(([m, x, y, f]) => { const c = window.__hbm.controller; c.player = { map: m, x, y, facing: f }; window.__hbm.scene.reset?.(); }, [map, x, y, facing]);
    await p.waitForTimeout(500); await p.locator('#viewport').screenshot({ path: `${out}/${name}.png` });
  };
  const ev = (fn, a) => p.evaluate(fn, a);
  await shot('1-cozinha', 'cozinha', 2, 6, 'right');
  await shot('2-cozinha-ilha', 'cozinha', 12, 7, 'up');
  await shot('3-biblio', 'biblioteca', 6, 6, 'right');
  await shot('4-biblio-salao', 'biblioteca', 12, 7, 'up');
  await shot('5-jardim', 'jardim', 8, 6, 'right');
  await shot('6-sotao', 'sotao', 10, 9, 'up');
  // resolve tudo por controlador para ver os estados "acesos"
  await ev(() => {
    const c = window.__hbm.controller;
    ['bowl:0','bowl:1','bowl:2','oven:on','oven','sec-ceu:0','sec-jardim:0','sec-cozinha:0','jardim-borboletas:done'].forEach((m) => c.mech.add(m));
  });
  await shot('7-cozinha-ok', 'cozinha', 12, 7, 'up');
  await shot('8-biblio-ok', 'biblioteca', 12, 7, 'up');
  await shot('9-jardim-ok', 'jardim', 8, 6, 'right');
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
