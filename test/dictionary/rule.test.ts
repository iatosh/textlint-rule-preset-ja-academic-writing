import TextLintTester from "textlint-tester";
import { createDictionaryRule } from "../../src/dictionary/rule";

const tester = new TextLintTester();

const entry = {
	fixedMessage: "見本のメッセージ．",
	reason: "見本の理由．",
	suggest: undefined,
	labelInMessage: undefined,
};

tester.run(
	"a string pattern",
	createDictionaryRule({ ...entry, patterns: ["見本"] }),
	{
		valid: [
			"手本を示す．",
			"コードの中は報告しない: `見本` を呼ぶ．",
			"```\n見本\n```",
			"リンクの中は報告しない: [見本の頁](https://example.com/)．",
			"> 引用の中の見本は報告しない．",
		],
		invalid: [
			{
				text: "これは見本である．見本を示す．",
				errors: [
					{ message: "見本のメッセージ． 見本の理由．", range: [3, 5] },
					{ message: "見本のメッセージ． 見本の理由．", range: [9, 11] },
				],
			},
			{
				text: "1行目．\n\n2行目に見本がある．",
				errors: [{ range: [10, 12] }],
			},
			{
				text: "**強調の中の見本**は報告する．",
				errors: [{ range: [7, 9] }],
			},
		],
	},
);

tester.run(
	"a regular expression pattern",
	createDictionaryRule({ ...entry, patterns: ["/見本[一二]/", "手本"] }),
	{
		valid: ["見本三を示す．"],
		invalid: [
			{
				text: "見本一と手本を示す．",
				errors: [{ range: [0, 3] }, { range: [4, 6] }],
			},
		],
	},
);

tester.run(
	"a suggestion",
	createDictionaryRule({ ...entry, patterns: ["見本"], suggest: "実例" }),
	{
		invalid: [
			{
				text: "見本を示す．",
				errors: [
					{ message: "見本のメッセージ． 見本の理由． 言い換えの例: 実例" },
				],
			},
		],
	},
);
