import { join } from "node:path";
import type { TextlintRuleModule } from "@textlint/types";
import { createDictionaryRule } from "./dictionary/rule";
import { loadBuiltinDictionary } from "./dictionary/schema";
import userDictionary from "./rules/user-dictionary";

// biome-ignore lint/suspicious/noExplicitAny: rules take different option types
const rules: Record<string, TextlintRuleModule<any>> = {
	"user-dictionary": userDictionary,
};
// The generic rule reports nothing until the writer gives it dictPaths.
const rulesConfig: Record<string, unknown> = {
	"user-dictionary": { severity: "warning" },
};

// Each built-in entry is its own rule; "off" entries are 候補, present but disabled.
for (const entry of loadBuiltinDictionary(
	join(__dirname, "..", "dict", "phrases.yml"),
)) {
	rules[entry.id] = createDictionaryRule(entry);
	rulesConfig[entry.id] =
		entry.default === "off" ? false : { severity: entry.default };
}

export default { rules, rulesConfig };
