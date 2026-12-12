import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { builtinEntries } from "../src/dictionary/builtin";
import type { BuiltinEntry } from "../src/dictionary/schema";
import preset from "../src/index";
import { loadNorms, type Norm } from "../src/norms";
import {
	renderContextOnlyTable,
	renderDetectedTable,
	replaceNormTables,
} from "../src/readme";

const norms: Norm[] = [
	{
		id: "has-rule",
		title: "ルールがある規範",
		message: undefined,
		reason: "理由1．",
		default: "warning",
		kind: "structure",
	},
	{
		id: "no-rule-yet",
		title: "ルールがまだ無い規範",
		message: undefined,
		reason: "理由2．",
		default: "off",
		kind: "dependency",
	},
	{
		id: "judged-in-context",
		title: "文脈層が判定する規範",
		message: undefined,
		reason: "理由3．",
		default: "none",
	},
];

const entry: BuiltinEntry = {
	ruleName: "no-sample-phrase",
	patterns: ["見本"],
	message: undefined,
	reason: "理由4．",
	suggest: undefined,
	labelInMessage: undefined,
	default: "off",
};

describe("renderDetectedTable", () => {
	const rendered = renderDetectedTable(
		norms,
		[entry],
		["has-rule", "no-sample-phrase", "user-dictionary"],
	);

	it("lists a 規範 that has a rule", () => {
		expect(rendered).toContain(
			"| `has-rule` | ルールがある規範 | 理由1． | warning | 回数と構造 |",
		);
	});

	it("leaves out a 規範 whose rule does not exist yet", () => {
		expect(rendered).not.toContain("no-rule-yet");
	});

	it("leaves out a 規範 that has no 検出", () => {
		expect(rendered).not.toContain("judged-in-context");
	});

	it("lists an entry of the built-in dictionary", () => {
		expect(rendered).toContain(
			"| `no-sample-phrase` | 見本 | 理由4． | 無効（候補） | 辞書 |",
		);
	});
});

describe("renderContextOnlyTable", () => {
	it("lists only the 規範 that have no 検出", () => {
		expect(renderContextOnlyTable(norms).split("\n").slice(2)).toEqual([
			"| `judged-in-context` | 文脈層が判定する規範 | 理由3． |",
		]);
	});
});

describe("README", () => {
	const current = () =>
		replaceNormTables(
			readFileSync(join(__dirname, "..", "README.md"), "utf8"),
			loadNorms(),
			builtinEntries,
			Object.keys(preset.rules),
		);

	it("carries the tables generated from the lists and the preset's rules (run npm run docs:norms)", () => {
		expect(current()).toBe(
			readFileSync(join(__dirname, "..", "README.md"), "utf8"),
		);
	});

	it.each(["detected-norms", "context-only-norms"])(
		"fails without the %s markers",
		(name) => {
			const other =
				name === "detected-norms" ? "context-only-norms" : "detected-norms";
			expect(() =>
				replaceNormTables(
					`<!-- ${other}:start -->\n<!-- ${other}:end -->`,
					norms,
					[entry],
					[],
				),
			).toThrow(`README must contain <!-- ${name}:start -->`);
		},
	);
});
