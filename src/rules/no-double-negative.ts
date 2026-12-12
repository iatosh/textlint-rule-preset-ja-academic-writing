import type { TextlintRuleReporter } from "@textlint/types";
import { tokenize } from "kuromojin";
import { RuleHelper } from "textlint-rule-helper";

const BETWEEN_TWO_NEGATIONS =
	/^(?:は|も|でも|ものでは|ことは|ことも|わけでは|わけでも|とは(?:言え|いえ|限ら|かぎら|言い切れ|いいきれ))$/;
const LONGEST_GAP_IN_TOKENS = 5;

type Token = Awaited<ReturnType<typeof tokenize>>[number];

function isNegation(token: Token): boolean {
	return (
		token.basic_form === "ない" &&
		(token.pos === "助動詞" || token.pos === "形容詞")
	);
}

const noDoubleNegative: TextlintRuleReporter = (context) => {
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
			const tokens = await tokenize(getSource(node));
			tokens.forEach((first, index) => {
				if (!isNegation(first)) {
					return;
				}
				const rest = tokens.slice(index + 1, index + 2 + LONGEST_GAP_IN_TOKENS);
				const gap = rest.findIndex(isNegation);
				const second = rest[gap];
				if (second === undefined) {
					return;
				}
				const between = rest
					.slice(0, gap)
					.map((token) => token.surface_form)
					.join("");
				if (!BETWEEN_TWO_NEGATIONS.test(between)) {
					return;
				}
				report(
					node,
					new RuleError("二重否定", {
						padding: locator.range([
							first.word_position - 1,
							second.word_position - 1 + second.surface_form.length,
						]),
					}),
				);
			});
		},
	};
};

export default noDoubleNegative;
