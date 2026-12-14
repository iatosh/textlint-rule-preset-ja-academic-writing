import type { TxtNode } from "@textlint/ast-node-types";
import type { TextlintRuleModule, TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";

export const STYLES = ["，．", "、。", "，。"] as const;
const COMMAS = ["，", "、"];
const PERIODS = ["．", "。"];
const BETWEEN_DIGITS = /[0-9０-９]/;

type Mark = { node: TxtNode; index: number; character: string };

function mostUsed(marks: Mark[]): string | undefined {
	const counts = new Map<string, number>();
	for (const mark of marks) {
		counts.set(mark.character, (counts.get(mark.character) ?? 0) + 1);
	}
	// Map keeps insertion order, so the mark seen first wins a tie.
	return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0];
}

const reporter: TextlintRuleReporter = (context, options) => {
	const { Syntax, RuleError, report, getSource, locator, fixer } = context;
	const helper = new RuleHelper(context);
	const style = options?.style;
	if (style !== undefined && !(STYLES as readonly unknown[]).includes(style)) {
		throw new Error(
			`consistent-comma-and-period: "style" must be one of ${STYLES.join(", ")}`,
		);
	}
	const notTheWritersProse = [
		Syntax.Link,
		Syntax.LinkReference,
		Syntax.Image,
		Syntax.ImageReference,
		Syntax.BlockQuote,
	];
	const commas: Mark[] = [];
	const periods: Mark[] = [];
	const reportOthers = (marks: Mark[], expected: string | undefined) => {
		for (const { node, index, character } of marks) {
			if (expected === undefined || character === expected) {
				continue;
			}
			const range = [index, index + 1] as const;
			report(
				node,
				new RuleError(`${character} ${expected}`, {
					padding: locator.range(range),
					fix: fixer.replaceTextRange(range, expected),
				}),
			);
		}
	};
	return {
		[Syntax.Str](node) {
			if (helper.isChildNode(node, notTheWritersProse)) {
				return;
			}
			const text = getSource(node);
			// Indexes are UTF-16 offsets, as textlint ranges are.
			for (let index = 0; index < text.length; index += 1) {
				const character = text.charAt(index);
				const insideNumber =
					BETWEEN_DIGITS.test(text.charAt(index - 1)) &&
					BETWEEN_DIGITS.test(text.charAt(index + 1));
				if (insideNumber) {
					continue;
				}
				if (COMMAS.includes(character)) {
					commas.push({ node, index, character });
				} else if (PERIODS.includes(character)) {
					periods.push({ node, index, character });
				}
			}
		},
		[Syntax.DocumentExit]() {
			const [comma, period] =
				typeof style === "string"
					? [...style]
					: [mostUsed(commas), mostUsed(periods)];
			reportOthers(commas, comma);
			reportOthers(periods, period);
		},
	};
};

const rule: TextlintRuleModule = { linter: reporter, fixer: reporter };
export default rule;
