# 🏠 The House Between Memories

> *Somewhere between who we were and who we became.*

**The House Between Memories** é um jogo de aventura e enigmas em 2D que transforma conceitos de **Linguagens Formais e Autômatos** em uma experiência interativa. Ao explorar uma casa cheia de lembranças, o jogador coleta fragmentos, atravessa ambientes e, no sótão, devolve as lembranças na ordem correta — seguindo a lógica de um **Autômato de Pilha (PDA)**.

<p align="center">
  <em>Uma jornada entre memórias, símbolos e o caminho de volta para si mesma.</em>
</p>

## 🕯️ Conceito e história

*The House Between Memories* nasceu da reflexão sobre o processo de crescer e sobre como, ao longo do tempo, podemos acabar deixando para trás partes de quem éramos na infância. A imaginação, a curiosidade, a liberdade de brincar e a maneira simples de enxergar o mundo podem se perder em meio às expectativas e responsabilidades da vida adulta.

O jogo acompanha uma personagem que se encontra nesse conflito. A casa, construída como um espaço simbólico e surreal, representa suas lembranças e aspectos de si mesma que foram esquecidos ou deixados de lado. Cada cômodo guarda fragmentos que a ajudam a reconstruir esse caminho, até que ela se aproxime de uma compreensão sobre quem é e sobre o que não precisava ter abandonado.

Mais do que uma história sobre recuperar memórias, o jogo busca transmitir a ideia de que crescer não significa apagar a criança que fomos, mas aprender a levar essa parte de nós ao longo da vida.

## 🎮 Sobre o jogo

A protagonista percorre cinco ambientes, cada um ligado a uma lembrança e a uma etapa do autômato:

| Ambiente | Significado | Estado |
|---|---|---|
| Quarto | Imaginação e infância | `q0` |
| Cozinha | Pequenas alegrias | `q1` |
| Biblioteca | Curiosidade | `q2` |
| Jardim | Liberdade | `q3` |
| Sótão | Reorganização das lembranças e revelação | `q4` → `qf` |

Cada ambiente possui um enigma. Ao resolvê-lo, o jogador libera fragmentos de memória. A coleta e a passagem entre ambientes alimentam o autômato; no sótão, os fragmentos são devolvidos em ordem inversa, de acordo com a pilha.

## 🕹️ Como jogar

- **W, A, S, D** ou **setas:** movimentar o personagem.
- **E:** examinar, interagir ou usar objetos.
- **C:** abrir o Caderno.
- Interaja com objetos, resolva os enigmas, recolha fragmentos e avance pelas portas.

### Modos de execução

- **Livre:** ações para as quais não existe transição são bloqueadas, sem alterar o autômato.
- **Estrito:** uma ação sem transição aplicável rejeita a execução, conforme a semântica formal.

O jogo também inclui um **Roteiro**, no qual palavras de entrada podem ser digitadas e processadas, além de um painel de acompanhamento do autômato e da pilha.

## 🧠 Modelo formal: Autômato de Pilha

O jogo é fundamentado em um PDA determinístico. O autômato controla os estados do percurso, registra fragmentos na pilha e verifica a devolução em ordem inversa.

### Diagrama

<p align="center">
  <img src="docs/pda-diagrama.png" alt="Diagrama do Autômato de Pilha de The House Between Memories" width="100%">
</p>

<sub>Diagrama do autômato utilizado no projeto.</sub>

### Definição

\(M = (Q, \Sigma, \Gamma, \delta, q_0, Z_0, F)\)

- **Q (estados):** `{q0, q1, q2, q3, q4, qf}`
- **Σ (alfabeto de entrada):** `{q, c, b, j, p, Q, C, B, J, f}`
- **Γ (alfabeto da pilha):** `{Z₀, Q, C, B, J}`
- **q₀:** `q0` (Quarto)
- **Z₀:** símbolo inicial da pilha
- **F:** `{qf}` (Revelação)

O topo da pilha é representado à esquerda. O autômato possui **17 transições determinísticas**, sem movimentos λ.

### Como a pilha participa do jogo

1. **Coleta:** os símbolos `q`, `c`, `b` e `j` representam fragmentos dos respectivos ambientes e são empilhados.
2. **Passagem:** o símbolo `p` representa a passagem para o próximo ambiente e exige o símbolo esperado no topo da pilha.
3. **Devolução:** no Sótão, os símbolos `J`, `B`, `C` e `Q` retiram os fragmentos da pilha em ordem inversa (LIFO).
4. **Aceitação:** quando a pilha retorna ao símbolo inicial `Z₀`, o símbolo `f` conduz ao estado final `qf`.

A linguagem reconhecida é:

$$
L(M)=\{q^{n_1}pc^{n_2}pb^{n_3}pj^{n_4}pJ^{n_4}B^{n_3}C^{n_2}Q^{n_1}f \mid n_i\geq1\}
$$

A linguagem é **não regular**. A demonstração está documentada em [`docs/nao-regularidade.md`](docs/nao-regularidade.md).

> Os enigmas são regras do mundo do jogo que liberam fragmentos; eles não são, por si só, transições do PDA. O autômato processa os símbolos gerados pelas ações, enquanto os enigmas condicionam a disponibilidade dos fragmentos.

## 📚 Documentação

- [Tabela de transições](docs/transicoes.md)
- [Arquivo do autômato para JFLAP (`.jff`)](docs/pda.jff)
- [Como abrir e validar no JFLAP](docs/validar-no-jflap.md)
- [Demonstração de não regularidade](docs/nao-regularidade.md)
- [Vivacidade do PDA](docs/vivacidade-pda.md)
- [Design e descrição dos ambientes](docs/design-comodos.md)
- [Enigmas](docs/puzzles-obrigatorios.md)

## 🛠️ Tecnologias

- HTML5
- CSS3
- JavaScript (ES Modules)
- Canvas 2D
- Node.js (testes)
- Git e GitHub
- JFLAP (visualização e validação do modelo formal)

## ▶️ Executar localmente

É necessário um servidor HTTP estático; módulos ES não funcionam corretamente abrindo o arquivo diretamente via `file://`.

```bash
python3 -m http.server 8765
```

Depois, acesse `http://localhost:8765` no navegador.

## 🧪 Testes

Com Node.js 20 ou superior:

```bash
npm test
npm run export:check
```

- `npm test`: executa os testes automatizados do motor, ambientes, enigmas, percurso e comportamento do PDA.
- `npm run export:check`: verifica a consistência dos artefatos formais exportados, incluindo o diagrama JFLAP e a tabela de transições.

## 🌐 Publicação

O projeto é uma aplicação estática e pode ser publicado pelo **GitHub Pages**, utilizando o workflow em `.github/workflows/pages.yml`.

<!-- Atualize este link quando confirmar que o Pages está publicado. -->
**Acesse o jogo:** https://robertagalardao.github.io/the-house-between-memories/

## 📁 Estrutura do projeto

- `src/automaton/` — definição e funcionamento do PDA.
- `src/game/` — mundo, regras e integração entre jogo e autômato.
- `src/data/` — dados dos ambientes e narrativa.
- `src/render/` — renderização visual.
- `src/scenes/` e `src/ui/` — cenas e interface.
- `tests/` — testes automatizados.
- `docs/` — documentação formal, diagrama e material do projeto.
- `tools/` — ferramentas de exportação e testes de navegador.

---

<p align="center"><em>Somewhere between who we were and who we became.</em></p>
