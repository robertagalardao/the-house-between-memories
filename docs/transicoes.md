<!-- GERADO por tools/export.js a partir de src/automaton/definition.js. NÃO EDITE À MÃO. -->

# The House Between Memories — PDA — definição formal

**M = (Q, Σ, Γ, δ, q₀, Z₀, F)**

- **Q** = { q0, q1, q2, q3, q4, qf }
- **Σ** = { q, c, b, j, p, Q, C, B, J, f }
- **Γ** = { Z₀, Q, C, B, J }
- **q₀** = q0
- **Z₀** = Z₀ (caractere `Z` no JFLAP)
- **F** = { qf }

## Estados

| Estado | Nome | Função lógica |
|---|---|---|
| q0 | Quarto | Início. Imaginação e infância. Só aceita coletar fragmentos do Quarto (Q). A porta da Cozinha exige Q no topo da pilha. |
| q1 | Cozinha | Pequenas alegrias. Aceita coletar fragmentos da Cozinha (C) sobre Q ou C. A porta da Biblioteca exige C no topo. |
| q2 | Biblioteca | Curiosidade. Aceita coletar fragmentos da Biblioteca (B) sobre C ou B. A porta do Jardim exige B no topo. |
| q3 | Jardim | Liberdade. Aceita coletar fragmentos do Jardim (J) sobre B ou J. A escada do sótão exige J no topo. |
| q4 | Sótão | Fase de devolução: cada fragmento só pode ser devolvido se estiver no topo (LIFO). Só avança com a pilha reduzida a Z0. |
| qf | Revelação | Estado final de aceitação. Revelação da história. Não possui transições de saída: nada pode vir depois de "f". |

## Alfabeto de entrada Σ

| Símbolo | Tipo | Evento no jogo |
|---|---|---|
| `q` | coletar | Coletar fragmento do Quarto: Pisar num fragmento (desenho/brinquedo) do Quarto. |
| `c` | coletar | Coletar fragmento da Cozinha: Pisar num fragmento (receita/ingrediente) da Cozinha. |
| `b` | coletar | Coletar fragmento da Biblioteca: Pisar num fragmento (bilhete/código) da Biblioteca. |
| `j` | coletar | Coletar fragmento do Jardim: Pisar num fragmento (semente/folha) do Jardim. |
| `p` | passagem | Abrir passagem: Empurrar a porta (ou a escada, no Jardim) do cômodo atual. |
| `Q` | devolver | Devolver fragmento do Quarto: Pisar no pedestal do Quarto, no sótão. |
| `C` | devolver | Devolver fragmento da Cozinha: Pisar no pedestal da Cozinha, no sótão. |
| `B` | devolver | Devolver fragmento da Biblioteca: Pisar no pedestal da Biblioteca, no sótão. |
| `J` | devolver | Devolver fragmento do Jardim: Pisar no pedestal do Jardim, no sótão. |
| `f` | final | Ver as fotografias: Pisar na parede de fotografias do sótão. |

## Alfabeto da pilha Γ

| Símbolo | Significado |
|---|---|
| Z₀ | Fundo da pilha. Símbolo inicial. Nunca é desempilhado. |
| Q | Fragmento do Quarto. Imaginação e infância. |
| C | Fragmento da Cozinha. Pequenas alegrias. |
| B | Fragmento da Biblioteca. Curiosidade. |
| J | Fragmento do Jardim. Liberdade. |

## Função de transição δ

Pilha escrita com o topo à esquerda. δ(estado, lido, topo) = (novo estado, string que substitui o topo).

| # | Transição | Pilha | Ação real no jogo |
|---|---|---|---|
| t1 | δ(q0, q, Z₀) = (q0, QZ₀) | empilha | Primeiro fragmento do Quarto vai para a pilha. |
| t2 | δ(q0, q, Q) = (q0, QQ) | empilha | Outro fragmento do Quarto vai para a pilha. |
| t3 | δ(q0, p, Q) = (q1, Q) | mantém | A porta da Cozinha abre porque há um fragmento do Quarto no topo. |
| t4 | δ(q1, c, Q) = (q1, CQ) | empilha | Primeiro fragmento da Cozinha vai para a pilha. |
| t5 | δ(q1, c, C) = (q1, CC) | empilha | Outro fragmento da Cozinha vai para a pilha. |
| t6 | δ(q1, p, C) = (q2, C) | mantém | A porta da Biblioteca abre porque há um fragmento da Cozinha no topo. |
| t7 | δ(q2, b, C) = (q2, BC) | empilha | Primeiro fragmento da Biblioteca vai para a pilha. |
| t8 | δ(q2, b, B) = (q2, BB) | empilha | Outro fragmento da Biblioteca vai para a pilha. |
| t9 | δ(q2, p, B) = (q3, B) | mantém | A porta do Jardim abre porque há um fragmento da Biblioteca no topo. |
| t10 | δ(q3, j, B) = (q3, JB) | empilha | Primeiro fragmento do Jardim vai para a pilha. |
| t11 | δ(q3, j, J) = (q3, JJ) | empilha | Outro fragmento do Jardim vai para a pilha. |
| t12 | δ(q3, p, J) = (q4, J) | mantém | A escada do sótão abre porque há um fragmento do Jardim no topo. |
| t13 | δ(q4, J, J) = (q4, ε) | desempilha | Fragmento do Jardim devolvido ao pedestal (sai da pilha). |
| t14 | δ(q4, B, B) = (q4, ε) | desempilha | Fragmento da Biblioteca devolvido ao pedestal (sai da pilha). |
| t15 | δ(q4, C, C) = (q4, ε) | desempilha | Fragmento da Cozinha devolvido ao pedestal (sai da pilha). |
| t16 | δ(q4, Q, Q) = (q4, ε) | desempilha | Fragmento do Quarto devolvido ao pedestal (sai da pilha). |
| t17 | δ(q4, f, Z₀) = (qf, Z₀) | mantém | As fotografias só se revelam quando todas as lembranças foram devolvidas (pilha em Z₀). |

Estados de origem/destino por nome: q0=Quarto, q1=Cozinha, q2=Biblioteca, q3=Jardim, q4=Sótão, qf=Revelação.

Configuração sem transição aplicável bloqueia (rejeição). Aceitação: entrada totalmente consumida em estado final.
