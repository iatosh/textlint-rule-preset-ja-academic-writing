import type { TextlintRuleModule } from "@textlint/types";
import { builtinEntries } from "./dictionary/builtin";
import { createDictionaryRule } from "./dictionary/rule";
import type { EntryDefault } from "./dictionary/schema";
import userDictionary from "./rules/user-dictionary";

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

export default { rules, rulesConfig };
