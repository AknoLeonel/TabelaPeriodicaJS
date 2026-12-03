/*
 * Motor da Relatividade Especial (usado pelo jogo em /relatividade/).
 * Fator de Lorentz, dilatação do tempo, contração do espaço e geração de
 * exercícios com alternativas construídas a partir dos erros mais comuns.
 * Funções puras (testáveis em Node). Textos em português, vírgula decimal.
 */
(function (raiz) {
  "use strict";

  /** Velocidade da luz no vácuo, valor exato por definição do metro (m/s). */
  const C = 299792458;

  /** Escreve um número com vírgula decimal e até `casas` casas (sem zeros à direita). */
  function num(x, casas = 3) {
    if (!Number.isFinite(x)) return "—";
    const f = 10 ** casas;
    const r = Math.round(x * f) / f;
    const [int, dec] = Math.abs(r).toFixed(casas).split(".");
    const intFmt = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    const decFmt = (dec || "").replace(/0+$/, "");
    return (r < 0 ? "−" : "") + intFmt + (decFmt ? "," + decFmt : "");
  }

  /** Fator de Lorentz γ = 1/√(1 − β²), com β = v/c em [0, 1). */
  function gama(beta) {
    if (!Number.isFinite(beta) || beta < 0 || beta >= 1) return NaN;
    return 1 / Math.sqrt(1 - beta * beta);
  }

  /** β que produz um dado γ (γ ≥ 1): β = √(1 − 1/γ²). */
  function betaDeGama(g) {
    if (!Number.isFinite(g) || g < 1) return NaN;
    return Math.sqrt(1 - 1 / (g * g));
  }

  /** Dilatação do tempo: Δt′ = γ·Δt₀. */
  const dilatar = (dt0, beta) => gama(beta) * dt0;
  /** Tempo próprio a partir do dilatado: Δt₀ = Δt′/γ. */
  const proprio = (dtLinha, beta) => dtLinha / gama(beta);
  /** Contração do espaço: L′ = L₀/γ = L₀·√(1 − β²). */
  const contrair = (L0, beta) => L0 / gama(beta);

  /**
   * Nota de precisão de um desafio: erro relativo entre o obtido e o alvo.
   * 3 estrelas até 1 %, 2 até 3 %, 1 até 8 %, senão 0 (tente de novo).
   */
  function avaliarAlvo(alvo, obtido) {
    const erro = Math.abs(obtido - alvo) / Math.abs(alvo);
    const estrelas = erro <= 0.01 ? 3 : erro <= 0.03 ? 2 : erro <= 0.08 ? 1 : 0;
    return { erro, estrelas };
  }

  // ---------------------------------------------------------------------------
  // Exercícios. Velocidades vindas de triplas pitagóricas (a² + b² = h²) dão
  // β = a/h e γ = h/b exatos, então as contas fecham sem arredondamento.
  // ---------------------------------------------------------------------------
  const TRIPLAS = [
    { a: 3, b: 4, h: 5 }, // β = 0,6 → γ = 1,25
    { a: 4, b: 3, h: 5 }, // β = 0,8 → γ = 5/3
    { a: 3, b: 4, h: 5 },
    { a: 4, b: 3, h: 5 },
    { a: 7, b: 24, h: 25 }, // β = 0,28 → γ = 25/24
    { a: 24, b: 7, h: 25 }, // β = 0,96 → γ = 25/7
  ];
  const sortear = (lista, rng) => lista[Math.floor(rng() * lista.length) % lista.length];

  function embaralhar(lista, rng) {
    const l = lista.slice();
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1)) % (i + 1);
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }

  /**
   * Monta 4 alternativas distintas (pelo texto exibido) com a certa em posição
   * sorteada. `erradas` vem dos erros típicos; `reserva` completa se repetir.
   */
  function alternativas(certa, erradas, reserva, fmt, rng) {
    const vistos = new Set([fmt(certa)]);
    const ops = [];
    for (const x of [...erradas, ...reserva]) {
      if (ops.length === 3) break;
      if (!Number.isFinite(x) || x <= 0) continue;
      const t = fmt(x);
      if (vistos.has(t)) continue;
      vistos.add(t);
      ops.push(t);
    }
    const todas = embaralhar([fmt(certa), ...ops], rng);
    return { opcoes: todas, certa: todas.indexOf(fmt(certa)) };
  }

  const UNID_TEMPO = [
    { u: "s", k: [1, 2, 3, 4] },
    { u: "min", k: [1, 2, 3] },
    { u: "anos", k: [1, 2, 3, 4] },
  ];
  const betaTxt = (t) => num(t.a / t.h) + "c";
  /** γ = h/b é um decimal exato (até 3 casas)? Se não for, mostramos a fração. */
  const exato = (t) => Math.abs(Math.round((t.h / t.b) * 1000) - (t.h / t.b) * 1000) < 1e-9;
  /** γ como aparece nas contas: decimal exato (1,25) ou fração exata (5/3). */
  const gamaConta = (t) => (exato(t) ? num(t.h / t.b) : `${t.h}/${t.b}`);
  const gamaTxt = (t) =>
    `1/√(1 − ${num(t.a / t.h)}²) = 1/√${num(1 - (t.a / t.h) ** 2, 4)} = 1/${num(t.b / t.h)} = ${exato(t) ? num(t.h / t.b) : `${t.h}/${t.b} ≈ ${num(t.h / t.b)}`}`;

  function exDilatacao(rng) {
    const t = sortear(TRIPLAS, rng);
    const un = sortear(UNID_TEMPO, rng);
    const k = sortear(un.k, rng);
    const dt0 = t.b * k;
    const beta = t.a / t.h;
    const g = t.h / t.b;
    const certa = dt0 * g;
    const fmt = (x) => `${num(x, 2)} ${un.u}`;
    const alt = alternativas(certa, [dt0 / g, dt0 / (1 - beta * beta), dt0 * beta], [dt0 * (1 + beta), dt0 * 2, dt0 * 1.5], fmt, rng);
    return {
      tipo: "dilatacao",
      enunciado: `Uma nave passa pela Terra a <b>${betaTxt(t)}</b>. O relógio de bordo marca <b>${fmt(dt0)}</b> (tempo próprio). Quanto tempo passa para quem está na Terra?`,
      ...alt,
      passos: [`γ = ${gamaTxt(t)}`, `Δt′ = γ·Δt₀ = ${gamaConta(t)} · ${fmt(dt0)} = <b>${fmt(certa)}</b>`],
      dica: "O tempo dilatado é sempre maior que o próprio: multiplique por γ.",
    };
  }

  function exProprio(rng) {
    const t = sortear(TRIPLAS, rng);
    const un = sortear(UNID_TEMPO, rng);
    const k = sortear(un.k, rng);
    const dtl = t.h * k;
    const beta = t.a / t.h;
    const g = t.h / t.b;
    const certa = dtl / g;
    const fmt = (x) => `${num(x, 2)} ${un.u}`;
    const alt = alternativas(certa, [dtl * g, dtl * beta, dtl * (1 - beta * beta)], [dtl / 2, dtl * 0.9, dtl * 0.5], fmt, rng);
    return {
      tipo: "proprio",
      enunciado: `Da Terra, a viagem de uma sonda a <b>${betaTxt(t)}</b> durou <b>${fmt(dtl)}</b>. Quanto tempo marcou o relógio a bordo da sonda?`,
      ...alt,
      passos: [`γ = ${gamaTxt(t)}`, `Δt₀ = Δt′/γ = ${fmt(dtl)} ÷ ${exato(t) ? num(g) : `(${gamaConta(t)})`} = <b>${fmt(certa)}</b>`],
      dica: "Quem viaja junto com o relógio mede o tempo próprio, o menor de todos.",
    };
  }

  function exContracao(rng) {
    const t = sortear(TRIPLAS, rng);
    const k = sortear([4, 8, 20, 40], rng);
    const L0 = t.h * k;
    const beta = t.a / t.h;
    const g = t.h / t.b;
    const certa = L0 / g;
    const fmt = (x) => `${num(x, 2)} m`;
    const alt = alternativas(certa, [L0 * g, L0 * beta, L0 * (1 - beta * beta)], [L0 / 2, L0 * 0.9, L0 * 0.7], fmt, rng);
    return {
      tipo: "contracao",
      enunciado: `Uma nave mede <b>${fmt(L0)}</b> em repouso (comprimento próprio). Que comprimento mede um observador que a vê passar a <b>${betaTxt(t)}</b>?`,
      ...alt,
      passos: [`γ = ${gamaTxt(t)}`, `L′ = L₀/γ = ${fmt(L0)} ÷ ${exato(t) ? num(g) : `(${gamaConta(t)})`} = <b>${fmt(certa)}</b>`],
      dica: "Para v > 0, o comprimento medido é sempre menor: L′ < L₀.",
    };
  }

  function exGama(rng) {
    const t = sortear(TRIPLAS, rng);
    const beta = t.a / t.h;
    const certa = t.h / t.b;
    const fmt = (x) => num(x, 3);
    const alt = alternativas(certa, [1 / (1 - beta * beta), Math.sqrt(1 - beta * beta), 1 / beta, 1 + beta], [2, 1.5, 3], fmt, rng);
    return {
      tipo: "gama",
      enunciado: `Qual é o fator de Lorentz <b>γ</b> de um objeto a <b>${betaTxt(t)}</b>?`,
      ...alt,
      passos: [`γ = 1/√(1 − (v/c)²)`, `γ = ${gamaTxt(t)}`, `Resposta: <b>γ ${exato(t) ? "=" : "≈"} ${fmt(certa)}</b>`],
      dica: "Eleve β ao quadrado, subtraia de 1, tire a raiz e inverta.",
    };
  }

  function exBeta(rng) {
    const t = sortear(TRIPLAS, rng);
    const g = t.h / t.b;
    const certa = t.a / t.h;
    const fmt = (x) => num(x, 3) + "c";
    const alt = alternativas(certa, [1 / g, 1 - 1 / (g * g), g - 1].filter((x) => x < 1), [0.5, 0.75, 0.9, 0.99], fmt, rng);
    return {
      tipo: "beta",
      enunciado: `Um relógio em movimento atrasa de modo que <b>γ = ${exato(t) ? num(g, 3) : `${t.h}/${t.b} ≈ ${num(g, 3)}`}</b>. Qual é a velocidade dele?`,
      ...alt,
      passos: [`De γ = 1/√(1 − β²) vem β = √(1 − 1/γ²)`, `1/γ² = (${t.b}/${t.h})² = ${num((t.b / t.h) ** 2, 4)}`, `β = √(1 − ${num((t.b / t.h) ** 2, 4)}) = √${num(1 - (t.b / t.h) ** 2, 4)} = <b>${fmt(certa)}</b>`],
      dica: "Isole β: β² = 1 − 1/γ².",
    };
  }

  const GERADORES = { dilatacao: exDilatacao, proprio: exProprio, contracao: exContracao, gama: exGama, beta: exBeta };
  const TIPOS = Object.keys(GERADORES);

  /** Gera um exercício numérico. `rng` deve devolver números em [0, 1). */
  function gerarExercicio(tipo, rng = Math.random) {
    const g = GERADORES[tipo];
    if (!g) return { ok: false, erro: `Tipo de exercício desconhecido: ${tipo}` };
    return { ok: true, ...g(rng) };
  }

  /** Gerador pseudoaleatório com semente (mulberry32), para partidas reproduzíveis. */
  function semente(s) {
    let a = s >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const API = { C, num, gama, betaDeGama, dilatar, proprio, contrair, avaliarAlvo, gerarExercicio, TIPOS, semente, embaralhar };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else raiz.RCalc = API;
})(typeof window !== "undefined" ? window : globalThis);
