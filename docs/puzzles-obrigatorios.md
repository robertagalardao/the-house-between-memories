# The House Between Memories — Puzzles obrigatórios

**Status: aprovada em 20/11. O puzzle do Quarto está implementado; os outros quatro aguardam a validação do Quarto.** Ajuste na implementação: `F-Q3` fica junto à entrada da tenda (5,10), não dentro dela (o interior de 4 tiles forçaria a coleta ao sair). As 17 transições do PDA, Σ, Γ, Q e F permanecem exatamente como estão (`src/automaton/definition.js`).

---

## 1. Diagnóstico da implementação atual

**Medição.** Usei o controlador real (`GameController`) e uma busca em largura sobre as ações do jogador, do início até o estado q1:

| Medida | Resultado |
|---|---|
| Menor caminho até a Cozinha | **14 passos de tile** |
| Palavra de entrada gerada | **`qp`** (2 símbolos) |
| Objetos de exploração usados | **0** |

Ou seja: o que você viu no teste é o caminho mínimo real, não um acaso. O fragmento `F-Q1` fica a 5 tiles do ponto de partida, e a porta `D0` está do outro lado do tapete.

**Causa raiz (três pontos).**

1. **A porta lê a pilha, mas a pilha é barata.** `t3 = δ(q0, p, Q) = (q1, Q)` exige apenas *um* `Q` no topo. Como todo fragmento do cômodo está à vista, uma coleta basta. A estrutura formal está correta; o que falta é *custo de mundo* para obter o símbolo.
2. **As regras R3 e R5 impedem puzzles por construção.** R3 diz "segredos nunca abrem portas do PDA" e R5 diz "tudo o que a estratégia de aceitação precisa é alcançável sem resolver enigma". Juntas, elas garantem que o caminho obrigatório seja sempre o caminho trivial. Foi uma decisão correta para provar a vivacidade, mas ela é incompatível com a sua decisão nova. **Essas duas regras precisam ser emendadas** (seção 3). Isso é regra de *mundo*, não do autômato.
3. **O mundo não tem estado local de progresso.** Hoje só existem `collected`, `confirmed`, `notebook` e `flags` de atalho. Nenhum objeto muda o estado de outro objeto e nada "libera" algo.

**O que já serve e será reaproveitado:** o controlador como única ponte com o PDA; o fato de interações exploratórias nunca chamarem a sessão; os túneis e a tenda do Quarto; o Caderno; o validador do mundo (`EMITTING_KINDS`); as camadas de luz do renderizador.

**O que falta construir:** objetos com estado local ("mecanismos"), um *selo* nos fragmentos, uma *mão* (carregar um item por vez) e um registro automático de pistas no Caderno.

---

## 2. Princípio de projeto: o puzzle entrega a chave; a pilha abre a porta

A porta já é uma fechadura que **lê o topo da pilha**. O puzzle não precisa substituir isso: ele só controla **quando o símbolo-chave consegue chegar ao topo**.

- Todos os fragmentos de um cômodo ficam **selados** até o puzzle do cômodo ser resolvido. Selado = invisível e intocável; pisar ali nem chega a ser uma tentativa no PDA.
- Resolver o puzzle **não emite símbolo** e **não abre a porta**. Ele só libera os fragmentos.
- Coletar o fragmento emite `q`/`c`/`b`/`j` (push). Só então a porta cede, **porque o PDA permite `p`**.
- Antes do puzzle, a porta continua bloqueada pelo **próprio autômato**: em q0 o topo é `Z`, e `δ(q0, p, Z)` é indefinida; em q1 o topo é `Q`, e `δ(q1, p, Q)` é indefinida; e assim por diante. O painel mostra essa razão formal.

Isso fecha o buraco de contorno: **qualquer** fragmento do cômodo satisfaz `t3/t6/t9/t12`, então *todos* precisam estar selados. Se só o fragmento "principal" fosse selado, o jogador pegaria um "extra" e passaria sem resolver nada.

**Sótão é a exceção que confirma a regra:** não tem fragmentos a liberar. O puzzle dele *é* a própria pilha (seção 4.5).

---

## 3. Regras: o que muda e o que fica

Todas as mudanças são de **mundo**. Nenhuma toca o autômato.

| Regra | Situação | Texto novo |
|---|---|---|
| R1 (mundo derivado do estado) | **mantida** | O estado de puzzle não cria acesso a cômodo nenhum. |
| R2 (só 4 tipos emitem símbolo) | **mantida** | Mecanismos de puzzle ganham o tipo `mechanism`, que *não* emite. O validador já recusa `symbol` em tipos não emissores. |
| **R3** | **emendada → R3′** | Puzzles são obrigatórios e **liberam fragmentos** (selo); nem puzzles nem segredos emitem símbolo ou abrem portas. Quem abre porta continua sendo só `p` aceito pelo PDA. Segredos continuam opcionais. |
| R4 (janela de coleta) | **mantida, com distinção** | **Selado** (antes do puzzle: invisível, sem tentativa no PDA) é diferente de **adormecido** (depois de atravessar: tentativa bloqueada no Livre, rejeitada no Estrito). A demonstração de rejeição no Estrito continua existindo. |
| **R5** | **emendada → R5′** | Em cada estado q_k, o puzzle k é solucionável *sem segredos*, usando só informação de cômodos de índice ≤ k, **sem túneis opcionais além dos do próprio cômodo**. |
| R6 (criança indireta) | **mantida** | Todas as pistas são objetos, letra, desenho e receita. |
| R7, R8 (portas bidirecionais, atalhos) | **mantidas** | Puzzles resolvidos permanecem resolvidos ao voltar. |
| **R9 (nova): reversíveis e monótonos** | **nova** | Um puzzle resolvido nunca volta a ficar não resolvido. Nenhuma ação consome um objeto de puzzle nem cria beco sem saída: qualquer ação errada pode ser desfeita ou repetida. |
| **R10 (nova): localidade das pistas** | **nova** | Toda pista obrigatória do puzzle k está em cômodo de índice ≤ k. O grafo de dependências é acíclico (validado por teste). |

**Sem falha punitiva.** Errar nunca reinicia a partida nem mexe no PDA. O pior caso é um objeto que "não aceita ainda" ou um cronômetro que recomeça.

**Anotações automáticas.** Cada pista obrigatória lida vai para uma seção "Pistas" do Caderno. É o que torna os puzzles justos: o jogador pode reler a receita ou a lista de livros sem ter de voltar ao lugar.

**Duas peças novas, uma de cada vez:**

- **Mão.** O jogador carrega no máximo um item de puzzle (um ingrediente, um livro). Não é a pilha do PDA: não tem ordem, não tem tipo de Γ e não entra no histórico. Na interface fica rotulada "Nas mãos", separada do painel do PDA, para não confundir os dois conceitos.
- **Penumbra / vista do alto.** Efeitos visuais do renderizador (seção 4.1 e 4.4).

---

## 4. Os cinco puzzles

Cada puzzle usa **uma ideia diferente** e nasce do significado do cômodo. Todos têm tempo estimado de 1 a 3 minutos.

### 4.1 Quarto: "As janelas acesas" (imaginação)

**Ideia.** A frase do primeiro fragmento é "essa é a casa onde eu moro dentro", um desenho de casa com todas as janelas acesas. No Quarto, o jogador **acende a casa**.

**Pistas (todas no cômodo).**

- A **escrivaninha** já tem hoje "um desenho que foi começado e nunca terminado". Ele vira o objeto-chave: uma casa com 4 janelas, cada uma marcada com um pictograma pequeno (abajur, estrelinhas, lua, lanterna). **Três estão acesas e uma é só contorno**, com a letra torta "falta a minha".
- O Quarto começa em **penumbra**.

**Como se resolve.**

1. Examinar o desenho (a escrivaninha) mostra os quatro pictogramas.
2. As quatro fontes de luz estão no cômodo: **abajur** (6,1), **pisca-pisca da prateleira** (2–4,1), **cortina da janela** (8,0) e a **lanterna dentro da tenda** (3,10).
3. Três ficam à vista. A lanterna **só se alcança pelo túnel** sob a cama: é a mecânica própria do Quarto (ficar pequena de novo), e ela é obrigatória.
4. Cada luz acesa clareia o cômodo. A tenda fica visivelmente escura por dentro, o que sugere onde falta uma.

**Descoberta.** Ao acender a quarta, a penumbra some, o tapete brilha e os fragmentos **aparecem**. Eles estavam ali, escondidos pelo escuro. A casa do desenho ficou toda acesa.

**Pilha.** O puzzle não emite nada. Depois: `q` (t1: `Z → QZ`), extras `q` (t2), e `p` (t3, exige `Q` no topo). Antes: `δ(q0, p, Z)` indefinida.

**Eco no final.** No Sótão, a casa de bonecas acende um cômodo por memória devolvida. Quando o último acende, é a mesma imagem: **todas as janelas acesas**.

**Ajustes de texto nos objetos atuais.** A lanterna passa de "ainda acesa" para "apagada"; o abajur deixa de ser "nunca desligado"; a janela ganha a cortina. São quatro frases em `rooms.js`.

### 4.2 Cozinha: "Bolo de nada em especial" (pequenas alegrias)

**Ideia.** Alegria pequena, sem motivo. A receita só se completa se a pessoa tiver **paciência**.

**Pistas (todas no cômodo).**

- **Pegadas de farinha**, pequenas, atravessam o anel da cozinha até a **despensa**. Há também um segundo rastro de pegadas grandes que termina numa parede (pista falsa visível, sem efeito).
- Dentro da despensa, uma **receita com desenhos**, numerada:
  1. um ovo, 2. um pote de farinha, 3. um pote com uma estrela, 4. "nada em especial: espere".
- Os ingredientes estão em três lugares do anel (geladeira, prateleira da despensa, mesa-janela). O pote do açúcar tem a **estrela torta** na tampa.

**Como se resolve.**

1. Seguir as pegadas até a receita.
2. Pegar cada ingrediente (mão) e levá-lo à **tigela** da ilha, na ordem da receita. A tigela só aceita o próximo da ordem; fora de ordem ela simplesmente "não aceita ainda".
3. Passo 4: **ligar o forno e esperar cerca de 20 s sem abri-lo**. Se o jogador tentar abrir antes, um diálogo pergunta "Abrir agora?" (padrão: esperar). Abrir cedo só recomeça a contagem, com uma frase de humor.
4. O forno apita: sai um bolo de papel e o bilhete "Não precisava ser aniversário". Os fragmentos aparecem na ilha e na mesa.

**Significado.** O "ingrediente" 4 é **não fazer nada**. A alegria pequena é tolerar a espera.

**Pilha.** O puzzle não emite nada. Depois: `c` (t4: `Q → CQ`, ou t5 se já houver `C`), e `p` (t6, exige `C` no topo). Antes: `δ(q1, p, Q)` indefinida.

**Observação.** Os segredos C2 (pegadas) e C3 (forno) deixam de ser opcionais e viram etapas deste puzzle.

### 4.3 Biblioteca: "Devolver o que foi levado" (curiosidade)

**Ideia.** Curiosidade é **tirar as coisas do lugar para olhar**. A casa pede o oposto: **devolver**. Isso prepara a mecânica do Sótão.

**Pistas (todas no cômodo).**

- No **catálogo de fichas** (térreo), uma ficha de empréstimo: "3 livros", "nome apagado" e "devolver: quando eu crescer". Ela lista os três títulos.
- Os **três livros** estão espalhados em becos do labirinto de estantes: um guia sobre o **céu**, um sobre **jardins**, um de **receitas**.
- Cada corredor tem uma **placa de seção** (Céu, Jardim, Cozinha) e uma prateleira com um vão do tamanho de um livro.

**Como se resolve.**

1. Ler a ficha (é anotada no Caderno).
2. Achar um livro no labirinto, ler o título e levar até a **seção** correta (mão: um livro por vez).
3. Devolver os três. O último devolvido faz um ruído do outro lado: na **mesa central**, os fragmentos aparecem.
4. A porta do Jardim fica na galeria, então o jogador ainda sobe depois.

**Significado.** Curiosidade com consequência: quem levou, devolve. A ficha com nome apagado continua misteriosa; o puzzle não a explica.

**Pilha.** O puzzle não emite nada. Depois: `b` (t7: `C → BC`, ou t8), e `p` (t9, exige `B` no topo). Antes: `δ(q2, p, C)` indefinida.

**Observação.** B1 (ficha) passa a ser etapa do puzzle. B2 (roda de código) e B3 (luneta) **continuam opcionais**; B3 vira só uma dica antecipada do Jardim.

### 4.4 Jardim: "Seguir as borboletas" (liberdade)

**Ideia.** Liberdade é **ver de cima**. O Jardim é o único cômodo sem caminho único; depois do puzzle, os três fragmentos ficam em três rotas, e o jogador escolhe.

**Pistas (todas no cômodo).**

- O jardim está **seco**: três canteiros murchos (vermelho, amarelo, azul) e três **válvulas** com canos da mesma cor.
- No **balanço**, um bilhete: "Se você ainda sabe balançar, não esqueceu tudo."
- Borboletas voam entre os canteiros, mas de dentro das sebes não dá para ver a ordem.

**Como se resolve.**

1. **Segurar E no balanço** (como se empurra uma porta, sem destreza): ele sobe e a câmera mostra o jardim **do alto**. As borboletas desenham um percurso que passa pelos três canteiros em uma ordem.
2. Abrir as **válvulas nessa ordem**. Cada acerto faz o canteiro florescer. Um erro faz a água voltar e as flores murcharem de novo, sem penalidade.
3. Com os três abertos, o jardim floresce, as pedras do lago sobem e os fragmentos aparecem **nas três rotas** (balanço, ilhéu, centro das sebes).

**Significado.** A resposta nunca esteve no chão: veio de olhar de cima.

**Pilha.** O puzzle não emite nada. Depois: `j` (t10: `B → JB`, ou t11), e `p` (t12, a escada de corda, exige `J` no topo). Antes: `δ(q3, p, B)` indefinida.

**Observação.** J1 (válvulas) e J4 (borboletas) deixam de ser opcionais e viram etapas. É o puzzle mais caro de implementar (vista do alto); há um plano reserva na seção 9.

### 4.5 Sótão: "A ordem de volta" (revelação)

**Ideia.** Aqui o puzzle **é a pilha**. As lembranças só podem voltar na ordem em que a pilha as entrega: a última a entrar é a primeira a sair.

**Pistas (todas no cômodo).**

- Quatro **pedestais**, cada um com a moldura de uma memória (casinha, colher, livro, folha), sem letras.
- A **casa de bonecas** mostra os cinco cômodos apagados.
- No painel do PDA, o topo da pilha mostra o título da memória que está por cima.

**Como se resolve.**

1. Ler o topo da pilha, achar o pedestal com a moldura daquela memória e pisar nele (`J`, `B`, `C` ou `Q`).
2. Se o jogador pisar no pedestal errado, **o PDA responde**: no Livre, bloqueia e mostra `δ(q4, B, J)` indefinida; no Estrito, rejeita. O jogador aprende a regra LIFO pela própria resposta do autômato.
3. Cada devolução acende o cômodo correspondente na casa de bonecas e a lembrança correspondente é mostrada de novo.
4. Quando a pilha chega a `Z₀`, a **parede de fotografias** reage (`f`). Os cinco cômodos acesos formam o desenho do Quarto: **todas as janelas acesas**.

**Mudança no design anterior.** Os pedestais deixam de estar alinhados na ordem J, B, C, Q: com a ordem espacial igual à de devolução, não haveria o que descobrir. Eles ficam **embaralhados**, identificados só pela moldura. A casa de bonecas (S1) deixa de ser só dica e vira o painel de progresso.

**Pilha.** Pops `J`, `B`, `C`, `Q` (t13 a t16) e `f` (t17, exige `Z` no topo). É o único puzzle cujo "objeto" é a configuração da pilha.

---

## 5. Símbolos e operações de pilha

| Puzzle | Emite símbolo? | Símbolos depois | Operações | Transições | O PDA recusa antes de resolver |
|---|---|---|---|---|---|
| Quarto | não | `q`, `p` | push, keep | t1, t2, t3 | `δ(q0, p, Z)` indefinida |
| Cozinha | não | `c`, `p` | push, keep | t4, t5, t6 | `δ(q1, p, Q)` indefinida |
| Biblioteca | não | `b`, `p` | push, keep | t7, t8, t9 | `δ(q2, p, C)` indefinida |
| Jardim | não | `j`, `p` | push, keep | t10, t11, t12 | `δ(q3, p, B)` indefinida |
| Sótão | sim (é o puzzle) | `J B C Q f` | pop, keep | t13 a t17 | `δ(q4, B, J)`, `δ(q4, f, J)` etc. |

**Como a pilha influencia o desbloqueio, em três níveis:**

1. **A fechadura lê o topo.** `p` só tem transição se o topo for o símbolo do cômodo.
2. **O puzzle controla a chave, não a fechadura.** A única forma de colocar o símbolo no topo é resolver.
3. **No Sótão, a pilha é o mecanismo:** `f` só funciona com `Z₀` no topo, e cada pedestal só reage ao topo.

---

## 6. Verificação contra a definição formal e as regras

| Item | Resultado |
|---|---|
| Q, Σ, Γ, δ, q0, Z0, F | **idênticos**. Nenhum arquivo de `src/automaton/` muda. |
| 17 transições, determinismo, sem λ | **inalterados** |
| Linguagem L(M) = { qⁿ¹ p cⁿ² p bⁿ³ p jⁿ⁴ p Jⁿ⁴ Bⁿ³ Cⁿ² Qⁿ¹ f \| nᵢ ≥ 1 } | **inalterada**. O jogo só gera um *subconjunto* de prefixos de L(M); nunca uma palavra que o PDA rejeite no Livre. |
| Prova de não regularidade | **inalterada** (depende só de L) |
| Prova de vivacidade (`vivacidade-pda.md`) | **vale para o PDA**. Para o mundo é preciso mostrar que os puzzles não criam beco sem saída (lema abaixo). |
| `docs/pda.jff`, `docs/transicoes.md`, 9 exemplos | **inalterados**. Os 80 testes continuam válidos sem edição. |
| R1, R2, R4, R6, R7, R8 | **mantidas** (R2 e R4 com os esclarecimentos da seção 3) |
| R3, R5 | **emendadas** (R3′, R5′) |

**Lema (vivacidade do mundo).** Seja o estado do mundo W = (configuração do PDA, puzzles resolvidos, mão). A partir de qualquer W alcançável, a aceitação ainda é alcançável.

*Esboço.* (a) Puzzles são monótonos e reversíveis (R9), então nenhuma ação os torna insolúveis. (b) Cada puzzle k é solucionável a partir de qualquer posição em q_k, sem depender do conteúdo ou do tamanho da pilha, porque não lê nem consome pilha (R5′, R10). (c) Depois de resolvido, todos os fragmentos de q_k ficam disponíveis e a estratégia σ de `vivacidade-pda.md` se aplica sem mudança. (d) O limite de passos do **PDA** continua |pilha| + 12; o que cresce é apenas o número de movimentos de mundo, que não entra na prova. Isto será conferido por teste, não só por argumento (seção 8).

**Limite honesto que precisa ser dito na apresentação.** O PDA **não verifica puzzles**. Ele reconhece a estrutura de ordem e contagem da palavra. Quem decide *quando* um símbolo pode ser gerado é o mundo. Por isso o **modo Roteiro** aceita `qpcpbpjpJBCQf` sem puzzle: o roteiro entrega palavras direto ao reconhecedor, enquanto o jogo só consegue produzi-las depois de resolver os puzzles. Isso é coerente (reconhecedor ≠ gerador), mas convém dizê-lo antes que alguém pergunte.

---

## 7. É necessária alguma mudança na definição formal? **Não.**

Considerei duas alternativas que **mudariam** o modelo e recomendo **rejeitá-las**:

**Alternativa B: símbolo de "puzzle resolvido".** Criar um `s` e estados selados/abertos (q0ˢ, q0 …). Caberiam exatamente 10 estados (o máximo) e +4 transições; L(M) passaria a conter `s` antes de cada `p`.

- A favor: a resolução aparece na palavra e no JFLAP.
- Contra: o PDA continua não verificando nada (quem emite `s` é o mundo), então o ganho é só de notação. Custa refazer as provas de vivacidade e não regularidade, o `.jff`, a tabela, os 9 exemplos e os 80 testes, a 7 dias do prazo, e altera um modelo que você aprovou duas vezes.

**Alternativa C: portas que exigem 2 ou mais fragmentos** (por exemplo `δ(q1, p, CC)`). Em um PDA, ler duas posições da pilha exige estados extras ou transições com λ, o que quebra o determinismo sem λ que você aprovou.

**Conclusão:** o design funciona com o modelo como está. Se você quiser a Alternativa B mesmo assim, é uma decisão sua e eu refaço as provas antes de qualquer código.

---

## 8. Testes propostos (todos novos; os 80 atuais não mudam)

1. **Sem contorno.** Para cada cômodo, com o puzzle não resolvido, explorar todos os tiles alcançáveis: nenhum símbolo de coleta do cômodo pode ser emitido e `p` é bloqueado pelo PDA.
2. **Solucionável.** Uma solução roteirizada por puzzle, executada pelo controlador real, leva até o estado seguinte.
3. **Reversível (R9).** Ações aleatórias de puzzle, seguidas da solução, sempre resolvem.
4. **Localidade (R10).** O validador verifica que cada pista referencia cômodo de índice ≤ k e que o grafo é acíclico.
5. **Selo.** Fragmentos selados não aparecem em `visibleObjects` nem geram tentativa no PDA; o Estrito não rejeita por tocar num selado.
6. **Regressão formal.** Os 80 testes existentes passam sem edição, e a definição continua idêntica ao `.jff`.
7. **Atualização de um teste existente.** O teste "R5: sem segredos nem túneis…" (`world.test.js`, linha 259) passa a ser R5′ (a lanterna exige o túnel); a expectativa muda, o motor não.

---

## 9. Impacto, prazo e cortes

**Peças comuns (fazer primeiro):** estado de puzzle e selo no controlador, tipo `mechanism`, mão, registro de pistas, penumbra, validador R9/R10, testes 1 a 5. **1 dia**.

**Cronograma revisado (hoje é 19/11; entrega 26/11 23:59):**

| Data | Entrega |
|---|---|
| 20/11 | Peças comuns + puzzle do Quarto, para você validar o padrão |
| 21/11 | Cozinha real (anel, pegadas, forno) |
| 22/11 | Biblioteca (dois mapas, livros, fichário) |
| 23/11 | Jardim (balanço e vista do alto, válvulas) |
| 24/11 | Sótão, final, Caderno, salvamento |
| 25/11 | Polimento, README, GitHub Pages, testes finais |
| 26/11 | Folga e ensaio |

**É um prazo apertado.** Cortes em ordem: (1) segredos ☆ (já eram cortáveis); (2) a pista falsa das pegadas grandes na Cozinha; (3) B2/B3 (opcionais); (4) **plano reserva do Jardim**: no lugar da vista do alto, a ordem das borboletas aparece num bilhete preso ao balanço (puzzle fica mais fraco, custo cai bastante).

**Páginas do Caderno.** C2, C3, B1, J1 e J4 deixam de ser segredos e viram etapas. Ficam **10 ★ opcionais e 8 ☆ opcionais** (antes 14 e 9).

---

## 10. Decisões pedidas

1. **Princípio do selo** (seção 2), sem mudança formal. Aprova?
2. **Emendas R3′ e R5′ e regras novas R9 e R10** (seção 3). Aprova?
3. **Os cinco puzzles** (seção 4). Aprova, ou quer trocar algum? Se trocar, diga o cômodo e eu repenso a ideia.
4. **Sótão com pedestais embaralhados** em vez de alinhados (muda um detalhe do design anterior). Aprova?
5. **Jardim:** vista do alto (recomendado) ou plano reserva simples, já pensando no prazo?
6. **Alternativa B** (símbolo `s`) está **rejeitada** por padrão. Confirma?
