import type { TextlintRuleReporter } from "@textlint/types";
import { tokenize } from "kuromojin";
import { RuleHelper } from "textlint-rule-helper";

const COMMAS = ["，", "、"];
const INFLECTED = ["動詞", "形容詞", "助動詞"];
const CONTINUATIVE_FORMS = ["連用形", "連用テ接続", "連用ニ接続"];

const noRenyoChushi: TextlintRuleReporter = (context) => {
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
				const before = tokens[index - 1];
				const after = tokens[index + 1];
				// A word with nothing before it in its clause is an item of a list
				// (読み，書き，計算), not the end of a clause.
				const endsAClause = before !== undefined && before.pos !== "記号";
				if (
					endsAClause &&
					after !== undefined &&
					COMMAS.includes(after.surface_form) &&
					INFLECTED.includes(token.pos) &&
					CONTINUATIVE_FORMS.includes(token.conjugated_form)
				) {
					const start = token.word_position - 1;
					report(
						node,
						new RuleError("連用中止", {
							padding: locator.range([
								start,
								start + token.surface_form.length,
							]),
						}),
					);
				}
			});
		},
	};
};

export default noRenyoChushi;
