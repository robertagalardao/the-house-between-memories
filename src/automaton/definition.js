/**
 * DEFINIÇÃO FORMAL ÚNICA DO PDA — The House Between Memories
 *
 * Este arquivo é a ÚNICA fonte da verdade do autômato. Dele derivam:
 *   - o motor de execução (pda.js)           → usado pelo modo aventura e pelo modo roteiro
 *   - a tabela de transições da interface    → tables.js
 *   - o arquivo JFLAP (docs/pda.jff)         → jff.js / tools/export.js
 *   - a tabela em Markdown (docs/transicoes.md)
 *
 * M = (Q, Σ, Γ, δ, q0, Z0, F)
 *
 * Convenções:
 *   - Todos os símbolos (entrada e pilha) têm exatamente 1 caractere.
 *   - Strings de pilha são escritas com o TOPO À ESQUERDA (mesma convenção do JFLAP).
 *   - O símbolo inicial de pilha Z0 é o caractere "Z", porque é o símbolo que o
 *     JFLAP coloca na pilha por padrão; assim o .jff e o motor partem da mesma pilha.
 *   - δ(estado, lido, topo) = (novo estado, string que SUBSTITUI o topo).
 *       push  ⇒ string maior que termina no topo antigo (ex.: Z → QZ)
 *       pop   ⇒ string vazia
 *       keep  ⇒ string igual ao topo antigo (apenas "olha" o topo; manutenção)
 *   - O autômato é determinístico e não possui movimentos λ.
 */

function deepFreeze(obj) {
  Object.values(obj).forEach((v) => {
    if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  });
  return Object.freeze(obj);
}

export const Z0 = 'Z';

export const PDA_DEFINITION = deepFreeze({
  name: 'The House Between Memories — PDA',

  /** Q — um estado por estágio de progresso (desbloqueio) da casa. */
  states: [
    {
      id: 'q0',
      label: 'Quarto',
      description:
        'Início. Imaginação e infância. Só aceita coletar fragmentos do Quarto (Q). A porta da Cozinha exige Q no topo da pilha.',
    },
    {
      id: 'q1',
      label: 'Cozinha',
      description:
        'Pequenas alegrias. Aceita coletar fragmentos da Cozinha (C) sobre Q ou C. A porta da Biblioteca exige C no topo.',
    },
    {
      id: 'q2',
      label: 'Biblioteca',
      description:
        'Curiosidade. Aceita coletar fragmentos da Biblioteca (B) sobre C ou B. A porta do Jardim exige B no topo.',
    },
    {
      id: 'q3',
      label: 'Jardim',
      description:
        'Liberdade. Aceita coletar fragmentos do Jardim (J) sobre B ou J. A escada do sótão exige J no topo.',
    },
    {
      id: 'q4',
      label: 'Sótão',
      description:
        'Fase de devolução: cada fragmento só pode ser devolvido se estiver no topo (LIFO). Só avança com a pilha reduzida a Z0.',
    },
    {
      id: 'qf',
      label: 'Revelação',
      description:
        'Estado final de aceitação. Revelação da história. Não possui transições de saída: nada pode vir depois de "f".',
    },
  ],
  initialState: 'q0',
  finalStates: ['qf'],

  /** Σ — cada símbolo é um evento do jogo. */
  sigma: [
    { symbol: 'q', kind: 'coletar', name: 'Coletar fragmento do Quarto', event: 'Pisar num fragmento (desenho/brinquedo) do Quarto.' },
    { symbol: 'c', kind: 'coletar', name: 'Coletar fragmento da Cozinha', event: 'Pisar num fragmento (receita/ingrediente) da Cozinha.' },
    { symbol: 'b', kind: 'coletar', name: 'Coletar fragmento da Biblioteca', event: 'Pisar num fragmento (bilhete/código) da Biblioteca.' },
    { symbol: 'j', kind: 'coletar', name: 'Coletar fragmento do Jardim', event: 'Pisar num fragmento (semente/folha) do Jardim.' },
    { symbol: 'p', kind: 'passagem', name: 'Abrir passagem', event: 'Empurrar a porta (ou a escada, no Jardim) do cômodo atual.' },
    { symbol: 'Q', kind: 'devolver', name: 'Devolver fragmento do Quarto', event: 'Pisar no pedestal do Quarto, no sótão.' },
    { symbol: 'C', kind: 'devolver', name: 'Devolver fragmento da Cozinha', event: 'Pisar no pedestal da Cozinha, no sótão.' },
    { symbol: 'B', kind: 'devolver', name: 'Devolver fragmento da Biblioteca', event: 'Pisar no pedestal da Biblioteca, no sótão.' },
    { symbol: 'J', kind: 'devolver', name: 'Devolver fragmento do Jardim', event: 'Pisar no pedestal do Jardim, no sótão.' },
    { symbol: 'f', kind: 'final', name: 'Ver as fotografias', event: 'Pisar na parede de fotografias do sótão.' },
  ],

  /** Γ — alfabeto da pilha. */
  gamma: [
    { symbol: 'Z', display: 'Z₀', name: 'Fundo da pilha', description: 'Símbolo inicial. Nunca é desempilhado.' },
    { symbol: 'Q', display: 'Q', name: 'Fragmento do Quarto', description: 'Imaginação e infância.' },
    { symbol: 'C', display: 'C', name: 'Fragmento da Cozinha', description: 'Pequenas alegrias.' },
    { symbol: 'B', display: 'B', name: 'Fragmento da Biblioteca', description: 'Curiosidade.' },
    { symbol: 'J', display: 'J', name: 'Fragmento do Jardim', description: 'Liberdade.' },
  ],
  initialStackSymbol: Z0,

  /** δ — função de transição (parcial). Ausência de transição = bloqueio/rejeição. */
  transitions: [
    { id: 't1', from: 'q0', read: 'q', pop: 'Z', to: 'q0', push: 'QZ', action: 'Primeiro fragmento do Quarto vai para a pilha.' },
    { id: 't2', from: 'q0', read: 'q', pop: 'Q', to: 'q0', push: 'QQ', action: 'Outro fragmento do Quarto vai para a pilha.' },
    { id: 't3', from: 'q0', read: 'p', pop: 'Q', to: 'q1', push: 'Q', action: 'A porta da Cozinha abre porque há um fragmento do Quarto no topo.' },
    { id: 't4', from: 'q1', read: 'c', pop: 'Q', to: 'q1', push: 'CQ', action: 'Primeiro fragmento da Cozinha vai para a pilha.' },
    { id: 't5', from: 'q1', read: 'c', pop: 'C', to: 'q1', push: 'CC', action: 'Outro fragmento da Cozinha vai para a pilha.' },
    { id: 't6', from: 'q1', read: 'p', pop: 'C', to: 'q2', push: 'C', action: 'A porta da Biblioteca abre porque há um fragmento da Cozinha no topo.' },
    { id: 't7', from: 'q2', read: 'b', pop: 'C', to: 'q2', push: 'BC', action: 'Primeiro fragmento da Biblioteca vai para a pilha.' },
    { id: 't8', from: 'q2', read: 'b', pop: 'B', to: 'q2', push: 'BB', action: 'Outro fragmento da Biblioteca vai para a pilha.' },
    { id: 't9', from: 'q2', read: 'p', pop: 'B', to: 'q3', push: 'B', action: 'A porta do Jardim abre porque há um fragmento da Biblioteca no topo.' },
    { id: 't10', from: 'q3', read: 'j', pop: 'B', to: 'q3', push: 'JB', action: 'Primeiro fragmento do Jardim vai para a pilha.' },
    { id: 't11', from: 'q3', read: 'j', pop: 'J', to: 'q3', push: 'JJ', action: 'Outro fragmento do Jardim vai para a pilha.' },
    { id: 't12', from: 'q3', read: 'p', pop: 'J', to: 'q4', push: 'J', action: 'A escada do sótão abre porque há um fragmento do Jardim no topo.' },
    { id: 't13', from: 'q4', read: 'J', pop: 'J', to: 'q4', push: '', action: 'Fragmento do Jardim devolvido ao pedestal (sai da pilha).' },
    { id: 't14', from: 'q4', read: 'B', pop: 'B', to: 'q4', push: '', action: 'Fragmento da Biblioteca devolvido ao pedestal (sai da pilha).' },
    { id: 't15', from: 'q4', read: 'C', pop: 'C', to: 'q4', push: '', action: 'Fragmento da Cozinha devolvido ao pedestal (sai da pilha).' },
    { id: 't16', from: 'q4', read: 'Q', pop: 'Q', to: 'q4', push: '', action: 'Fragmento do Quarto devolvido ao pedestal (sai da pilha).' },
    { id: 't17', from: 'q4', read: 'f', pop: 'Z', to: 'qf', push: 'Z', action: 'As fotografias só se revelam quando todas as lembranças foram devolvidas (pilha em Z₀).' },
  ],
});
