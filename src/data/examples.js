/**
 * Sequências de exemplo exibidas na interface (modo roteiro) e usadas nos testes.
 * Os resultados esperados são CONFERIDOS por tests/examples.test.js contra o motor:
 * se uma explicação ficar desatualizada, o teste falha.
 *
 * expected: 'accepted' | 'rejected'
 * reason:   null | 'no-transition' | 'end-in-non-final' | 'symbol-not-in-sigma'
 * failedAt: posição (1-based) do símbolo que causou a rejeição; null se a entrada
 *           terminou em estado não final.
 */
export const EXAMPLES = [
  {
    id: 'A',
    title: 'Caminho mínimo',
    word: 'qpcpbpjpJBCQf',
    expected: 'accepted',
    reason: null,
    failedAt: null,
    explanation:
      'Empilha Q, C, B, J (um fragmento por cômodo), abre as quatro passagens e devolve no sótão na ordem inversa: J, B, C, Q. A pilha volta a Z₀ e "f" leva a qf.',
  },
  {
    id: 'B',
    title: 'Contagem importa',
    word: 'qqpcpbbpjpJBBCQQf',
    expected: 'accepted',
    reason: null,
    failedAt: null,
    explanation:
      'Dois fragmentos do Quarto e dois da Biblioteca. Cada um precisa ser devolvido: JBBCQQ esvazia a pilha. É aqui que a pilha é indispensável (contagens casadas).',
  },
  {
    id: 'C',
    title: 'Ordem LIFO violada',
    word: 'qpcpbpjpCBJQf',
    expected: 'rejected',
    reason: 'no-transition',
    failedAt: 9,
    explanation:
      'No sótão (q4) o topo é J, mas a entrada tenta devolver C. δ(q4, C, J) é indefinida: o fragmento da Cozinha está soterrado sob o do Jardim.',
  },
  {
    id: 'D',
    title: 'Porta trancada',
    word: 'qppcpbpjpJBCQf',
    expected: 'rejected',
    reason: 'no-transition',
    failedAt: 3,
    explanation:
      'Na Cozinha (q1) o topo ainda é Q (nenhum fragmento da Cozinha foi coletado). A porta da Biblioteca exige C no topo: δ(q1, p, Q) é indefinida.',
  },
  {
    id: 'E',
    title: 'Lembrança esquecida',
    word: 'qpcpbpjpJBCf',
    expected: 'rejected',
    reason: 'no-transition',
    failedAt: 12,
    explanation:
      'Faltou devolver o fragmento do Quarto. As fotografias ("f") exigem Z₀ no topo, mas o topo é Q: δ(q4, f, Q) é indefinida.',
  },
  {
    id: 'F',
    title: 'Entrada interrompida',
    word: 'qpcpbpjpJBCQ',
    expected: 'rejected',
    reason: 'end-in-non-final',
    failedAt: null,
    explanation:
      'Tudo foi devolvido corretamente, mas a entrada termina em q4, que não é estado final. Nenhuma transição falhou: a rejeição vem do critério de aceitação.',
  },
  {
    id: 'G',
    title: 'Contagens diferentes',
    word: 'qqpcpbpjpJBCQf',
    expected: 'rejected',
    reason: 'no-transition',
    failedAt: 14,
    explanation:
      'Dois Q empilhados, só um devolvido. O "f" encontra Q no topo em vez de Z₀: a quantidade devolvida precisa ser igual à coletada.',
  },
  {
    id: 'H',
    title: 'Todos os cômodos em dobro',
    word: 'qqpccpbbpjjpJJBBCCQQf',
    expected: 'accepted',
    reason: null,
    failedAt: null,
    explanation:
      'Dois fragmentos em cada cômodo. Usa as 17 transições do autômato e devolve tudo em ordem LIFO.',
  },
  {
    id: 'I',
    title: 'Símbolo fora de Σ',
    word: 'qpx',
    expected: 'rejected',
    reason: 'symbol-not-in-sigma',
    failedAt: 3,
    explanation:
      'O caractere "x" não pertence ao alfabeto de entrada. A palavra não está em Σ*, portanto é rejeitada sem executar nenhum passo.',
  },
];
