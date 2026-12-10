import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "js-yaml";
import { describe, expect, it } from "vitest";
import preset from "../src/index";
import {
	loadNorms,
	NORM_DEFAULTS,
	parseNorms,
	replaceNormsTable,
} from "../src/norms";

const root = join(__dirname, "..");
const norms = loadNorms();

const one = (fields: Record<string, unknown>) =>
	JSON.stringify([
		{
			id: "no-sample",
			title: "見本の題",
			reason: "見本の理由．",
			default: "warning",
			kind: "structure",
			...fields,
		},
	]);

describe("parseNorms", () => {
	it("reads an entry with a 検出", () => {
		expect(parseNorms(one({}), "norms.yml")).toEqual([
			{
				id: "no-sample",
				title: "見本の題",
				reason: "見本の理由．",
				default: "warning",
				kind: "structure",
			},
		]);
	});

	it("reads an entry with no 検出", () => {
		const [norm] = parseNorms(
			one({ default: "none", kind: undefined }),
			"norms.yml",
		);
		expect(norm).toMatchObject({ default: "none", kind: undefined });
	});

	it("rejects a duplicate id and names the entry", () => {
		const text = JSON.stringify([
			...JSON.parse(one({})),
			...JSON.parse(one({})),
		]);
		expect(() => parseNorms(text, "norms.yml")).toThrow(
			`norms.yml: entry 2 (no-sample): duplicate id "no-sample"`,
		);
	});

	it("rejects an id that is not kebab-case", () => {
		expect(() => parseNorms(one({ id: "No_Sample" }), "norms.yml")).toThrow(
			`norms.yml: entry 1 (No_Sample): "id" must be kebab-case`,
		);
	});

	it("rejects an unknown default", () => {
		expect(() => parseNorms(one({ default: "info" }), "norms.yml")).toThrow(
			`norms.yml: entry 1 (no-sample): "default" must be error, warning, off, or none`,
		);
	});

	it("rejects an unknown kind", () => {
		expect(() => parseNorms(one({ kind: "latex" }), "norms.yml")).toThrow(
			`"kind" must be one of`,
		);
	});

	it("rejects a kind on an entry with no 検出", () => {
		expect(() => parseNorms(one({ default: "none" }), "norms.yml")).toThrow(
			`"kind" must be omitted when "default" is none`,
		);
	});

	it.each(["title", "reason"])("requires %s", (field) => {
		expect(() => parseNorms(one({ [field]: "" }), "norms.yml")).toThrow(
			`"${field}" must be a non-empty string`,
		);
	});

	it("rejects an unknown field", () => {
		expect(() => parseNorms(one({ severity: "error" }), "norms.yml")).toThrow(
			`unknown field "severity"`,
		);
	});
});

describe("norms/norms.yml", () => {
	it("loads, and uses every default", () => {
		expect(norms.length).toBeGreaterThan(0);
		for (const normDefault of NORM_DEFAULTS) {
			expect(norms.map((norm) => norm.default)).toContain(normDefault);
		}
	});
});

// 規範 that have a 検出 in the list but no rule in the preset yet.
// A Task that adds a rule removes its ID from here; the list ends empty.
const NOT_IMPLEMENTED = [
	"no-renyo-chushi",
	"no-passive-voice",
	"no-doubled-joshi",
	"max-sentence-length",
	"max-commas",
	"punctuation-width",
	"consistent-comma-and-period",
	"no-two-topic-clauses",
	"subject-predicate-distance",
	"max-predicates",
	"subject-predicate-agreement",
	"long-modifier-first",
	"ambiguous-attachment",
	"missing-respectively",
];

// Rules of the preset that are not 規範 of the list: the generic rule for the
// writer's dictionaries, and the entries of the built-in dictionary, which is
// the list of phrase 規範.
function rulesOutsideTheList(): string[] {
	const dictionary = join(root, "dict", "phrases.yml");
	const entries = existsSync(dictionary)
		? (load(readFileSync(dictionary, "utf8")) as { id: string }[])
		: [];
	return ["user-dictionary", ...entries.map((entry) => entry.id)];
}

describe("the list and the preset", () => {
	const withDetection = norms
		.filter((norm) => norm.default !== "none")
		.map((norm) => norm.id);
	const ruleIds = Object.keys(preset.rules);

	it("every 規範 with a 検出 has a rule, except those not implemented yet", () => {
		const missing = withDetection.filter((id) => !ruleIds.includes(id));
		expect(missing.sort()).toEqual([...NOT_IMPLEMENTED].sort());
	});

	it("every rule is a 規範 of the list or comes from a dictionary", () => {
		const outside = rulesOutsideTheList();
		const unknown = ruleIds.filter(
			(id) => !withDetection.includes(id) && !outside.includes(id),
		);
		expect(unknown).toEqual([]);
	});

	it("no 規範 without a 検出 has a rule", () => {
		const judgedInContext = norms
			.filter((norm) => norm.default === "none")
			.map((norm) => norm.id);
		expect(ruleIds.filter((id) => judgedInContext.includes(id))).toEqual([]);
	});
});

describe("README", () => {
	it("carries the table generated from the list (run npm run docs:norms)", () => {
		const readme = readFileSync(join(root, "README.md"), "utf8");
		expect(replaceNormsTable(readme, norms)).toBe(readme);
	});

	it("fails without the two markers", () => {
		expect(() => replaceNormsTable("# README", norms)).toThrow(
			"README must contain",
		);
	});
});
