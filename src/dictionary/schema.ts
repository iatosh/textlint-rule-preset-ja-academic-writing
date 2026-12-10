import { readFileSync } from "node:fs";
import { matchPatterns } from "@textlint/regexp-string-matcher";
import { load } from "js-yaml";

export type Severity = "error" | "warning";
export type EntryDefault = Severity | "off";

/** One phrase to report, in the single shape the rules read. */
export type DictionaryEntry = {
	/** Rule name for a built-in entry; an optional label in a writer's dictionary. */
	id: string | undefined;
	patterns: string[];
	/** Undefined in a writer's dictionary means: build the message from the match. */
	message: string | undefined;
	reason: string | undefined;
	suggest: string | undefined;
};

export type BuiltinEntry = DictionaryEntry & {
	id: string;
	message: string;
	reason: string;
	default: EntryDefault;
};

const ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const DEFAULTS: readonly string[] = ["error", "warning", "off"];
const USER_KEYS: readonly string[] = [
	"id",
	"patterns",
	"message",
	"reason",
	"suggest",
];
const BUILTIN_KEYS: readonly string[] = [...USER_KEYS, "default"];

export class DictionaryError extends Error {
	constructor(source: string, entry: string, problem: string) {
		super(`${source}: ${entry}: ${problem}`);
		this.name = "DictionaryError";
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(
	raw: Record<string, unknown>,
	key: string,
	fail: (problem: string) => never,
): string | undefined {
	const value = raw[key];
	if (value === undefined) {
		return undefined;
	}
	if (typeof value !== "string" || value === "") {
		return fail(`"${key}" must be a non-empty string`);
	}
	return value;
}

function checkPattern(pattern: unknown, fail: (problem: string) => never) {
	if (typeof pattern !== "string" || pattern === "") {
		return fail("each pattern must be a non-empty string");
	}
	try {
		matchPatterns("", [pattern]);
	} catch (error) {
		return fail(
			`pattern ${JSON.stringify(pattern)} is not valid: ${(error as Error).message}`,
		);
	}
	return pattern;
}

function parseEntries(text: string, source: string): unknown[] {
	// An empty file, or one with only comments, is a dictionary with no entries.
	const hasContent = text
		.split("\n")
		.some((line) => line.trim() !== "" && !line.trimStart().startsWith("#"));
	if (!hasContent) {
		return [];
	}
	let data: unknown;
	try {
		data = load(text);
	} catch (error) {
		throw new DictionaryError(source, "file", (error as Error).message);
	}
	if (data === undefined || data === null) {
		return [];
	}
	if (!Array.isArray(data)) {
		throw new DictionaryError(source, "file", "must be a list of entries");
	}
	return data;
}

function normalize(
	raw: unknown,
	index: number,
	source: string,
	allowedKeys: readonly string[],
	allowBareString: boolean,
): { entry: DictionaryEntry; raw: Record<string, unknown>; label: string } {
	const position = `entry ${index + 1}`;
	if (typeof raw === "string") {
		const fail = (problem: string): never => {
			throw new DictionaryError(source, position, problem);
		};
		if (!allowBareString) {
			fail("must be a mapping with id, patterns, message, reason, and default");
		}
		const pattern = checkPattern(raw, fail);
		return {
			entry: {
				id: undefined,
				patterns: [pattern],
				message: undefined,
				reason: undefined,
				suggest: undefined,
			},
			raw: {},
			label: position,
		};
	}
	if (!isRecord(raw)) {
		throw new DictionaryError(
			source,
			position,
			"must be a string or a mapping",
		);
	}
	const label =
		typeof raw.id === "string" ? `${position} (${raw.id})` : position;
	const fail = (problem: string): never => {
		throw new DictionaryError(source, label, problem);
	};
	for (const key of Object.keys(raw)) {
		if (!allowedKeys.includes(key)) {
			fail(`unknown field "${key}"`);
		}
	}
	const id = optionalString(raw, "id", fail);
	if (id !== undefined && !ID_PATTERN.test(id)) {
		fail(`"id" must be kebab-case, such as no-example-phrase`);
	}
	if (!Array.isArray(raw.patterns) || raw.patterns.length === 0) {
		fail(`"patterns" must be a non-empty list`);
	}
	const patterns = (raw.patterns as unknown[]).map((pattern) =>
		checkPattern(pattern, fail),
	);
	return {
		entry: {
			id,
			patterns,
			message: optionalString(raw, "message", fail),
			reason: optionalString(raw, "reason", fail),
			suggest: optionalString(raw, "suggest", fail),
		},
		raw,
		label,
	};
}

function rejectDuplicateIds(ids: (string | undefined)[], source: string): void {
	const seen = new Set<string>();
	ids.forEach((id, index) => {
		if (id === undefined) {
			return;
		}
		if (seen.has(id)) {
			throw new DictionaryError(
				source,
				`entry ${index + 1} (${id})`,
				`duplicate id "${id}"`,
			);
		}
		seen.add(id);
	});
}

/**
 * Parse a writer's dictionary. Only the pattern is required: a bare string is
 * one entry, and a mapping may add id, message, reason, and suggest.
 */
export function parseUserDictionary(
	text: string,
	source: string,
): DictionaryEntry[] {
	const entries = parseEntries(text, source).map(
		(raw, index) => normalize(raw, index, source, USER_KEYS, true).entry,
	);
	rejectDuplicateIds(
		entries.map((entry) => entry.id),
		source,
	);
	return entries;
}

/** Parse the built-in dictionary, where every field but suggest is required. */
export function parseBuiltinDictionary(
	text: string,
	source: string,
): BuiltinEntry[] {
	const entries = parseEntries(text, source).map((raw, index) => {
		const normalized = normalize(raw, index, source, BUILTIN_KEYS, false);
		const fail = (problem: string): never => {
			throw new DictionaryError(source, normalized.label, problem);
		};
		const { id, message, reason } = normalized.entry;
		if (id === undefined) {
			return fail(`"id" is required`);
		}
		if (message === undefined) {
			return fail(`"message" is required`);
		}
		if (reason === undefined) {
			return fail(`"reason" is required`);
		}
		const entryDefault = normalized.raw.default;
		if (typeof entryDefault !== "string" || !DEFAULTS.includes(entryDefault)) {
			return fail(`"default" must be error, warning, or off`);
		}
		return {
			...normalized.entry,
			id,
			message,
			reason,
			default: entryDefault as EntryDefault,
		};
	});
	rejectDuplicateIds(
		entries.map((entry) => entry.id),
		source,
	);
	return entries;
}

function read(path: string): string {
	try {
		return readFileSync(path, "utf8");
	} catch (error) {
		throw new DictionaryError(
			path,
			"file",
			`cannot be read: ${(error as Error).message}`,
		);
	}
}

export function loadUserDictionary(path: string): DictionaryEntry[] {
	return parseUserDictionary(read(path), path);
}

export function loadBuiltinDictionary(path: string): BuiltinEntry[] {
	return parseBuiltinDictionary(read(path), path);
}
