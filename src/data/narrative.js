/**
 * Textos do jogo (português). Separados dos mapas para facilitar revisão da narrativa.
 *
 * Regras de voz (docs/design-comodos.md, R6): frases curtas, concretas, um pouco
 * engraçadas; a criança nunca aparece nem é nomeada; nada de melodrama.
 */

/** Lembranças carregadas pelos fragmentos (exibidas na coleta e, depois, na devolução). */
export const MEMORIES = {
  'F-Q1': {
    title: 'A casinha de janelas acesas',
    lines: [
      'Um desenho a lápis: uma casa com todas as janelas acesas.',
      'Não tem porta. Embaixo, em letra torta: “essa é a casa onde eu moro dentro”.',
    ],
  },
  'F-Q2': {
    title: 'O boneco remendado',
    lines: [
      'Um boneco de pano com um olho de botão diferente do outro.',
      'Foi remendado muitas vezes, cada vez com uma linha de cor diferente.',
    ],
  },
  'F-Q3': {
    title: 'A estrela de papel',
    lines: [
      'Uma estrela de papel dobrada com muito cuidado.',
      'Por dentro, escrito bem pequeno: “para quando faltar luz”.',
    ],
  },
  // --- Cozinha (símbolo c) ---
  'F-C1': {
    title: 'A colher de pau',
    lines: [
      'Uma colher de pau com marcas de dente no cabo.',
      'Mexeu muita massa que nunca virou nada em especial — e foi a melhor parte.',
    ],
  },
  'F-C2': {
    title: 'O pote da estrela na tampa',
    lines: [
      'Um pote de vidro com uma estrela de papel colada na tampa.',
      'Dentro, açúcar. Ou talvez só a lembrança de açúcar: cheira a domingo.',
    ],
  },
  'F-C3': {
    title: 'A xícara lascada',
    lines: [
      'Uma xícara com a asa colada duas vezes.',
      'Ninguém nunca quis trocar: era a única que cabia direito na mão.',
    ],
  },
  // --- Biblioteca (símbolo b) ---
  'F-B1': {
    title: 'O livro de capa mole',
    lines: [
      'Um livro de histórias com a lombada gasta de tanto ser aberto na mesma página.',
      'Nas margens, alguém desenhou um final diferente.',
    ],
  },
  'F-B2': {
    title: 'O marcador de página',
    lines: [
      'Uma tira de papel dobrada, com uma fita desbotada.',
      'Marca uma página no meio de uma frase. Parece que alguém só foi buscar água.',
    ],
  },
  'F-B3': {
    title: 'A ficha de empréstimo',
    lines: [
      'A ficha do catálogo, com o nome apagado a borracha.',
      'Embaixo, a lápis, a data de devolução: “quando eu crescer”.',
    ],
  },
  // --- Jardim (símbolo j) ---
  'F-J1': {
    title: 'A folha de borda dourada',
    lines: [
      'Uma folha seca, prensada com cuidado, com a borda dourada de outono.',
      'Foi guardada porque era a mais bonita — e a mais torta.',
    ],
  },
  'F-J2': {
    title: 'A pedra lisa do lago',
    lines: [
      'Uma pedra redonda e morna, do tamanho certo para uma mão pequena.',
      'Já foi jogada na água muitas vezes. Quicou três.',
    ],
  },
  'F-J3': {
    title: 'A flor amassada',
    lines: [
      'Uma flor amarela, achatada como quem foi guardada entre páginas.',
      'Ainda tem cor. Teimosa.',
    ],
  },
};

/** Páginas do Caderno de Lembranças (segredos, sem símbolo; R3). */
export const PAGES = {
  Q1: {
    room: 'quarto',
    title: 'Bilhete sob o travesseiro',
    lines: [
      'Dobrado em quatro, escrito a lápis:',
      '“Se você achou isso, é porque procurou embaixo das coisas. Eu sabia que você ia procurar.”',
      'No canto do papel, uma estrela de cinco pontas, torta.',
    ],
  },
  Q2: {
    room: 'quarto',
    title: 'Marcas no batente',
    lines: [
      'Marcas de altura, com idades escritas a lápis. Sobem até o 11.',
      'Acima da última, mais alta, há uma marca sem idade: só um pontinho.',
      'Três marcas estão circuladas com caneta: 3, 7 e 5.',
    ],
  },
  Q3: {
    room: 'quarto',
    title: 'O mural de desenhos',
    lines: [
      'Quatro desenhos presos com tachinhas, numerados no canto:',
      '1 — uma lua.  2 — uma folha.  3 — um bolo.  4 — um livro aberto.',
      'Alguém quis que fossem vistos nessa ordem.',
    ],
  },
};

/**
 * Pistas dos puzzles obrigatórios (aparecem em "Pistas" no Caderno, para o jogador reler).
 * Diferente das páginas (segredos opcionais), estas são necessárias; por isso a regra R10:
 * a pista de um puzzle só pode estar em cômodo já acessível.
 */
export const CLUES = {
  'Q-P1': {
    room: 'quarto',
    title: 'O desenho da escrivaninha',
    lines: [
      'Um desenho começado e nunca terminado: uma casa com quatro janelas.',
      'Em cada janela, um desenhinho: um abajur, um pisca-pisca, uma cortina aberta e uma lanterna.',
      'As três primeiras estão pintadas de amarelo. A da lanterna é só contorno.',
      'Na margem, em letra torta: “falta a minha”.',
    ],
  },
  'C-P1': {
    room: 'cozinha',
    title: 'A receita na despensa',
    lines: [
      'Um cartão com desenhos no lugar de palavras, numerados:',
      '1 — um ovo.',
      '2 — um pote de farinha.',
      '3 — um pote com uma estrela na tampa.',
      '4 — um relógio sem ponteiros e a frase: “nada em especial: espere”.',
      'No cantinho, a lápis: “mexa na ordem; o bolo percebe”.',
    ],
  },
  'B-P1': {
    room: 'biblioteca',
    title: 'A ficha do catálogo',
    lines: [
      'Ficha de empréstimo: “3 livros”. O nome de quem levou está apagado.',
      'Devolver: “quando eu crescer”.',
      'Títulos: “O guia do céu”, “O guia do jardim” e “Receitas para crianças”.',
      'Os livros foram levados para dentro da casa. Cada um volta para a sua seção: Céu, Jardim, Cozinha.',
    ],
  },
  'J-P1': {
    room: 'jardim',
    title: 'O bilhete do balanço',
    lines: [
      'Preso na corda do balanço: “Se você ainda sabe balançar, não esqueceu tudo.”',
      'Você se senta e balança. De lá de cima, o jardim seco vira um mapa:',
      'três borboletas pousam nos canteiros, uma de cada vez. Primeiro nas flores AZUIS, depois nas VERMELHAS, por último nas AMARELAS.',
      'Cada canteiro tem um cano da mesma cor.',
    ],
  },
};

/** Mensagens "no mundo" quando o PDA recusa uma ação (a razão formal vem do próprio PDA). */
export const WORLD_MESSAGES = {
  doorBlocked: 'A porta não cede. Falta algo para levar daqui.',
  inertFragment: 'Essa lembrança já adormeceu.',
  doorLocked: {
    quarto: 'A porta está fechada. A fechadura tem a forma de uma casinha.',
    cozinha: 'A porta da biblioteca está fechada. A fechadura tem a forma de uma colher.',
    biblioteca: 'A porta do jardim está fechada. A fechadura tem a forma de um livro.',
    jardim: 'A escada de corda está enrolada, presa no alto da árvore.',
    default: 'A porta está fechada.',
  },
  confirmDoor: {
    title: 'Atravessar',
    text: 'Ao atravessar, as lembranças que sobrarem aqui adormecem. Você ainda poderá voltar e explorar.',
    yes: 'Atravessar',
    no: 'Ficar mais um pouco',
  },
  pedestalBlocked: 'Essa moldura não encaixa agora: outra lembrança está por cima.',
  photosBlocked: 'As fotografias ainda não se acendem: ainda há lembranças fora do lugar.',
  doorOpened: 'A porta se abre.',
  newPage: 'Nova página no Caderno de Lembranças',
  newClue: 'Pista anotada no Caderno',
};

/** Final narrativo aprovado — texto EXATO (não editar). */
export const ENDING = {
  text: 'Você passou tanto tempo procurando uma saída...\n\nMas nunca esteve perdida em uma casa.\n\nEstava apenas tentando encontrar o caminho de volta para si mesma.',
  credit: 'THE HOUSE BETWEEN MEMORIES — THE END.',
};
