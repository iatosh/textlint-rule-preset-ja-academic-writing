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
		expect(preset.rules["no-vague-recent-years"]).toBeTypeOf("function");
		expect(preset.rulesConfig["no-vague-recent-years"]).toEqual({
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
			["no-vague-recent-years", 1],
			["no-colloquial-intensifier", 2],
		]);
	});
});
