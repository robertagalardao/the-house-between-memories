# The House Between Memories

> *Somewhere between who we were and who we became.*

Jogo 2D (HTML5 + CSS3 + ES modules, Canvas 2D, sem frameworks) cuja lógica é um **autômato de pilha (PDA)** de verdade. Trabalho de Linguagens Formais e Autômatos (LFA).

## Como jogar
WASD/setas movem · **E** examina/usa · **C** abre o Caderno · segure contra uma porta para empurrá-la.
Cinco cômodos, na ordem: **Quarto → Cozinha → Biblioteca → Jardim → Sótão**. Cada um tem um puzzle obrigatório que libera as lembranças; recolher lembranças e empurrar a porta alimenta o PDA. No Sótão a pilha manda: devolva as lembranças na ordem inversa.

Modos (escolha na tela inicial, troca a qualquer momento):
- **Livre** — uma ação sem transição é bloqueada e o PDA não muda.
- **Estrito** — uma ação sem transição rejeita a execução (semântica formal).

Há ainda o **Roteiro** (digitar/rodar palavras, com 9 exemplos), o painel do PDA e a aba **Definição formal**. O progresso é salvo automaticamente no navegador ("Continuar de onde parei").

## O autômato
M = (Q, Σ, Γ, δ, q0, Z0, F) — Q = {q0 Quarto, q1 Cozinha, q2 Biblioteca, q3 Jardim, q4 Sótão, qf Revelação}; Σ = {q,c,b,j,p,Q,C,B,J,f}; Γ = {Z,Q,C,B,J}; F = {qf}; 17 transições determinísticas, sem movimentos λ; topo da pilha à esquerda.

L(M) = { qⁿ¹ p cⁿ² p bⁿ³ p jⁿ⁴ p Jⁿ⁴ Bⁿ³ Cⁿ² Qⁿ¹ f | nᵢ ≥ 1 } — não regular (prova em `docs/nao-regularidade.md`; vivacidade em `docs/vivacidade-pda.md`).

A definição está em **um** lugar (`src/automaton/definition.js`); o jogo, a tabela (`docs/transicoes.md`), o arquivo JFLAP (`docs/pda.jff`) e a aba formal são gerados/validados a partir dela. Para abrir no JFLAP veja `docs/validar-no-jflap.md`.

## Executar localmente
Precisa só de um servidor estático (módulos ES não abrem via `file://`):
```
python3 -m http.server 8765      # ou: npx serve .
# abra http://localhost:8765
```
## Testes (Node ≥ 20, sem dependências)
```
npm test                 # 118 testes: PDA, mundo, puzzles, partida completa Livre/Estrito, salvamento
npm run export:check     # confere que docs/pda.jff e docs/transicoes.md == definição formal
```
Testes de navegador (opcional, Playwright): com o servidor ligado, `cd tools && node e2e-browser.cjs` (fluxo do Quarto, modos, Roteiro) e `node e2e-full.cjs` (partida completa nos dois modos, final e ACEITA).

## Publicar no GitHub Pages
O repositório já tem `.nojekyll` e o workflow `.github/workflows/pages.yml`. No GitHub: *Settings → Pages → Source: GitHub Actions*, depois `git push` na branch `main`. (Alternativa: Source = "Deploy from a branch", `main`, pasta `/ (root)`.) O site é 100% estático, sem build.

## Estrutura
`src/automaton` motor formal · `src/game` mundo, controlador (única ponte jogo↔PDA), puzzles · `src/data` mapas e textos · `src/render` pixel art por código · `src/scenes`, `src/ui` · `tests` · `docs` · `tools`.

## O que foi simplificado
Jardim usa o plano reserva do bilhete (sem câmera aérea); forno espera 12 s; segredos opcionais (Caderno) só no Quarto; o PDA não verifica os puzzles (o modo Roteiro reconhece palavras sem resolvê-los: reconhecedor ≠ gerador); sem cena de "voltar à casa" após o final. Detalhes em `docs/design-comodos.md`.
