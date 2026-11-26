/**
 * Puzzles obrigatórios (docs/puzzles-obrigatorios.md). Camada de MUNDO: nenhum puzzle
 * toca o autômato. Um puzzle só decide se os fragmentos do seu cômodo estão selados.
 *
 * R9: puzzles são monótonos e reversíveis — o que é "resolvido" fica resolvido (acender
 * uma luz, entregar um ingrediente, devolver um livro, assar o bolo, abrir a sequência
 * de válvulas: tudo vira um id em `mech` e nunca sai de lá). Erros (válvula fora de
 * ordem, abrir o forno cedo) só reiniciam um contador transitório: nada se perde.
 *
 * O estado do puzzle é sempre DERIVADO do conjunto de mecanismos acionados (`mech`);
 * não existe uma variável "resolvido" que possa divergir dele.
 *
 * Tipos:
 *   lights   — `lights`: ids de mecanismos (objetos `mechanism`) a acionar.
 *   steps    — `parts`: ids de "passos" produzidos pelos objetos do puzzle
 *              (receptor → `${id}:${i}`, forno → `${id}`, mecanismo → `${id}`).
 *   sequence — `sequence`: ids de válvulas, na ordem; produz `${puzzle.id}:done`.
 */

/** Ids de `mech` que um objeto pode produzir. */
export function objectMechIds(o) {
  switch (o.kind) {
    case 'mechanism':
    case 'oven':
      return [o.id];
    case 'receptor':
      return o.accepts.map((_, i) => `${o.id}:${i}`);
    default:
      return [];
  }
}

export const PUZZLE_TYPES = {
  lights: { parts: (p) => p.lights },
  steps: { parts: (p) => p.parts },
  sequence: { parts: (p) => [`${p.id}:done`] },
};

export function puzzleParts(puzzle) {
  return PUZZLE_TYPES[puzzle.type].parts(puzzle);
}

/** { done, total } de um puzzle, dado o conjunto de mecanismos acionados. */
export function puzzleProgress(puzzle, mech) {
  const parts = puzzleParts(puzzle);
  return { done: parts.filter((id) => mech.has(id)).length, total: parts.length };
}

export function isPuzzleSolved(puzzle, mech) {
  const { done, total } = puzzleProgress(puzzle, mech);
  return done === total;
}
