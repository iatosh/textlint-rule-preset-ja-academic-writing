import type { TextlintRuleModule } from "@textlint/types";
import { builtinEntries } from "./dictionary/builtin";
import { createDictionaryRule } from "./dictionary/rule";
import type { EntryDefault } from "./dictionary/schema";
import { loadNorms } from "./norms";
import { existingRules } from "./rules/existing";
import userDictionary from "./rules/user-dictionary";
import { wrapRule } from "./wrap";

function presetConfigFor(entryDefault: EntryDefault) {
	const disabledUntilTheWriterEnablesIt = false;
	return entryDefault === "off"
		? disabledUntilTheWriterEnablesIt
		: { severity: entryDefault };
}

const rules: Record<string, TextlintRuleModule> = {
	"user-dictionary": userDictionary,
};
const rulesConfig: Record<string, unknown> = {
	"user-dictionary": { severity: "warning" },
};

for (const entry of builtinEntries) {
	rules[entry.ruleName] = createDictionaryRule(entry);
	rulesConfig[entry.ruleName] = presetConfigFor(entry.default);
}

const optionsByNorm: Record<string, Record<string, unknown>> = {
	"max-sentence-length": { max: 100 },
	"max-commas": { max: 3 },
};

for (const norm of loadNorms()) {
	const existing = existingRules[norm.id];
	if (norm.default === "none" || existing === undefined) {
		continue;
	}
	const config = presetConfigFor(norm.default);
	rules[norm.id] = wrapRule(existing.rule, norm, existing.fact);
	rulesConfig[norm.id] =
		config === false ? false : { ...optionsByNorm[norm.id], ...config };
}

export default { rules, rulesConfig };
