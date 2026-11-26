# Como validar `pda.jff` no JFLAP

> `docs/pda.jff` é **gerado** de `src/automaton/definition.js` (`npm run export`). Não edite no JFLAP e salve por cima: se precisar mudar o autômato, mude a definição e gere de novo. Os testes (`npm test`) comparam o `.jff` com a definição.

Os testes automatizados leem o `.jff` com um parser próprio e confirmam que ele descreve exatamente os 6 estados e as 17 transições de δ. O que eles **não** fazem é abrir o arquivo no JFLAP real. Essa conferência é a validação abaixo. Os nomes de menu podem variar um pouco entre versões do JFLAP (referência: JFLAP 7.1).

## 1. Abrir

1. Execute o JFLAP (`java -jar JFLAP.jar`).
2. Use **File → Open** e selecione `docs/pda.jff`. O JFLAP reconhece o tipo `pda` pelo próprio arquivo.
3. Os estados saem em linha reta. Arraste para reorganizar se algum laço sobrepuser outro (ferramenta de seleção). Isso é só visual e não altera o autômato.

## 2. Conferência visual (checklist)

- 6 estados: `q0` (seta de início), `q1`, `q2`, `q3`, `q4` e `qf` (círculo duplo, final). Os rótulos (Quarto, Cozinha, Biblioteca, Jardim, Sótão, Revelação) aparecem sob cada estado.
- 17 transições, no formato `lido, topo ; push` (λ = vazio):

| Onde | Rótulos esperados |
|---|---|
| laço em q0 | `q,Z;QZ`  e  `q,Q;QQ` |
| q0 → q1 | `p,Q;Q` |
| laço em q1 | `c,Q;CQ`  e  `c,C;CC` |
| q1 → q2 | `p,C;C` |
| laço em q2 | `b,C;BC`  e  `b,B;BB` |
| q2 → q3 | `p,B;B` |
| laço em q3 | `j,B;JB`  e  `j,J;JJ` |
| q3 → q4 | `p,J;J` |
| laço em q4 | `J,J;λ`  `B,B;λ`  `C,C;λ`  `Q,Q;λ` |
| q4 → qf | `f,Z;Z` |

## 3. Testar sequências

1. Menu **Input → Multiple Run** (ou *Fast Run* para uma sequência por vez).
2. Confirme que o critério de aceitação é **por estado final** (*Accept by Final State*). Em algumas versões o JFLAP pergunta ao iniciar a simulação; em outras fica no menu de teste. O critério de pilha vazia **não** se aplica: o fundo Z₀ nunca sai.
3. Digite as entradas e compare:

| Ex. | Entrada | JFLAP deve mostrar |
|---|---|---|
| A | `qpcpbpjpJBCQf` | **Accept** |
| B | `qqpcpbbpjpJBBCQQf` | **Accept** |
| C | `qpcpbpjpCBJQf` | Reject |
| D | `qppcpbpjpJBCQf` | Reject |
| E | `qpcpbpjpJBCf` | Reject |
| F | `qpcpbpjpJBCQ` | Reject |
| G | `qqpcpbpjpJBCQf` | Reject |
| H | `qqpccpbbpjjpJJBBCCQQf` | **Accept** |
| (vazia) | | Reject |

O JFLAP não distingue "sem transição" de "terminou em estado não final": ambos aparecem como Reject. A distinção (e o passo exato da falha) está na interface do jogo.

4. Para conferir o traço, use **Step by State** no exemplo A e compare, passo a passo, estado e pilha com `tests/engine.test.js` (teste "traço do exemplo A"): `q0 –q→ q0 [QZ]`, `q0 –p→ q1 [QZ]`, `q1 –c→ q1 [CQZ]`, … , `q4 –Q→ q4 [Z]`, `q4 –f→ qf [Z]`.

## 4. Pontos que merecem atenção

- **Maiúsculas e minúsculas.** O autômato usa `q` (coletar) e `Q` (devolver) como símbolos *diferentes*. O JFLAP deve tratá-los como distintos; o exemplo A (que tem `q` e `Q`) rejeitado indicaria o contrário. Se acontecer, o ajuste é num lugar só: trocar os símbolos de devolução em `definition.js`, rodar `npm run export` e `npm test`.
- **Z₀.** O JFLAP inicia a pilha com o símbolo `Z`. Por isso Z₀ é o caractere `Z` na definição.
- **Topo à esquerda.** Em `push`, `QZ` coloca Q no topo sobre Z (mesma convenção do motor).

## 5. Regenerar / checar

```
npm run export          # reescreve docs/pda.jff e docs/transicoes.md
npm run export:check    # falha se estiverem desatualizados
npm test                # inclui a conferência .jff ↔ definição
```
