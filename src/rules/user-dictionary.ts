import { resolve } from "node:path";
import type { TextlintRuleModule } from "@textlint/types";
import { createReporter } from "../dictionary/rule";
import { type DictionaryEntry, loadUserDictionary } from "../dictionary/schema";

export type UserDictionaryOptions = {
	/** Dictionary files, resolved from the directory of the textlint config. */
	dictPaths?: string[];
};

/**
 * Report phrases from the writer's own dictionary files. All entries share
 * this rule's severity, because textlint sets severity per rule.
 */
const rule: TextlintRuleModule<UserDictionaryOptions> = (
	context,
	options = {},
) => {
	const dictPaths = options.dictPaths ?? [];
	if (
		!Array.isArray(dictPaths) ||
		dictPaths.some((path) => typeof path !== "string")
	) {
		throw new Error(`user-dictionary: "dictPaths" must be a list of paths`);
	}
	const baseDir = context.getConfigBaseDir() ?? process.cwd();
	const entries: DictionaryEntry[] = dictPaths.flatMap((path) =>
		loadUserDictionary(resolve(baseDir, path)),
	);
	return createReporter(context, entries, (entry) =>
		entry.id === undefined ? "" : ` [${entry.id}]`,
	);
};

export default rule;
