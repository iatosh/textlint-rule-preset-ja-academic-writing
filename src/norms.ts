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

type NormText = {
	id: string;
	title: string;
	message: string | undefined;
	reason: string | undefined;
};

export function reportText(text: {
	message: string | undefined;
	reason: string | undefined;
}): string {
	return [text.message, text.reason]
		.filter((part) => part !== undefined)
		.join(" ");
}

export type DetectedNorm = NormText & {
	default: Exclude<NormDefault, "none">;
	kind: NormKind;
};

export type ContextOnlyNorm = NormText & {
	default: "none";
};

export type Norm = DetectedNorm | ContextOnlyNorm;

const ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const KEYS: readonly string[] = [
	"id",
	"title",
	"message",
	"reason",
	"default",
	"kind",
];

export class NormsError extends Error {
	constructor(source: string, entry: string, problem: string) {
		super(`${source}: ${entry}: ${problem}`);
		this.name = "NormsError";
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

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
		const message = raw.message === undefined ? undefined : text("message");
		const reason = raw.reason === undefined ? undefined : text("reason");
		if (message === undefined && reason === undefined) {
			fail(`"message" or "reason" is required`);
		}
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
			return { id, title, message, reason, default: "none" };
		}
		if (
			typeof kind !== "string" ||
			!(NORM_KINDS as readonly string[]).includes(kind)
		) {
			return fail(`"kind" must be one of ${NORM_KINDS.join(", ")}`);
		}
		if (kind === "dependency" && normDefault === "error") {
			return fail(
				`a dependency norm cannot default to error, because the parser can be wrong`,
			);
		}
		return {
			id,
			title,
			message,
			reason,
			default: normDefault as DetectedNorm["default"],
			kind: kind as NormKind,
		};
	});
}

export const NORMS_PATH = join(__dirname, "..", "norms", "norms.yml");

export function loadNorms(path: string = NORMS_PATH): Norm[] {
	return parseNorms(readFileSync(path, "utf8"), path);
}
