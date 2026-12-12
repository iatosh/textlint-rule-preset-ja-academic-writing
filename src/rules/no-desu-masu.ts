import type { TextlintRuleReporter } from "@textlint/types";
import { tokenize } from "kuromojin";
import { RuleHelper } from "textlint-rule-helper";

const OPENING_QUOTES = ["「", "『"];
const CLOSING_QUOTES = ["」", "』"];
const POLITE_AUXILIARIES = ["です", "ます"];

const noDesuMasu: TextlintRuleReporter = (context) => {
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
		async [Syntax.Str](node) {
			if (helper.isChildNode(node, notTheWritersProse)) {
				return;
			}
			let quoteDepth = 0;
			for (const token of await tokenize(getSource(node))) {
				if (OPENING_QUOTES.includes(token.surface_form)) {
					quoteDepth += 1;
				} else if (CLOSING_QUOTES.includes(token.surface_form)) {
					quoteDepth = Math.max(0, quoteDepth - 1);
				} else if (
					quoteDepth === 0 &&
					token.pos === "助動詞" &&
					POLITE_AUXILIARIES.includes(token.basic_form)
				) {
					const start = token.word_position - 1;
					report(
						node,
						new RuleError("です・ます", {
							padding: locator.range([
								start,
								start + token.surface_form.length,
							]),
						}),
					);
				}
			}
		},
	};
};

export default noDesuMasu;
