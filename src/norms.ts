import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "js-yaml";

export const NORM_DEFAULTS = ["error", "warning", "off", "none"] as const;
export const NORM_KINDS = [
	"morphological",
	"structure",
	"punctuation",
	"dependency",
] as const;

export type NormDefault = (typeof NORM_DEFAULTS)[number];
export type NormKind = (typeof NORM_KINDS)[number];

/** One 規範 about Japanese sentences. */
export type Norm = {
	/** The 規範's ID; the textlint rule name when it has a 検出. */
	id: string;
	title: string;
	reason: string;
	/** "off" is a 候補; "none" has no 検出 and is judged in the 文脈層. */
	default: NormDefault;
	/** The kind of 検出; undefined exactly when default is "none". */
	kind: NormKind | undefined;
};

const ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const KEYS: readonly string[] = ["id", "title", "reason", "default", "kind"];

export class NormsError extends Error {
	constructor(source: string, entry: string, problem: string) {
		super(`${source}: ${entry}: ${problem}`);
		this.name = "NormsError";
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parse and validate the list of 規範. Errors name the source and the entry. */
export function parseNorms(text: string, source: string): Norm[] {
	let data: unknown;
	try {
		data = load(text);
	} catch (error) {
		throw new NormsError(source, "file", (error as Error).message);
	}
	if (!Array.isArray(data)) {
		throw new NormsError(source, "file", "must be a list of entries");
	}
	const seen = new Set<string>();
	return data.map((raw: unknown, index): Norm => {
		const position = `entry ${index + 1}`;
		if (!isRecord(raw)) {
			throw new NormsError(source, position, "must be a mapping");
		}
		const label =
			typeof raw.id === "string" ? `${position} (${raw.id})` : position;
		const fail = (problem: string): never => {
			throw new NormsError(source, label, problem);
		};
		for (const key of Object.keys(raw)) {
			if (!KEYS.includes(key)) {
				fail(`unknown field "${key}"`);
			}
		}
		const text = (key: string): string => {
			const value = raw[key];
			if (typeof value !== "string" || value === "") {
				return fail(`"${key}" must be a non-empty string`);
			}
			return value;
		};
		const id = text("id");
		if (!ID_PATTERN.test(id)) {
			fail(`"id" must be kebab-case, such as no-example-norm`);
		}
		if (seen.has(id)) {
			fail(`duplicate id "${id}"`);
		}
		seen.add(id);
		const title = text("title");
		const reason = text("reason");
		const normDefault = raw.default;
		if (
			typeof normDefault !== "string" ||
			!(NORM_DEFAULTS as readonly string[]).includes(normDefault)
		) {
			return fail(`"default" must be error, warning, off, or none`);
		}
		const kind = raw.kind;
		if (normDefault === "none") {
			if (kind !== undefined) {
				fail(`"kind" must be omitted when "default" is none`);
			}
		} else if (
			typeof kind !== "string" ||
			!(NORM_KINDS as readonly string[]).includes(kind)
		) {
			fail(`"kind" must be one of ${NORM_KINDS.join(", ")}`);
		}
		return {
			id,
			title,
			reason,
			default: normDefault as NormDefault,
			kind: kind as NormKind | undefined,
		};
	});
}

/** The path of the list shipped with this package. */
export const NORMS_PATH = join(__dirname, "..", "norms", "norms.yml");

export function loadNorms(path: string = NORMS_PATH): Norm[] {
	return parseNorms(readFileSync(path, "utf8"), path);
}

const DEFAULT_LABELS: Record<NormDefault, string> = {
	error: "error",
	warning: "warning",
	off: "無効（候補）",
	none: "検出なし",
};
const KIND_LABELS: Record<NormKind, string> = {
	morphological: "形態素",
	structure: "回数と構造",
	punctuation: "約物",
	dependency: "係り受け",
};

/** The Markdown table of 規範 that the README carries. */
export function renderNormsTable(norms: readonly Norm[]): string {
	const rows = norms.map(
		(norm) =>
			`| \`${norm.id}\` | ${norm.title} | ${norm.reason} | ${DEFAULT_LABELS[norm.default]} | ${norm.kind === undefined ? "" : KIND_LABELS[norm.kind]} |`,
	);
	return [
		"| ID | 規範 | 理由 | 既定 | 検出の種類 |",
		"|---|---|---|---|---|",
		...rows,
	].join("\n");
}

export const TABLE_START = "<!-- norms:start -->";
export const TABLE_END = "<!-- norms:end -->";

/** Replace the table between the two markers of a README. */
export function replaceNormsTable(
	readme: string,
	norms: readonly Norm[],
): string {
	const start = readme.indexOf(TABLE_START);
	const end = readme.indexOf(TABLE_END);
	if (start === -1 || end === -1 || end < start) {
		throw new Error(
			`README must contain ${TABLE_START} followed by ${TABLE_END}`,
		);
	}
	return `${readme.slice(0, start + TABLE_START.length)}\n${renderNormsTable(norms)}\n${readme.slice(end)}`;
}
