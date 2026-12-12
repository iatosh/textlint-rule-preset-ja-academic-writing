import type { TextlintRuleModule, TextlintRuleReporter } from "@textlint/types";
import maxTen from "textlint-rule-max-ten";
import noDoubledConjunction from "textlint-rule-no-doubled-conjunction";
import noDoubledConjunctiveGa from "textlint-rule-no-doubled-conjunctive-particle-ga";
import noDroppingRa from "textlint-rule-no-dropping-the-ra";
import sentenceLength from "textlint-rule-sentence-length";
import type { Fact, Wrapping } from "../wrap";
import noDesuMasu from "./no-desu-masu";
import noDoubleNegative from "./no-double-negative";

const PERIODS = ["．", "。"];

// ponytail: textlint-rule-max-ten counts one comma character, so it runs once
// per character. A sentence that mixes 「，」 and 「、」 is counted separately for
// each; write a rule of our own if that matters.
const maxCommas: TextlintRuleReporter = (context, options) => {
	const perComma = ["，", "、"].map((touten) =>
		maxTen(context, { ...options, touten, kuten: PERIODS }),
	);
	return {
		async [context.Syntax.Paragraph](node) {
			for (const handlers of perComma) {
				await handlers[context.Syntax.Paragraph]?.(node);
			}
		},
	};
};

// ponytail: the count is read out of the English message of
// textlint-rule-sentence-length; the boundary test fails if its wording changes.
const sentenceLengthFact: Fact = (originalMessage) => {
	const [, length, max] =
		/length\((\d+).*maximum sentence length of (\d+)/.exec(originalMessage) ??
		[];
	return length === undefined
		? originalMessage
		: `${length}文字あります（上限${max}文字）．`;
};

export const existingRules: Record<
	string,
	Wrapping & { rule: TextlintRuleModule }
> = {
	"max-sentence-length": {
		rule: sentenceLength,
		fact: sentenceLengthFact,
		defaults: { max: 100 },
	},
	"max-commas": { rule: maxCommas, defaults: { max: 3 } },
	"no-desu-masu": { rule: noDesuMasu },
	"no-double-negative": { rule: noDoubleNegative },
	"no-dropping-ra": { rule: noDroppingRa },
	"no-doubled-conjunctive-ga": { rule: noDoubledConjunctiveGa },
	"no-doubled-conjunction": { rule: noDoubledConjunction },
};
