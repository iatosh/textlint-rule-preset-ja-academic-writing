import { describe, expect, it } from "vitest";
import preset from "../src/index";
import { loadNorms } from "../src/norms";
import { normsToJudge, skillConfig } from "../src/skill";

describe("skillConfig", () => {
	it("turns on exactly the rules that are off by default, as warnings", () => {
		const off = Object.keys(preset.rulesConfig).filter(
			(id) => preset.rulesConfig[id] === false,
		);
		expect(off).toContain("no-koto-ga-dekiru");
		expect(skillConfig()).toEqual({
			rules: {
				"preset-ja-academic-writing": Object.fromEntries(
					off.map((id) => [id, { severity: "warning" }]),
				),
			},
		});
	});
});

describe("normsToJudge", () => {
	it("lists every 規範 without a rule, and none that has one", () => {
		const ids = normsToJudge().map((norm) => norm.id);
		expect(ids).toContain("conclusion-first");
		expect(ids).toContain("subject-predicate-agreement");
		expect(ids).not.toContain("no-passive-voice");
		expect(ids.length + Object.keys(preset.rules).length).toBe(
			loadNorms().length +
				Object.keys(preset.rules).filter(
					(id) => !loadNorms().some((norm) => norm.id === id),
				).length,
		);
	});
});
