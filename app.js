"use strict";
const $ = (id) => document.getElementById(id);
const TOTAL = 15, TEMPO = 20, SCORES_KEY = "quiz-ano-2026-scores", NAME_KEY = "quiz-ano-2026-nome";

let perguntas = [], atual = 0, pontos = 0, acertos = 0, respondidas = 0;
let sequencia = 0, melhorSequencia = 0;
let timer = null, tempoRestante = TEMPO, inicioPergunta = 0, bloqueado = false;
let usouFifty = false, usouTrocar = false, nomeJogador = "", guardado = false;
let audioCtx = null;

function shuffle(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function show(id) {
  for (const v of ["view-start", "view-quiz", "view-final"]) $(v).hidden = v !== id;
  window.scrollTo(0, 0);
}
function beep(freq, dur, atraso = 0, tipo = "sine", volume = 0.12) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime + atraso;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = tipo;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* sem som */ }
}
// Certo: arpejo ascendente alegre (Mi–Sol#–Si–Mi), com brilho no fim.
function somCerto() {
  beep(659, 0.14, 0, "triangle", 0.16);
  beep(831, 0.14, 0.07, "triangle", 0.16);
  beep(988, 0.16, 0.14, "triangle", 0.16);
  beep(1319, 0.32, 0.21, "sine", 0.18);
  beep(2637, 0.25, 0.21, "sine", 0.05);
}
// Errado: dois tons descendentes graves, tipo "womp-womp".
function somErrado() {
  beep(233, 0.18, 0, "sawtooth", 0.07);
  beep(175, 0.34, 0.15, "sawtooth", 0.07);
  beep(87, 0.34, 0.15, "sine", 0.12);
}
function vibrar(p) { if (navigator.vibrate) navigator.vibrate(p); }

/* ---------- High scores (local) ---------- */
function lerScores() {
  try { return JSON.parse(localStorage.getItem(SCORES_KEY) || "[]"); } catch (e) { return []; }
}
function guardarScore(nome) {
  const scores = lerScores();
  scores.push({ nome: nome || "Anónimo", pontos, acertos, total: TOTAL, sequencia: melhorSequencia, data: new Date().toISOString().slice(0, 10) });
  scores.sort((a, b) => b.pontos - a.pontos);
  localStorage.setItem(SCORES_KEY, JSON.stringify(scores.slice(0, 10)));
}
function entraTop10() {
  const scores = lerScores();
  return scores.length < 10 || pontos > scores[scores.length - 1].pontos;
}
function renderScores(el) {
  const scores = lerScores();
  if (!scores.length) {
    el.innerHTML = '<div class="scores"><h3>🏆 Top 10 neste telemóvel</h3><p class="empty">Ainda sem resultados. Sê o primeiro!</p></div>';
    return;
  }
  const items = scores.map((s, i) =>
    '<li><button class="score-item" type="button" data-score="' + i + '"><b>' + escapeHtml(s.nome) + "</b> — " + s.pontos + " pts (" + s.acertos + "/" + s.total + ') <span class="score-open">abrir ›</span></button></li>').join("");
  el.innerHTML = '<div class="scores"><h3>🏆 Top 10 neste telemóvel</h3><ol>' + items + '</ol><p class="scores-hint">Toca num resultado para o abrir e partilhar a imagem.</p></div>';
  el.querySelectorAll("[data-score]").forEach((b) =>
    b.addEventListener("click", () => abrirResultado(lerScores()[Number(b.dataset.score)])));
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Jogo ---------- */
// Padrão fixo de dificuldade, igual em todos os jogos (9 fáceis, 6 difíceis,
// difíceis nas posições 3, 5, 8, 10, 13 e 15), para ninguém ter vantagem
// de streak por apanhar as difíceis agrupadas ou no fim.
const PADRAO_DIFICULDADE = ["fácil","fácil","difícil","fácil","difícil",
  "fácil","fácil","difícil","fácil","difícil",
  "fácil","fácil","difícil","fácil","difícil"];
function novoJogo() {
  const nPt = Math.random() < 0.5 ? 7 : 8;
  const ambitos = shuffle(Array(nPt).fill("PT").concat(Array(TOTAL - nPt).fill("Mundo")));
  const pools = {};
  for (const ambito of ["PT", "Mundo"])
    for (const dif of ["fácil", "difícil"])
      pools[ambito + "|" + dif] = shuffle(PERGUNTAS.filter((q) => q.ambito === ambito && q.dificuldade === dif));
  perguntas = PADRAO_DIFICULDADE.map((dif, i) => pools[ambitos[i] + "|" + dif].pop());
  atual = 0; pontos = 0; acertos = 0; respondidas = 0; sequencia = 0; melhorSequencia = 0;
  usouFifty = false; usouTrocar = false; guardado = false;
  $("btn-fifty").disabled = false;
  $("btn-swap").disabled = false;
  show("view-quiz");
  mostrarPergunta();
}
function atualizarStreak(destacar) {
  const el = $("q-streak");
  el.hidden = sequencia < 2;
  el.textContent = "🔥 ×" + sequencia;
  if (destacar && sequencia >= 2) {
    el.classList.remove("pop", "pop-big");
    void el.offsetWidth;
    el.classList.add(sequencia === 2 ? "pop-big" : "pop");
  }
}
function mostrarPergunta() {
  bloqueado = false;
  atualizarStreak();
  const q = perguntas[atual];
  $("q-progress").textContent = "Pergunta " + (atual + 1) + "/" + TOTAL;
  $("q-score").textContent = pontos + " pts";
  $("q-scope").textContent = q.ambito === "PT" ? "🇵🇹 Portugal" : "🌍 Mundo";
  $("q-cat").textContent = q.categoria;
  const dif = $("q-dif");
  dif.textContent = q.dificuldade === "difícil" ? "🔴 Difícil" : "🟢 Fácil";
  dif.className = "chip " + (q.dificuldade === "difícil" ? "chip-dificil" : "chip-facil");
  $("q-text").textContent = q.pergunta;
  $("q-feedback").hidden = true;
  $("btn-next").hidden = true;
  $("lifelines").hidden = false;

  const opcoes = shuffle(q.opcoes.map((texto, i) => ({ texto, certa: i === q.correta })));
  const box = $("q-options");
  box.innerHTML = "";
  for (const op of opcoes) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option";
    b.textContent = op.texto;
    b.dataset.certa = op.certa ? "1" : "";
    b.addEventListener("click", () => responder(b));
    box.appendChild(b);
  }
  iniciarTimer();
}
function iniciarTimer() {
  clearInterval(timer);
  tempoRestante = TEMPO;
  inicioPergunta = Date.now();
  let ultimoTick = TEMPO;
  atualizarTimer();
  timer = setInterval(() => {
    tempoRestante = TEMPO - (Date.now() - inicioPergunta) / 1000;
    if (tempoRestante <= 0) { tempoRestante = 0; atualizarTimer(); responder(null); return; }
    const segundos = Math.ceil(tempoRestante);
    if (segundos <= 5 && segundos < ultimoTick) {
      ultimoTick = segundos;
      beep(segundos === 1 ? 1320 : 990, 0.09);
      vibrar(15);
    }
    atualizarTimer();
  }, 100);
}
function atualizarTimer() {
  const bar = $("timer-bar");
  bar.style.width = (tempoRestante / TEMPO * 100) + "%";
  bar.classList.toggle("low", tempoRestante <= 5);
  $("q-time").textContent = Math.ceil(tempoRestante) + "s";
}
function responder(btn) {
  if (bloqueado) return;
  bloqueado = true;
  clearInterval(timer);
  respondidas += 1;
  const q = perguntas[atual];
  const acertou = !!(btn && btn.dataset.certa);
  let ganhos = 0;
  let bonusStreak = 0;
  if (acertou) {
    acertos += 1;
    sequencia += 1;
    melhorSequencia = Math.max(melhorSequencia, sequencia);
    bonusStreak = sequencia >= 5 ? 20 : sequencia >= 3 ? 10 : 0;
    ganhos = 100 + Math.round(50 * Math.max(0, tempoRestante) / TEMPO) + bonusStreak;
    pontos += ganhos;
    somCerto(); vibrar(40);
  } else {
    sequencia = 0;
    somErrado(); vibrar([60, 40, 60]);
  }
  for (const b of $("q-options").children) {
    b.disabled = true;
    if (b.dataset.certa) b.classList.add("correct");
    else if (b === btn) b.classList.add("wrong");
    else b.classList.add("dim");
  }
  $("q-score").textContent = pontos + " pts";
  atualizarStreak(acertou);
  const fb = $("q-feedback");
  fb.innerHTML =
    '<div class="fb-title">' + (acertou ? "✅ Certo!" : (btn ? "❌ Não foi desta." : "⏰ Acabou o tempo!")) +
    (ganhos ? ' <span class="fb-points">+' + ganhos + " pts</span>" : "") +
    (bonusStreak ? ' <span class="fb-points">🔥 ×' + sequencia + " (+" + bonusStreak + ")</span>" : sequencia >= 2 ? ' <span class="fb-points">🔥 ×' + sequencia + "</span>" : "") + "</div>" +
    "<div>" + escapeHtml(q.contexto) + "</div>";
  fb.hidden = false;
  $("lifelines").hidden = true;
  $("btn-next").hidden = false;
  $("btn-next").textContent = atual === TOTAL - 1 ? "Ver resultado 🎆" : "Seguinte →";
}
function usarFifty() {
  if (bloqueado || usouFifty) return;
  usouFifty = true;
  $("btn-fifty").disabled = true;
  const erradas = shuffle(Array.from($("q-options").children).filter((b) => !b.dataset.certa));
  for (const b of erradas.slice(0, 2)) { b.disabled = true; b.classList.add("dim"); b.textContent = "—"; }
}
function usarTrocar() {
  if (bloqueado || usouTrocar) return;
  usouTrocar = true;
  $("btn-swap").disabled = true;
  const q = perguntas[atual];
  const usadas = new Set(perguntas.map((p) => p.pergunta));
  const candidatas = PERGUNTAS.filter((p) => p.ambito === q.ambito && p.dificuldade === q.dificuldade && !usadas.has(p.pergunta));
  if (candidatas.length) perguntas[atual] = candidatas[Math.floor(Math.random() * candidatas.length)];
  mostrarPergunta();
}
const RANKING = [
  { min: 2380, titulo: "👑 Lenda de 2026" },
  { min: 2160, titulo: "🏆 Mestre de 2026" },
  { min: 1830, titulo: "📡 Perito de 2026" },
  { min: 1490, titulo: "📰 Especialista de 2026" },
  { min: 1160, titulo: "🎙️ Conhecedor de 2026" },
  { min: 830, titulo: "☕ Espectador atento" },
  { min: 500, titulo: "🗞️ Leitor de títulos" },
  { min: 0, titulo: "📺 Principiante das notícias" }
];
function rankingDe(pts) {
  const i = RANKING.findIndex((r) => pts >= r.min);
  const nivel = RANKING.length - i;
  const seguinte = i > 0 ? RANKING[i - 1] : null;
  return { nivel, titulo: RANKING[i].titulo, seguinte, faltam: seguinte ? seguinte.min - pts : 0 };
}
function mostrarResultado(kicker) {
  show("view-final");
  $("final-kicker").textContent = kicker;
  $("final-score").textContent = pontos + " pts";
  $("final-detail").textContent = acertos + " de " + TOTAL + " respostas certas" + (melhorSequencia >= 2 ? " · 🔥 ×" + melhorSequencia : "");
  const rank = rankingDe(pontos);
  $("final-verdict").innerHTML = "Nível " + rank.nivel + " · " + rank.titulo +
    (rank.seguinte
      ? '<span class="verdict-next">Faltam-te ' + rank.faltam + " pts para " + rank.seguinte.titulo + "</span>"
      : '<span class="verdict-next">Nível máximo atingido! 🎆</span>');
  renderScores($("final-scores"));
  renderRanking();
}
function renderRanking() {
  const atual = rankingDe(pontos).nivel;
  const items = [...RANKING].reverse().map((r, i) => {
    const nivel = i + 1;
    const max = i < RANKING.length - 1 ? [...RANKING].reverse()[i + 1].min - 1 : 2490;
    return '<li class="' + (nivel === atual ? "rank-atual" : "") + '"><span class="rank-nome"><b>' + nivel + "</b> · " + r.titulo + '</span><span class="rank-pts">' + r.min + "–" + max + "</span></li>";
  }).join("");
  $("final-ranking").innerHTML = '<div class="scores ranking"><h3>🎖️ Níveis do ranking</h3><ul>' + items + "</ul></div>";
}
function fimDoJogo() {
  nomeJogador = localStorage.getItem(NAME_KEY) || "";
  $("input-name").value = nomeJogador;
  $("form-name").hidden = !entraTop10();
  $("btn-back").hidden = true;
  mostrarResultado("Resultado final");
  fogosArtificio();
}
function abrirResultado(s) {
  if (!s) return;
  pontos = s.pontos; acertos = s.acertos; melhorSequencia = s.sequencia || 0; sequencia = 0;
  nomeJogador = s.nome && s.nome !== "Anónimo" ? s.nome : "";
  $("input-name").value = nomeJogador;
  $("form-name").hidden = true;
  guardado = true;
  $("btn-back").hidden = false;
  const data = s.data ? new Date(s.data + "T12:00:00").toLocaleDateString("pt-PT") : "";
  mostrarResultado("Resultado guardado" + (data ? " · " + data : "") + (nomeJogador ? " · " + nomeJogador : ""));
}

/* ---------- Partilhar imagem (story 1080×1920) ---------- */
async function partilharImagem() {
  const nomeInput = $("input-name").value.trim();
  if (nomeInput) { nomeJogador = nomeInput; localStorage.setItem(NAME_KEY, nomeJogador); }
  else if (!nomeJogador) nomeJogador = localStorage.getItem(NAME_KEY) || "";
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1920;
  const x = c.getContext("2d");
  const grad = x.createLinearGradient(0, 0, 0, 1920);
  grad.addColorStop(0, "#26306b"); grad.addColorStop(0.6, "#0b1026"); grad.addColorStop(1, "#070a1a");
  x.fillStyle = grad; x.fillRect(0, 0, 1080, 1920);
  // estrelas
  for (let i = 0; i < 160; i++) {
    x.fillStyle = "rgba(255,255,255," + (0.25 + Math.random() * 0.75) + ")";
    x.beginPath(); x.arc(Math.random() * 1080, Math.random() * 1920, Math.random() * 2.4 + 0.6, 0, 7); x.fill();
  }
  // fogos simples
  for (const [cx, cy, cor] of [[200, 280, "#f5c542"], [880, 240, "#5b8cff"], [540, 450, "#ff7ab6"]]) {
    x.strokeStyle = cor; x.lineWidth = 5; x.globalAlpha = 0.9;
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2, r1 = 34, r2 = 105 + Math.random() * 45;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      x.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  x.textAlign = "center";
  x.fillStyle = "#f4f6ff";
  x.font = "800 84px system-ui, sans-serif";
  x.fillText("🎆 Quiz do Ano", 540, 690);
  x.fillStyle = "#f5c542";
  x.font = "900 190px system-ui, sans-serif";
  x.fillText("2026", 540, 875);
  if (nomeJogador) {
    x.fillStyle = "#aab3d6"; x.font = "600 58px system-ui, sans-serif";
    x.fillText(nomeJogador, 540, 990);
  }
  x.fillStyle = "#ffffff"; x.font = "900 150px system-ui, sans-serif";
  x.fillText(pontos + " pts", 540, 1175);
  x.fillStyle = "#aab3d6"; x.font = "600 60px system-ui, sans-serif";
  x.fillText(acertos + " de " + TOTAL + " respostas certas" + (melhorSequencia >= 2 ? " · 🔥 ×" + melhorSequencia : ""), 540, 1275);
  const rank = rankingDe(pontos);
  x.fillStyle = "#aab3d6"; x.font = "700 52px system-ui, sans-serif";
  x.fillText("Nível " + rank.nivel, 540, 1380);
  x.fillStyle = "#f5c542"; x.font = "800 72px system-ui, sans-serif";
  x.fillText(rank.titulo, 540, 1475);
  x.fillStyle = "#aab3d6"; x.font = "500 44px system-ui, sans-serif";
  x.fillText("Portugal e o Mundo · passagem de ano", 540, 1585);
  x.fillStyle = "#8b93b8"; x.font = "600 40px system-ui, sans-serif";
  x.fillText("Joga também: ctorrao.github.io/quiz-ano-2026", 540, 1720);

  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  const file = new File([blob], "quiz-ano-2026.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Quiz do Ano 2026", text: "Fiz " + pontos + " pontos no Quiz do Ano 2026! 🎆 Joga também: https://ctorrao.github.io/quiz-ano-2026/" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "quiz-ano-2026.png";
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- Fogos de artifício no ecrã final ---------- */
function fogosArtificio() {
  const c = $("fireworks"), x = c.getContext("2d");
  c.width = innerWidth; c.height = innerHeight;
  const cores = ["#f5c542", "#5b8cff", "#ff7ab6", "#2ecc71", "#ffffff"];
  let particulas = [], lancamentos = 0;
  function explodir() {
    const cx = Math.random() * c.width, cy = Math.random() * c.height * 0.45 + 40;
    const cor = cores[Math.floor(Math.random() * cores.length)];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, v = Math.random() * 4.2 + 1;
      particulas.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, cor });
    }
  }
  const inicio = Date.now();
  (function frame() {
    x.clearRect(0, 0, c.width, c.height);
    if (Date.now() - inicio < 3500 && lancamentos < 14 && Math.random() < 0.14) { explodir(); lancamentos++; }
    particulas = particulas.filter((p) => p.vida > 0.02);
    for (const p of particulas) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vida *= 0.972;
      x.globalAlpha = Math.max(0, p.vida);
      x.fillStyle = p.cor;
      x.beginPath(); x.arc(p.x, p.y, 2.4, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
    if (particulas.length || Date.now() - inicio < 3500) requestAnimationFrame(frame);
    else x.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------- Arranque ---------- */
$("btn-start").addEventListener("click", novoJogo);
$("btn-again").addEventListener("click", novoJogo);
$("btn-back").addEventListener("click", () => { renderScores($("start-scores")); show("view-start"); });
$("btn-fifty").addEventListener("click", usarFifty);
$("btn-swap").addEventListener("click", usarTrocar);
$("btn-next").addEventListener("click", () => {
  atual += 1;
  if (atual >= TOTAL) fimDoJogo(); else mostrarPergunta();
});
$("btn-share").addEventListener("click", partilharImagem);
$("form-name").addEventListener("submit", (e) => {
  e.preventDefault();
  if (guardado) return;
  guardado = true;
  nomeJogador = $("input-name").value.trim();
  if (nomeJogador) localStorage.setItem(NAME_KEY, nomeJogador);
  guardarScore(nomeJogador);
  $("form-name").hidden = true;
  renderScores($("final-scores"));
  renderScores($("start-scores"));
});
renderScores($("start-scores"));
(function dicaInstalar() {
  const instalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (instalada) return;
  const hint = $("install-hint");
  hint.innerHTML = "📲 <b>Instalar como app</b> →";
  hint.hidden = false;
  hint.addEventListener("click", () => { const d = $("install-dialog"); d.showModal(); d.scrollTop = 0; });
  $("install-close").addEventListener("click", () => $("install-dialog").close());
  $("install-dialog").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
})();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
