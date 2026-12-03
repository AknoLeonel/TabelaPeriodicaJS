import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const R = require("../../js/estudo/relatividade-calc.js");

/** Lê "12,5 s", "0,6c" ou "1 234,5 m" de volta para número. */
const ler = (t) => Number(t.replace(/[^\d,−-]/g, "").replace("−", "-").replace(",", "."));

describe("Relatividade: valores de livro", () => {
	it("c é exata: 299 792 458 m/s", () => {
		expect(R.C).toBe(299792458);
	});

	it("fator de Lorentz", () => {
		expect(R.gama(0)).toBe(1);
		expect(R.gama(0.6)).toBeCloseTo(1.25, 12);
		expect(R.gama(0.8)).toBeCloseTo(5 / 3, 12);
		expect(R.gama(0.28)).toBeCloseTo(25 / 24, 12);
		expect(R.gama(0.96)).toBeCloseTo(25 / 7, 12);
		expect(R.gama(Math.sqrt(3) / 2)).toBeCloseTo(2, 12);
		// múons a 0,995c: γ ≈ 10
		expect(R.gama(0.995)).toBeCloseTo(10.01, 2);
		expect(R.gama(1)).toBeNaN();
		expect(R.gama(-0.1)).toBeNaN();
	});

	it("β a partir de γ (inversa)", () => {
		expect(R.betaDeGama(1)).toBe(0);
		expect(R.betaDeGama(1.25)).toBeCloseTo(0.6, 12);
		expect(R.betaDeGama(2)).toBeCloseTo(0.8660254, 6);
		expect(R.betaDeGama(0.5)).toBeNaN();
		for (const b of [0.1, 0.5, 0.9, 0.99]) expect(R.betaDeGama(R.gama(b))).toBeCloseTo(b, 10);
	});

	it("dilatação do tempo e contração do espaço", () => {
		// a 0,6c, 8 s a bordo viram 10 s na Terra; a 0,8c, 100 m viram 60 m
		expect(R.dilatar(8, 0.6)).toBeCloseTo(10, 12);
		expect(R.proprio(10, 0.6)).toBeCloseTo(8, 12);
		expect(R.contrair(100, 0.8)).toBeCloseTo(60, 12);
		expect(R.contrair(100, 0)).toBe(100);
		// L′ < L₀ para qualquer v > 0
		for (const b of [0.01, 0.3, 0.7, 0.99]) expect(R.contrair(100, b)).toBeLessThan(100);
	});

	it("número com vírgula decimal e espaço de milhar", () => {
		expect(R.num(1.25)).toBe("1,25");
		expect(R.num(5 / 3)).toBe("1,667");
		expect(R.num(10)).toBe("10");
		expect(R.num(179875.47, 0)).toBe("179 875");
		expect(R.num(-0.5)).toBe("−0,5");
		expect(R.num(Number.NaN)).toBe("—");
	});

	it("nota dos desafios de pilotagem", () => {
		expect(R.avaliarAlvo(1.25, 1.25).estrelas).toBe(3);
		expect(R.avaliarAlvo(1.25, 1.26).estrelas).toBe(3);
		expect(R.avaliarAlvo(1.25, 1.28).estrelas).toBe(2);
		expect(R.avaliarAlvo(1.25, 1.33).estrelas).toBe(1);
		expect(R.avaliarAlvo(1.25, 1.5).estrelas).toBe(0);
	});
});

describe("Relatividade: exercícios gerados", () => {
	it.each(R.TIPOS)("%s: 4 alternativas distintas, uma certa, sem NaN", (tipo) => {
		const rng = R.semente(42);
		const posicoes = new Set();
		for (let i = 0; i < 300; i++) {
			const e = R.gerarExercicio(tipo, rng);
			expect(e.ok).toBe(true);
			expect(e.opcoes).toHaveLength(4);
			expect(new Set(e.opcoes).size).toBe(4);
			expect(e.certa).toBeGreaterThanOrEqual(0);
			expect(e.certa).toBeLessThan(4);
			posicoes.add(e.certa);
			const tudo = e.enunciado + e.opcoes.join() + e.passos.join();
			expect(tudo).not.toMatch(/undefined|NaN|Infinity/);
		}
		expect(posicoes.size, "a certa precisa variar de posição").toBe(4);
	});

	it("a alternativa certa confere com a conta refeita do zero", () => {
		const rng = R.semente(7);
		for (let i = 0; i < 300; i++) {
			const tipo = R.TIPOS[i % R.TIPOS.length];
			const e = R.gerarExercicio(tipo, rng);
			const v = /a <b>([\d,]+)c<\/b>/.exec(e.enunciado);
			const certa = ler(e.opcoes[e.certa]);
			if (tipo === "dilatacao") {
				const dt0 = ler(/marca <b>([^<]+)<\/b>/.exec(e.enunciado)[1]);
				expect(certa).toBeCloseTo(R.dilatar(dt0, ler(v[1])), 1);
			} else if (tipo === "proprio") {
				const dtl = ler(/durou <b>([^<]+)<\/b>/.exec(e.enunciado)[1]);
				expect(certa).toBeCloseTo(R.proprio(dtl, ler(v[1])), 1);
			} else if (tipo === "contracao") {
				const L0 = ler(/mede <b>([^<]+)<\/b>/.exec(e.enunciado)[1]);
				expect(certa).toBeCloseTo(R.contrair(L0, ler(v[1])), 1);
			} else if (tipo === "gama") {
				expect(certa).toBeCloseTo(R.gama(ler(v[1])), 2);
			} else if (tipo === "beta") {
				// γ aparece como decimal exato (1,25) ou como fração exata (5/3 ≈ 1,667)
				const m = /γ = (?:(\d+)\/(\d+)|([\d,]+))/.exec(e.enunciado);
				const g = m[1] ? Number(m[1]) / Number(m[2]) : ler(m[3]);
				expect(certa).toBeCloseTo(R.betaDeGama(g), 2);
				expect(certa).toBeLessThan(1);
			}
		}
	});

	it("tipo desconhecido devolve erro em vez de quebrar", () => {
		expect(R.gerarExercicio("nada")).toEqual({ ok: false, erro: expect.stringContaining("desconhecido") });
	});
});
