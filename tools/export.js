/**
 * Gera os artefatos derivados da definição formal única:
 *   docs/pda.jff          — diagrama para o JFLAP
 *   docs/transicoes.md    — tabela de transições
 *
 * Uso:
 *   node tools/export.js           grava os arquivos
 *   node tools/export.js --check   falha (exit 1) se os arquivos versionados estiverem desatualizados
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { validateDefinition } from '../src/automaton/validator.js';
import { generateJff } from '../src/automaton/jff.js';
import { transitionsMarkdown } from '../src/automaton/tables.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function buildArtifacts() {
  const check = validateDefinition(PDA_DEFINITION);
  if (!check.ok) throw new Error(`Definição inválida:\n - ${check.errors.join('\n - ')}`);
  return {
    'docs/pda.jff': generateJff(PDA_DEFINITION),
    'docs/transicoes.md': transitionsMarkdown(PDA_DEFINITION),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const checkOnly = process.argv.includes('--check');
  const artifacts = buildArtifacts();
  let stale = false;
  for (const [rel, content] of Object.entries(artifacts)) {
    const path = join(root, rel);
    if (checkOnly) {
      const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
      if (current !== content) {
        console.error(`DESATUALIZADO: ${rel}`);
        stale = true;
      } else {
        console.log(`ok: ${rel}`);
      }
    } else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content, 'utf8');
      console.log(`gerado: ${rel}`);
    }
  }
  if (stale) process.exit(1);
}
