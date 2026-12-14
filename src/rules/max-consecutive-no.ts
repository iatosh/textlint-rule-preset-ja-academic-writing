import type { TextlintRuleReporter } from "@textlint/types";
import { tokenize } from "kuromojin";
import { RuleHelper } from "textlint-rule-helper";

const WORD_CLASSES_INSIDE_A_CHAIN = ["名詞", "接頭詞"];

const maxConsecutiveNo: TextlintRuleReporter = (context, options) => {
	const { Syntax, RuleError, report, getSource, locator } = context;
	const helper = new RuleHelper(context);
	const max = typeof options?.maxNo === "number" ? options.maxNo : 2;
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
			let count = 0;
			for (const token of await tokenize(getSource(node))) {
				if (token.pos === "助詞" && token.surface_form === "の") {
					count += 1;
					if (count === max + 1) {
						const start = token.word_position - 1;
						report(
							node,
							new RuleError(`${count}`, {
								padding: locator.range([start, start + 1]),
							}),
						);
					}
				} else if (!WORD_CLASSES_INSIDE_A_CHAIN.includes(token.pos)) {
					count = 0;
				}
			}
		},
	};
};

export default maxConsecutiveNo;
