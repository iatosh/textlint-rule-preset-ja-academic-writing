import { join } from "node:path";
import { TextlintKernel } from "@textlint/kernel";
import markdown from "@textlint/textlint-plugin-markdown";
import TextLintTester from "textlint-tester";
import { describe, expect, it } from "vitest";
import rule from "../../src/rules/user-dictionary";

const fixtures = join(__dirname, "..", "fixtures", "dict");
const tester = new TextLintTester();

tester.run("user-dictionary", rule, {
	valid: [
		{ text: "辞書を渡さなければ何も報告しない．非常に長い文でも同じである．" },
		{
			text: "辞書にない語だけの文である．",
			options: { dictPaths: [join(fixtures, "user.yml")] },
		},
	],
	invalid: [
		{
			text: "非常に大きい．様々な例がある．",
			options: { dictPaths: [join(fixtures, "user.yml")] },
			errors: [
				{ message: "「非常に」は避ける表現です．", range: [0, 3] },
				{ message: "「様々」は避ける表現です．", range: [7, 9] },
			],
		},
		{
			text: "基本的に成り立つ．",
			options: { dictPaths: [join(fixtures, "user.yml")] },
			errors: [
				{
					message:
						"「基本的に」は例外の範囲が曖昧です． 何が例外なのかを書きます． 言い換えの例: 3つの条件を除いて [my-kihonteki]",
					range: [0, 4],
				},
			],
		},
	],
});

async function lint(options: unknown, configBaseDir?: string) {
	const kernel = new TextlintKernel();
	return kernel.lintText("非常に大きい．", {
		ext: ".md",
		...(configBaseDir === undefined ? {} : { configBaseDir }),
		plugins: [{ pluginId: "markdown", plugin: markdown }],
		rules: [
			{
				ruleId: "user-dictionary",
				rule,
				options: options as Record<string, unknown>,
			},
		],
	});
}

describe("user-dictionary paths", () => {
	it("resolves dictPaths from the directory of the textlint config", async () => {
		const result = await lint({ dictPaths: ["user.yml"] }, fixtures);
		expect(result.messages.map((message) => message.message)).toEqual([
			"「非常に」は避ける表現です．",
		]);
	});

	it("names the path of a missing file", async () => {
		await expect(
			lint({ dictPaths: ["missing.yml"] }, fixtures),
		).rejects.toThrow(`${join(fixtures, "missing.yml")}: file: cannot be read`);
	});

	it("names the file and entry of a duplicate id", async () => {
		await expect(
			lint({ dictPaths: ["duplicate.yml"] }, fixtures),
		).rejects.toThrow(
			`${join(fixtures, "duplicate.yml")}: entry 2 (same-id): duplicate id "same-id"`,
		);
	});

	it("names the file and entry of a bad pattern", async () => {
		await expect(
			lint({ dictPaths: ["bad-pattern.yml"] }, fixtures),
		).rejects.toThrow(`${join(fixtures, "bad-pattern.yml")}: entry 1: pattern`);
	});

	it("rejects dictPaths that is not a list of paths", async () => {
		await expect(lint({ dictPaths: "user.yml" }, fixtures)).rejects.toThrow(
			`"dictPaths" must be a list of paths`,
		);
	});
});
