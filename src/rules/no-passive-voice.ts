import type { TextlintRuleReporter } from "@textlint/types";
import { tokenize } from "kuromojin";
import { RuleHelper } from "textlint-rule-helper";

const VERBS_OF_A_THOUGHT_THAT_COMES_BY_ITSELF = ["思う"];

type Token = Awaited<ReturnType<typeof tokenize>>[number];

// れる after a 五段 or サ変 verb is the passive, because their possibility has
// its own form (読める, できる). られる after a 一段 verb is the passive or
// possibility in one form (見られる), so it is not reported.
// ponytail: respect (先生が話された) has the same form and is reported.
function isPassive(tokens: readonly Token[], index: number): boolean {
	const suffix = tokens[index];
	const verb = tokens[index - 1];
	return (
		suffix !== undefined &&
		verb !== undefined &&
		suffix.pos === "動詞" &&
		suffix.pos_detail_1 === "接尾" &&
		suffix.basic_form === "れる" &&
		!VERBS_OF_A_THOUGHT_THAT_COMES_BY_ITSELF.includes(verb.basic_form)
	);
}

const noPassiveVoice: TextlintRuleReporter = (context) => {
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
			tokens.forEach((token, index) => {
				const verb = tokens[index - 1];
				if (verb === undefined || !isPassive(tokens, index)) {
					return;
				}
				const start = verb.word_position - 1;
				const end = token.word_position - 1 + token.surface_form.length;
				report(
					node,
					new RuleError("受動態", { padding: locator.range([start, end]) }),
				);
			});
		},
	};
};

export default noPassiveVoice;
