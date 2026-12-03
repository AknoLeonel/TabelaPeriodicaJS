import { expect, test } from "@playwright/test";

/** Abre o jogo Missão c e coleta erros do console (as fontes do Google podem falhar offline). */
async function abrirJogo(page, progresso) {
	const erros = [];
	page.on("pageerror", (e) => erros.push(String(e)));
	page.on("console", (m) => {
		if (m.type() === "error" && !/fonts\.g|Failed to load resource/.test(m.text())) erros.push(m.text());
	});
	if (progresso) await page.addInitScript((p) => localStorage.setItem("missao-c.v1", JSON.stringify(p)), progresso);
	await page.goto("/relatividade/index.html");
	await expect(page.locator("#bt-jogar")).toBeVisible();
	return erros;
}

const semTransbordo = async (page) => {
	const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
	expect(extra, "rolagem horizontal").toBeLessThanOrEqual(1);
};

/** Responde o que estiver na tela até a missão acabar. */
async function jogarAteOFim(page) {
	for (let i = 0; i < 30; i++) {
		if (await page.locator("#t-fim.on").count()) return;
		const continuar = page.locator("#bt-continuar");
		if (await continuar.count()) {
			await continuar.click();
			continue;
		}
		const travar = page.locator("#bt-travar:visible");
		if (await travar.count()) {
			await page.locator("#acel").fill("0.6");
			await travar.click();
			continue;
		}
		await page.locator(".op:not([disabled])").first().click();
	}
}

test("Missão c: abre, joga a 1ª missão inteira e salva o progresso", async ({ page }) => {
	const erros = await abrirJogo(page);
	await semTransbordo(page);
	await page.locator("#bt-jogar").click();
	await expect(page.locator(".missao")).toHaveCount(5);
	await expect(page.locator('[data-missao="1"]')).toBeDisabled();
	await page.locator('[data-missao="0"]').click();
	await expect(page.locator(".op")).toHaveCount(4);
	await semTransbordo(page);
	await jogarAteOFim(page);
	await expect(page.locator("#t-fim")).toBeVisible();
	await expect(page.locator("#fim-acertos")).toHaveText(/^\d\/6$/);
	const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("missao-c.v1")));
	expect(salvo.xp).toBeGreaterThanOrEqual(0);
	expect(salvo.estrelas).toHaveProperty("postulados");
	expect(erros).toEqual([]);
});

test("Missão c: desafio de pilotagem calcula γ e dá 3 estrelas no alvo exato", async ({ page }) => {
	const erros = await abrirJogo(page, { estrelas: { postulados: 3 }, xp: 50, melhorSeq: 2, som: false });
	await page.locator("#bt-jogar").click();
	await page.locator('[data-missao="1"]').click();
	await expect(page.locator("#visor")).toBeVisible();
	await page.locator("#acel").fill("0.6");
	await expect(page.locator("#l-gama")).toHaveText("1,25");
	await expect(page.locator("#l-kms")).toContainText("179");
	await semTransbordo(page);
	await page.locator("#bt-travar").click();
	await expect(page.locator("#retorno")).toContainText("Pilotagem perfeita");
	await expect(page.locator("#retorno .estrelas .on")).toHaveCount(3);
	expect(erros).toEqual([]);
});

test("Missão c: manifest instalável e folha de fórmulas com c correto", async ({ page }) => {
	await abrirJogo(page);
	const manifest = await page.evaluate(async () => (await fetch(document.querySelector('link[rel="manifest"]').href)).json());
	expect(manifest.short_name).toBe("Missão c");
	expect(manifest.display).toBe("standalone");
	expect(manifest.icons.some((i) => i.sizes === "512x512")).toBe(true);
	for (const i of manifest.icons) expect((await page.request.get(`/relatividade/${i.src}`)).ok(), i.src).toBe(true);
	await page.locator("#bt-formulas").click();
	await expect(page.locator("#d-formulas")).toBeVisible();
	await expect(page.locator("#d-formulas")).toContainText("299 792 458 m/s");
});

test("Missão c: com movimento reduzido o visor ainda é desenhado", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	const erros = await abrirJogo(page, { estrelas: { postulados: 3, tempo: 1 }, xp: 50, melhorSeq: 2, som: false });
	await page.locator("#bt-jogar").click();
	await page.locator('[data-missao="2"]').click();
	await page.locator("#acel").fill("0.8");
	await expect(page.locator("#l-alvo")).toHaveText("60 m");
	const pintado = await page.evaluate(() => {
		const c = document.querySelector("#visor");
		const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
		for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true;
		return false;
	});
	expect(pintado).toBe(true);
	expect(erros).toEqual([]);
});

test.describe("Missão c PWA", () => {
	test.use({ serviceWorkers: "allow" });

	test("Missão c: abre sem internet depois da primeira visita", async ({ page, context }) => {
		await abrirJogo(page);
		await page.evaluate(() => navigator.serviceWorker.ready);
		await page.reload();
		await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
		await context.setOffline(true);
		await page.reload();
		await page.locator("#bt-jogar").click();
		await expect(page.locator(".missao")).toHaveCount(5);
		await context.setOffline(false);
	});
});
