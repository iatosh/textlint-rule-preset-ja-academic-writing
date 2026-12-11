import { join } from "node:path";
import type { TextlintRuleModule } from "@textlint/types";
import { createDictionaryRule } from "./dictionary/rule";
import { type EntryDefault, loadBuiltinDictionary } from "./dictionary/schema";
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

for (const entry of loadBuiltinDictionary(
	join(__dirname, "..", "dict", "phrases.yml"),
)) {
	rules[entry.ruleName] = createDictionaryRule(entry);
	rulesConfig[entry.ruleName] = presetConfigFor(entry.default);
}

export default { rules, rulesConfig };
