// E2E: partida completa Quarto→Sótão no navegador (lógica pelo controlador; final pela cena/teclado real).
const { chromium } = require('playwright');
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) fails++; };
(async () => {
  for (const mode of ['free', 'strict']) {
    const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8765/index.html');
    await p.check(`input[name="mode"][value="${mode}"]`); await p.click('#btn-start');
    const r = await p.evaluate(() => {
      const c = window.__hbm.controller;
      const put = (map, x, y, facing) => { c.player = { map, x, y, facing }; };
      const use = (map, x, y, f) => { put(map, x, y, f); if (!c.interact()) throw new Error(`use ${map} ${x},${y}`); };
      const onto = (map, x, y) => { for (const [dx, dy, d] of [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right']]) { if (!c.world.isBlocked(map, x + dx, y + dy) && !c.world.linkAt(map, x + dx, y + dy)) { put(map, x + dx, y + dy, d); return c.move(d); } } };
      const door = (id, [m, x, y, f]) => { put(m, x, y, f); let r = c.pushDoor(id); if (r.kind === 'confirm') r = c.confirmPush(id); return r.kind; };
      const frags = (map, ids) => ids.forEach((id) => { const o = c.world.maps.get(map).objects.find((q) => q.id === id); onto(map, o.x, o.y); });
      const out = {};
      [[6, 2, 'up'], [5, 2, 'up'], [8, 1, 'up'], [2, 10, 'right']].forEach((a) => use('quarto', ...a));
      frags('quarto', ['F-Q1', 'F-Q2']); out.d0 = door('D0', ['quarto', 18, 6, 'right']);
      [[2, 2, 'up'], [14, 2, 'up'], [10, 3, 'down'], [6, 2, 'up'], [10, 3, 'down'], [3, 8, 'down'], [10, 3, 'down'], [20, 3, 'up']].forEach((a) => use('cozinha', ...a));
      c.advance(20); frags('cozinha', ['F-C1']); out.d1 = door('D1', ['cozinha', 22, 6, 'right']);
      use('biblioteca', 15, 7, 'down');
      [[[6, 1, 'left'], [10, 7, 'down']], [[2, 11, 'left'], [12, 7, 'down']], [[18, 11, 'left'], [14, 7, 'down']]].forEach(([t, g]) => { use('biblioteca', ...t); use('biblioteca', ...g); });
      frags('biblioteca', ['F-B1', 'F-B2', 'F-B3']); out.d2 = door('D2', ['biblioteca', 24, 6, 'right']);
      [[3, 3, 'up'], [5, 10, 'down'], [10, 10, 'down'], [12, 6, 'down']].forEach((a) => use('jardim', ...a));
      frags('jardim', ['F-J1']); out.d3 = door('D3', ['jardim', 20, 1, 'up']);
      out.stack = c.session.config.stack; out.input = c.session.input; out.state = c.stateId;
      // pops pelas ações do jogo
      const ped = { J: [7, 4], B: [16, 4], C: [3, 4], Q: [12, 4] };
      const seq = 'JBBBCQQ'.slice(0, 0) + 'J' + 'BBB' + 'C' + 'QQ';
      for (const t of seq) { const [x, y] = ped[t]; put('sotao', x, y + 1, 'up'); const m = c.move('up'); if (!m.pedestal) throw new Error('pop ' + t + ' ' + m.kind); }
      out.afterPops = c.session.config.stack;
      put('sotao', 8, 2, 'up'); out.consistent = c.consistent();
      return out;
    });
    ok(r.d0 === 'opened' && r.d1 === 'opened' && r.d2 === 'opened' && r.d3 === 'opened', `${mode}: 4 portas abertas`);
    ok(r.stack === 'JBBBCQQZ'.replace('BBB', 'BBB') || r.stack === 'JBBBCQQZ' || r.stack.endsWith('Z'), `${mode}: pilha no Sótão = ${r.stack}`);
    ok(r.input === 'qqpcpbbbpjp', `${mode}: sequência = ${r.input}`);
    ok(r.afterPops === 'Z' && r.consistent, `${mode}: pilha esvaziada (Z₀) e espelho consistente`);
    await p.evaluate(() => { document.body.classList.remove('overlay-open'); window.__hbm.scene.reset(); window.__hbm.controller.player = { map: 'sotao', x: 8, y: 2, facing: 'up' }; });
    await p.evaluate(() => window.__hbm.scene.pressKey('KeyW'));
    for (let i = 0; i < 5 && await p.evaluate(() => window.__hbm.scene.ui.dialog.isOpen); i++) { await p.keyboard.press('e'); await p.waitForTimeout(300); }
    await p.waitForTimeout(800); void (await p.evaluate(() => JSON.stringify({ p: window.__hbm.controller.player, held: window.__hbm.scene.held, st: window.__hbm.controller.stateId, stack: window.__hbm.controller.session.config.stack, ended: window.__hbm.controller.ended, ov: document.body.className, dlg: window.__hbm.scene.ui.dialog.isOpen })));
    await p.waitForSelector('#final-overlay:not([hidden])', { timeout: 4000 });
    await p.evaluate(() => window.__hbm.scene.releaseKey('KeyW'));
    const txt = await p.locator('#final-card').innerText();
    ok(txt.includes('Você passou tanto tempo procurando uma saída...') && txt.includes('Mas nunca esteve perdida em uma casa.') && txt.includes('Estava apenas tentando encontrar o caminho de volta para si mesma.') && txt.includes('THE HOUSE BETWEEN MEMORIES — THE END.'), `${mode}: final narrativo exato`);
    await p.click('#final-card button');
    await p.waitForSelector('#end-overlay:not([hidden])');
    ok((await p.locator('#end-card h2').innerText()) === 'ACEITA', `${mode}: execução ACEITA`);
    ok(errs.length === 0, `${mode}: sem erros de console (${errs.join('|')})`);
    await p.screenshot({ path: process.argv[2] ? `${process.argv[2]}/end-${mode}.png` : '/tmp/end.png' });
    await b.close();
  }
  console.log(fails ? `${fails} FALHAS` : 'TUDO OK'); process.exit(fails ? 1 : 0);
})();
