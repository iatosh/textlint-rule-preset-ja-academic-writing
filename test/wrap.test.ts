import { TextlintKernel } from "@textlint/kernel";
import markdown from "@textlint/textlint-plugin-markdown";
import type { TextlintRuleModule, TextlintRuleReporter } from "@textlint/types";
import { describe, expect, it } from "vitest";
import type { DetectedNorm } from "../src/norms";
import { wrapRule } from "../src/wrap";

const norm: DetectedNorm = {
	id: "no-example-word",
	title: "見本の語を使わない",
	message: undefined,
	reason: "見本の理由です．",
	default: "warning",
	kind: "morphological",
};

const WORD = "見本";

const reportWord: TextlintRuleReporter = (context, options) => {
	const { Syntax, RuleError, report, getSource, locator, fixer } = context;
	const replacement = (options as { replacement?: string }).replacement;
	return {
		[Syntax.Str](node) {
			const index = getSource(node).indexOf(WORD);
			if (index === -1) {
				return;
			}
			const range = [index, index + WORD.length] as const;
			report(
				node,
				new RuleError("見本の語があります．", {
					padding: locator.range(range),
					...(replacement === undefined
						? {}
						: { fix: fixer.replaceTextRange(range, replacement) }),
				}),
			);
		},
	};
};

const kernel = new TextlintKernel();

function run(rule: TextlintRuleModule, options: Record<string, unknown> = {}) {
	return {
		ext: ".md",
		plugins: [{ pluginId: "markdown", plugin: markdown }],
		rules: [{ ruleId: norm.id, rule, options }],
	};
}

describe("wrapRule", () => {
	const text = "ここに見本がある．";

	it("reports the reason in place of the original message", async () => {
		const result = await kernel.lintText(text, run(wrapRule(reportWord, norm)));
		expect(result.messages.map((message) => message.message)).toEqual([
			"見本の理由です．",
		]);
	});

	it("keeps the range the original rule reported", async () => {
		const plain = await kernel.lintText(text, run(reportWord));
		const wrapped = await kernel.lintText(
			text,
			run(wrapRule(reportWord, norm)),
		);
		expect(wrapped.messages[0]?.range).toEqual(plain.messages[0]?.range);
		expect(wrapped.messages[0]?.range).toEqual([3, 5]);
	});

	it("passes options through to the original rule", async () => {
		const result = await kernel.lintText(
			text,
			run(wrapRule(reportWord, norm), { replacement: "実物" }),
		);
		expect(result.messages[0]?.fix?.text).toBe("実物");
	});

	it("uses its defaults for the options the writer leaves out", async () => {
		const wrapped = wrapRule(reportWord, norm, {
			defaults: { replacement: "既定" },
		});
		const onlySeverity = await kernel.lintText(
			text,
			run(wrapped, { severity: "error" }),
		);
		const overridden = await kernel.lintText(
			text,
			run(wrapped, { replacement: "実物" }),
		);
		expect(onlySeverity.messages[0]?.fix?.text).toBe("既定");
		expect(overridden.messages[0]?.fix?.text).toBe("実物");
	});

	it("keeps the fix of a rule exported as a linter and a fixer", async () => {
		const fixable = { linter: reportWord, fixer: reportWord };
		const result = await kernel.fixText(
			text,
			run(wrapRule(fixable, norm), { replacement: "実物" }),
		);
		expect(result.output).toBe("ここに実物がある．");
	});
});
