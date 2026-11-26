/**
 * Validador da definição formal do PDA.
 *
 * Garante propriedades que o motor e o diagrama JFLAP assumem. Se a definição
 * for inválida, createPDA() se recusa a criar o motor.
 */

/** Retorna { ok, errors[], warnings[] }. */
export function validateDefinition(def) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);

  const stateIds = def.states.map((s) => s.id);
  const sigmaSyms = def.sigma.map((s) => s.symbol);
  const gammaSyms = def.gamma.map((g) => g.symbol);

  const dups = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);
  dups(stateIds).forEach((x) => err(`Estado duplicado: ${x}`));
  dups(sigmaSyms).forEach((x) => err(`Símbolo de entrada duplicado: ${x}`));
  dups(gammaSyms).forEach((x) => err(`Símbolo de pilha duplicado: ${x}`));

  [...sigmaSyms, ...gammaSyms].forEach((s) => {
    if (Array.from(s).length !== 1) err(`Símbolo deve ter exatamente 1 caractere: "${s}"`);
  });

  if (stateIds.length < 5 || stateIds.length > 10) {
    err(`O PDA deve ter entre 5 e 10 estados (tem ${stateIds.length}).`);
  }
  if (!stateIds.includes(def.initialState)) err(`Estado inicial inexistente: ${def.initialState}`);
  if (!def.finalStates.length) err('F não pode ser vazio.');
  def.finalStates.forEach((f) => {
    if (!stateIds.includes(f)) err(`Estado final inexistente: ${f}`);
  });
  if (!gammaSyms.includes(def.initialStackSymbol)) {
    err(`Z0 ("${def.initialStackSymbol}") não pertence a Γ.`);
  }

  const seenIds = new Set();
  const seenKeys = new Map();
  const Z0 = def.initialStackSymbol;

  def.transitions.forEach((t) => {
    const where = `Transição ${t.id}`;
    if (seenIds.has(t.id)) err(`${where}: id duplicado.`);
    seenIds.add(t.id);

    if (!stateIds.includes(t.from)) err(`${where}: estado de origem inexistente (${t.from}).`);
    if (!stateIds.includes(t.to)) err(`${where}: estado de destino inexistente (${t.to}).`);

    if (!t.read) err(`${where}: movimentos λ (leitura vazia) não são suportados; o PDA é determinístico e sem λ.`);
    else if (!sigmaSyms.includes(t.read)) err(`${where}: símbolo lido "${t.read}" ∉ Σ.`);

    if (!t.pop) err(`${where}: toda transição deve consultar o topo da pilha (pop não pode ser vazio).`);
    else if (!gammaSyms.includes(t.pop)) err(`${where}: topo "${t.pop}" ∉ Γ.`);

    Array.from(t.push ?? '').forEach((c) => {
      if (!gammaSyms.includes(c)) err(`${where}: símbolo empilhado "${c}" ∉ Γ.`);
    });

    // Determinismo: no máximo uma transição por (estado, símbolo, topo).
    const key = `${t.from}|${t.read}|${t.pop}`;
    if (seenKeys.has(key)) {
      err(`${where}: não determinismo — mesma chave (${t.from}, ${t.read}, ${t.pop}) de ${seenKeys.get(key)}.`);
    }
    seenKeys.set(key, t.id);

    // Z0 é o fundo: nunca removido e nunca aparece fora do fundo.
    const push = t.push ?? '';
    if (t.pop === Z0 && !push.endsWith(Z0)) err(`${where}: Z0 não pode ser desempilhado.`);
    if (t.pop !== Z0 && push.includes(Z0)) err(`${where}: Z0 só pode permanecer no fundo da pilha.`);
    if (t.pop === Z0 && push.slice(0, -1).includes(Z0)) err(`${where}: Z0 aparece mais de uma vez.`);

    if (!t.action || !String(t.action).trim()) {
      err(`${where}: toda transição precisa descrever a ação real do jogo associada.`);
    }
  });

  // Nenhum estado "inventado": todos alcançáveis a partir de q0.
  const reach = new Set([def.initialState]);
  let grew = true;
  while (grew) {
    grew = false;
    def.transitions.forEach((t) => {
      if (reach.has(t.from) && !reach.has(t.to)) {
        reach.add(t.to);
        grew = true;
      }
    });
  }
  stateIds.filter((s) => !reach.has(s)).forEach((s) => err(`Estado inalcançável: ${s}.`));

  // Nenhum símbolo decorativo.
  sigmaSyms
    .filter((s) => !def.transitions.some((t) => t.read === s))
    .forEach((s) => err(`Símbolo de entrada "${s}" não é usado em nenhuma transição.`));
  gammaSyms
    .filter((g) => g !== Z0 && !def.transitions.some((t) => (t.push ?? '').includes(g)))
    .forEach((g) => err(`Símbolo de pilha "${g}" nunca é empilhado.`));

  // Estados finais sem saída: não é erro, mas é informativo.
  def.finalStates.forEach((f) => {
    if (def.transitions.some((t) => t.from === f)) {
      warnings.push(`O estado final ${f} possui transições de saída.`);
    }
  });

  return { ok: errors.length === 0, errors, warnings };
}
