import type {
	TextlintRuleContext,
	TextlintRuleModule,
	TextlintRuleReporter,
} from "@textlint/types";
import { type DetectedNorm, reportText } from "./norms";

type Reporter = TextlintRuleReporter;
export type Fact = (originalMessage: string) => string;
export type Wrapping = {
	fact?: Fact;
	factOnly?: boolean;
	defaults?: Record<string, unknown>;
};

function withReason(
	context: TextlintRuleContext,
	reason: string,
	fact: Fact | undefined,
) {
	const report: TextlintRuleContext["report"] = (node, error, ...rest) => {
		const explained = Object.assign(
			Object.create(Object.getPrototypeOf(error)),
			error,
			{
				message: [fact?.(error.message), reason]
					.filter((part) => part)
					.join(" "),
			},
		);
		context.report(node, explained, ...rest);
	};
	return Object.create(context, {
		report: { value: report, enumerable: true },
	}) as TextlintRuleContext;
}

function explain(
	reporter: Reporter,
	reason: string,
	{ fact, factOnly, defaults }: Wrapping,
): Reporter {
	const text = factOnly ? "" : reason;
	return (context, options) =>
		reporter(withReason(context as TextlintRuleContext, text, fact), {
			...defaults,
			...options,
		});
}

export function wrapRule(
	rule: TextlintRuleModule,
	norm: DetectedNorm,
	wrapping: Wrapping = {},
): TextlintRuleModule {
	if (typeof rule === "function") {
		return explain(rule, reportText(norm), wrapping);
	}
	return {
		linter: explain(rule.linter, reportText(norm), wrapping),
		fixer: explain(rule.fixer, reportText(norm), wrapping),
	};
}
