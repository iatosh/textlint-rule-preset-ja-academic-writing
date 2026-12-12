import { dump } from "js-yaml";
import { describe, expect, it } from "vitest";
import { messageFor } from "../../src/dictionary/rule";
import {
	parseBuiltinDictionary,
	parseUserDictionary,
} from "../../src/dictionary/schema";

const fields = {
	id: "no-sample",
	patterns: ["見本"],
	reason: "見本の理由．",
	default: "warning",
};
const toYaml = (entry: Record<string, unknown>) => dump([entry]);
const builtin = toYaml(fields);

describe("parseBuiltinDictionary", () => {
	it("reads an entry with every field", () => {
		expect(parseBuiltinDictionary(builtin, "builtin.yml")).toEqual([
			{
				ruleName: "no-sample",
				patterns: ["見本"],
				reason: "見本の理由．",
				suggest: undefined,
				labelInMessage: undefined,
				default: "warning",
			},
		]);
	});

	it.each([
		["id", `"id" is required`],
		["reason", `"reason" is required`],
		["default", `"default" must be error, warning, or off`],
	])("requires %s", (field, problem) => {
		const { [field]: _omitted, ...rest } = fields as Record<string, unknown>;
		const text = toYaml(rest);
		expect(() => parseBuiltinDictionary(text, "builtin.yml")).toThrow(problem);
	});

	it("rejects a bare string", () => {
		expect(() => parseBuiltinDictionary("- 見本", "builtin.yml")).toThrow(
			"builtin.yml: entry 1: must be a mapping",
		);
	});

	it("rejects an unknown default and names the entry", () => {
		expect(() =>
			parseBuiltinDictionary(builtin.replace("warning", "info"), "builtin.yml"),
		).toThrow("builtin.yml: entry 1 (no-sample): ");
	});

	it("rejects an id that is not kebab-case", () => {
		expect(() =>
			parseBuiltinDictionary(
				builtin.replace("no-sample", "NoSample"),
				"builtin.yml",
			),
		).toThrow(`"id" must be kebab-case`);
	});
});

describe("parseUserDictionary", () => {
	it("reads a bare string as one entry", () => {
		expect(parseUserDictionary("- 見本\n- /見本[一二]/", "user.yml")).toEqual([
			{
				patterns: ["見本"],
				reason: undefined,
				suggest: undefined,
				labelInMessage: undefined,
			},
			{
				patterns: ["/見本[一二]/"],
				reason: undefined,
				suggest: undefined,
				labelInMessage: undefined,
			},
		]);
	});

	it("reads an empty file as no entries", () => {
		expect(parseUserDictionary("", "user.yml")).toEqual([]);
		expect(parseUserDictionary("# 語はまだ無い\n", "user.yml")).toEqual([]);
	});

	it("rejects default, which belongs to the rule's severity", () => {
		expect(() =>
			parseUserDictionary(`- patterns: ["見本"]\n  default: error`, "user.yml"),
		).toThrow(`user.yml: entry 1: unknown field "default"`);
	});

	it("rejects a duplicate id and names it", () => {
		expect(() =>
			parseUserDictionary(
				`- id: twice\n  patterns: ["あ"]\n- id: twice\n  patterns: ["い"]`,
				"user.yml",
			),
		).toThrow(`user.yml: entry 2 (twice): duplicate id "twice"`);
	});

	it("rejects a pattern that is not a valid regular expression", () => {
		expect(() =>
			parseUserDictionary(`- patterns: ["/(/"]`, "user.yml"),
		).toThrow(`user.yml: entry 1: pattern "/(/" is not valid`);
	});

	it.each(["/x*/", "/(?:とても)?/"])(
		"rejects the pattern %s, which matches an empty string",
		(pattern) => {
			expect(() => parseUserDictionary(dump([pattern]), "user.yml")).toThrow(
				`user.yml: entry 1: pattern ${JSON.stringify(pattern)} matches an empty string`,
			);
		},
	);

	it("rejects an empty pattern list", () => {
		expect(() => parseUserDictionary("- patterns: []", "user.yml")).toThrow(
			`"patterns" must be a non-empty list`,
		);
	});

	it("rejects a file that is not a list", () => {
		expect(() => parseUserDictionary("patterns: 見本", "user.yml")).toThrow(
			"user.yml: file: must be a list of entries",
		);
	});
});

describe("messageFor", () => {
	const phrase = {
		patterns: ["見本"],
		message: undefined,
		reason: undefined,
		suggest: undefined,
		labelInMessage: undefined,
	};

	it.each([
		[{ message: "見本は避けましょう．" }, "見本は避けましょう．"],
		[{ reason: "見本の理由．" }, "見本の理由．"],
		[
			{ message: "見本は避けましょう．", reason: "見本の理由．" },
			"見本は避けましょう． 見本の理由．",
		],
		[{}, "「見本」は避ける表現です．"],
	])("builds the report from %j", (fields, expected) => {
		expect(messageFor({ ...phrase, ...fields }, "見本")).toBe(expected);
	});
});
