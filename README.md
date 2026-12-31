# 🎆 Quiz do Ano 2026

**▶ [Jogar agora](https://ctorrao.github.io/quiz-ano-2026/)**

Quanto te lembras do ano que passou? Um quiz de passagem de ano sobre os principais acontecimentos de **2026 em Portugal e no Mundo** — política, economia, desporto, cultura, ciência e ambiente. Feito para jogar no telemóvel, sozinho ou a passar o telemóvel na mesa do jantar, e partilhar o resultado no fim.

| Início | Pergunta | Resultado | Imagem para partilhar |
|---|---|---|---|
| ![Ecrã inicial](screenshots/inicio.svg) | ![Pergunta com streak](screenshots/pergunta.svg) | ![Ecrã de resultado](screenshots/resultado.svg) | ![Imagem vertical para partilhar](screenshots/partilha.svg) |

*Capturas reais da app, com dados de exemplo.*

## 📲 Como instalar

É uma **PWA** (não está na Play Store nem na App Store): abre o link no telemóvel e adiciona ao ecrã principal. Fica como uma app normal, em ecrã inteiro, e **funciona offline** depois de instalada.

- **Android (Chrome):** abre o link no Chrome → menu **⋮** → **Instalar app** / **Adicionar ao ecrã principal** → **Instalar**.
- **iPhone (Safari):** abre o link no Safari → botão **Partilhar** → **Adicionar ao ecrã principal** → deixa **Abrir como app web** ativado → **Adicionar**.

> Abre o link diretamente no Chrome/Safari — dentro do WhatsApp ou do Instagram a opção de instalar pode não aparecer. Na própria app, em **“Instalar como app”**, tens estes passos.

## 🎮 Como se joga

- **15 perguntas** sorteadas de um banco de 72 (metade Portugal, metade Mundo), sem repetir dentro do mesmo jogo — cada tentativa é diferente.
- **20 segundos** por pergunta. Cada acerto vale **100 pontos**, até **+50** de bónus de rapidez.
- **🔥 Streak:** acertos seguidos dão bónus — **+10** a partir de 3 seguidos, **+20** a partir de 5. Falhar apaga a chama. Pontuação máxima: **2490 pts**.
- **Duas ajudas** por jogo, uma vez cada: **50:50** (elimina duas erradas) e **trocar pergunta**.
- Depois de cada resposta, uma frase de contexto sobre o acontecimento — dá para aprender qualquer coisa pelo caminho.
- No fim: o teu **nível no ranking**, o **top 10 guardado neste telemóvel** (nome opcional, só se entrares no top 10, e fica pré-preenchido nas tentativas seguintes) e uma **imagem vertical (story)** com nome, pontuação, melhor sequência e nível, pronta a partilhar. Qualquer resultado do top 10 pode ser reaberto para partilhar a imagem outra vez.

## 🎖️ Níveis do ranking

| Nível | Título | Pontos |
|---|---|---|
| 1 | 📺 Principiante das notícias | 0–499 |
| 2 | 🗞️ Leitor de títulos | 500–829 |
| 3 | ☕ Espectador atento | 830–1159 |
| 4 | 🎙️ Conhecedor de 2026 | 1160–1489 |
| 5 | 📰 Especialista de 2026 | 1490–1829 |
| 6 | 📡 Perito de 2026 | 1830–2159 |
| 7 | 🏆 Mestre de 2026 | 2160–2379 |
| 8 | 👑 Lenda de 2026 | 2380–2490 |

## ❓ Banco de perguntas

72 perguntas verificadas sobre 2026 — 36 de Portugal e 36 do Mundo — nas categorias Política, Economia, Desporto, Cultura, Ciência e Ambiente. Cada jogo sorteia 15 (7/8 ou 8/7 entre Portugal e Mundo).

## 🔒 Privacidade

Sem contas, sem servidor, sem recolha de dados: resultados e nome ficam apenas no `localStorage` do teu telemóvel. Nada sai do aparelho, exceto a imagem que tu próprio partilhares.

## 🛠️ Tecnologia e fork

HTML, CSS e JavaScript puros, sem frameworks nem build — basta servir os ficheiros estáticos. O service worker (`sw.js`) guarda a app para funcionar offline.

| Ficheiro | Para quê |
|---|---|
| `index.html` | Estrutura e ecrãs |
| `styles.css` | Visual azul-noite/dourado |
| `app.js` | Jogo, pontuação, streak, ranking, imagem de partilha |
| `perguntas.js` | Banco de perguntas |
| `manifest.webmanifest` + `sw.js` | Instalação como PWA e modo offline |
| `icons/icon.svg` | Ícone da app |

Para fazeres a tua cópia: faz fork, ativa o **GitHub Pages** (Settings → Pages → branch `main`) e, se mudares o endereço, atualiza o link na imagem de partilha em `app.js`. Para outro ano, basta substituir as perguntas em `perguntas.js` mantendo o formato.

---

*Feito para a passagem de ano 🎆 Boa sorte — e que chegues a Lenda de 2026!*
