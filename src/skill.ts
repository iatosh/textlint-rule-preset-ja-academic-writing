#!/usr/bin/env node
import preset from "./index";
import { loadNorms } from "./norms";

const PRESET = "preset-ja-academic-writing";

// Rules that are off by default report 候補: the skill turns them on as
// warnings and judges each report by reading.
export function skillConfig() {
	const candidates = Object.entries(preset.rulesConfig)
		.filter(([, config]) => config === false)
		.map(([id]) => [id, { severity: "warning" }]);
	return { rules: { [PRESET]: Object.fromEntries(candidates) } };
}

// 規範 that no rule detects yet. The skill judges them by reading.
export function normsToJudge() {
	return loadNorms()
		.filter((norm) => !(norm.id in preset.rules))
		.map(({ id, title, message, reason }) => ({ id, title, message, reason }));
}

if (require.main === module) {
	const output = process.argv[2] === "norms" ? normsToJudge() : skillConfig();
	console.log(JSON.stringify(output, null, 2));
}
