import { resolve } from "node:path";
import type { TextlintRuleModule } from "@textlint/types";
import { createReporter } from "../dictionary/rule";
import { loadUserDictionary } from "../dictionary/schema";

export type UserDictionaryOptions = {
	/** Dictionary files, resolved from the directory of the textlint config. */
	dictPaths?: string[];
};

function readDictPaths(options: Record<string, unknown>): string[] {
	const dictPaths = options.dictPaths ?? [];
	if (
		!Array.isArray(dictPaths) ||
		dictPaths.some((path) => typeof path !== "string")
	) {
		throw new Error(`user-dictionary: "dictPaths" must be a list of paths`);
	}
	return dictPaths;
}

const rule: TextlintRuleModule = (context, options = {}) => {
	const baseDir = context.getConfigBaseDir() ?? process.cwd();
	const phrases = readDictPaths(options).flatMap((path) =>
		loadUserDictionary(resolve(baseDir, path)),
	);
	return createReporter(context, phrases);
};

export default rule;
