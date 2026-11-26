/**
 * Cômodos, mapas e ligações da casa.
 *
 * Mapas são strings (# parede, . chão); tudo o que não é parede/chão é objeto.
 * Coordenadas em tiles. Só os tipos em EMITTING_KINDS (world.js) emitem símbolo.
 *
 * Cada cômodo (exceto o Sótão, cujo "puzzle" é o próprio PDA) tem um puzzle obrigatório
 * (PUZZLES): enquanto não é resolvido, os fragmentos do cômodo ficam selados.
 */
import { PAGES, CLUES } from './narrative.js';

export const TILE = 16;

export const ROOMS = [
  { id: 'quarto', name: 'Quarto', index: 0, theme: 'quarto' },
  { id: 'cozinha', name: 'Cozinha', index: 1, theme: 'cozinha' },
  { id: 'biblioteca', name: 'Biblioteca', index: 2, theme: 'biblioteca' },
  { id: 'jardim', name: 'Jardim', index: 3, theme: 'jardim' },
  { id: 'sotao', name: 'Sótão', index: 4, theme: 'sotao' },
];

const row = (n, c) => c.repeat(n);
const box = (w, h) =>
  Array.from({ length: h }, (_, y) => (y === 0 || y === h - 1 ? row(w, '#') : '#' + row(w - 2, '.') + '#'));

const QUARTO = {
  id: 'quarto',
  room: 'quarto',
  name: 'Quarto',
  w: 20,
  h: 12,
  tiles: box(20, 12),
  spawn: { x: 9, y: 9, facing: 'up' },
  objects: [
    // --- decoração de chão (não bloqueia) ---
    { id: 'rug', kind: 'decor', type: 'rug', x: 8, y: 4, w: 5, h: 4, solid: false, layer: 'floor' },

    // --- móveis (exploratórios: não emitem símbolo) ---
    {
      id: 'shelf', kind: 'examine', type: 'shelf', x: 2, y: 1, w: 3, h: 1, solid: true,
      lines: ['Blocos de montar, uma bola murcha e um trenzinho sem uma das rodas.', 'Tudo arrumado com o cuidado de quem brinca sério.'],
    },
    // --- puzzle "As janelas acesas": quatro luzes (mecanismos; não emitem símbolo) ---
    {
      id: 'lamp', kind: 'mechanism', type: 'lamp', puzzle: 'quarto-luzes', x: 6, y: 1, solid: true,
      onLines: ['Você acende o abajur.', 'A luz é fraquinha, mas o canto inteiro fica com cara de casa.'],
      againLines: ['O abajur continua aceso.'],
    },
    {
      id: 'strings', kind: 'mechanism', type: 'strings', puzzle: 'quarto-luzes', x: 5, y: 1, solid: true,
      onLines: ['Você liga o pisca-pisca da prateleira.', 'As luzinhas piscam fora de ordem, como se cada uma tivesse a sua opinião.'],
      againLines: ['O pisca-pisca continua piscando, cada luz no seu ritmo.'],
    },
    {
      id: 'window', kind: 'mechanism', type: 'window', puzzle: 'quarto-luzes', x: 8, y: 0, w: 2, h: 1, solid: true,
      onLines: ['Você abre a cortina.', 'A lua entra de uma vez, sem pedir licença.', 'Lá fora, um quintal com uma árvore enorme. Parece mais longe do que deveria.'],
      againLines: ['A cortina continua aberta. A lua não foi embora.'],
    },
    {
      id: 'wardrobe', kind: 'examine', type: 'wardrobe', x: 15, y: 1, w: 3, h: 1, solid: true,
      lines: ['Cheira a lavanda.', 'As roupas de dentro parecem pequenas demais — e, mesmo assim, familiares.'],
    },
    { id: 'bed', kind: 'examine', type: 'bed', x: 1, y: 2, w: 2, h: 4, solid: true, secret: 'Q1' },
    { id: 'mural', kind: 'examine', type: 'mural', x: 12, y: 0, w: 3, h: 1, solid: true, secret: 'Q3' },
    { id: 'marks', kind: 'examine', type: 'marks', x: 19, y: 5, w: 1, h: 1, solid: true, secret: 'Q2' },
    // a escrivaninha guarda a pista do puzzle do Quarto (CLUES['Q-P1'])
    { id: 'desk', kind: 'examine', type: 'desk', clue: 'Q-P1', x: 12, y: 8, w: 3, h: 1, solid: true },
    {
      id: 'chair', kind: 'examine', type: 'chair', x: 13, y: 9, solid: true,
      lines: ['Uma cadeira com a almofada amassada no formato de quem ficava ali horas.'],
    },

    // --- a tenda: só se entra pelo túnel sob a cama ---
    {
      id: 'tent', kind: 'tent', type: 'tent', x: 1, y: 8, w: 4, h: 3,
      interior: [{ x: 2, y: 9 }, { x: 3, y: 9 }, { x: 2, y: 10 }, { x: 3, y: 10 }],
    },
    {
      id: 'lantern', kind: 'mechanism', type: 'lantern', puzzle: 'quarto-luzes', x: 3, y: 10, solid: true,
      onLines: ['Você aperta o botão da lanterninha. Ela só estava esperando.', 'Dentro da tenda, a luz desenha um céu de bolso no teto.'],
      againLines: ['A lanterninha continua acesa, fazendo o céu de bolso.'],
    },
    // túneis: pisar na boca leva à outra ponta (exploração; não emite símbolo)
    { id: 'tun-bed', kind: 'tunnel', type: 'tunnel', x: 3, y: 4, to: { x: 2, y: 9 } },
    { id: 'tun-tent', kind: 'tunnel', type: 'tunnel', x: 3, y: 9, to: { x: 3, y: 3 } },

    // --- fragmentos de memória: emitem `q` (t1/t2) ---
    { id: 'F-Q1', kind: 'fragment', type: 'casinha', room: 'quarto', symbol: 'q', x: 10, y: 5 },
    { id: 'F-Q2', kind: 'fragment', type: 'boneco', room: 'quarto', symbol: 'q', x: 13, y: 10 },
    // F-Q3 fica junto à entrada da tenda, FORA dela: o interior (4 tiles: chegada, boca do túnel,
    // lanterna e um tile livre) não comporta um fragmento sem forçar a coleta ao sair
    { id: 'F-Q3', kind: 'fragment', type: 'estrela', room: 'quarto', symbol: 'q', x: 5, y: 10 },
  ],
};

const COZINHA = {
  id: 'cozinha',
  room: 'cozinha',
  name: 'Cozinha',
  w: 24,
  h: 12,
  tiles: box(24, 12),
  spawn: { x: 1, y: 6, facing: 'right' },
  objects: [
    // pegadas de farinha: as pequenas levam à despensa; as grandes não levam a lugar nenhum
    { id: 'steps-small', kind: 'decor', type: 'footprints', layer: 'floor', x: 2, y: 2, w: 2, h: 5, solid: false,
      pts: [[2, 6], [3, 5], [2, 4], [3, 3], [2, 2]] },
    { id: 'steps-big', kind: 'decor', type: 'footprints', layer: 'floor', big: true, x: 5, y: 7, w: 8, h: 4, solid: false,
      pts: [[5, 8], [7, 9], [9, 9], [11, 10]] },

    // --- parede norte: despensa (pista), pote de farinha, bancada, geladeira, forno ---
    { id: 'pantry', kind: 'examine', type: 'pantry', clue: 'C-P1', x: 2, y: 1, w: 2, h: 1, solid: true },
    {
      id: 'it-farinha', kind: 'pickup', type: 'jar-farinha', item: 'farinha', puzzle: 'cozinha-bolo', x: 6, y: 1, solid: true,
      takeLines: ['Você pega o pote de farinha.', 'Nas mãos: pote de farinha.'],
      againLines: ['Você já está com o pote de farinha.'],
    },
    { id: 'counter', kind: 'decor', type: 'counter', x: 8, y: 1, w: 5, h: 1, solid: true },
    {
      id: 'it-ovo', kind: 'pickup', type: 'fridge', item: 'ovo', puzzle: 'cozinha-bolo', x: 14, y: 1, w: 2, h: 1, solid: true,
      takeLines: ['Você abre a geladeira e pega um ovo.', 'Nas mãos: ovo.'],
      againLines: ['Você já está com um ovo. Sem fazer omelete.'],
    },
    { id: 'counter2', kind: 'decor', type: 'counter', x: 17, y: 1, w: 2, h: 1, solid: true },
    {
      id: 'oven', kind: 'oven', type: 'oven', puzzle: 'cozinha-bolo', x: 20, y: 1, w: 2, h: 2, solid: true,
      needs: ['bowl:2'], seconds: 12,
      notReadyLines: ['O forno está frio e vazio.', 'Ainda não há massa para assar.'],
      onLines: ['Você põe a forma no forno e liga.', 'O cartão disse: “nada em especial: espere”. Então você espera.', 'Sem abrir a porta.'],
      earlyLines: ['Você abre o forno antes da hora.', 'O bolo, ofendido, volta a ser massa. A espera recomeça.', 'Dica: “nada em especial” inclui não espiar.'],
      doneLines: ['O forno está morno. O bolo de papel descansa em cima da bancada.'],
    },

    // --- ilha com a tigela: recebe os ingredientes na ordem da receita ---
    {
      id: 'bowl', kind: 'receptor', type: 'island', puzzle: 'cozinha-bolo', x: 10, y: 4, w: 3, h: 2, solid: true,
      accepts: ['ovo', 'farinha', 'pote-estrela'],
      emptyLines: ['Uma tigela grande, vazia, esperando.', 'Falta saber o que vai nela — e em que ordem.'],
      wrongLines: ['A tigela não aceita isso ainda.', 'A receita tem uma ordem. Ela percebe.'],
      okLines: [
        ['Você quebra o ovo na tigela. Quase sem casca.'],
        ['Você despeja a farinha. Uma nuvem branca sobe e some.'],
        ['Você polvilha o que tem no pote da estrela. Cheira a domingo.', 'A massa está pronta. Falta o forno.'],
      ],
      doneLines: ['A massa já está pronta. Falta só o forno.'],
    },

    // --- mesa da janela: terceiro ingrediente ---
    {
      id: 'it-estrela', kind: 'pickup', type: 'jar-estrela', item: 'pote-estrela', puzzle: 'cozinha-bolo', x: 3, y: 9, w: 2, h: 1, solid: true,
      takeLines: ['Na mesa da janela, um pote de vidro com uma estrela de papel na tampa.', 'Nas mãos: pote da estrela.'],
      againLines: ['Você já está com o pote da estrela.'],
    },

    // --- fragmentos (selados até o bolo ficar pronto): emitem `c` (t4/t5) em q1 ---
    { id: 'F-C1', kind: 'fragment', type: 'colher', room: 'cozinha', symbol: 'c', x: 11, y: 8 },
    { id: 'F-C2', kind: 'fragment', type: 'pote', room: 'cozinha', symbol: 'c', x: 6, y: 5 },
    { id: 'F-C3', kind: 'fragment', type: 'xicara', room: 'cozinha', symbol: 'c', x: 17, y: 8 },
  ],
};

// ---------- Biblioteca: corredores de estantes (o labirinto), um salão central com a mesa ----------
const BIBLIO_TILES = [
  '##########################',
  '#...#.............#.....##',
  '#.#.#####.#######.#.###.##',
  '#.#.......#.........#...##',
  '###.#####.......#####.####',
  '###.#####.......#####.####',
  '#........................#',
  '#####.####......#.#####.##',
  '#####.####......#.#####.##',
  '#.......#...............##',
  '#######.#######.#######.##',
  '#...............#.......##',
  '##########################',
];

const BIBLIOTECA = {
  id: 'biblioteca',
  room: 'biblioteca',
  name: 'Biblioteca',
  w: 26,
  h: 13,
  tiles: BIBLIO_TILES,
  spawn: { x: 1, y: 6, facing: 'right' },
  objects: [
    { id: 'reading-rug', kind: 'decor', type: 'rug-blue', layer: 'floor', x: 10, y: 4, w: 6, h: 5, solid: false },
    // catálogo com a ficha de empréstimo (pista) — no salão, junto às seções
    { id: 'catalog', kind: 'examine', type: 'catalog', clue: 'B-P1', x: 15, y: 8, solid: true },
    // as três seções (receptores): placas Céu, Jardim e Cozinha
    sectionOf('sec-ceu', 10, 'Céu', 'livro-ceu', 'O guia do céu'),
    sectionOf('sec-jardim', 12, 'Jardim', 'livro-jardim', 'O guia do jardim'),
    sectionOf('sec-cozinha', 14, 'Cozinha', 'livro-receitas', 'Receitas para crianças'),
    // os três livros, nos cantos sem saída do labirinto
    bookOf('bk-ceu', 5, 1, 'livro-ceu', 'sec-ceu:0', 'O guia do céu', '#4d6fb5'),
    bookOf('bk-jardim', 1, 11, 'livro-jardim', 'sec-jardim:0', 'O guia do jardim', '#5f9e6e'),
    bookOf('bk-receitas', 17, 11, 'livro-receitas', 'sec-cozinha:0', 'Receitas para crianças', '#d9824f'),
    // a mesa central: pousam as lembranças (fragmentos selados até a terceira devolução)
    { id: 'big-table', kind: 'decor', type: 'big-table', x: 12, y: 5, w: 2, h: 1, solid: true },
    // cantos sem saída: pequenas curiosidades (sem símbolo)
    { id: 'stool', kind: 'examine', type: 'stool', x: 1, y: 3, solid: true, lines: ['Um banquinho para alcançar a prateleira de cima.', 'Tem marcas de dois pés pequenos na madeira.'] },
    { id: 'lamp-lib', kind: 'examine', type: 'lamp-lib', x: 9, y: 9, solid: true, lines: ['Uma luminária de leitura, apagada.', 'Alguém leu aqui até a luz acabar. Depois leu no escuro.'] },
    { id: 'pile', kind: 'examine', type: 'pile', x: 1, y: 9, solid: true, lines: ['Uma pilha de livros que ninguém terminou de devolver.', 'Todos têm o mesmo nome na ficha — apagado.'] },

    { id: 'F-B1', kind: 'fragment', type: 'livro', room: 'biblioteca', symbol: 'b', x: 10, y: 5 },
    { id: 'F-B2', kind: 'fragment', type: 'marcador', room: 'biblioteca', symbol: 'b', x: 15, y: 5 },
    { id: 'F-B3', kind: 'fragment', type: 'ficha', room: 'biblioteca', symbol: 'b', x: 12, y: 4 },
  ],
};

function sectionOf(id, x, name, book, title) {
  return {
    id, kind: 'receptor', type: 'section', label: name, puzzle: 'biblioteca-livros', x, y: 8, solid: true,
    accepts: [book],
    emptyLines: [`Placa: “${name}”.`, 'Há um vão vazio na estante, do tamanho de um livro.'],
    wrongLines: [`Placa: “${name}”.`, 'Esse livro não é desta seção. O vão não aceita.'],
    okLines: [[`Você devolve “${title}” à seção ${name}.`, 'Ele encaixa no vão como se nunca tivesse saído.']],
    doneLines: [`Seção ${name}: o livro já voltou ao lugar.`],
  };
}

function bookOf(id, x, y, item, hideWhen, title, color) {
  return {
    id, kind: 'pickup', type: 'book', color, item, hideWhen, puzzle: 'biblioteca-livros', x, y, solid: true,
    takeLines: [`Você pega “${title}”.`, 'Nas mãos: um livro. Ele sabe a que seção pertence.'],
    againLines: [`Você já está com “${title}”.`],
  };
}

// ---------- Jardim: ao ar livre; canteiros, válvulas e um lago seco ----------
const JARDIM_TILES = [
  '########################',
  '#......................#',
  '#........#####.........#',
  '#........#...#.........#',
  '#........##.##.........#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '########################',
];

const JARDIM = {
  id: 'jardim',
  room: 'jardim',
  name: 'Jardim',
  w: 24,
  h: 13,
  tiles: JARDIM_TILES,
  spawn: { x: 1, y: 6, facing: 'right' },
  objects: [
    { id: 'dry-lake', kind: 'decor', type: 'lake', layer: 'floor', x: 14, y: 7, w: 7, h: 4, solid: false, follows: 'v-amarelo' },
    // três canteiros (acompanham as válvulas: murchos até a água chegar)
    { id: 'bed-azul', kind: 'decor', type: 'flowerbed', color: 'azul', follows: 'v-azul', x: 3, y: 8, w: 3, h: 2, solid: true },
    { id: 'bed-vermelho', kind: 'decor', type: 'flowerbed', color: 'vermelho', follows: 'v-vermelho', x: 8, y: 8, w: 3, h: 2, solid: true },
    { id: 'bed-amarelo', kind: 'decor', type: 'flowerbed', color: 'amarelo', follows: 'v-amarelo', x: 8, y: 5, w: 3, h: 2, solid: true },
    // válvulas, com canos da cor do canteiro
    valveOf('v-azul', 5, 11, 'azul', 'Você abre a válvula azul.', 'Um cano azul estremece e a terra do canteiro azul escurece.'),
    valveOf('v-vermelho', 10, 11, 'vermelho', 'Você abre a válvula vermelha.', 'O cano vermelho engasga, tosse e começa a correr.'),
    valveOf('v-amarelo', 12, 7, 'amarelo', 'Você abre a válvula amarela.', 'O cano amarelo canta um pouquinho. Há água a caminho.'),
    // balanço com o bilhete (pista do puzzle)
    { id: 'swing', kind: 'examine', type: 'swing', clue: 'J-P1', x: 3, y: 2, w: 2, h: 1, solid: true },
    // árvore da escada de corda (porta D3 na parede norte, em x=20)
    { id: 'tree', kind: 'decor', type: 'tree', x: 17, y: 1, w: 3, h: 2, solid: true },
    { id: 'bench', kind: 'examine', type: 'bench', x: 17, y: 5, w: 2, h: 1, solid: true, lines: ['Um banco de madeira com limo nos pés.', 'Dá para sentar. Dá para esperar. O jardim sabe esperar.'] },

    // fragmentos (selados até o jardim florescer): emitem `j` (t10/t11) em q3
    { id: 'F-J1', kind: 'fragment', type: 'folha', room: 'jardim', symbol: 'j', x: 4, y: 4 },
    { id: 'F-J2', kind: 'fragment', type: 'pedra', room: 'jardim', symbol: 'j', x: 17, y: 9 },
    { id: 'F-J3', kind: 'fragment', type: 'flor', room: 'jardim', symbol: 'j', x: 11, y: 3 },
  ],
};

function valveOf(id, x, y, color, a, b) {
  return {
    id, kind: 'valve', type: 'valve', color, puzzle: 'jardim-borboletas', x, y, solid: true,
    onLines: [a, b],
    againLines: ['A válvula está aberta. A água corre feliz.'],
  };
}

// ---------- Sótão: quatro pedestais embaralhados, casa de bonecas e a parede de fotografias ----------
const SOTAO = {
  id: 'sotao',
  room: 'sotao',
  name: 'Sótão',
  w: 20,
  h: 12,
  tiles: box(20, 12),
  spawn: { x: 10, y: 10, facing: 'up' },
  objects: [
    { id: 'rug-sotao', kind: 'decor', type: 'rug', layer: 'floor', x: 6, y: 6, w: 8, h: 4, solid: false },
    { id: 'dollhouse', kind: 'decor', type: 'dollhouse', x: 8, y: 6, w: 4, h: 3, solid: true },
    { id: 'trunk', kind: 'examine', type: 'trunk', x: 1, y: 8, w: 2, h: 1, solid: true, lines: ['Um baú entreaberto, cheio de coisas que já voltaram ao lugar.', 'Tem espaço sobrando — de propósito.'] },
    { id: 'sheet', kind: 'examine', type: 'sheet', x: 16, y: 7, w: 2, h: 2, solid: true, lines: ['Um móvel coberto por um lençol.', 'Debaixo dele, algo do tamanho de um cavalinho de balanço. Está tudo bem: dorme.'] },
    // quatro pedestais EMBARALHADOS: só as molduras dizem quem é quem (sem letras)
    { id: 'ped-C', kind: 'pedestal', type: 'pedestal', frame: 'colher', symbol: 'C', x: 3, y: 4 },
    { id: 'ped-J', kind: 'pedestal', type: 'pedestal', frame: 'folha', symbol: 'J', x: 7, y: 4 },
    { id: 'ped-Q', kind: 'pedestal', type: 'pedestal', frame: 'casinha', symbol: 'Q', x: 12, y: 4 },
    { id: 'ped-B', kind: 'pedestal', type: 'pedestal', frame: 'livro', symbol: 'B', x: 16, y: 4 },
    // a parede de fotografias: só se acende com a pilha vazia (símbolo f, t17)
    { id: 'photo-wall', kind: 'photos', type: 'photowall', symbol: 'f', x: 8, y: 1, w: 4, h: 1, solid: false },
  ],
};

export const MAPS = [QUARTO, COZINHA, BIBLIOTECA, JARDIM, SOTAO];

/**
 * Ligações. `door`: fronteira do PDA (`frontier` = índice do estado que a mantém fechada).
 * Fechada, só se empurra pelo lado do cômodo `frontier`; aberta, vale nos dois sentidos.
 */
export const LINKS = [
  {
    id: 'D0', kind: 'door', frontier: 0, symbol: 'p', lockHint: 'casinha',
    a: { map: 'quarto', x: 19, y: 6, exit: { x: 18, y: 6 } },
    b: { map: 'cozinha', x: 0, y: 6, exit: { x: 1, y: 6 } },
  },
  {
    id: 'D1', kind: 'door', frontier: 1, symbol: 'p', lockHint: 'colher',
    a: { map: 'cozinha', x: 23, y: 6, exit: { x: 22, y: 6 } },
    b: { map: 'biblioteca', x: 0, y: 6, exit: { x: 1, y: 6 } },
  },
  {
    id: 'D2', kind: 'door', frontier: 2, symbol: 'p', lockHint: 'livro',
    a: { map: 'biblioteca', x: 25, y: 6, exit: { x: 24, y: 6 } },
    b: { map: 'jardim', x: 0, y: 6, exit: { x: 1, y: 6 } },
  },
  {
    id: 'D3', kind: 'door', frontier: 3, symbol: 'p', lockHint: 'corda',
    a: { map: 'jardim', x: 20, y: 0, exit: { x: 20, y: 1 } },
    b: { map: 'sotao', x: 10, y: 11, exit: { x: 10, y: 10 } },
  },
];

/**
 * Puzzles obrigatórios (R3′/R5′/R9/R10). Enquanto o puzzle do cômodo não é resolvido,
 * TODOS os fragmentos do cômodo ficam selados; resolver não emite símbolo nem abre a porta.
 * O Sótão não tem puzzle de mundo: o "puzzle" é o próprio PDA (a pilha decide o pedestal).
 */
export const PUZZLES = [
  {
    id: 'quarto-luzes',
    room: 'quarto',
    type: 'lights',
    title: 'As janelas acesas',
    lights: ['lamp', 'strings', 'window', 'lantern'],
    clues: ['Q-P1'],
    dim: true, // o cômodo começa em penumbra e clareia a cada luz
    progressLabel: 'Luzes acesas',
    solvedLines: [
      'A casa acendeu.',
      'O que o escuro escondia aparece pelo quarto: pequenas coisas guardadas com cuidado.',
    ],
  },
  {
    id: 'cozinha-bolo',
    room: 'cozinha',
    type: 'steps',
    title: 'Bolo de nada em especial',
    parts: ['bowl:0', 'bowl:1', 'bowl:2', 'oven'],
    clues: ['C-P1'],
    progressLabel: 'Receita',
    solvedLines: [
      'Plim! O forno apitou.',
      'Sai um bolo de papel, torto, sem cobertura nenhuma. Ao lado, um bilhete: “Não precisava ser aniversário.”',
      'Pela cozinha, pequenas coisas guardadas aparecem.',
    ],
  },
  {
    id: 'biblioteca-livros',
    room: 'biblioteca',
    type: 'steps',
    title: 'Devolver o que foi levado',
    parts: ['sec-ceu:0', 'sec-jardim:0', 'sec-cozinha:0'],
    clues: ['B-P1'],
    progressLabel: 'Livros devolvidos',
    solvedLines: [
      'O último livro encaixa. A biblioteca respira fundo.',
      'Sobre a mesa central, pequenas coisas guardadas aparecem.',
    ],
  },
  {
    id: 'jardim-borboletas',
    room: 'jardim',
    type: 'sequence',
    title: 'Seguir as borboletas',
    sequence: ['v-azul', 'v-vermelho', 'v-amarelo'],
    clues: ['J-P1'],
    progressLabel: 'Canteiros regados',
    wrongLines: [
      'A água sobe um pouco... e recua. As flores murcham de novo.',
      'Sem castigo: é só recomeçar. As borboletas pousaram em outra ordem.',
    ],
    solvedLines: [
      'Os três canteiros florescem de uma vez. O lago seco se enche, e pedras lisas surgem na água.',
      'Pelo jardim, pequenas coisas guardadas aparecem.',
    ],
  },
];

export const WORLD_DATA = { rooms: ROOMS, maps: MAPS, links: LINKS, pages: PAGES, puzzles: PUZZLES, clues: CLUES };
