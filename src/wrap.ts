import type {
	TextlintRuleContext,
	TextlintRuleModule,
	TextlintRuleReporter,
} from "@textlint/types";
import type { DetectedNorm } from "./norms";

type Reporter = TextlintRuleReporter;

function withReason(context: TextlintRuleContext, reason: string) {
	const report: TextlintRuleContext["report"] = (node, error, ...rest) => {
		const explained = Object.assign(
			Object.create(Object.getPrototypeOf(error)),
			error,
			{ message: `${error.message}\n${reason}` },
		);
		context.report(node, explained, ...rest);
	};
	return Object.create(context, {
		report: { value: report, enumerable: true },
	}) as TextlintRuleContext;
}

function explain(reporter: Reporter, reason: string): Reporter {
	return (context, options) =>
		reporter(withReason(context as TextlintRuleContext, reason), options);
}

export function wrapRule(
	rule: TextlintRuleModule,
	norm: DetectedNorm,
): TextlintRuleModule {
	if (typeof rule === "function") {
		return explain(rule, norm.reason);
	}
	return {
		linter: explain(rule.linter, norm.reason),
		fixer: explain(rule.fixer, norm.reason),
	};
}
