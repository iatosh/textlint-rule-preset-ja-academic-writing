import type {
	TextlintRuleContext,
	TextlintRuleModule,
	TextlintRuleReporter,
} from "@textlint/types";
import type { DetectedNorm } from "./norms";

type Reporter = TextlintRuleReporter;
export type Fact = (originalMessage: string) => string;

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
				message:
					fact === undefined ? reason : `${fact(error.message)} ${reason}`,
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
	fact: Fact | undefined,
): Reporter {
	return (context, options) =>
		reporter(withReason(context as TextlintRuleContext, reason, fact), options);
}

export function wrapRule(
	rule: TextlintRuleModule,
	norm: DetectedNorm,
	fact?: Fact,
): TextlintRuleModule {
	if (typeof rule === "function") {
		return explain(rule, norm.reason, fact);
	}
	return {
		linter: explain(rule.linter, norm.reason, fact),
		fixer: explain(rule.fixer, norm.reason, fact),
	};
}
