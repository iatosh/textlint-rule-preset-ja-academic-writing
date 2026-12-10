import { matchPatterns } from "@textlint/regexp-string-matcher";
import type {
	TextlintRuleContext,
	TextlintRuleModule,
	TextlintRuleReportHandler,
} from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import type { DictionaryEntry } from "./schema";

/**
 * The text a writer sees for one match: the entry's message (or one built from
 * the match), then its reason, a suggestion, and its label when it has them.
 */
export function formatMessage(entry: DictionaryEntry, match: string): string {
	const parts = [entry.message ?? `「${match}」は避ける表現です．`];
	if (entry.reason !== undefined) {
		parts.push(entry.reason);
	}
	if (entry.suggest !== undefined) {
		parts.push(`言い換えの例: ${entry.suggest}`);
	}
	return parts.join(" ");
}

/**
 * Report every match of the entries in plain text. Code is never a Str node,
 * and text inside links, images, and block quotes is not the writer's prose.
 */
export function createReporter(
	context: Readonly<TextlintRuleContext>,
	entries: readonly DictionaryEntry[],
	label: (entry: DictionaryEntry) => string,
): TextlintRuleReportHandler {
	const { Syntax, RuleError, report, getSource, locator } = context;
	const helper = new RuleHelper(context);
	const skipped = [
		Syntax.Link,
		Syntax.LinkReference,
		Syntax.Image,
		Syntax.ImageReference,
		Syntax.BlockQuote,
	];
	return {
		[Syntax.Str](node) {
			if (helper.isChildNode(node, skipped)) {
				return;
			}
			const text = getSource(node);
			for (const entry of entries) {
				for (const found of matchPatterns(text, entry.patterns)) {
					report(
						node,
						new RuleError(formatMessage(entry, found.match) + label(entry), {
							padding: locator.range([found.startIndex, found.endIndex]),
						}),
					);
				}
			}
		},
	};
}

/** One built-in entry as one textlint rule, so it can be switched alone. */
export function createDictionaryRule(
	entry: DictionaryEntry,
): TextlintRuleModule {
	return (context) => createReporter(context, [entry], () => "");
}
