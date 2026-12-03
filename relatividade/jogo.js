/*
 * Missão c — jogo de treino de Relatividade (interface).
 * As contas vêm do motor js/estudo/relatividade-calc.js (window.RCalc) e o
 * conteúdo de conteudo.js (window.MISSAO_C). Um único laço de animação desenha
 * o céu de estrelas (cuja velocidade acompanha a nave) e o visor dos desafios.
 */
(function () {
  "use strict";

  const R = window.RCalc;
  const { PERGUNTAS, MISSOES, PATENTES } = window.MISSAO_C;
  const $ = (s, el = document) => el.querySelector(s);
  const obs = (tipo, ...a) => {
    try {
      if (window.Obs) window.Obs[tipo](...a);
    } catch {
      /* observabilidade nunca derruba o jogo */
    }
  };
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const C_KMS = R.C / 1000;

  // ---------------------------------------------------------------------------
  // Progresso salvo no aparelho
  // ---------------------------------------------------------------------------
  const CHAVE = "missao-c.v1";
  const salvo = (() => {
    const base = { estrelas: {}, xp: 0, melhorSeq: 0, som: true };
    try {
      return { ...base, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") };
    } catch {
      return base;
    }
  })();
  function guardar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(salvo));
    } catch {
      /* modo privado ou sem espaço: o jogo segue sem salvar */
    }
  }

  // ---------------------------------------------------------------------------
  // Som (Web Audio, criado no primeiro toque) e vibração
  // ---------------------------------------------------------------------------
  let audio = null;
  function tom(freq, dur = 0.12, tipo = "sine", vol = 0.06, atraso = 0) {
    if (!salvo.som) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const t0 = audio.currentTime + atraso;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(audio.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch {
      /* sem áudio */
    }
  }
  const vibrar = (p) => {
    try {
      if (navigator.vibrate) navigator.vibrate(p);
    } catch {
      /* sem vibração */
    }
  };
  const som = {
    toque: () => tom(880, 0.05, "triangle", 0.03),
    certo: () => {
      tom(660, 0.12, "sine", 0.07);
      tom(990, 0.18, "sine", 0.06, 0.08);
      vibrar(18);
    },
    errado: () => {
      tom(196, 0.22, "sawtooth", 0.035);
      vibrar([30, 40, 30]);
    },
    fim: () => [523, 659, 784, 1047].forEach((f, i) => tom(f, 0.22, "sine", 0.06, i * 0.09)),
  };

  // ---------------------------------------------------------------------------
  // Céu de estrelas: a velocidade de dobra segue o β da nave
  // ---------------------------------------------------------------------------
  const ceu = (() => {
    const cv = $("#ceu");
    const ctx = cv.getContext("2d", { alpha: false });
    let w = 0;
    let h = 0;
    let dpr = 1;
    let estrelas = [];
    let beta = 0.05;
    let betaAlvo = 0.05;
    function nova(z = Math.random()) {
      return { x: (Math.random() * 2 - 1) * 1.2, y: (Math.random() * 2 - 1) * 1.2, z: 0.05 + z * 0.95, cor: Math.random() < 0.25 ? 1 : 0, pz: 0 };
    }
    function medir() {
      const largura = innerWidth;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      h = innerHeight;
      cv.width = Math.round(largura * dpr);
      cv.height = Math.round(h * dpr);
      // a barra de endereço do celular muda só a altura: não sorteia o céu de novo
      if (largura !== w || !estrelas.length) {
        w = largura;
        const n = Math.round(Math.min(220, Math.max(90, (w * h) / 4200)));
        estrelas = Array.from({ length: n }, () => nova());
      }
      desenhar(0);
    }
    function desenhar(dt) {
      beta += (betaAlvo - beta) * Math.min(1, dt * 3);
      const vel = 0.035 + 1.3 * beta * beta;
      const cx = w * 0.62;
      const cy = h * 0.3;
      // aberração estilizada: quanto mais rápido, mais as estrelas se juntam à frente
      const foco = Math.max(w, h) * (0.55 - 0.25 * beta);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#05060b";
      ctx.fillRect(0, 0, w, h);
      ctx.lineCap = "round";
      for (const s of estrelas) {
        s.pz = s.z;
        s.z -= vel * dt;
        if (s.z <= 0.03) Object.assign(s, nova(1), { pz: 1 });
        const x = cx + (s.x / s.z) * foco;
        const y = cy + (s.y / s.z) * foco;
        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) {
          Object.assign(s, nova(1), { pz: 1 });
          continue;
        }
        const brilho = Math.min(1, (1 - s.z) * 1.4);
        const r = Math.max(0.4, (1 - s.z) * 1.8);
        ctx.strokeStyle = s.cor ? `rgba(120,200,255,${brilho})` : `rgba(235,242,255,${brilho})`;
        ctx.lineWidth = r;
        const rastro = Math.min(s.pz, s.z + vel * 0.05 + beta * 0.05);
        const px = cx + (s.x / rastro) * foco;
        const py = cy + (s.y / rastro) * foco;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x + 0.01, y);
        ctx.stroke();
      }
    }
    addEventListener("resize", medir, { passive: true });
    medir();
    return {
      desenhar,
      set beta(b) {
        betaAlvo = Math.max(0.02, Math.min(0.99, b));
      },
    };
  })();

  // ---------------------------------------------------------------------------
  // Visor dos desafios (relógio de luz / nave com régua)
  // ---------------------------------------------------------------------------
  let visor = null;

  function criarVisor(canvas, modo, L0 = 100) {
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let beta = 0;
    let x = 0;
    let fotonY = 0;
    let fotonDir = 1;
    let trilha = [];
    let fase = 0;
    function medir() {
      const r = canvas.getBoundingClientRect();
      requestAnimationFrame(redesenhar);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!w && r.width) {
        x = r.width * 0.62 + Math.min(r.width * 0.42, 210) / 2;
        trilha = [];
      }
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    function nave(cx, cy, comp, alt) {
      // casco da nave: cápsula com nariz pontudo, desenhada com o comprimento já contraído
      const meio = alt / 2;
      const nariz = Math.min(comp * 0.28, alt * 0.9);
      ctx.beginPath();
      ctx.moveTo(cx - comp / 2, cy - meio + 6);
      ctx.quadraticCurveTo(cx - comp / 2, cy - meio, cx - comp / 2 + 8, cy - meio);
      ctx.lineTo(cx + comp / 2 - nariz, cy - meio);
      ctx.quadraticCurveTo(cx + comp / 2, cy - meio * 0.2, cx + comp / 2, cy);
      ctx.quadraticCurveTo(cx + comp / 2, cy + meio * 0.2, cx + comp / 2 - nariz, cy + meio);
      ctx.lineTo(cx - comp / 2 + 8, cy + meio);
      ctx.quadraticCurveTo(cx - comp / 2, cy + meio, cx - comp / 2, cy + meio - 6);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, cy - meio, 0, cy + meio);
      g.addColorStop(0, "#2a3042");
      g.addColorStop(0.5, "#0d1019");
      g.addColorStop(1, "#1a1f2d");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(127,216,255,0.75)";
      ctx.stroke();
      // motor
      const chama = 6 + beta * 34;
      const gc = ctx.createLinearGradient(cx - comp / 2 - chama, 0, cx - comp / 2, 0);
      gc.addColorStop(0, "rgba(47,91,255,0)");
      gc.addColorStop(1, "rgba(63,200,255,0.9)");
      ctx.fillStyle = gc;
      ctx.beginPath();
      ctx.moveTo(cx - comp / 2, cy - meio * 0.45);
      ctx.lineTo(cx - comp / 2 - chama, cy);
      ctx.lineTo(cx - comp / 2, cy + meio * 0.45);
      ctx.fill();
    }
    function riscos(cy, n) {
      // linhas de velocidade no fundo
      ctx.strokeStyle = "rgba(160,200,255,0.18)";
      ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const yy = ((i * 53.7) % 1) * h;
        const len = 10 + beta * 90;
        const xx = (((i * 97.3 + fase * (40 + beta * 900)) % (w + len)) + w + len) % (w + len);
        if (Math.abs(yy - cy) < 30) continue;
        ctx.beginPath();
        ctx.moveTo(w - xx, yy);
        ctx.lineTo(w - xx + len, yy);
        ctx.stroke();
      }
    }
    function desenharTempo(dt) {
      // relógio de luz visto da Terra: o fóton anda sempre a c (na diagonal),
      // então a componente vertical vale c·√(1 − β²) e o tique fica γ vezes mais lento
      const alt = Math.min(h * 0.5, 120);
      const comp = Math.min(w * 0.42, 210);
      const cy = h * 0.5;
      // escala do desenho: "c" vale cVis px/s; a nave anda a β·c e o fóton, na
      // diagonal, a exatamente c (vertical c·√(1 − β²), horizontal β·c)
      const cVis = Math.min(w * 0.55, 260);
      const vVis = beta * cVis;
      x += vVis * dt;
      const span = w + comp;
      if (x > span) {
        x -= span;
        trilha = [];
      }
      const lim = alt / 2 - 10;
      if (dt === 0) {
        // sem animação (movimento reduzido): nave parada no centro e o zigue-zague
        // completo desenhado pela geometria: a cada ida de 2·lim o fóton avança vVis·t
        const cx0 = w * 0.62;
        const cv = cVis * Math.sqrt(1 - beta * beta);
        const passoX = cv > 0 ? (vVis * (2 * lim)) / cv : 0;
        riscos(cy, 18);
        nave(cx0, cy, comp / R.gama(beta), alt);
        espelhos(cx0, cy, lim);
        ctx.strokeStyle = "rgba(63,200,255,0.75)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let px = cx0;
        let py = cy - lim;
        ctx.moveTo(px, py);
        for (let i = 0; i < 12 && px > -10; i++) {
          px -= passoX || 0;
          py = py === cy - lim ? cy + lim : cy - lim;
          ctx.lineTo(px, py);
          if (!passoX) break;
        }
        ctx.stroke();
        foton(cx0, cy - lim);
        rotulo("Relógio de luz visto da Terra", 14, 22);
        return;
      }
      const cx = x - comp / 2;
      fotonY += fotonDir * cVis * Math.sqrt(1 - beta * beta) * dt;
      if (fotonY > lim) {
        fotonY = lim;
        fotonDir = -1;
      } else if (fotonY < -lim) {
        fotonY = -lim;
        fotonDir = 1;
      }
      riscos(cy, 18);
      nave(cx, cy, comp / R.gama(beta), alt);
      espelhos(cx, cy, lim);
      // trilha do fóton (zigue-zague no referencial da Terra)
      trilha.push([cx, cy + fotonY]);
      if (trilha.length > 140) trilha.shift();
      ctx.lineWidth = 1.6;
      for (let i = 1; i < trilha.length; i++) {
        ctx.strokeStyle = `rgba(63,200,255,${(i / trilha.length) * 0.8})`;
        ctx.beginPath();
        ctx.moveTo(trilha[i - 1][0], trilha[i - 1][1]);
        ctx.lineTo(trilha[i][0], trilha[i][1]);
        ctx.stroke();
      }
      foton(cx, cy + fotonY);
      rotulo("Relógio de luz visto da Terra", 14, 22);
    }
    function espelhos(cx, cy, lim) {
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - lim - 4);
      ctx.lineTo(cx + 18, cy - lim - 4);
      ctx.moveTo(cx - 18, cy + lim + 4);
      ctx.lineTo(cx + 18, cy + lim + 4);
      ctx.stroke();
    }
    function foton(fx, fy) {
      const gl = ctx.createRadialGradient(fx, fy, 0, fx, fy, 14);
      gl.addColorStop(0, "rgba(255,255,255,1)");
      gl.addColorStop(0.35, "rgba(127,216,255,0.8)");
      gl.addColorStop(1, "rgba(47,91,255,0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(fx, fy, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    function desenharEspaco() {
      const margem = 22;
      const reguaW = w - margem * 2;
      const escala = reguaW / L0;
      const g = R.gama(beta);
      const comp = (L0 / g) * escala;
      const cy = h * 0.42;
      const alt = Math.min(h * 0.28, 70);
      riscos(cy, 16);
      // fantasma do comprimento próprio
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.strokeRect(margem, cy - alt / 2, reguaW, alt);
      ctx.setLineDash([]);
      nave(margem + comp / 2, cy, comp, alt);
      // régua
      const ry = h - 34;
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.fillStyle = "rgba(200,210,230,0.75)";
      ctx.lineWidth = 1;
      ctx.font = "500 10px Sora, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.beginPath();
      ctx.moveTo(margem, ry);
      ctx.lineTo(margem + reguaW, ry);
      for (let m = 0; m <= L0; m += 10) {
        const xx = margem + m * escala;
        const grande = m % 50 === 0;
        ctx.moveTo(xx, ry);
        ctx.lineTo(xx, ry - (grande ? 10 : 5));
        if (grande) ctx.fillText(`${m} m`, xx, ry + 14);
      }
      ctx.stroke();
      // marcador L′
      const fx = margem + comp;
      ctx.strokeStyle = "#3fc8ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, cy + alt / 2 + 6);
      ctx.lineTo(fx, ry);
      ctx.stroke();
      ctx.textAlign = "left";
      rotulo("Régua no referencial da Terra", 14, 22);
    }
    function rotulo(t, x0, y0) {
      ctx.font = "400 11px Sora, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(191,233,255,0.7)";
      ctx.fillText(t.toUpperCase(), x0, y0);
    }
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(canvas);
    return {
      set beta(b) {
        beta = b;
      },
      desenhar(dt) {
        if (!w || !h) return;
        fase += dt;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (modo === "tempo") desenharTempo(dt);
        else desenharEspaco(dt);
      },
      parar() {
        ro.disconnect();
      },
    };
  }

  // laço único de animação
  let ultimo = 0;
  let rafId = 0;
  let rodando = false;
  function quadro(t) {
    const dt = Math.min(0.05, (t - ultimo) / 1000 || 0);
    ultimo = t;
    const parado = movimentoReduzido.matches;
    ceu.desenhar(parado ? 0 : dt);
    if (visor) visor.desenhar(parado ? 0 : dt);
    if (rodando) rafId = requestAnimationFrame(quadro);
  }
  /** Com a animação parada (movimento reduzido), redesenha um quadro estático. */
  function redesenhar() {
    if (!rodando) quadro(performance.now());
  }
  function animar(sim) {
    if (sim && !rodando) {
      rodando = true;
      ultimo = performance.now();
      rafId = requestAnimationFrame(quadro);
    } else if (!sim) {
      rodando = false;
      cancelAnimationFrame(rafId);
    }
  }
  document.addEventListener("visibilitychange", () => animar(!document.hidden && !movimentoReduzido.matches));
  movimentoReduzido.addEventListener("change", () => {
    animar(!movimentoReduzido.matches);
    redesenhar();
  });

  // ---------------------------------------------------------------------------
  // Telas e navegação (o botão voltar do celular volta uma tela)
  // ---------------------------------------------------------------------------
  let telaAtual = "inicio";
  /** historico: "empilhar" (padrão), "trocar" (substitui a entrada atual) ou "nada". */
  function mostrar(id, historico = "empilhar") {
    if (telaAtual === "jogo" && id !== "jogo") sairDoJogo();
    for (const t of document.querySelectorAll(".tela")) t.classList.toggle("on", t.id === `t-${id}`);
    telaAtual = id;
    const url = `#${id === "inicio" ? "" : id}`;
    if (historico === "empilhar") history.pushState({ tela: id }, "", url);
    else if (historico === "trocar") history.replaceState({ tela: id }, "", url);
    if (id === "inicio") ceu.beta = 0.05;
    if (id === "mapa") {
      ceu.beta = 0.12;
      desenharMapa();
    }
    scrollTo(0, 0);
    const alvo = $(`#t-${id} h1, #t-${id} h2`);
    if (alvo && id !== "inicio") {
      alvo.setAttribute("tabindex", "-1");
      alvo.focus({ preventScroll: true });
    }
  }
  addEventListener("popstate", (e) => {
    const t = (e.state && e.state.tela) || "inicio";
    for (const d of document.querySelectorAll("dialog[open]")) d.close();
    if (telaAtual === "jogo") avisar("Missão interrompida. O progresso dela não foi salvo.");
    mostrar(t === "jogo" || t === "fim" ? "mapa" : t, "nada");
  });

  let avisoTimer = 0;
  function avisar(txt) {
    const a = $("#aviso");
    a.textContent = txt;
    a.classList.add("on");
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(() => a.classList.remove("on"), 2600);
  }

  // ---------------------------------------------------------------------------
  // Perfil e mapa
  // ---------------------------------------------------------------------------
  const ESTRELA = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6-4.9-4.6 6.6-.8z";
  const estrelaSVG = (cheia, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path class="${cheia ? "estrela-cheia" : "estrela-vazia"}" d="${ESTRELA}"/></svg>`;
  const totalEstrelas = () => Object.values(salvo.estrelas).reduce((a, b) => a + b, 0);
  const patente = () => PATENTES.filter((p) => salvo.xp >= p.xp).pop().nome;
  const liberada = (i) => i === 0 || (salvo.estrelas[MISSOES[i - 1].id] || 0) >= 1;
  const proximaMissao = () => {
    const i = MISSOES.findIndex((m, k) => liberada(k) && !salvo.estrelas[m.id]);
    return i === -1 ? 0 : i;
  };

  function atualizarPerfil() {
    $("#xp").textContent = salvo.xp;
    $("#patente").textContent = patente();
    $("#estrelas-total").textContent = totalEstrelas();
    $("#melhor-seq").textContent = salvo.melhorSeq;
    $("#bt-jogar-txt").textContent = salvo.xp > 0 ? "Continuar a missão" : "Iniciar missão";
  }

  function desenharMapa() {
    const atual = proximaMissao();
    $("#rota").innerHTML = MISSOES.map((m, i) => {
      const est = salvo.estrelas[m.id] || 0;
      const livre = liberada(i);
      const cls = ["missao", est ? "feita" : "", i === atual && livre ? "atual" : ""].join(" ");
      const meta = livre
        ? `<span class="mini-estrelas" aria-hidden="true">${[0, 1, 2].map((k) => estrelaSVG(k < est)).join("")}</span>`
        : `<svg class="cadeado" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
      return `<li><button class="${cls}" type="button" data-missao="${i}" ${livre ? "" : "disabled"}>
        <span class="num"><span class="sr">Missão </span>${String(i + 1).padStart(2, "0")}</span>
        <span class="txt"><span class="titulo">${m.nome}</span><span class="resumo">${m.resumo}</span></span>
        <span class="meta">${meta}<span class="sr">${livre ? `, ${est} de 3 estrelas` : ", bloqueada: conquiste 1 estrela na missão anterior"}</span></span>
      </button></li>`;
    }).join("");
  }

  // ---------------------------------------------------------------------------
  // Partida
  // ---------------------------------------------------------------------------
  let jogo = null;
  let timer = 0;
  const repeticoes = { espera: 0, rep: 0 };
  function pararRepeticao() {
    clearTimeout(repeticoes.espera);
    clearInterval(repeticoes.rep);
  }

  function montarEtapas(m) {
    const lista = [];
    for (const e of m.etapas) {
      if (e.q) {
        const banco = R.embaralhar(PERGUNTAS[e.q], Math.random).slice(0, e.n);
        for (const p of banco) lista.push({ tipo: "q", p });
      } else if (e.x) {
        const tipos = R.embaralhar(e.x, Math.random);
        for (let k = 0; k < e.n; k++) lista.push({ tipo: "x", gerar: tipos[k % tipos.length] });
      } else if (e.alvo) lista.push({ tipo: "alvo", ...e });
    }
    return lista;
  }

  function iniciarMissao(i) {
    const m = MISSOES[i];
    jogo = { i, m, etapas: montarEtapas(m), k: 0, pontos: 0, max: 0, acertos: 0, total: 0, seq: 0, melhorSeq: 0, xp: 0 };
    obs("evento", "missao_c.inicio", { missao: m.id });
    // da tela de resultado, a nova partida substitui a entrada (o voltar leva ao mapa)
    mostrar("jogo", telaAtual === "fim" ? "trocar" : "empilhar");
    $("#h-jogo").textContent = m.nome;
    renderEtapa();
  }

  function sairDoJogo() {
    clearInterval(timer);
    pararRepeticao();
    if (visor) visor.parar();
    visor = null;
  }

  function progresso() {
    const p = jogo.k / jogo.etapas.length;
    $("#trilha-barra").style.transform = `scaleX(${p})`;
    $("#trilha").setAttribute("aria-valuenow", String(Math.round(p * 100)));
    $("#combo").textContent = jogo.seq >= 2 ? `×${jogo.seq}` : "";
  }

  function renderEtapa() {
    sairDoJogo();
    progresso();
    if (jogo.k >= jogo.etapas.length) return terminar();
    const e = jogo.etapas[jogo.k];
    if (e.tipo === "alvo") return renderAlvo(e);
    let dados;
    if (e.tipo === "q") {
      const ordem = R.embaralhar([0, 1, 2, 3], Math.random);
      dados = { etq: "Conceito", enunciado: e.p.p, opcoes: ordem.map((j) => e.p.o[j]), certa: ordem.indexOf(0), explica: e.p.e };
    } else {
      const x = R.gerarExercicio(e.gerar);
      dados = { etq: "Cálculo", enunciado: x.enunciado, opcoes: x.opcoes, certa: x.certa, explica: x.dica, passos: x.passos };
    }
    renderPergunta(dados);
  }

  /** Leva o foco ao enunciado novo (teclado e leitor de tela não voltam ao topo). */
  function focarEnunciado(sel) {
    const alvo = $(sel);
    if (!alvo) return;
    alvo.setAttribute("tabindex", "-1");
    alvo.focus({ preventScroll: true });
  }

  function renderPergunta(d) {
    const tempo = jogo.m.tempo;
    const el = $("#etapa");
    el.innerHTML = `<div class="etapa">
      <div class="linha-etq"><span class="etq">${d.etq} · ${jogo.k + 1}/${jogo.etapas.length}</span>${
        tempo ? `<div class="relogio" id="relogio" role="timer" aria-label="Tempo restante"><svg viewBox="0 0 36 36"><circle class="fundo" cx="18" cy="18" r="15"/><circle class="anel" cx="18" cy="18" r="15" stroke-dasharray="94.25" stroke-dashoffset="0"/></svg><span>${tempo}</span></div>` : ""
      }</div>
      <p class="pergunta" id="enunciado">${d.enunciado}</p>
      <ul class="opcoes" aria-labelledby="enunciado">${d.opcoes
        .map((o, j) => `<li><button class="op" type="button" data-op="${j}"><span class="letra">${"ABCD"[j]}</span><span>${o}</span></button></li>`)
        .join("")}</ul>
      <div class="retorno" id="retorno" aria-live="polite"></div>
    </div>`;
    const botoes = [...el.querySelectorAll(".op")];
    let respondida = false;
    const responder = (j) => {
      if (respondida) return;
      respondida = true;
      clearInterval(timer);
      const ok = j === d.certa;
      botoes.forEach((b, k) => {
        b.disabled = true;
        if (k === d.certa) {
          b.classList.add("certa");
          b.insertAdjacentHTML("beforeend", '<span class="sr"> (resposta certa)</span>');
        } else if (k === j) {
          b.classList.add("errada");
          b.insertAdjacentHTML("beforeend", '<span class="sr"> (sua resposta)</span>');
        }
        else b.classList.add("apagada");
      });
      pontuar(ok ? 1 : 0, true);
      const explica = (ok ? "" : `A certa é a <b>${"ABCD"[d.certa]}</b>. `) + (d.explica || "");
      mostrarRetorno(ok, j === -1 ? "Tempo esgotado" : null, explica, d.passos);
    };
    botoes.forEach((b) =>
      b.addEventListener("click", () => {
        som.toque();
        responder(Number(b.dataset.op));
      }),
    );
    focarEnunciado("#enunciado");
    if (tempo) {
      let resta = tempo;
      const anel = $("#relogio .anel");
      const num = $("#relogio span");
      timer = setInterval(() => {
        // o cronômetro pausa com o app em segundo plano ou com a folha de fórmulas aberta
        if (document.hidden || document.querySelector("dialog[open]")) return;
        resta -= 1;
        num.textContent = String(resta);
        anel.style.strokeDashoffset = String(94.25 * (1 - resta / tempo));
        $("#relogio").classList.toggle("urgente", resta <= 5);
        if (resta <= 3 && resta > 0) tom(520, 0.05, "square", 0.02);
        if (resta <= 0) responder(-1);
      }, 1000);
    }
  }

  function pontuar(fracao, contaAcerto) {
    jogo.max += 1;
    jogo.pontos += fracao;
    if (contaAcerto) {
      jogo.total += 1;
      if (fracao === 1) jogo.acertos += 1;
    }
    if (fracao >= 1 || (!contaAcerto && fracao >= 2 / 3)) {
      jogo.seq += 1;
      jogo.melhorSeq = Math.max(jogo.melhorSeq, jogo.seq);
      jogo.xp += 10 + Math.min(jogo.seq - 1, 5) * 2;
      som.certo();
    } else {
      if (!contaAcerto && fracao > 0) jogo.xp += Math.round(fracao * 15);
      jogo.seq = 0;
      som.errado();
    }
    progresso();
  }

  function mostrarRetorno(ok, titulo, texto, passos, extra = "") {
    const r = $("#retorno");
    r.className = `retorno ${ok ? "ok" : "nao"}`;
    const frases = ok ? ["Na mosca!", "Perfeito!", "Isso aí!", "Exato!"] : ["Quase!", "Não foi dessa vez", "Ops!"];
    r.innerHTML = `<div class="retorno-in">
      <h3>${titulo || frases[Math.floor(Math.random() * frases.length)]}</h3>
      <p>${texto || ""}</p>
      ${passos ? `<div class="passos">${passos.map((p) => `<div>${p}</div>`).join("")}</div>` : ""}
      ${extra}
      <button class="pilula" type="button" id="bt-continuar"><span>${jogo.k + 1 >= jogo.etapas.length ? "Ver resultado" : "Continuar"}</span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></i></button>
    </div>`;
    const bt = $("#bt-continuar");
    bt.addEventListener("click", () => {
      som.toque();
      jogo.k += 1;
      renderEtapa();
    });
    bt.focus({ preventScroll: true });
    r.scrollIntoView({ block: "end", behavior: movimentoReduzido.matches ? "auto" : "smooth" });
  }

  // ----- desafio com o acelerador -----
  function renderAlvo(e) {
    const tempo = e.alvo === "tempo";
    const L0 = 100;
    const el = $("#etapa");
    el.innerHTML = `<div class="etapa painel">
      <span class="etq">Desafio de pilotagem · ${jogo.k + 1}/${jogo.etapas.length}</span>
      <p class="alvo">${e.txt.replace(/(\d+(?:,\d+)?\s?(?:s|m|anos?))/g, "<b>$1</b>")}.</p>
      <div class="visor"><canvas id="visor" aria-label="${tempo ? "Nave com relógio de luz: o fóton ziguezagueia mais devagar quando a nave acelera" : "Nave sobre uma régua de 100 m: ela encolhe quando acelera"}" role="img"></canvas></div>
      <div class="leituras">
        <div class="leitura"><span class="rot">Velocidade</span><b id="l-beta">0c</b><small id="l-kms">0 km/s</small></div>
        <div class="leitura"><span class="rot" style="text-transform:none">Fator γ</span><b id="l-gama">1</b><small>1/√(1 − β²)</small></div>
        <div class="leitura chave"><span class="rot">${tempo ? "1 s na nave" : "L′ medido"}</span><b id="l-alvo">${tempo ? "1 s" : "100 m"}</b><small>${tempo ? "na Terra" : "L₀ = 100 m"}</small></div>
      </div>
      <div class="acelerador">
        <label class="sr" for="acel">Velocidade da nave em frações de c</label>
        <div class="acel-linha">
          <button class="passo" type="button" data-passo="-1" aria-label="Diminuir velocidade">−</button>
          <input type="range" id="acel" min="0" max="0.99" step="0.001" value="0" aria-valuetext="0c">
          <button class="passo" type="button" data-passo="1" aria-label="Aumentar velocidade">+</button>
        </div>
        <div class="acel-escala"><span>0</span><span>0,5c</span><span>0,99c</span></div>
      </div>
      <button class="pilula" type="button" id="bt-travar"><span>Travar velocidade</span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg></i></button>
      <div class="retorno" id="retorno" aria-live="polite"></div>
    </div>`;
    visor = criarVisor($("#visor"), e.alvo, L0);
    focarEnunciado(".alvo");
    const acel = $("#acel");
    const atualizar = () => {
      const b = Number(acel.value);
      const g = R.gama(b);
      acel.style.setProperty("--p", `${(b / 0.99) * 100}%`);
      acel.setAttribute("aria-valuetext", `${R.num(b)}c`);
      $("#l-beta").textContent = `${R.num(b)}c`;
      $("#l-kms").textContent = `${R.num(b * C_KMS, 0)} km/s`;
      $("#l-gama").textContent = R.num(g);
      $("#l-alvo").textContent = tempo ? `${R.num(g, 2)} s` : `${R.num(L0 / g, 1)} m`;
      visor.beta = b;
      ceu.beta = b;
      redesenhar();
    };
    acel.addEventListener("input", atualizar);
    // botões − e +: toque ajusta 0,001c; segurar repete
    for (const bt of el.querySelectorAll(".passo")) {
      const passo = () => {
        if (!acel.isConnected || acel.disabled) return pararRepeticao();
        acel.value = String(Math.min(0.99, Math.max(0, Number(acel.value) + Number(bt.dataset.passo) * 0.001)));
        atualizar();
      };
      bt.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        pararRepeticao();
        passo();
        repeticoes.espera = setTimeout(() => (repeticoes.rep = setInterval(passo, 45)), 380);
      });
      for (const ev of ["pointerup", "pointerleave", "pointercancel"]) bt.addEventListener(ev, pararRepeticao);
      // teclado e leitores de tela disparam click sem ponteiro (detail 0)
      bt.addEventListener("click", (ev) => {
        if (ev.detail === 0) passo();
      });
    }
    atualizar();
    $("#bt-travar").addEventListener("click", () => {
      const b = Number(acel.value);
      const obtido = tempo ? R.gama(b) : R.contrair(L0, b);
      const alvo = tempo ? e.g : e.L;
      const { estrelas, erro } = R.avaliarAlvo(alvo, obtido);
      const bExato = tempo ? R.betaDeGama(e.g) : R.betaDeGama(L0 / e.L);
      pararRepeticao();
      for (const c of el.querySelectorAll(".acelerador button, .acelerador input, #bt-travar")) c.disabled = true;
      $("#bt-travar").hidden = true;
      const antes = { max: jogo.max, pontos: jogo.pontos, xp: jogo.xp, seq: jogo.seq, melhorSeq: jogo.melhorSeq };
      pontuar(estrelas / 3, false);
      const est = `<div class="estrelas" style="justify-content:center;margin:12px 0 2px">${[0, 1, 2].map((k) => estrelaSVG(k < estrelas, k < estrelas ? "on" : "")).join("")}</div>`;
      const conta = tempo
        ? [`Alvo: γ = ${R.num(e.g)} → β = √(1 − 1/γ²) = ${R.num(bExato)}c`, `Você: ${R.num(b)}c → γ = ${R.num(R.gama(b))}`]
        : [`Alvo: L′/L₀ = ${R.num(e.L / L0)} = 1/γ → β = ${R.num(bExato)}c`, `Você: ${R.num(b)}c → L′ = ${R.num(R.contrair(L0, b), 1)} m`];
      const titulos = ["Fora do alvo", "Perto!", "Muito bem!", "Pilotagem perfeita!"];
      mostrarRetorno(
        estrelas > 0,
        titulos[estrelas],
        `Erro de ${R.num(erro * 100, 1)} %. ${estrelas === 3 ? "Precisão de piloto de testes." : "Dica: use − e + para o ajuste fino."}`,
        conta,
        est + (estrelas < 3 ? `<button class="fantasma" type="button" id="bt-de-novo" style="width:100%;margin-top:12px">Tentar de novo</button>` : ""),
      );
      const denovo = $("#bt-de-novo");
      if (denovo)
        denovo.addEventListener("click", () => {
          // desfaz a pontuação desta tentativa e repete o desafio
          Object.assign(jogo, antes);
          renderEtapa();
        });
    });
  }

  function terminar() {
    sairDoJogo();
    const { m, i } = jogo;
    const nota = jogo.max ? jogo.pontos / jogo.max : 0;
    const estrelas = nota >= 0.9 ? 3 : nota >= 0.7 ? 2 : nota >= 0.5 ? 1 : 0;
    const antes = salvo.estrelas[m.id] || 0;
    if (estrelas > antes) jogo.xp += (estrelas - antes) * 20;
    salvo.estrelas[m.id] = Math.max(antes, estrelas);
    salvo.xp += jogo.xp;
    salvo.melhorSeq = Math.max(salvo.melhorSeq, jogo.melhorSeq);
    guardar();
    atualizarPerfil();
    obs("evento", "missao_c.fim", { missao: m.id, estrelas, nota: Math.round(nota * 100) });

    $("#fim-sobre").textContent = estrelas ? `Missão ${i + 1} concluída` : `Missão ${i + 1}`;
    $("#h-fim").textContent = estrelas === 3 ? "Perfeito, piloto!" : estrelas ? "Missão cumprida!" : "Quase lá!";
    $("#fim-estrelas").innerHTML = [0, 1, 2].map((k) => estrelaSVG(k < estrelas, k < estrelas ? "on" : "")).join("");
    $("#fim-estrelas").setAttribute("aria-label", `${estrelas} de 3 estrelas`);
    $("#fim-acertos").textContent = jogo.total ? `${jogo.acertos}/${jogo.total}` : `${Math.round(nota * 100)}%`;
    $("#fim-xp").textContent = `+${jogo.xp}`;
    $("#fim-seq").textContent = String(jogo.melhorSeq);
    const ultima = i === MISSOES.length - 1;
    const temProxima = !ultima && liberada(i + 1);
    $("#fim-msg").textContent = estrelas
      ? ultima
        ? `Você completou a rota até c com ${totalEstrelas()} de 15 estrelas. Patente: ${patente()}.`
        : `Patente atual: ${patente()}. A próxima missão está liberada.`
      : temProxima
        ? "Desta vez não deu estrela, mas a próxima missão continua liberada. Revise as fórmulas (ícone no topo) e tente de novo."
        : "Conquiste ao menos 1 estrela (50% de aproveitamento) para liberar a próxima missão. Revise as fórmulas (ícone no topo) e tente de novo.";
    $("#bt-proxima").hidden = !temProxima;
    const escudo = $(".escudo");
    escudo.style.opacity = estrelas ? "1" : "0.45";
    mostrar("fim", "trocar");
    ceu.beta = 0.05;
    if (estrelas) som.fim();
  }

  // ---------------------------------------------------------------------------
  // Instalação (PWA)
  // ---------------------------------------------------------------------------
  let pedidoInstalar = null;
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const btInstalar = $("#bt-instalar");
  if (!instalado && ios) btInstalar.hidden = false;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pedidoInstalar = e;
    if (!instalado) btInstalar.hidden = false;
  });
  addEventListener("appinstalled", () => {
    btInstalar.hidden = true;
    avisar("Missão c instalada! Procure o ícone na tela inicial.");
    obs("evento", "missao_c.instalado");
  });
  btInstalar.addEventListener("click", async () => {
    if (pedidoInstalar) {
      pedidoInstalar.prompt();
      const r = await pedidoInstalar.userChoice.catch(() => null);
      if (r && r.outcome === "accepted") btInstalar.hidden = true;
      pedidoInstalar = null;
    } else if (ios) $("#d-ios").showModal();
    else avisar("Abra o menu do navegador e escolha “Instalar app”.");
  });
  if ("serviceWorker" in navigator) {
    addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((e) => obs("erro", e, { acao: "registrar service worker (missão c)" }));
    });
  }

  // ---------------------------------------------------------------------------
  // Ligações
  // ---------------------------------------------------------------------------
  $("#bt-jogar").addEventListener("click", () => {
    som.toque();
    mostrar("mapa");
  });
  $("#ir-inicio").addEventListener("click", () => mostrar("inicio"));
  $("#rota").addEventListener("click", (e) => {
    const b = e.target.closest("[data-missao]");
    if (!b || b.disabled) return;
    som.toque();
    iniciarMissao(Number(b.dataset.missao));
  });
  // a entrada anterior a jogo/fim é sempre o mapa: voltar no histórico mantém a pilha limpa
  $("#bt-sair").addEventListener("click", () => history.back());
  $("#bt-proxima").addEventListener("click", () => iniciarMissao(jogo.i + 1));
  $("#bt-repetir").addEventListener("click", () => iniciarMissao(jogo.i));
  $("#bt-mapa").addEventListener("click", () => history.back());
  $("#bt-formulas").addEventListener("click", () => $("#d-formulas").showModal());
  const btSom = $("#bt-som");
  const pintarSom = () => {
    btSom.setAttribute("aria-pressed", String(salvo.som));
  };
  btSom.addEventListener("click", () => {
    salvo.som = !salvo.som;
    guardar();
    pintarSom();
    som.toque();
  });
  for (const d of document.querySelectorAll("dialog")) {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-fechar]")) d.close();
    });
  }

  pintarSom();
  atualizarPerfil();
  history.replaceState({ tela: "inicio" }, "", location.pathname + location.search);
  animar(!movimentoReduzido.matches);
  if (movimentoReduzido.matches) quadro(performance.now());
  obs("evento", "missao_c.aberto", { instalado });
})();
