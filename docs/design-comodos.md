# The House Between Memories — Design dos cinco cômodos

Documento para aprovação. **Nenhum mapa foi implementado.** Os croquis abaixo são esquemas de intenção, não mapas finais. O PDA (`docs/transicoes.md`) não foi alterado: este design só usa as 17 transições existentes.

---

## 0. Resumo em uma página

| | Quarto | Cozinha | Biblioteca | Jardim | Sótão |
|---|---|---|---|---|---|
| Estado do PDA | q₀ | q₁ | q₂ | q₃ | q₄ |
| Identidade | imaginação | pequenas alegrias | curiosidade | liberdade | revelação |
| Estrutura espacial | compacto, de **bolsos** e túneis | **anel** em volta de uma ilha | **dois andares**, labirinto de estantes | **aberto**, sem caminho único | **salão-linha do tempo** |
| Câmera | 1 tela, zoom alto | 1 tela | 2 mapas (térreo e galeria) | mapa grande com rolagem | mapa longo, rolagem horizontal |
| Mecânica própria | túneis que "encolhem" a personagem | rastro de pegadas e forno cronometrado | catálogo, roda de código, luneta | válvulas e água, cápsula do tempo | devolução em ordem espacial, luz que se move |
| Fragmentos (símbolo) | 1 a 3 (`q`) | 1 a 3 (`c`) | 1 a 3 (`b`) | 1 a 3 (`j`) | pedestais (`J B C Q`) e fotografias (`f`) |
| Segredos (sem símbolo) | 5 | 5 | 5 | 5 | 3 |

Total: **23 páginas de caderno**, das quais 14 são núcleo e 9 são extras que podem ser cortados se o prazo apertar (seção 8).

---

## 1. Regras de ouro (valem para todos os cômodos)

**R1. O mundo é função do estado do PDA.** Um cômodo é acessível se, e somente se, o estado do PDA já o alcançou: Quarto sempre, Cozinha a partir de q₁, Biblioteca a partir de q₂, Jardim a partir de q₃, Sótão a partir de q₄. Nenhuma passagem física, atalho ou segredo leva a um cômodo ainda bloqueado. Não existe flag de "porta aberta" independente do autômato.

**R2. Só quatro tipos de objeto emitem símbolo de entrada.**

| Objeto | Símbolo | Evento |
|---|---|---|
| Fragmento de memória | `q` `c` `b` `j` (conforme o cômodo) | pisar nele |
| Porta-fronteira (ou escada de corda, no Jardim) | `p` | empurrar por cerca de 0,4 s (anel de progresso) |
| Pedestal do sótão | `J` `B` `C` `Q` | pisar nele |
| Parede de fotografias | `f` | pisar nela |

Todo o resto (bilhetes, desenhos, mecanismos, túneis, atalhos, enigmas) **nunca chama o PDA** e nunca altera a pilha.

**R3′ (emenda aprovada em 20/11). Puzzles liberam fragmentos; nem puzzles nem segredos emitem símbolo ou abrem portas.** Cada cômodo tem um puzzle obrigatório (`docs/puzzles-obrigatorios.md`); enquanto ele não é resolvido, TODOS os fragmentos do cômodo ficam **selados** (invisíveis e intocáveis, sem tentativa no PDA). Resolver não emite símbolo e não abre a porta: quem abre é o `p` aceito pelo PDA, depois da coleta. O Caderno continua sendo um conjunto comum (a ordem não importa), não é a pilha, e os segredos continuam opcionais.

**R4. Fragmentos têm janela de coleta.** Um fragmento do cômodo k só produz efeito enquanto o estado é q_k. Depois que a passagem seguinte abre, os fragmentos restantes ficam **inertes**: esmaecidos e marcados como "adormecidos". Pisar neles no modo **Livre** é bloqueado, sem alterar o PDA, e mostra a razão formal (por exemplo, `δ(q₂, q, B) indefinida`). No modo **Estrito**, o símbolo é emitido e a execução é rejeitada, o que serve para demonstrar rejeição no modo aventura.

**R5′ (emenda aprovada em 20/11). Solvabilidade sem segredos.** Em cada estado q_k, o puzzle k é solucionável sem segredos, usando só pistas de cômodos de índice ≤ k e os caminhos do próprio cômodo (inclusive túneis). Depois dele, tudo o que a estratégia de aceitação precisa (um fragmento, a passagem, os pedestais, as fotografias) é alcançável. Os segredos só guardam extras (seção 7 e `docs/vivacidade-pda.md`).

**R9 (nova). Puzzles monótonos e reversíveis.** Um puzzle resolvido nunca volta a ficar não resolvido; nenhuma ação consome um objeto de puzzle nem cria beco sem saída. O estado do puzzle é derivado do conjunto de mecanismos acionados.

**R10 (nova). Localidade das pistas.** Toda pista obrigatória do puzzle k está em cômodo de índice ≤ k (grafo de dependências acíclico), validada em `World.validate()`.

**R4 (esclarecimento).** *Selado* (antes do puzzle) não é *adormecido* (depois de atravessar a porta): só o adormecido gera tentativa no PDA (bloqueada no Livre, rejeitada no Estrito).

**R6. Presença indireta da criança.** Não há personagem, fantasma ou voz da criança. Ela existe em objetos, letra, desenhos, bilhetes e receitas. Os bilhetes não têm nome. A única assinatura é uma estrela torta de cinco pontas, que se repete em todos os cômodos (seção 5).

**R7. Portas de fronteira têm duas fases e, depois de abertas, valem nos dois sentidos.**

| Fase | Quando | O que o jogador pode fazer | Símbolo / efeito no PDA |
|---|---|---|---|
| **Fechada** | `índice(estado) ≤ fronteira` da porta | empurrar, **só pelo lado do cômodo de origem** (a fronteira) | a **primeira travessia** emite `p` e muda o estado (t3, t6, t9, t12) |
| **Aberta** | `índice(estado) > fronteira` | atravessar nos **dois sentidos, quantas vezes quiser** | **nenhum símbolo**; estado e pilha intactos |

A fase é **derivada do estado** (R1): `aberta ⇔ índice(estado) > fronteira da porta`. Não existe variável de "porta aberta" fora do autômato. Andar por cômodos já abertos também é livre. A posição do jogador não faz parte do PDA.

**R8. Atalhos nunca geram símbolo e só conectam ambientes já acessíveis.** Um atalho tem um estado mínimo e vale `índice(estado mínimo) ≥ índice de cada cômodo que ele liga`; além disso, só funciona depois de aberto do lado onde o mecanismo é descoberto. O validador do mundo (`validateWorld`) recusa dados que violem isso, e um teste de alcançabilidade confirma que, em cada estado, só os cômodos permitidos são alcançáveis.

---

## 2. A casa: topologia e atalhos

```
 Quarto --D0-- Cozinha --D1-- Biblioteca(térreo)
                 |  ^           |  escada
                 |  |           Biblioteca(galeria) --D2-- Jardim --D3(escada de corda)-- Sótão
                 |  +--- passa-pratos (atalho Biblioteca > Cozinha)        |
                 +------- portão dos fundos (atalho Jardim > Cozinha)      |
 Quarto <-- armário com fundo falso (atalho Sótão > Quarto) ---------------+
```

Portas D0 a D3 são as fronteiras do PDA (transições t3, t6, t9, t12). Pela R7, cada uma é empurrada uma vez (a primeira travessia, que emite `p`) e depois pode ser atravessada **nos dois sentidos, sem símbolo**. Os três atalhos são exploratórios (R8): só existem entre cômodos já acessíveis, e cada um precisa ser **aberto do lado onde o jogador descobre o mecanismo**:

| Atalho | Liga | Existe quando | Abre-se por |
|---|---|---|---|
| Portão dos fundos | Jardim ↔ Cozinha | estado ≥ q₃ | trinco no lado do Jardim (segredo J5) |
| Passa-pratos | Biblioteca ↔ Cozinha | estado ≥ q₂ | alavanca no lado da Biblioteca (segredo B4) |
| Armário com fundo falso | Sótão ↔ Quarto | estado q₄ | painel no lado do Quarto (segredo Q5) |

---

## 3. Os cinco cômodos

### 3.1 Quarto: "O Ninho" (q₀, imaginação e infância)

**Personalidade.** Pequeno, quente, desarrumado de um jeito carinhoso. Lavanda, creme, amarelo-manteiga; luz de abajur. Tudo parece um pouco pequeno demais para a protagonista. É o único cômodo em que ela precisa se **abaixar**: os túneis a reduzem de escala, como se fosse pequena de novo.

**Estrutura.** *Bolsos*: um salão pequeno e quatro "esconderijos" ligados por túneis. Tela única, zoom alto, sensação de aconchego.

```
+--------------------------------------------+
| (1)prateleira   (2)janela     (3)armário   |
|                                            |
| (4)cama    .   .   [F1]   .   .            |
| (4)cama    .   tapete  .   .   .   [D0]>   |
|  (A)vão    .   .   .   (5)escrivaninha     |
|            .   [F2]atrás da cadeira        |
| (B)tenda[F3]   (6)mural de desenhos        |
+--------------------------------------------+
  A <-> B: túnel sob a cama até dentro da tenda
```

**Caminhos e obstáculos.** O tapete é o centro; a cama e a escrivaninha formam um corredor estreito; o túnel A↔B é a única forma de chegar à tenda (um obstáculo que vira passagem). A cadeira obriga a contornar a escrivaninha.

**Interações que emitem símbolo**

| Obj. | O quê | Símbolo |
|---|---|---|
| F1 | desenho de uma casa com todas as janelas acesas (no tapete, bem visível) | `q` |
| F2 | boneco de pano (atrás da escrivaninha) | `q` |
| F3 | estrela de papel (dentro da tenda) | `q` |
| D0 | porta com marcas de altura no batente | `p` (exige `Q` no topo: t3) |

Os três fragmentos ficam selados até o puzzle "As janelas acesas" (R3′); depois, qualquer um basta para avançar. Os outros ficam adormecidos depois de D0. F3 (a estrela) fica junto à entrada da tenda, FORA dela: o interior tem só 4 tiles (chegada, boca do túnel, lanterna e um livre) e um fragmento ali forçaria a coleta ao sair.

**Exploração (sem símbolo)**

| ID | Onde | O que acontece | Recompensa | Tier |
|---|---|---|---|---|
| Q1 | cama | o bilhete sob o travesseiro: primeira voz | página | ★ |
| Q2 | batente de D0 | marcas de altura com idades; a última marca não tem idade, só um ponto; três números estão circulados | página + 3 números (cofre da Biblioteca, B5) | ★ |
| Q3 | mural | quatro desenhos (cozinha, livro, árvore, telhado) com números 1 a 4 rabiscados: a **ordem** | página + ordem dos ícones (cápsula do Jardim, J2) | ★ |
| Q4 | prateleira | caixa de música trancada: pede uma melodia de quatro notas; as notas vêm da Cozinha (C5) | página ("Eu fingia que não tinha medo do escuro. Você ainda finge?") | ☆ |
| Q5 | armário | fundo falso que só se abre depois do bilhete do baú do Sótão (S2); atrás, uma escada: o atalho Sótão ↔ Quarto | página + atalho | ☆ |

**Porta e PDA.** D0 treme se o topo da pilha for Z₀: a fechadura tem a **forma do fragmento que falta** (um recorte de casinha). Com um `Q` no topo, empurrar leva a q₁ (t3). Em q₁ em diante, F2 e F3 ficam inertes.

**Revisita.** Em q₁ ou depois, o Quarto continua explorável: os segredos Q1 a Q5 não dependem do estado. Q3 e Q2 são **ponto de partida** para segredos de outros cômodos; Q4 e Q5 só se resolvem **depois**, com informação trazida de fora (por isso o Quarto é o cômodo que mais vale revisitar).

---

### 3.2 Cozinha: "A Confeitaria" (q₁, pequenas alegrias)

**Personalidade.** Tem cheiro de coisa boa e luz de fim de tarde. Rosa-pêssego, menta, creme. É o cômodo mais *alegre*, com humor: bilhetes engraçados, receitas absurdas. Foco em **rastros** e **tempo**: as pegadas de farinha de alguém pequeno, um bolo que precisa de paciência.

**Estrutura.** *Anel*: uma ilha central cria um circuito que se pode percorrer nos dois sentidos, com uma porta vai-e-vem para a despensa e um passa-pratos. Tela única.

```
+-----------------------------------------------+
| (1)fogão  (2)pia  (3)geladeira  (4)forno      |
|                                               |
| (5)despensa      [ ILHA ][F1]        [D1]>     |
|  vai-e-vem[F3]   [ ILHA ]                     |
|                                               |
| >entrada  (6)mesa-janela[F2]   (7)passa-pratos|
|                                (8)porta dos fundos (trancada por fora) |
+-----------------------------------------------+
```

**Caminhos e obstáculos.** O anel obriga escolhas de percurso; a despensa é um beco escuro de uma só entrada; a mesa fica no "lado de trás" do anel; a porta dos fundos está visível mas **trancada por fora** (pista de que existe outro caminho).

**Interações que emitem símbolo**

| Obj. | O quê | Símbolo |
|---|---|---|
| F1 | colher de pau na ilha | `c` |
| F2 | pedaço de receita rasgada na mesa | `c` |
| F3 | pote de açúcar na despensa | `c` |
| D1 | porta de vidro fosco, fechadura em forma de colher | `p` (exige `C` no topo: t6) |

**Exploração (sem símbolo)**

| ID | Onde | O que acontece | Recompensa | Tier |
|---|---|---|---|---|
| C1 | geladeira | mural de ímãs e lista de "coisas boas de hoje" | página | ★ |
| C2 | chão | **pegadas de farinha** pequenas que levam do anel à despensa, a um compartimento atrás dos potes | página | ★ |
| C3 | forno | a receita "bolo de nada em especial" manda esperar o forno apitar **sem abrir** (cerca de 20 s reais); ao apitar, o bolo de papel e o bilhete "Não precisava ser aniversário" | página | ★ |
| C4 | despensa | receita escrita no **alfabeto cifrado**: só se lê com a roda de código da Biblioteca (B2) | página (a receita completa) | ☆ |
| C5 | porta da despensa (lado de dentro) | receita com quatro desenhos de notas musicais: **a melodia da caixa de música do Quarto (Q4)** | página + melodia | ☆ |

**Porta e PDA.** Empurrar D1 sem `C` no topo é bloqueado (em q₁ o topo é `Q` até a primeira coleta: δ(q₁, p, Q) indefinida). Depois de D1, F1 a F3 ficam inertes; o anel, o forno e as pegadas continuam utilizáveis.

**Revisita.** A Cozinha é o **nó** da casa: os dois atalhos (portão dos fundos e passa-pratos) chegam a ela, e C4 e C5 só resolvem com informação de fora (B2 e o Quarto). A porta dos fundos só pode ser destrancada pelo lado do Jardim (a partir de q₃), então até lá ela é só uma pista.

---

### 3.3 Biblioteca: "O Labirinto de Estantes" (q₂, curiosidade)

**Personalidade.** Silenciosa, em penumbra, com poças de luz sobre as mesas. Verde-musgo, azul-noite, dourado fosco. É o cômodo de **informação**: quase tudo aqui é pista para outro lugar. Ritmo mais lento, mais leitura.

**Estrutura.** *Dois andares como dois mapas*: o térreo é um labirinto de estantes em serpentina; a galeria é uma passarela em anel sobre o térreo, com a luneta e a porta do Jardim. Verticalidade é a característica própria (nenhum outro cômodo tem dois níveis).

```
TÉRREO                                   GALERIA
+--------------------------------+       +--------------------------------+
|E E E E E E E E E E E E E E (e) |       |(luneta)   .   .   .   [F2]     |
| .  .  .  .  .  .  .  .  . E   |       |=====passarela em anel==========|
|E E E E E E E E E E E . E E E   |       |   .   .  [alavanca]  .  .  [D2]>|
| .  .  .  .  .  .  .  .  .  .  |       +--------------------------------+
|E . E E E E E E E E E E E E     |       (e) = escada térreo <-> galeria
| .  .  .  [mesa central][F1] [F3]beco |
+--------------------------------+
```

**Caminhos e obstáculos.** Corredores de estantes com becos sem saída; a serpentina obriga a ir e voltar; a escada é o único acesso à galeria; a porta do Jardim fica na galeria, então **avançar exige subir**.

**Interações que emitem símbolo**

| Obj. | O quê | Símbolo |
|---|---|---|
| F1 | livro de capa de couro na mesa central | `b` |
| F2 | marcador de página na galeria | `b` |
| F3 | página solta no beco sem saída do labirinto | `b` |
| D2 | porta de vidro para a varanda, fechadura em forma de livro | `p` (exige `B` no topo: t9) |

**Exploração (sem símbolo)**

| ID | Onde | O que acontece | Recompensa | Tier |
|---|---|---|---|---|
| B1 | catálogo de fichas | ficha de empréstimo com **nome apagado** e "devolver: quando eu crescer" | página | ★ |
| B2 | estante (livro fora do lugar) | um livro saliente esconde um nicho com a **roda de código** (usada em C4) | página + roda | ★ |
| B3 | galeria | a luneta mostra o Jardim: o **caminho do labirinto de sebes** e a posição das válvulas | página + mapa (ajuda J1/F3 do Jardim) | ★ |
| B4 | galeria | alavanca que abre o **passa-pratos** para a Cozinha | página + atalho | ☆ |
| B5 | mesa central | gaveta com cadeado de 3 números: **os 3 números circulados no batente do Quarto (Q2)** | página (um "diário de leitura") | ☆ |

**Porta e PDA.** D2 só cede com `B` no topo (t9). Como a porta está na galeria, o jogador sempre passa por F2. F1 a F3 ficam inertes depois de D2, mas B1 a B5 não dependem do estado.

**Revisita.** B2 e B3 dão a roda e o mapa que outros cômodos pedem (C4, labirinto do Jardim); B5 pede a informação do Quarto. É o cômodo que mais **distribui** pistas.

---

### 3.4 Jardim: "O Quintal sem Cerca" (q₃, liberdade)

**Personalidade.** Ar livre, vento, borboletas. Verde-limão, azul-céu, rosa. O único cômodo **sem caminho único**: o objetivo (a árvore) pode ser alcançado por três rotas, e nada é obrigatório além de uma coleta e a árvore. É onde a casa "respira".

**Estrutura.** *Aberto*: mapa grande com rolagem e três regiões: sebes (oeste), lago com ilhéu (leste) e a árvore velha (norte).

```
+-----------------------------------------------------+
|     (árvore)[D3 escada de corda]        (galpão)    |
|                                                     |
| sebes (labirinto)[F3]      ~~~ lago ~~~ ilhéu[F2]   |
|   .    .    .      trilha central      V1  V2  V3   |
|                                                     |
| (balanço)[F1]    >entrada (da Biblioteca)   (5)portão|
+-----------------------------------------------------+
V1..V3 = válvulas que erguem pedras no lago
```

**Caminhos e obstáculos.** A trilha central vai direto à árvore (rota segura). Pelas sebes há uma rota mais longa, com becos; pelo lago, as pedras só aparecem depois das válvulas. Nenhuma rota é obrigatória (R5).

**Interações que emitem símbolo**

| Obj. | O quê | Símbolo |
|---|---|---|
| F1 | folha dourada ao lado do balanço (visível da entrada) | `j` |
| F2 | semente no ilhéu do lago (exige as 3 válvulas) | `j` |
| F3 | pétala no centro do labirinto de sebes | `j` |
| D3 | escada de corda na árvore; é "soltá-la" que leva ao sótão | `p` (exige `J` no topo: t12) |

**Exploração (sem símbolo)**

| ID | Onde | O que acontece | Recompensa | Tier |
|---|---|---|---|---|
| J1 | três válvulas | acionar as três ergue as pedras até o ilhéu (a luneta da Biblioteca mostra onde estão) | página (um bilhete sob a pedra do ilhéu) | ★ |
| J2 | raízes da árvore | cápsula do tempo com 4 ícones: a combinação é a **ordem do mural do Quarto (Q3)**; dentro, a carta "Para a eu de depois" | página (**a revelação mais explícita antes do sótão**) | ★ |
| J3 | balanço | bilhete preso à corrente: "Se você ainda sabe balançar, não esqueceu tudo." | página | ★ |
| J4 | por toda parte | borboletas voam até pontos escondidos; seguir uma leva a um banco com um desenho de sol | página | ☆ |
| J5 | portão dos fundos | trinco do lado de dentro: abre o atalho para a **Cozinha** | página + atalho | ☆ |

**Porta e PDA.** D3 exige `J` no topo (t12). Escada de corda é o "empurrar passagem": o jogador a solta e sobe. Depois disso F1 a F3 ficam inertes, mas o jardim inteiro continua acessível (J1 a J5).

**Revisita.** J2 só se resolve com a ordem lida no Quarto; J1 e o labirinto são mais fáceis com o mapa da luneta; o jardim é o ponto de passagem do atalho para a Cozinha.

---

### 3.5 Sótão: "A Linha do Tempo" (q₄, identidade e revelação)

**Personalidade.** Teto inclinado, vigas, varais de fotografias, poeira dourada na luz da janela. Silêncio. Branco-quente, sépia suave, azul-noite. É o cômodo **mais calmo e menos obstruído**: não é para resolver, é para atravessar.

**Estrutura.** *Linha do tempo*: um salão longo e estreito. A esquerda é o "agora" (entrada pela janela da árvore); a direita é o "antes" (a parede de fotografias). Os quatro pedestais estão alinhados na **ordem de devolução**: J, B, C, Q. Caminhar para a direita é voltar no tempo, e a ordem espacial **é** a ordem LIFO.

```
AGORA <------------------------------------------------------------> ANTES
(janela/escada)  baú   casa de   janela de   [Ped J] [Ped B] [Ped C] [Ped Q]  [PAREDE f]
 alçapão(Q5)           bonecas    luz        varais de fotografias acima
```

**Caminhos e obstáculos.** Quase nenhum: os varais pendem e se afastam ao passar. Cada pedestal tem espaço dos dois lados, para poder sair e **pisar de novo** quando houver mais de um fragmento do mesmo tipo.

**Interações que emitem símbolo**

| Obj. | O quê | Símbolo |
|---|---|---|
| Pedestal J / B / C / Q | devolver o fragmento do topo (o quadro de fotografia daquele pedestal acende) | `J` / `B` / `C` / `Q` (t13 a t16) |
| Parede de fotografias | só reage com a pilha em Z₀ | `f` (t17) |

**Exploração (sem símbolo)**

| ID | Onde | O que acontece | Recompensa | Tier |
|---|---|---|---|---|
| S1 | casa de bonecas | miniatura da casa: cada cômodo acende conforme as páginas encontradas; os apagados dão **dicas** do que falta | página + sistema de dicas | ★ |
| S2 | baú de brinquedos | bilhete "olhe atrás do armário" (abre a pista Q5 no Quarto) | página | ★ |
| S3 | janela de luz | o feixe de sol percorre o chão em ciclo de cerca de 60 s e revela um desenho de giz | página | ☆ |

**Porta e PDA.** O Sótão só existe no estado q₄ (R1). Em q₄ só há devoluções: cada pedestal só reage ao símbolo do **topo** (t13 a t16), e `f` só reage com Z₀ no topo (t17).

**Revisita.** Em q₄ o jogador pode sair e explorar a casa antes de terminar. O final acontece só quando ele pisa na parede de fotografias; a escolha é dele.

---

## 4. Rede de pistas entre cômodos

```
Quarto Q2 (3 números) ──────────────► Biblioteca B5 (gaveta)
Quarto Q3 (ordem dos ícones) ───────► Jardim J2 (cápsula do tempo)
Biblioteca B2 (roda de código) ─────► Cozinha C4 (receita cifrada)    ◄── volta
Biblioteca B3 (luneta, mapa) ───────► Jardim (labirinto, válvulas)
Cozinha C5 (melodia) ───────────────► Quarto Q4 (caixa de música)     ◄── volta
Sótão S2 (olhe atrás do armário) ───► Quarto Q5 (fundo falso)         ◄── volta
Sótão S1 (casa de bonecas) ─────────► dicas para qualquer segredo que falte
```

Três setas voltam a cômodos anteriores (C4, Q4, Q5): é por elas que **vale a pena revisitar** mesmo com os fragmentos já inertes. Os atalhos (seção 2) mantêm essas voltas curtas.

---

## 5. Narrativa indireta

**Escada de revelação.** O que a protagonista (e o jogador) entende, cômodo a cômodo:

| Cômodo | O que a casa "diz" | O que o jogador percebe |
|---|---|---|
| Quarto | bilhetes sem nome, calorosos | alguém que conhece a casa e espera visita |
| Cozinha | humor, receitas absurdas, pegadas pequenas | quem escreve é jovem |
| Biblioteca | alfabeto secreto, ficha de nome apagado | quem escreve esconde coisas para alguém |
| Jardim | cápsula "Para a eu de depois" | **é ela mesma**, ainda como suspeita |
| Sótão | fotografias, o final | confirmação e sentido: a casa é a mente |

**Regras de voz.** Frases curtas, concretas, um pouco engraçadas; nada de melodrama. Nunca dizem "criança" nem "eu era". A voz deixa pedidos pequenos ("devolver: quando eu crescer"). Exemplos de tom (rascunhos): *"Se você achou isso, é porque procurou embaixo das coisas. Eu sabia que ia procurar."*; *"Não precisava ser aniversário."*; *"Os dois valem."*

**A estrela torta.** O mesmo risco de cinco pontas aparece como detalhe em cada cômodo (no batente, na geladeira, no catálogo, no tronco e na parede de fotografias). No sótão se revela como assinatura. A frase final do enunciado fica **exatamente** como foi dada.

**Memória nos fragmentos.** Cada fragmento mostra uma lembrança curta ao ser coletado e a **mesma** lembrança ao ser devolvido, e o quadro daquele pedestal acende. Como a devolução é LIFO, as lembranças voltam do mais recente ao mais antigo, e a última devolvida (Q) é a mais antiga, a da infância. Detalhe técnico: o jogo mantém uma lista paralela de lembranças, atualizada **só** quando o PDA aplica o passo, e um teste confere que a sequência de tipos dela é idêntica à pilha do PDA.

---

## 6. Tabela mestre: o que gera símbolo

| Interação | Emite símbolo? | Efeito no PDA | Se não há transição |
|---|---|---|---|
| Pisar em fragmento do cômodo atual | sim: `q` `c` `b` `j` | push (t1, t2, t4, t5, t7, t8, t10, t11) | n/a: sempre definida no próprio cômodo |
| Pisar em fragmento de cômodo anterior (inerte) | sim, tentativa | nenhum | Livre: bloqueia; Estrito: rejeita |
| Empurrar a porta-fronteira | sim: `p` | manutenção (t3, t6, t9, t12) | Livre: bloqueia; Estrito: rejeita |
| Pisar em pedestal | sim: `J` `B` `C` `Q` | pop (t13 a t16) | Livre: bloqueia; Estrito: rejeita |
| Pisar na parede de fotografias | sim: `f` | t17 | Livre: bloqueia; Estrito: rejeita |
| Andar, contornar, abaixar nos túneis | não | nenhum | n/a |
| Ler bilhetes, desenhos, fichas, mural | não | nenhum | n/a |
| Mecanismos (válvulas, alavancas, forno, cadeados, cápsula, roda) | não | nenhum | n/a |
| Passar por porta já aberta ou usar atalho | não | nenhum | n/a |

**Portas "falam" o PDA.** Quando o bloqueio vem do autômato, o jogo mostra duas camadas: uma frase no mundo ("a porta não cede: falta algo para levar daqui") e, no painel do PDA, a razão formal (`δ(q₁, p, Q) indefinida`). A fechadura tem a **forma do fragmento exigido** (casinha, colher, livro, folha).

**Confirmação de passagem.** Na primeira vez que o jogador empurra cada porta-fronteira com a transição definida, o jogo avisa uma vez: "Ao atravessar, as lembranças que sobrarem aqui adormecem." Isso é só interface; o símbolo `p` é emitido depois da confirmação.

---

## 7. Revisitar sem quebrar o autômato

1. **O PDA não guarda posição.** A configuração é (estado, pilha). Andar para trás não a altera.
2. **Portas abertas são derivadas e bidirecionais.** `porta_k está aberta ⇔ índice(estado) > k`. Não existe outra variável de "porta aberta". Depois da primeira travessia (que emitiu `p`), voltar e ir de novo pela mesma porta não gera símbolo e não altera estado nem pilha.
3. **Atalhos respeitam R1.** Cada atalho liga dois cômodos já acessíveis, então nenhum cômodo bloqueado fica alcançável. Teste previsto: para cada estado do PDA, busca em largura nos mapas a partir do ponto inicial deve alcançar exatamente os cômodos permitidos.
4. **Solvabilidade (R5).** Teste previsto: para cada estado, os objetos que a estratégia σ de `docs/vivacidade-pda.md` usa são alcançáveis a partir de qualquer posição sem passar por segredos.
5. **Segredos nunca chamam o PDA.** Teste previsto: só os quatro tipos de objeto da R2 possuem o campo `emite`; um espião no motor confirma que interações exploratórias não o invocam.
6. **Salvamento por replay.** O progresso grava a palavra de entrada aceita (ou aplicada) e as flags de segredos, e ao carregar a palavra é reexecutada pelo mesmo motor. Se o replay falhar, o arquivo é descartado. Leituras e escritas de `localStorage` ficam em try/catch.
7. **Troca de modo.** O jogador pode alternar Livre e Estrito entre ações; a sessão aceita o modo por tentativa. Após rejeição no Estrito, só resta reiniciar (a sessão para).
8. **Depois do final.** Opcional (P2): ao terminar, "Voltar à casa" reabre o mundo em exploração livre (a sessão está em "aceita" e qualquer tentativa de símbolo é ignorada). Os segredos continuam disponíveis e há botão de reiniciar.

---

## 8. Escopo, riscos e prazo

**Tiers.** ★ = núcleo (14 páginas: Q1–Q3, C1–C3, B1–B3, J1–J3, S1–S2). ☆ = extra (9 páginas: Q4–Q5, C4–C5, B4–B5, J4–J5, S3). Se o prazo apertar, corto ☆ na ordem inversa de dependências: primeiro S3, J4, depois as voltas (C4, Q4, Q5), os atalhos por último, porque os atalhos reduzem o trajeto de volta.

**Prazo (hoje é 18/11; entrega 26/11, 23h59).**

| Data | Entrega |
|---|---|
| 18–19/11 | canvas, tiles, jogador, colisão, HUD e painel do PDA, modo roteiro na interface |
| 20/11 | Quarto e Cozinha (★) |
| 21/11 | Biblioteca (2 mapas) e Jardim (★) |
| 22/11 | Sótão, final, Caderno, salvamento |
| 23/11 | extras ☆ e polimento visual |
| 24/11 | testes de alcançabilidade e solvabilidade, README, GitHub Pages |
| 25–26/11 | folga e ensaio da apresentação |

**Riscos.**

1. **Escopo.** É mais conteúdo do que cabe em 8 dias com folga; por isso o corte por tiers.
2. **Modo Estrito.** Objetos inertes emitem símbolo, então pisar sem querer rejeita. É intencional (demonstra rejeição), mas pode irritar; mitigação: o modo padrão é Livre, o Estrito é opcional e avisa ao ser ativado.
3. **Lista paralela de lembranças.** É o único estado do jogo que espelha a pilha; o teste de igualdade com o PDA é obrigatório.
4. **Biblioteca em dois mapas.** Exige "cômodo" ≠ "mapa" no modelo de dados (um cômodo pode ter vários mapas); é simples, mas precisa existir desde o início.
5. **Pixel art por código.** Cinco paletas coerentes com sprites desenhados por código são trabalho visual grande; reaproveito um conjunto de tiles base por cômodo.

---

## 9. Justificativa formal: vivacidade

Toda configuração alcançável do PDA pode chegar à aceitação, **para pilhas de qualquer tamanho**. A demonstração completa está em `docs/vivacidade-pda.md`. Resumo:

- **Invariante.** As configurações alcançáveis pertencem à família S: (q₀, Qᵏ Z), (q₁, Cᵐ Qᵃ Z) com a ≥ 1, (q₂, Bᵐ Cᵇ Qᵃ Z), (q₃, Jᵐ Bᶜ Cᵇ Qᵃ Z), (q₄, Jⁱ Bʲ Cᵏ Qˡ Z) e (q_f, Z). Verifica-se, transição por transição (tabela no documento), que S contém a configuração inicial e é fechada por δ.
- **Estratégia σ.** Uma função só de (estado, topo): coletar se o topo ainda não é o fragmento do cômodo, empurrar a passagem se é, e em q₄ devolver o que está no topo até Z₀ e então `f`. σ está definida em todo par (estado, topo) que ocorre em S, e cada símbolo dela tem transição.
- **Terminação.** σ faz no máximo 2 passos por estado em q₀…q₃ e, em q₄, um por símbolo da pilha. Logo termina em (q_f, Z₀) em no máximo |pilha| + 12 passos; o limite é justo (13 passos a partir da configuração inicial).
- **Conclusão.** A aceitação é sempre alcançável. No jogo, isso significa **ausência de softlock formal**: o modo Livre nunca produz impasse, e toda rejeição do modo Estrito vem de uma escolha do jogador.

Verificação computacional (`tests/liveness.test.js`, sem o limite de profundidade 8): fechamento de S, totalidade de σ, limite de passos, todas as configurações alcançáveis com pilha ≤ 14, e 200 caminhadas aleatórias com pilhas de até 2034 símbolos.

---

## 10. Decisões (aprovadas)

1. **Memória nos fragmentos** (seção 5): cada fragmento carrega uma lembrança, exibida na coleta e novamente na devolução, com lista paralela verificada por teste.
2. **Aviso na primeira travessia** de cada porta-fronteira (seção 6).
3. **Segredos fora do PDA** (R3), com 14 páginas núcleo e 9 extras opcionais.
4. **Estrito com fragmentos inertes** gerando rejeição (R4), com Livre como padrão.
5. **Voltar à casa depois do final** (seção 7, item 8), opcional.
6. **Portas de fronteira bidirecionais depois de abertas** (R7) e **atalhos sem símbolo, só entre ambientes acessíveis** (R8).

---

## 11. Arquitetura do mundo (regra das portas incorporada)

O mundo é uma camada **pura** (`src/game/world.js`, sem canvas nem DOM), separada da renderização e do PDA. Ela só **consulta** o autômato.

**Modelo de dados** (`src/data/rooms.js`)

| Entidade | Papel |
|---|---|
| `ROOMS` | cômodo lógico, com `index` igual ao índice do estado do PDA que o abre |
| `MAPS` | mapa de tiles; um cômodo pode ter vários mapas (a Biblioteca terá dois) |
| `LINKS` | ligações entre mapas: `door` (fronteira, com `frontier`) e `shortcut` (com `minState` e `flag`) |
| `objects` | `fragment`, `door`, `pedestal`, `photos` (emitem símbolo) e `examine`, `tunnel`, `decor`, `tent` (não emitem) |

**Regras implementadas**

| Pergunta | Resposta no código |
|---|---|
| Uma porta está aberta? | `World.doorPhase(link, estado)`: `índice(estado) > frontier` |
| Posso empurrá-la? | `World.canPush`: só fechada e só pelo lado do cômodo `frontier` |
| Atravessar uma porta aberta emite símbolo? | Não. `GameController.move` troca de mapa e **nunca** chama a sessão do PDA |
| Pisar num fragmento já adormecido? | A tentativa vai ao PDA: Livre bloqueia sem alterar nada, Estrito rejeita |
| Um atalho pode ligar cômodos bloqueados? | Não: `validateWorld` exige `índice(minState) ≥ índice` de cada cômodo ligado |
| Quem decide o que emite símbolo? | `EMITTING_KINDS`: só `fragment`, `door`, `pedestal`, `photos`; qualquer outro objeto com `symbol` invalida o mundo |

**Fluxo de uma porta de fronteira**

```
fechada ── empurrar (fronteira) ──► [PDA: p] ──► aberta ──► atravessar (nos dois sentidos, sem símbolo)
   │                                  │
   └ sem transição: Livre bloqueia    └ confirmação única na primeira vez (decisão 2)
```

**Testes** (`tests/world.test.js`): fases das portas derivadas do estado; retorno por porta aberta não altera o PDA; só os quatro tipos emitem símbolo; atalhos que violam R8 são recusados; em cada estado só os cômodos permitidos são alcançáveis (busca em largura sobre os mapas); solvabilidade sem segredos (o fragmento e a porta do Quarto são alcançáveis sem túneis); a pilha de lembranças espelha a do PDA.

---

## Implementação final dos cinco cômodos (23–25/11/2026)

| Cômodo | Puzzle obrigatório (mundo, sem símbolo) | Libera | Porta de saída |
|---|---|---|---|
| Quarto | 4 luzes (abajur, pisca-pisca, cortina, lanterna) | F-Q1..3 (`q`) | D0 `p` |
| Cozinha | receita: ovo → farinha → pote da estrela na tigela; ligar o forno e esperar 12 s | F-C1..3 (`c`) | D1 `p` |
| Biblioteca | devolver 3 livros (céu, jardim, receitas) às seções certas, lendo a ficha | F-B1..3 (`b`) | D2 `p` |
| Jardim | abrir 3 válvulas na ordem das borboletas (azul, vermelho, amarelo) | F-J1..3 (`j`) | D3 `p` (escada de corda) |
| Sótão | o próprio PDA: o topo da pilha decide o pedestal (J, B, C, Q); pilha em Z₀ ⇒ `f` | — | parede de fotografias (`f`) |

Pontos de projeto:
- **Mão** (`hand`): um item por vez (ingrediente ou livro), estado do mundo separado da pilha do PDA. Fontes de ingredientes são inesgotáveis ⇒ trocar de item nunca trava (R9).
- **Erros sem castigo**: tigela com item errado não aceita; forno aberto cedo recomeça a espera; válvula fora de ordem zera a sequência. Nada disso toca o PDA.
- **Selo**: os fragmentos de cada cômodo ficam invisíveis e intocáveis até o puzzle ser resolvido; resolver não abre a porta (só `p` aceito pelo PDA abre).
- **Sótão**: 4 pedestais embaralhados, identificados só pela moldura (casinha = Q, colher = C, livro = B, folha = J). Livre: pedestal errado é bloqueado (`δ(q4, B, J)` indefinida); Estrito: rejeita. A casa de bonecas acende um cômodo por tipo de lembrança totalmente devolvido e o quinto com `f`.
- A definição formal NÃO mudou (hashes verificados em `tests/puzzle.test.js`).

### Simplificações assumidas
- Jardim: usamos o **plano reserva** (bilhete do balanço descreve a vista do alto e a ordem das borboletas) em vez de uma câmera aérea.
- Forno: espera de 12 s (não 20 s), em tempo real, contada no mundo; abrir cedo reinicia.
- Segredos opcionais (páginas do Caderno) existem só no Quarto; as demais salas têm apenas curiosidades examináveis.
- Sem a cena opcional de "voltar à casa" após o final.
