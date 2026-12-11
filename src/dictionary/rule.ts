import { matchPatterns } from "@textlint/regexp-string-matcher";
import type {
	TextlintRuleContext,
	TextlintRuleModule,
	TextlintRuleReportHandler,
} from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import type { Phrase } from "./schema";

export function messageFor(phrase: Phrase, match: string): string {
	const parts = [phrase.fixedMessage ?? `「${match}」は避ける表現です．`];
	if (phrase.reason !== undefined) {
		parts.push(phrase.reason);
	}
	if (phrase.suggest !== undefined) {
		parts.push(`言い換えの例: ${phrase.suggest}`);
	}
	if (phrase.labelInMessage !== undefined) {
		parts.push(`[${phrase.labelInMessage}]`);
	}
	return parts.join(" ");
}

export function createReporter(
	context: Readonly<TextlintRuleContext>,
	phrases: readonly Phrase[],
): TextlintRuleReportHandler {
	const { Syntax, RuleError, report, getSource, locator } = context;
	const helper = new RuleHelper(context);
	const notTheWritersProse = [
		Syntax.Link,
		Syntax.LinkReference,
		Syntax.Image,
		Syntax.ImageReference,
		Syntax.BlockQuote,
	];
	return {
		[Syntax.Str](node) {
			if (helper.isChildNode(node, notTheWritersProse)) {
				return;
			}
			const text = getSource(node);
			for (const phrase of phrases) {
				for (const found of matchPatterns(text, phrase.patterns)) {
					report(
						node,
						new RuleError(messageFor(phrase, found.match), {
							padding: locator.range([found.startIndex, found.endIndex]),
						}),
					);
				}
			}
		},
	};
}

export function createDictionaryRule(phrase: Phrase): TextlintRuleModule {
	return (context) => createReporter(context, [phrase]);
}
