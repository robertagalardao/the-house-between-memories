# L(M) não é regular

Demonstração de que a linguagem aceita pelo PDA de *The House Between Memories* não é regular (logo, a pilha é indispensável). A definição de M está em `docs/transicoes.md` (gerada de `src/automaton/definition.js`).

Notação: n1..n4 ≥ 1; as letras minúsculas `q c b j` coletam (push), `p` abre passagem, as maiúsculas `Q C B J` devolvem (pop) e `f` é o evento final.

## 1. Lema (caracterização de L(M))

> L(M) = { q^n1 · p · c^n2 · p · b^n3 · p · j^n4 · p · J^n4 · B^n3 · C^n2 · Q^n1 · f  |  n1, n2, n3, n4 ≥ 1 }

**Demonstração.** Lendo a tabela δ, cada estado só admite os pares (símbolo, topo) abaixo; todo o resto bloqueia.

| Estado | (símbolo, topo) definidos |
|---|---|
| q0 | (q, Z₀), (q, Q), (p, Q) |
| q1 | (c, Q), (c, C), (p, C) |
| q2 | (b, C), (b, B), (p, B) |
| q3 | (j, B), (j, J), (p, J) |
| q4 | (J, J), (B, B), (C, C), (Q, Q), (f, Z₀) |
| qf | nenhum |

*(⊆) Invariante.* Seja u o prefixo lido. Por indução no comprimento de u, toda configuração alcançável tem uma destas formas (a pilha é escrita com o topo à esquerda):

- q0: u = q^k, pilha = Q^k Z₀, k ≥ 0
- q1: u = q^n1 p c^m, pilha = C^m Q^n1 Z₀, n1 ≥ 1, m ≥ 0
- q2: u = q^n1 p c^n2 p b^m, pilha = B^m C^n2 Q^n1 Z₀, n1, n2 ≥ 1, m ≥ 0
- q3: u = q^n1 p c^n2 p b^n3 p j^m, pilha = J^m B^n3 C^n2 Q^n1 Z₀, n1, n2, n3 ≥ 1, m ≥ 0
- q4: u = q^n1 p c^n2 p b^n3 p j^n4 p v, onde v é o prefixo de J^n4 B^n3 C^n2 Q^n1 já devolvido, e a pilha é o que sobra: o sufixo correspondente de J^n4 B^n3 C^n2 Q^n1 Z₀ (n4 ≥ 1)
- qf: só é alcançável por (f, Z₀) em q4

Base: a configuração inicial tem a forma de q0 com k = 0. Passo: para cada linha da tabela acima, aplicar a única transição definida preserva a forma. Os pontos que fecham o argumento são dois:

1. Abrir uma passagem exige o topo certo (Q em q0, C em q1, B em q2, J em q3). Isso é o que impõe n1, n2, n3, n4 ≥ 1: com topo Z₀ ou com o fragmento do cômodo anterior, p não tem transição.
2. Em q4 cada devolução só é possível se o símbolo lido for igual ao topo (δ(q4, X, X) = (q4, ε)). Portanto a sequência devolvida é forçadamente J^n4 B^n3 C^n2 Q^n1 (a ordem LIFO), e **f só ocorre quando o topo é Z₀**, isto é, depois de tudo devolvido.

Aceitar = terminar em qf com a entrada consumida, o que só acontece lendo `f` em q4 com topo Z₀. Logo w tem exatamente a forma do enunciado.

*(⊇)* Dada uma palavra da forma do enunciado, a execução descrita pelo invariante (empilhar n1 Q, passar, empilhar n2 C, …, devolver J^n4 B^n3 C^n2 Q^n1, ler f) está definida passo a passo e termina em (qf, ε, Z₀). ∎

## 2. Teorema: L(M) não é regular (por interseção e homomorfismo)

Seja

> R = q⁺ · p c p b p j p · J B C · Q⁺ · f

R é regular (expressão regular). Seja h o homomorfismo com h(q) = a, h(Q) = b e h(x) = ε para os demais símbolos de Σ.

**Passo 1: L ∩ R.** Pelo Lema, uma palavra de L tem exatamente n2 letras c, n3 letras b e n4 letras j. Estar em R força n2 = n3 = n4 = 1 (um só c, um só b, um só j) e, com isso, o bloco de devolução é exatamente J B C. Restam os blocos de q e de Q, que têm o mesmo tamanho n1 pelo Lema. Logo

> L ∩ R = { q^n · p c p b p j p · J B C · Q^n · f  |  n ≥ 1 }.

(Reciprocamente, cada palavra dessa forma está em L, com n1 = n e n2 = n3 = n4 = 1, e em R.)

**Passo 2: h(L ∩ R).** h apaga tudo menos q e Q:

> h(L ∩ R) = { a^n b^n  |  n ≥ 1 } =: K.

**Passo 3: K não é regular.** Suponha K regular com comprimento de bombeamento p. Tome s = a^p b^p ∈ K. Em toda decomposição s = xyz com |xy| ≤ p e |y| ≥ 1, y = a^k com k ≥ 1; então x y² z = a^(p+k) b^p ∉ K. Contradição com o lema do bombeamento.

**Conclusão.** Se L(M) fosse regular, L ∩ R seria regular (as regulares são fechadas por interseção), logo h(L ∩ R) = K seria regular (fechamento por homomorfismo). Como K não é regular, **L(M) não é regular.** ∎

Como L(M) é aceita por um PDA, é livre de contexto; como M é determinístico, é uma linguagem livre de contexto determinística, não regular.

## 3. Segunda prova (Myhill–Nerode, independente da anterior)

Para i ≥ 1, seja u_i = q^i e s_i = p c p b p j p J B C · Q^i · f. Pelo Lema:

- u_i · s_i ∈ L (as contagens casam);
- u_j · s_i ∉ L para j ≠ i (o número de q difere do de Q).

Então u_i e u_j (i ≠ j) são distinguíveis por s_i. Existem infinitas classes de equivalência de Myhill–Nerode ⇒ L(M) não é regular. ∎

## 4. Verificação computacional (tests/nonregular.test.js)

Não substitui a prova, mas confere o motor contra ela:

- o motor aceita `q^n · pcpbpjpJBC · Q^m · f` **se e somente se n = m** (n, m ≤ 40);
- os 60 prefixos `q^1 … q^60` são dois a dois distinguíveis pelos sufixos s_i (60 classes de equivalência);
- h leva as palavras aceitas de L ∩ R em `a^n b^n`.

## 5. Observação sobre o jogo

L(M) é infinita, mas um nível concreto do jogo contém um número finito de fragmentos, então o conjunto de palavras alcançáveis no modo aventura é um subconjunto finito de L(M). Isso não afeta a prova: o autômato **como definido** não impõe limite à pilha, e o modo roteiro aceita qualquer palavra (por exemplo, n = 100). Se o nível limitasse a pilha, a linguagem *daquele nível* seria regular; a linguagem do PDA, não.
