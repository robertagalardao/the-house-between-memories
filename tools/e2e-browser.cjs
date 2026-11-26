const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/-home-claude/0001b677-1d8d-54fc-be4b-d0888eb1f1a3/scratchpad/shots';
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('http://localhost:8765/index.html');
  const S = () => page.evaluate(() => {
    const c = window.__hbm.controller;
    return { map: c.player.map, x: c.player.x, y: c.player.y, state: c.session.config.state, stack: c.session.config.stack,
      input: c.session.input, blocked: c.session.blocked.length, steps: c.session.steps.length, status: c.session.status,
      notebook: c.notebook.size, consistent: c.consistent(), mem: c.memories.size };
  });
  const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); await page.waitForTimeout(80); };
  const walk = async (key, n) => {
    const a = await S();
    await page.keyboard.down(key);
    const t0 = Date.now();
    while (Date.now() - t0 < 4000) {
      const b = await S();
      if (b.map !== a.map || Math.abs(b.x - a.x) + Math.abs(b.y - a.y) >= n) break;
      await page.waitForTimeout(6);
    }
    await page.keyboard.up(key);
    await page.waitForTimeout(260);
  };
  const dialogOpen = () => page.evaluate(() => !document.querySelector('#dialog').hidden);
  const closeDialog = async () => { await page.keyboard.press('KeyE'); await page.waitForTimeout(150); };

  await page.click('#btn-start');
  await page.waitForTimeout(300);
  let s = await S();
  ok(s.map === 'quarto' && s.x === 9 && s.y === 9, `spawn no Quarto (9,9): ${s.x},${s.y}`);

  const dim = () => page.evaluate(() => window.__hbm.scene.dimVis);
  const frags = () => page.evaluate(() => window.__hbm.controller.visibleObjects('quarto').filter((o) => o.kind === 'fragment').length);
  const face = async (key) => { await hold(key, 250); }; // bate no objeto sólido: só vira o jogador
  const interact = async () => { await page.keyboard.press('KeyE'); await page.waitForTimeout(250); };
  const lines = () => page.evaluate(() => document.querySelector('#dialog').innerText);

  // 0) selo: o Quarto começa em penumbra e SEM fragmentos
  ok((await frags()) === 0, 'fragmentos do Quarto selados (invisíveis) no início');
  ok((await dim()) > 0.95, `Quarto em penumbra no início: dim=${(await dim()).toFixed(2)}`);
  await page.screenshot({ path: OUT + '/02b-dim.png' });

  // 1) sem contorno: a porta não cede antes do puzzle (o próprio PDA recusa)
  await walk('KeyW', 2);
  await walk('KeyD', 9);
  await walk('KeyW', 1);
  s = await S(); ok(s.x === 18 && s.y === 6, `diante da porta (18,6): ${s.x},${s.y}`);
  await page.keyboard.down('KeyD'); await page.waitForTimeout(800);
  const doorToast = await page.evaluate(() => document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').innerText);
  await page.screenshot({ path: OUT + '/03a-door-sealed.png' });
  await page.keyboard.up('KeyD'); await page.waitForTimeout(150);
  s = await S();
  ok(/indefinida/.test(doorToast) && s.state === 'q0' && s.input === '' && s.stack === 'Z', `porta recusada pelo PDA, nada mudou: ${JSON.stringify(doorToast)} ${s.state}`);
  ok(!(await dialogOpen()), 'nenhum aviso de confirmação: o PDA nem chegou a ser consultado para travessia');

  // 2) a pista: o desenho da escrivaninha (12..14, 8), olhando de cima
  await walk('KeyS', 1);
  await walk('KeyA', 6);
  s = await S(); ok(s.x === 12 && s.y === 7, `junto à escrivaninha (12,7): ${s.x},${s.y}`);
  await face('KeyS'); await interact();
  ok(await dialogOpen(), 'E abre a pista do desenho');
  const clueTxt = await lines();
  ok(/quatro janelas/.test(clueTxt) && /falta a minha/.test(clueTxt), `texto da pista: ${JSON.stringify(clueTxt.slice(0, 80))}`);
  await page.screenshot({ path: OUT + '/04-clue.png' });
  await closeDialog();
  s = await S();
  ok(await page.evaluate(() => window.__hbm.controller.clues.size === 1), 'pista anotada no Caderno');
  ok(s.steps === 0 && s.state === 'q0', `a pista não tocou o PDA: steps=${s.steps}`);

  // 3) as luzes à vista: abajur (6,1), pisca-pisca (5,1), cortina (8..9,0)
  await walk('KeyA', 6); await walk('KeyW', 5);
  s = await S(); ok(s.x === 6 && s.y === 2, `junto ao abajur (6,2): ${s.x},${s.y}`);
  await face('KeyW'); await interact();
  ok(/Luzes acesas: 1 de 4/.test(await lines()), 'abajur: 1 de 4');
  await closeDialog();
  await page.waitForTimeout(500);
  ok((await dim()) < 0.9 && (await dim()) > 0.6, `penumbra clareia aos poucos: dim=${(await dim()).toFixed(2)}`);
  await walk('KeyA', 1); await face('KeyW'); await interact();
  ok(/2 de 4/.test(await lines()), 'pisca-pisca: 2 de 4');
  await closeDialog();
  await walk('KeyD', 3); await walk('KeyW', 1);
  s = await S(); ok(s.x === 8 && s.y === 1, `junto à cortina (8,1): ${s.x},${s.y}`);
  await face('KeyW'); await interact();
  ok(/3 de 4/.test(await lines()), 'cortina: 3 de 4');
  await closeDialog();
  ok((await frags()) === 0, 'com 3 de 4 luzes, os fragmentos continuam selados');
  await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + '/05a-three-lights.png' });

  // 4) a lanterna dentro da tenda: só se chega pelo túnel sob a cama
  await walk('KeyS', 3); await walk('KeyA', 5);
  await page.waitForTimeout(900);
  s = await S(); ok(s.x === 2 && s.y === 9, `túnel leva à tenda (2,9): ${s.x},${s.y}`);
  ok(s.steps === 0, 'túnel não gerou símbolo');
  await page.screenshot({ path: OUT + '/05-tent.png' });
  await walk('KeyS', 1); await face('KeyD'); await interact();
  const lastTxt = await lines();
  ok(/4 de 4/.test(lastTxt) && /A casa acendeu/.test(lastTxt), `lanterna resolve o puzzle: ${JSON.stringify(lastTxt.slice(-70))}`);
  await page.screenshot({ path: OUT + '/05b-solved.png' });
  await closeDialog();
  ok((await frags()) === 3, 'ao resolver, os três fragmentos aparecem');
  s = await S(); ok(s.steps === 0 && s.state === 'q0' && s.input === '', 'resolver o puzzle não emitiu símbolo nem abriu a porta');
  await page.waitForTimeout(1500);
  ok((await dim()) < 0.02, `penumbra some: dim=${(await dim()).toFixed(2)}`);
  await page.screenshot({ path: OUT + '/05c-lit-room.png' });

  // 5) volta pelo túnel e coleta F3 (5,10) e F1 (10,5): palavra qq
  await walk('KeyW', 1); await walk('KeyD', 1);
  await page.waitForTimeout(900);
  s = await S(); ok(s.x === 3 && s.y === 3, `túnel de volta (3,3): ${s.x},${s.y}`);
  await walk('KeyD', 2); await walk('KeyS', 7);
  s = await S(); ok(s.x === 5 && s.y === 10 && s.stack === 'QZ' && s.input === 'q', `F3 (estrela) empilha Q: (${s.x},${s.y}) ${s.stack} ${s.input}`);
  await page.waitForTimeout(250);
  ok(await dialogOpen(), 'cartão de lembrança aberto na coleta');
  await page.screenshot({ path: OUT + '/03-memory.png' });
  await closeDialog();
  await walk('KeyW', 5); await walk('KeyD', 5);
  s = await S(); ok(s.x === 10 && s.y === 5 && s.stack === 'QQZ' && s.input === 'qq', `F1 (casinha) empilha Q: (${s.x},${s.y}) ${s.stack} ${s.input}`);
  await page.waitForTimeout(250); await closeDialog();

  // 6) colisão com a cama e segredo opcional (página) — ainda sem tocar o PDA
  await hold('KeyA', 1500);
  s = await S(); ok(s.x === 3 && s.y === 5, `colide com a cama em (3,5): ${s.x},${s.y}`);
  await interact();
  ok(await dialogOpen(), 'E examina a cama (segredo opcional)');
  await page.screenshot({ path: OUT + '/04-page.png' });
  await closeDialog();
  s = await S(); ok(s.notebook === 1 && s.stack === 'QQZ' && s.steps === 2, `segredo no caderno sem tocar o PDA: caderno=${s.notebook} steps=${s.steps}`);

  // 7) até a porta; primeira travessia gera p
  await walk('KeyD', 15);
  await walk('KeyS', 1);
  s = await S(); ok(s.x === 18 && s.y === 6, `diante da porta (18,6): ${s.x},${s.y}`);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  ok(await dialogOpen(), 'aviso de primeira travessia (confirmação)');
  await page.screenshot({ path: OUT + '/06-confirm.png' });
  await page.keyboard.up('KeyD');
  s = await S(); ok(s.state === 'q0' && s.input === 'qq', `confirmação ainda não emitiu p: ${s.state} ${s.input}`);
  await closeDialog();
  s = await S(); ok(s.state === 'q1' && s.input === 'qqp' && s.stack === 'QQZ', `p emitido, q0 -> q1: ${s.state} ${s.input} ${s.stack}`);
  await page.waitForTimeout(300);

  // 5) atravessa para a Cozinha e volta, sem símbolo
  await walk('KeyD', 2);
  await page.waitForTimeout(500);
  s = await S(); ok(s.map === 'cozinha', `entrou na Cozinha: ${s.map} (${s.x},${s.y})`);
  await page.screenshot({ path: OUT + '/07-cozinha.png' });
  const nFrag = await page.evaluate(() => window.__hbm.controller.visibleObjects('cozinha').filter((o) => o.kind === 'fragment').length);
  ok(nFrag === 0, `Cozinha: fragmentos selados até o bolo (visíveis=${nFrag})`);
  await walk('KeyD', 4); await page.waitForTimeout(300);
  s = await S(); ok(s.input === 'qqp' && s.stack === 'QQZ', `andar pela Cozinha não emite símbolo: ${s.input} ${s.stack}`);
  await page.screenshot({ path: OUT + '/08-cozinha-scroll.png' });
  await walk('KeyA', 3);
  await closeDialog();
  const before = await S();
  await walk('KeyA', 6);
  await page.waitForTimeout(500);
  s = await S(); ok(s.map === 'quarto' && s.x === 18 && s.y === 6, `voltou ao Quarto pela porta aberta: ${s.map} (${s.x},${s.y})`);
  ok(s.input === before.input && s.state === before.state && s.stack === before.stack && s.steps === before.steps,
     `retorno sem símbolo e sem alterar estado/pilha: ${s.input}|${s.state}|${s.stack}`);
  // de novo ida e volta
  await walk('KeyD', 2); await page.waitForTimeout(450); await walk('KeyA', 2); await page.waitForTimeout(450);
  s = await S(); ok(s.map === 'quarto' && s.input === 'qqp', `segunda ida e volta continua sem símbolo: ${s.map} ${s.input}`);

  // 6) fragmento inerte no Livre
  await walk('KeyS', 4);
  await walk('KeyA', 4);
  s = await S(); ok(s.x === 14 && s.y === 10, `junto ao fragmento F2 (14,10): ${s.x},${s.y}`);
  const b0 = s.blocked;
  await page.keyboard.down('KeyA'); await page.waitForTimeout(400);
  const toastTxt = await page.evaluate(() => document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').innerText);
  await page.screenshot({ path: OUT + '/09-blocked.png' });
  await page.keyboard.up('KeyA');
  s = await S();
  ok(s.x === 14 && s.blocked === b0 + 1, `fragmento inerte bloqueia (não entra, 1 tentativa registrada): ${s.x},${s.y} blocked=${s.blocked}`);
  ok(/adormeceu/.test(toastTxt) && /indefinida/.test(toastTxt), `aviso no mundo + razão formal: ${JSON.stringify(toastTxt)}`);
  ok(s.state === 'q1' && s.stack === 'QQZ' && s.input === 'qqp', `PDA intacto após o bloqueio: ${s.state} ${s.stack} ${s.input}`);
  ok(s.consistent, 'pilha de lembranças espelha a do PDA');

  // 7) Estrito: tentar de novo no fragmento inerte rejeita
  await page.click('.seg[data-mode="strict"]');
  await page.waitForTimeout(100);
  await page.keyboard.down('KeyA'); await page.waitForTimeout(500); await page.keyboard.up('KeyA');
  await page.waitForTimeout(300);
  s = await S();
  ok(s.status === 'rejected', `Estrito: execução rejeitada: ${s.status}`);
  const endShown = await page.evaluate(() => !document.querySelector('#end-overlay').hidden);
  ok(endShown, 'overlay de REJEITADA aparece');
  await page.screenshot({ path: OUT + '/10-rejected.png' });
  await page.click('text=Ver no roteiro');
  await page.waitForTimeout(300);
  const scriptWord = await page.inputValue('.script-input');
  ok(scriptWord === 'qqpq', `"Ver no roteiro" leva a palavra processada: ${scriptWord}`);
  await page.click('.script .btn.primary');
  await page.waitForTimeout(2200);
  const res = await page.evaluate(() => document.querySelector('.script .pda-result').innerText);
  ok(/REJEITADA/.test(res), `o mesmo motor rejeita a mesma palavra no roteiro: ${JSON.stringify(res)}`);

  // 8) roteiro: exemplos A (aceita), C (rejeita no 9º), I (símbolo fora de Σ)
  await page.click('text=Carregar e executar >> nth=0');
  await page.waitForTimeout(4200);
  let r = await page.evaluate(() => ({ res: document.querySelector('.script .pda-result').innerText, cmp: document.querySelector('.script .script-compare').innerText }));
  ok(/ACEITA/.test(r.res) && /confere/.test(r.cmp), `exemplo A aceita e confere: ${r.res.replace(/\n/g, ' ')} | ${r.cmp}`);
  await page.screenshot({ path: OUT + '/11-script-A.png' });
  await page.click('.example:nth-of-type(3) >> text=Carregar e executar');
  await page.waitForTimeout(3600);
  r = await page.evaluate(() => ({ res: document.querySelector('.script .pda-result').innerText, cmp: document.querySelector('.script .script-compare').innerText }));
  ok(/REJEITADA/.test(r.res) && /confere/.test(r.cmp), `exemplo C rejeitada no 9º símbolo e confere: ${r.res.replace(/\n/g, ' ')} | ${r.cmp}`);
  await page.click('.example:nth-of-type(9) >> text=Carregar e executar');
  await page.waitForTimeout(500);
  r = await page.evaluate(() => ({ res: document.querySelector('.script .pda-result').innerText, cmp: document.querySelector('.script .script-compare').innerText }));
  ok(/REJEITADA/.test(r.res) && /Σ/.test(r.res) && /confere/.test(r.cmp), `exemplo I (∉ Σ) rejeitado sem executar passos: ${r.res.replace(/\n/g, ' ')}`);
  // os 9 exemplos pela interface
  let allOk = true;
  for (let i = 1; i <= 9; i++) {
    await page.click(`.example:nth-of-type(${i}) >> text=Carregar >> nth=0`);
    for (let k = 0; k < 40; k++) { // passo a passo até concluir (símbolos + fim da entrada)
      const done = await page.evaluate(() => !!document.querySelector('.script .pda-result.accepted, .script .pda-result.rejected'));
      if (done) break;
      await page.click('.script .btn-row .btn >> text=Passo');
    }
    const cmp = await page.evaluate(() => document.querySelector('.script .script-compare')?.innerText ?? '');
    if (!/confere/.test(cmp)) { allOk = false; console.log('  exemplo', i, 'divergiu:', cmp); }
  }
  ok(allOk, 'os 9 exemplos prontos executam passo a passo e conferem com o esperado');

  // 9) definição formal
  await page.click('.tab[data-tab="formal"]');
  await page.waitForTimeout(200);
  await page.screenshot({ path: OUT + '/12-formal.png' });
  const rows = await page.evaluate(() => document.querySelectorAll('.formal .delta tbody tr').length);
  ok(rows === 17, `tabela δ na interface tem 17 transições: ${rows}`);

  // 10) reiniciar: o selo volta
  await page.click('.tab[data-tab="adventure"]');
  await page.click('#btn-restart');
  await page.waitForTimeout(200);
  s = await S();
  ok(s.state === 'q0' && s.stack === 'Z' && s.map === 'quarto' && s.x === 9 && s.y === 9 && s.notebook === 0, `reinício completo: ${s.state} ${s.stack} (${s.x},${s.y}) caderno=${s.notebook}`);

  console.log(`\nERROS DO NAVEGADOR: ${JSON.stringify(errors)}`);
  console.log(`RESULTADO: ${pass} ok, ${fail} falhas`);
  await browser.close();
  process.exit(fail || errors.length ? 1 : 0);
})();
