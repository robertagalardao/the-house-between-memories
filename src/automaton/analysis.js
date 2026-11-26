/**
 * Análise de configurações alcançáveis (para testes e para o level design).
 *
 * Explora o grafo de configurações (estado, pilha) a partir da configuração
 * inicial, limitando a profundidade da pilha, e verifica se de cada
 * configuração ainda é possível chegar a um estado final.
 *
 * O limite de profundidade é só um artefato de busca: julgamos apenas as
 * configurações com pilha ≤ judgeDepth, explorando até judgeDepth + slack para
 * que a busca possa empilhar o que for preciso (no máximo 3 pushes de "avanço").
 */
export function findDeadConfigurations(pda, { judgeDepth = 8, slack = 4 } = {}) {
  const sigma = pda.definition.sigma.map((s) => s.symbol);
  const limit = judgeDepth + slack;
  const key = (c) => `${c.state}|${c.stack}`;

  const start = pda.initialConfig();
  const nodes = new Map([[key(start), start]]);
  const reverse = new Map(); // destino -> origens
  const queue = [start];

  while (queue.length) {
    const c = queue.shift();
    for (const sym of sigma) {
      const r = pda.step(c, sym);
      if (!r.ok || r.config.stack.length > limit) continue;
      const k = key(r.config);
      if (!nodes.has(k)) {
        nodes.set(k, r.config);
        queue.push(r.config);
      }
      if (!reverse.has(k)) reverse.set(k, new Set());
      reverse.get(k).add(key(c));
    }
  }

  // Co-alcançabilidade: configurações de onde se chega a um estado final.
  const good = new Set(
    [...nodes.entries()].filter(([, c]) => pda.isFinalState(c.state)).map(([k]) => k),
  );
  const work = [...good];
  while (work.length) {
    const k = work.pop();
    for (const origin of reverse.get(k) ?? []) {
      if (!good.has(origin)) {
        good.add(origin);
        work.push(origin);
      }
    }
  }

  const judged = [...nodes.entries()].filter(([, c]) => c.stack.length <= judgeDepth);
  const dead = judged.filter(([k]) => !good.has(k)).map(([, c]) => c);
  return {
    reachableCount: nodes.size,
    judgedCount: judged.length,
    dead,
    reachesFinal: [...nodes.values()].some((c) => pda.isFinalState(c.state)),
  };
}
