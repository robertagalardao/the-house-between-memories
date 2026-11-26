/**
 * Ponto de entrada: monta o PDA (um único motor), o mundo, a cena e a interface.
 */
import { PDA_DEFINITION } from './automaton/definition.js';
import { createPDA } from './automaton/pda.js';
import { EXAMPLES } from './data/examples.js';
import { WORLD_DATA, ROOMS } from './data/rooms.js';
import { MEMORIES, PAGES, WORLD_MESSAGES, ENDING } from './data/narrative.js';
import { World } from './game/world.js';
import { GameController } from './game/controller.js';
import { HouseScene } from './scenes/house.js';
import { PdaView } from './ui/pda-view.js';
import { ScriptPanel } from './ui/script-panel.js';
import { FormalView } from './ui/formal-view.js';
import { Dialog, Toast } from './ui/dialog.js';
import { Notebook } from './ui/notebook.js';
import { $, el } from './ui/dom.js';

// ---- motor e mundo (o motor é UM só; aventura e roteiro o compartilham) ----
const pda = createPDA(PDA_DEFINITION);
const world = new World(WORLD_DATA, PDA_DEFINITION);
const worldErrors = world.validate();
if (worldErrors.length) throw new Error(`Mundo inválido:\n - ${worldErrors.join('\n - ')}`);

const controller = new GameController({ world, pda, pages: PAGES, memories: MEMORIES, messages: WORLD_MESSAGES });

// ---- interface ----
const dialog = new Dialog($('#dialog'));
const toast = new Toast($('#toast'));
const roomNames = Object.fromEntries(ROOMS.map((r) => [r.id, r.name]));
const notebook = new Notebook($('#notebook'), controller, roomNames);

let activeTab = 'adventure';
const formal = new FormalView($('#tab-formal'), PDA_DEFINITION);
const advView = new PdaView($('#adv-view'), { session: controller.session, definition: PDA_DEFINITION });
advView.onTransition = (id) => { if (activeTab === 'adventure') formal.highlight(id); };

const script = new ScriptPanel($('#tab-script'), {
  pda, definition: PDA_DEFINITION, examples: EXAMPLES,
  onTransition: (id) => { if (activeTab === 'script') formal.highlight(id); },
});

// ---- abas ----
function selectTab(name) {
  activeTab = name;
  document.querySelectorAll('.tab').forEach((t) => {
    const on = t.dataset.tab === name;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
  });
  ['adventure', 'script', 'formal'].forEach((n) => { $(`#tab-${n}`).hidden = n !== name; });
  if (name === 'adventure') advView.render();
  if (name === 'script') script.view.render();
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));

// ---- modo Livre / Estrito ----
function applyMode(mode) {
  controller.setMode(mode);
  document.querySelectorAll('.seg').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  $('#hud-mode').textContent = mode === 'free' ? 'Modo Livre' : 'Modo Estrito';
  $('#hud-mode').classList.toggle('strict', mode === 'strict');
}
document.querySelectorAll('.seg').forEach((b) => b.addEventListener('click', () => {
  const mode = b.dataset.mode;
  if (mode === controller.mode) return;
  if (mode === 'strict') toast.show('Modo Estrito: ações sem transição rejeitam a execução.', { kind: 'blocked', ms: 3800 });
  applyMode(mode);
  b.blur();
}));

// ---- fim da execução (rejeição no Estrito ou "Encerrar entrada") ----
const endOverlay = $('#end-overlay');
function showEnd() {
  const s = controller.session;
  const accepted = s.status === 'accepted';
  const card = $('#end-card');
  card.className = `end-card ${accepted ? 'accepted' : 'rejected'}`;
  card.replaceChildren(
    el('p', { class: 'eyebrow' }, 'Execução do PDA encerrada'),
    el('h2', {}, accepted ? 'ACEITA' : 'REJEITADA'),
    el('p', {}, accepted ? 'A entrada foi consumida e o PDA terminou em estado final.' : (s.rejection?.message ?? '')),
    el('div', { class: 'end-word' }, el('span', { class: 'lbl' }, 'Sequência processada'), el('code', {}, s.input || 'ε')),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn primary', onclick: () => { hideEnd(); restart(); } }, 'Tentar de novo'),
      el('button', { class: 'btn', onclick: () => { hideEnd(); sendToScript(); } }, 'Ver no roteiro')));
  endOverlay.hidden = false;
  document.body.classList.add('overlay-open');
}
// ---- final narrativo: o último símbolo (`f`) já foi aceito; mostramos o texto e depois a execução ----
function showFinal() {
  const card = $('#final-card');
  card.replaceChildren(
    ...ENDING.text.split('\n\n').map((t) => el('p', {}, t)),
    el('p', { class: 'credit' }, ENDING.credit),
    el('button', { class: 'btn primary', onclick: () => {
      $('#final-overlay').hidden = true;
      if (!controller.ended) controller.finishExecution(); else showEnd();
    } }, 'Ver a execução do PDA'));
  $('#final-overlay').hidden = false;
  document.body.classList.add('overlay-open');
}
function hideEnd() {
  $('#final-overlay').hidden = true;
  endOverlay.hidden = true;
  document.body.classList.remove('overlay-open');
}
function sendToScript() {
  script.setWord(controller.session.input);
  selectTab('script');
}

function restart({ keepNotebook = true } = {}) {
  controller.restart({ keepNotebook });
  scene.reset();
  advView.render();
}

// ---- cena ----
const scene = new HouseScene({
  canvas: $('#game'),
  controller,
  ui: { dialog, toast, notebook },
  hooks: {
    onEnded: showEnd,
    onEnding: showFinal,
    onRoom: (map, room) => {
      $('#hud-room').replaceChildren(el('b', {}, map.name), ` · ${controller.stateId}`);
      $('#hud-room').title = `Estado do PDA: ${controller.stateId} (${room.name})`;
    },
  },
});
scene.start();

// ---- ligações do controlador com a interface ----
const ITEM_NAMES = { ovo: 'ovo', farinha: 'pote de farinha', 'pote-estrela': 'pote da estrela', 'livro-ceu': 'O guia do céu', 'livro-jardim': 'O guia do jardim', 'livro-receitas': 'Receitas para crianças' };
function refreshHud() {
  const h = $('#hud-hand');
  h.hidden = !controller.hand;
  if (controller.hand) h.replaceChildren('Nas mãos: ', el('b', {}, ITEM_NAMES[controller.hand] ?? controller.hand));
  const t = $('#hud-top');
  const top = controller.memories.top;
  t.hidden = !(top && controller.stateId === 'q4');
  if (!t.hidden) t.replaceChildren('Topo da pilha: ', el('b', {}, MEMORIES[top.id]?.title ?? top.type));
}
controller.onChange((e) => {
  advView.render();
  refreshHud();
  if (e.type === 'page') toast.show(WORLD_MESSAGES.newPage, { kind: 'ok', ms: 2600 });
  if (e.type === 'clue') toast.show(WORLD_MESSAGES.newClue, { kind: 'ok', ms: 2600 });
  if (e.type === 'finished') showEnd();
});

// ---- salvamento automático (localStorage; tudo em try/catch: pode estar bloqueado) ----
const SAVE_KEY = 'hbm-save-v1';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } },
  set(v) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* sem salvamento */ } },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } },
};
let saveTimer = null;
const playing = () => $('#title-screen').hidden && !controller.ended;
controller.onChange((e) => {
  if (e.type === 'reset' || controller.ended) { clearTimeout(saveTimer); store.clear(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (playing()) store.set(controller.snapshot()); }, 150);
});
window.addEventListener('pagehide', () => { if (playing()) store.set(controller.snapshot()); });

// ---- botões ----
$('#btn-notebook').addEventListener('click', (e) => { notebook.toggle(); e.currentTarget.blur(); });
$('#btn-restart').addEventListener('click', (e) => {
  e.currentTarget.blur();
  hideEnd();
  restart({ keepNotebook: false });
});
$('#btn-finish').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (!controller.ended) controller.finishExecution();
  else showEnd();
});
$('#btn-to-script').addEventListener('click', (e) => { e.currentTarget.blur(); sendToScript(); });

// ---- tela de título ----
const saved = store.get();
if (saved) {
  const btn = el('button', { class: 'btn big', type: 'button', id: 'btn-continue' }, 'Continuar de onde parei');
  btn.addEventListener('click', () => {
    if (controller.restore(saved)) {
      applyMode(controller.mode); scene.reset(); advView.render(); refreshHud();
      $('#title-screen').hidden = true; scene.paused = false;
    } else { store.clear(); btn.remove(); toast.show('O salvamento não pôde ser carregado.', { kind: 'blocked' }); }
  });
  $('#btn-start').after(btn);
}
$('#btn-start').addEventListener('click', () => {
  store.clear();
  const mode = document.querySelector('input[name="mode"]:checked').value;
  applyMode(mode);
  $('#title-screen').hidden = true;
  scene.paused = false;
});

// ---- ajuste do canvas: ocupa a largura disponível mantendo 320:192 ----
function fitCanvas() {
  const vp = $('#viewport');
  const w = Math.min(vp.parentElement.clientWidth, 1100);
  vp.style.width = `${w}px`;
  vp.style.height = `${Math.round((w * 192) / 320)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// disponível para depuração e testes de navegador
window.__hbm = { controller, scene, script, selectTab };
