# Vivacidade: toda configuração alcançável pode chegar à aceitação

**Afirmação.** Seja Alcançável = { c | (q₀, w, Z₀) ⊢* (q, ε, α) = c para algum w ∈ Σ* }. Para toda c ∈ Alcançável existe v ∈ Σ* tal que c ⊢^v (q_f, ε, Z₀), com q_f ∈ F.

Em palavras: o autômato **não tem becos sem saída**. Nenhuma sequência de ações válidas deixa o jogador numa situação da qual a aceitação seja impossível. A prova vale para pilhas de **qualquer tamanho**: não usa limite de profundidade. Os testes (`tests/liveness.test.js`) conferem cada passo dela, mas não a substituem.

Convenção: pilha escrita com o topo à esquerda e Z = Z₀ no fundo; Xⁿ é X repetido n vezes.

## 1. Invariante: a família S

Defina S como a união de:

| Estado | Configurações (q, α) |
|---|---|
| S₀ | (q₀, Qᵏ Z), k ≥ 0 |
| S₁ | (q₁, Cᵐ Qᵃ Z), m ≥ 0, a ≥ 1 |
| S₂ | (q₂, Bᵐ Cᵇ Qᵃ Z), m ≥ 0, b ≥ 1, a ≥ 1 |
| S₃ | (q₃, Jᵐ Bᶜ Cᵇ Qᵃ Z), m ≥ 0, c ≥ 1, b ≥ 1, a ≥ 1 |
| S₄ | (q₄, Jⁱ Bʲ Cᵏ Qˡ Z), i, j, k, l ≥ 0 |
| S_f | (q_f, Z) |

**Lema 1.** A configuração inicial está em S, e S é fechada por δ: se c ∈ S e c ⊢ c′ por alguma transição, então c′ ∈ S. Logo Alcançável ⊆ S.

*Demonstração.* (q₀, Z) = S₀ com k = 0. Para cada transição, verificando o topo:

| Transição | Condição sobre c ∈ S | Resultado |
|---|---|---|
| t1 δ(q₀,q,Z) | S₀, k = 0 | S₀ com k = 1 |
| t2 δ(q₀,q,Q) | S₀, k ≥ 1 | S₀ com k+1 |
| t3 δ(q₀,p,Q) | S₀, k ≥ 1 | S₁ com m = 0, a = k ≥ 1 |
| t4 δ(q₁,c,Q) | S₁, m = 0 (topo Q) | S₁ com m = 1 |
| t5 δ(q₁,c,C) | S₁, m ≥ 1 | S₁ com m+1 |
| t6 δ(q₁,p,C) | S₁, m ≥ 1 | S₂ com m′ = 0, b = m ≥ 1 |
| t7 δ(q₂,b,C) | S₂, m = 0 (topo C, pois b ≥ 1) | S₂ com m = 1 |
| t8 δ(q₂,b,B) | S₂, m ≥ 1 | S₂ com m+1 |
| t9 δ(q₂,p,B) | S₂, m ≥ 1 | S₃ com m′ = 0, c = m ≥ 1 |
| t10 δ(q₃,j,B) | S₃, m = 0 (topo B, pois c ≥ 1) | S₃ com m = 1 |
| t11 δ(q₃,j,J) | S₃, m ≥ 1 | S₃ com m+1 |
| t12 δ(q₃,p,J) | S₃, m ≥ 1 | S₄ com i = m, j = c, k = b, l = a |
| t13–t16 δ(q₄,X,X) | S₄, topo X ∈ {J,B,C,Q} | S₄ com o contador de X diminuído em 1 |
| t17 δ(q₄,f,Z) | S₄ com i = j = k = l = 0 | S_f |

Nenhuma outra combinação (estado, símbolo, topo) tem transição definida, e os topos possíveis em cada família são os da tabela, então todo passo definido está coberto. Por indução no comprimento da computação, Alcançável ⊆ S. ∎

## 2. Estratégia de aceitação σ

Defina σ (estado, topo) → símbolo de entrada:

| Estado | topo Z | topo Q | topo C | topo B | topo J |
|---|---|---|---|---|---|
| q₀ | `q` | `p` | n/a | n/a | n/a |
| q₁ | n/a | `c` | `p` | n/a | n/a |
| q₂ | n/a | n/a | `b` | `p` | n/a |
| q₃ | n/a | n/a | n/a | `j` | `p` |
| q₄ | `f` | `Q` | `C` | `B` | `J` |

(n/a: par que não ocorre em S.)

**Lema 2 (totalidade).** Para toda c ∈ S diferente de (q_f, Z), σ está definida em (estado, topo) e δ tem transição para o símbolo escolhido.

*Demonstração.* Os topos possíveis em S₀ são Z ou Q; em S₁, Q (se m = 0) ou C (se m ≥ 1); em S₂, C (m = 0) ou B (m ≥ 1); em S₃, B (m = 0) ou J (m ≥ 1); em S₄, qualquer um de J, B, C, Q, Z. Todos esses pares estão na tabela de σ, e cada um corresponde a uma das transições t1 a t17 (a coluna "símbolo" de σ coincide com a leitura da transição de mesmo estado e topo). ∎

## 3. Terminação e limite de passos

**Lema 3.** Executar σ a partir de c ∈ S chega a (q_f, Z) em, no máximo, |α| + 12 passos, onde |α| é o comprimento da pilha (contando Z).

*Demonstração.* Em q₀ … q₃, σ executa no máximo **dois** passos antes de mudar de estado: se o topo já é o fragmento do cômodo, o primeiro passo é `p`; se não é (pilha em Z, ou fragmento do cômodo anterior), o primeiro passo é uma coleta, que coloca o fragmento do cômodo no topo, e o segundo é `p`. A coleta aumenta a pilha em 1. Em q₄, cada passo `X` (X ∈ {J,B,C,Q}) diminui a pilha em 1 e o passo final `f` leva a q_f. Se a pilha ao entrar em q₄ tem comprimento L, são L − 1 desempilhamentos mais `f`, ou seja, L passos. Somando: no máximo 2 passos por estado em q₀…q₃ (no máximo 8, já contando as coletas forçadas) mais L passos em q₄. Como σ faz no máximo uma coleta por estado em q₀…q₃, L ≤ |α| + 4. Logo passos ≤ 8 + L ≤ 8 + |α| + 4 = |α| + 12.

O limite é justo: a partir da configuração inicial (|α| = 1) σ faz `q p c p b p j p J B C Q f`, 13 passos = |α| + 12. ∎

## 4. Conclusão

Seja c ∈ Alcançável. Pelo Lema 1, c ∈ S. Se c = (q_f, Z), já aceita. Caso contrário, pelo Lema 2 cada passo de σ está definido e, pelo Lema 3, após no máximo |α| + 12 passos chega-se a (q_f, Z). A palavra v formada pelos símbolos de σ é uma continuação que leva a configuração a uma aceitação. Como o argumento nunca limitou o tamanho de α, vale para toda pilha. ∎

### Consequências para o jogo

1. **No modo Livre não existe softlock formal.** Qualquer sequência de ações aceitas pelo PDA pode ser completada. O que pode travar é o mundo físico, não o autômato.
2. **No modo Estrito, toda rejeição é escolha do jogador.** O jogo nunca leva o jogador a uma configuração da qual a aceitação seja impossível.
3. **Condição de solvabilidade física** (o que a prova exige do level design): para cada estado, os objetos que σ usa precisam estar acessíveis sem depender de segredos. Em q₀…q₃, um fragmento do cômodo do estado (se nenhum foi coletado) e a passagem do cômodo; em q₄, os quatro pedestais e a parede de fotografias, com cada pedestal pisável repetidas vezes. Um teste de alcançabilidade sobre os mapas vai verificar isso quando os mapas existirem.

### Relação com a análise por busca

A análise em `src/automaton/analysis.js` (limite de profundidade 8 na avaliação) é uma verificação finita. Esta prova a estende a todas as profundidades. Como corroboração, `tests/liveness.test.js` executa σ em todas as configurações das famílias S com parâmetros pequenos, em todas as alcançáveis com pilha ≤ 14 e em caminhadas aleatórias com pilhas de até 2034 símbolos, sem nenhuma falha.
