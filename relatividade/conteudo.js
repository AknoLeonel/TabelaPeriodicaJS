/*
 * Conteúdo do jogo "Missão c" (só dados): missões, perguntas de conceito e o
 * resumo de fórmulas. A primeira alternativa de cada pergunta é a certa; o jogo
 * embaralha as alternativas antes de mostrar.
 */
(function (raiz) {
  "use strict";

  const PERGUNTAS = {
    postulados: [
      {
        p: "Segundo o 1º postulado de Einstein, as leis da Física são…",
        o: ["as mesmas para todos os observadores em qualquer referencial inercial", "diferentes para quem está em movimento", "válidas apenas no referencial da Terra", "as mesmas só para observadores em repouso"],
        e: "Nenhum referencial inercial é privilegiado: um experimento dá o mesmo resultado em repouso ou em MRU.",
      },
      {
        p: "Um referencial inercial é aquele que está…",
        o: ["em repouso ou em movimento retilíneo uniforme (MRU)", "acelerando de forma constante", "girando com velocidade angular constante", "parado em relação ao Sol"],
        e: "Inercial = sem aceleração: repouso ou velocidade constante em linha reta. Girar já é acelerar.",
      },
      {
        p: "Uma nave a 0,5c acende o farol para a frente. Que velocidade da luz mede um observador parado na Terra?",
        o: ["c", "1,5c", "0,5c", "2c"],
        e: "2º postulado: a velocidade da luz no vácuo independe do movimento entre a fonte e o observador. Velocidades não se somam como no dia a dia.",
      },
      {
        p: "Qual é o valor exato da velocidade da luz no vácuo?",
        o: ["299 792 458 m/s", "299 972 458 m/s", "3 · 10⁶ m/s", "300 000 m/s"],
        e: "c = 299 792 458 m/s (exato, pois define o metro). Cuidado com a troca de dígitos 792 ↔ 972! No dia a dia use c ≈ 3 · 10⁸ m/s.",
      },
      {
        p: "Dentro de um trem em MRU, sem janelas, dá para descobrir com algum experimento se o trem está andando?",
        o: ["Não: nenhum experimento distingue um referencial inercial de outro", "Sim, deixando uma bola cair", "Sim, medindo a velocidade da luz", "Sim, com um pêndulo"],
        e: "É o 1º postulado na prática: a bola cai reto, o pêndulo oscila igual e a luz tem a mesma velocidade c.",
      },
      {
        p: "O 2º postulado afirma que a velocidade da luz no vácuo…",
        o: ["é constante para todos os observadores inerciais", "aumenta quando a fonte se aproxima", "é infinita", "só é constante no referencial da fonte"],
        e: "c é a mesma para todos os observadores em qualquer referencial inercial, não importa o movimento da fonte.",
      },
      {
        p: "300 000 km/s é o mesmo que, aproximadamente…",
        o: ["3 · 10⁸ m/s", "3 · 10⁵ m/s", "3 · 10⁶ m/s", "3 · 10¹¹ m/s"],
        e: "300 000 km/s = 3 · 10⁵ km/s = 3 · 10⁵ · 10³ m/s = 3 · 10⁸ m/s.",
      },
    ],
    dilatacao: [
      {
        p: "O tempo próprio (Δt₀) é o intervalo medido…",
        o: ["por um relógio em repouso em relação aos eventos", "por quem vê a nave passar", "sempre por um relógio na Terra", "pelo relógio que anda mais rápido"],
        e: "Tempo próprio é o do relógio que está junto dos eventos (por exemplo, o de bordo). Ele é o menor intervalo medido.",
      },
      {
        p: "Um astronauta viaja a 0,8c. O que ele percebe no próprio relógio?",
        o: ["Nada de diferente: para ele o relógio funciona normalmente", "O relógio anda mais devagar", "O relógio para", "O relógio adianta"],
        e: "No próprio referencial tudo é normal (1º postulado). Quem está na Terra é que mede o relógio dele atrasado.",
      },
      {
        p: "Múons nascem a ~15 km de altura e vivem ~2,2 µs. Mesmo assim, muitos chegam ao solo. Por quê?",
        o: ["Para a Terra, o tempo de vida deles é dilatado por γ", "Eles viajam mais rápido que a luz", "A gravidade os acelera até o solo", "O frio da atmosfera prolonga a vida deles"],
        e: "A ~0,995c, γ ≈ 10: para a Terra, a vida média passa de 2,2 µs para ~22 µs. Sem a dilatação quase nenhum chegaria ao solo; com ela, uma boa parte chega.",
      },
      {
        p: "Na fórmula Δt′ = γ · Δt₀, como γ é sempre ≥ 1, o tempo dilatado é…",
        o: ["maior ou igual ao tempo próprio", "sempre menor que o tempo próprio", "igual ao tempo próprio", "negativo para velocidades altas"],
        e: "γ ≥ 1, então Δt′ ≥ Δt₀. Só são iguais quando v = 0 (γ = 1).",
      },
    ],
    contracao: [
      {
        p: "O comprimento próprio (L₀) é medido…",
        o: ["no referencial em que o objeto está em repouso", "por quem vê o objeto passar", "sempre com régua de luz", "apenas na Terra"],
        e: "L₀ é medido no referencial em que o objeto está parado (o maior valor possível). Quem o vê passar mede L′ = L₀/γ, um comprimento tão real quanto L₀.",
      },
      {
        p: "A contração do espaço acontece…",
        o: ["só na direção do movimento", "em todas as direções", "só na direção perpendicular ao movimento", "apenas em objetos de muita massa"],
        e: "Uma nave em movimento fica mais curta na direção do movimento; altura e largura não mudam.",
      },
      {
        p: "Para v > 0, como se compara o comprimento medido L′ com o próprio L₀?",
        o: ["L′ < L₀: é sempre menor", "L′ > L₀: é sempre maior", "L′ = L₀", "Depende da massa do objeto"],
        e: "L′ = L₀/γ e γ > 1 quando v > 0, então L′ < L₀. Em v = 0 os dois são iguais.",
      },
      {
        p: "Do ponto de vista do múon, como ele chega ao solo em tão pouco tempo?",
        o: ["Para ele, a atmosfera é que fica contraída por γ", "Ele acelera durante a queda", "Ele atravessa a atmosfera mais rápido que a luz", "O tempo dele é que dilata"],
        e: "No referencial do múon, o tempo é o próprio (2,2 µs), mas os ~15 km de atmosfera se contraem para ~1,5 km.",
      },
    ],
    lorentz: [
      {
        p: "Quanto vale γ para um objeto em repouso (v = 0)?",
        o: ["1", "0", "infinito", "c"],
        e: "γ = 1/√(1 − 0) = 1: sem dilatação e sem contração.",
      },
      {
        p: "O que acontece com γ quando v se aproxima de c?",
        o: ["Cresce sem limite", "Tende a zero", "Tende a 1", "Fica igual a 2"],
        e: "Quando v → c, 1 − v²/c² → 0 e γ → ∞. Por isso nada com massa alcança c.",
      },
    ],
    geral: [
      {
        p: "Na relatividade geral, a gravidade é entendida como…",
        o: ["a curvatura do espaço-tempo causada por massa e energia", "uma força que só existe perto da Terra", "um efeito do campo magnético", "uma consequência da pressão do ar"],
        e: "Massa e energia curvam o espaço-tempo; os corpos seguem o caminho “mais reto” nesse espaço curvo.",
      },
      {
        p: "Princípio da equivalência: num elevador fechado, você não consegue distinguir…",
        o: ["estar parado num campo gravitacional de estar acelerando no espaço", "estar em queda livre de estar parado no chão da Terra", "estar parado de estar girando", "estar na Terra de estar na Lua"],
        e: "Os efeitos de um campo gravitacional e de uma aceleração são localmente indistinguíveis.",
      },
      {
        p: "Raios atingem as duas pontas de um trem ao mesmo tempo para quem está na plataforma. E para um passageiro no meio do trem, que anda para a frente?",
        o: ["Não são simultâneos: ele vê primeiro o raio da frente", "São simultâneos também", "Ele vê primeiro o raio de trás", "Ele não vê nenhum dos dois"],
        e: "Relatividade da simultaneidade: o passageiro vai ao encontro da luz da frente. Eventos simultâneos num referencial podem não ser em outro.",
      },
      {
        p: "E = m · c² significa que…",
        o: ["massa e energia são equivalentes e podem se converter", "a energia de um corpo depende só da velocidade", "a luz tem massa igual a E", "a massa sempre se conserva separada da energia"],
        e: "Equivalência entre massa e energia: uma pequena massa corresponde a uma energia enorme, pois c² é gigantesco.",
      },
      {
        p: "Quanta energia equivale a 1 g de massa? (use c ≈ 3 · 10⁸ m/s)",
        o: ["9 · 10¹³ J", "9 · 10¹⁶ J", "3 · 10⁵ J", "9 · 10¹⁰ J"],
        e: "E = m·c² = 0,001 kg · (3 · 10⁸)² = 0,001 · 9 · 10¹⁶ = 9 · 10¹³ J. (9 · 10¹⁶ J seria para 1 kg.)",
      },
      {
        p: "Por que os relógios dos satélites de GPS recebem correções relativísticas?",
        o: ["A velocidade e a gravidade mais fraca em órbita mudam o ritmo dos relógios", "Porque os satélites são mais rápidos que a luz", "Por causa do frio do espaço", "Não precisam de correção"],
        e: "A velocidade atrasa ~7 µs/dia (especial) e a gravidade menor adianta ~45 µs/dia (geral): saldo de ~38 µs/dia, o que daria erros de km.",
      },
    ],
  };

  /*
   * Etapas de cada missão: "q" = pergunta de conceito (sorteia N do banco),
   * "x" = exercício numérico do motor (tipos), "alvo" = desafio do painel.
   */
  const MISSOES = [
    {
      id: "postulados",
      nome: "Postulados",
      sub: "As regras do universo",
      resumo: "Referenciais inerciais e a velocidade da luz.",
      etapas: [{ q: "postulados", n: 6 }],
    },
    {
      id: "tempo",
      nome: "Dilatação do tempo",
      sub: "Relógios em alta velocidade",
      resumo: "Pilote a nave e faça o tempo esticar.",
      etapas: [
        { alvo: "tempo", g: 1.25, txt: "1 s na nave deve durar 1,25 s na Terra" },
        { q: "dilatacao", n: 2 },
        { x: ["dilatacao", "proprio"], n: 3 },
        { alvo: "tempo", g: 2, txt: "1 ano a bordo deve valer 2 anos na Terra" },
      ],
    },
    {
      id: "espaco",
      nome: "Contração do espaço",
      sub: "A nave que encolhe",
      resumo: "Meça a nave a quase c e veja L′ < L₀.",
      etapas: [
        { alvo: "espaco", L: 80, txt: "Faça a nave de 100 m medir 80 m" },
        { q: "contracao", n: 2 },
        { x: ["contracao"], n: 3 },
        { alvo: "espaco", L: 50, txt: "Agora faça ela medir só 50 m" },
      ],
    },
    {
      id: "lorentz",
      nome: "Fator de Lorentz",
      sub: "Contra o relógio",
      resumo: "Rodada rápida: 25 s por questão.",
      tempo: 25,
      etapas: [
        { q: "lorentz", n: 2 },
        { x: ["gama", "beta", "dilatacao", "contracao", "proprio"], n: 6 },
      ],
    },
    {
      id: "geral",
      nome: "Além da luz",
      sub: "Relatividade geral e E = mc²",
      resumo: "Gravidade, equivalência e simultaneidade.",
      etapas: [{ q: "geral", n: 6 }],
    },
  ];

  const PATENTES = [
    { xp: 0, nome: "Cadete" },
    { xp: 120, nome: "Piloto" },
    { xp: 300, nome: "Navegador" },
    { xp: 520, nome: "Comandante" },
    { xp: 800, nome: "Mestre de Lorentz" },
  ];

  raiz.MISSAO_C = { PERGUNTAS, MISSOES, PATENTES };
})(typeof window !== "undefined" ? window : globalThis);
