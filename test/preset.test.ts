import { TextlintKernel } from "@textlint/kernel";
import markdown from "@textlint/textlint-plugin-markdown";
import { describe, expect, it } from "vitest";
import preset from "../src/index";

async function lintWithPreset(text: string) {
	const kernel = new TextlintKernel();
	const rules = Object.entries(preset.rules)
		.filter(([ruleId]) => preset.rulesConfig[ruleId] !== false)
		.map(([ruleId, rule]) => ({
			ruleId,
			rule,
			options: preset.rulesConfig[ruleId] as Record<string, unknown>,
		}));
	return kernel.lintText(text, {
		ext: ".md",
		plugins: [{ pluginId: "markdown", plugin: markdown }],
		rules,
	});
}

describe("preset", () => {
	it("has a configuration for every rule and no other", () => {
		expect(Object.keys(preset.rulesConfig).sort()).toEqual(
			Object.keys(preset.rules).sort(),
		);
	});

	it("registers each built-in dictionary entry under its id", () => {
		expect(preset.rules["no-vague-time-words"]).toBeTypeOf("function");
		expect(preset.rulesConfig["no-vague-time-words"]).toEqual({
			severity: "warning",
		});
		expect(preset.rulesConfig["no-colloquial-intensifier"]).toEqual({
			severity: "error",
		});
	});

	it("keeps an entry whose default is off present but disabled", () => {
		expect(preset.rules["no-koto-ga-dekiru"]).toBeTypeOf("function");
		expect(preset.rulesConfig["no-koto-ga-dekiru"]).toBe(false);
	});

	it("reports with each entry's default severity", async () => {
		const result = await lintWithPreset(
			"近年，とても精度が高い手法が提案された．測定することができる．",
		);
		expect(
			result.messages.map((message) => [message.ruleId, message.severity]),
		).toEqual([
			["no-vague-time-words", 1],
			["no-colloquial-intensifier", 2],
		]);
	});

	const reportsOf = async (ruleId: string, text: string) =>
		(await lintWithPreset(text)).messages
			.filter((message) => message.ruleId === ruleId)
			.map((message) => [message.message, message.severity]);

	it("allows a sentence of 100 characters and reports one of 101", async () => {
		const sentence = (length: number) => `${"あ".repeat(length - 1)}．`;
		expect(await reportsOf("max-sentence-length", sentence(100))).toEqual([]);
		expect(await reportsOf("max-sentence-length", sentence(101))).toEqual([
			[
				"101文字あります（上限100文字）． 長い文は，主語と述語の対応を追うのが難しくなります．",
				1,
			],
		]);
	});

	it.each([
		["，", "．"],
		["、", "。"],
	])(
		"allows three %s in a sentence and reports a fourth",
		async (comma, period) => {
			const clauses = ["走ると", "歩くと", "止まると", "休むと", "眠る"];
			const sentence = (commas: number) =>
				`${clauses.slice(0, commas + 1).join(comma)}${period}`;
			expect(await reportsOf("max-commas", sentence(3))).toEqual([]);
			expect(await reportsOf("max-commas", sentence(4))).toEqual([
				["読点が多い文は，たいてい複数の内容を1文に詰め込んでいます．", 1],
			]);
		},
	);
});
