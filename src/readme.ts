import type { BuiltinEntry, EntryDefault } from "./dictionary/schema";
import {
	type ContextOnlyNorm,
	type DetectedNorm,
	type Norm,
	type NormKind,
	reportText,
} from "./norms";

const DEFAULT_LABELS: Record<EntryDefault, string> = {
	error: "error",
	warning: "warning",
	off: "無効（候補）",
};
const KIND_LABELS: Record<NormKind, string> = {
	morphological: "形態素",
	structure: "回数と構造",
	punctuation: "約物",
	dependency: "係り受け",
};
const DICTIONARY_LABEL = "辞書";

function table(header: string[], rows: string[][]): string {
	const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
	return [line(header), line(header.map(() => "---")), ...rows.map(line)].join(
		"\n",
	);
}

export function renderDetectedTable(
	norms: readonly Norm[],
	builtinEntries: readonly BuiltinEntry[],
	ruleIds: readonly string[],
): string {
	const hasRule = (id: string) => ruleIds.includes(id);
	const fromTheList = norms
		.filter(
			(norm): norm is DetectedNorm =>
				norm.default !== "none" && hasRule(norm.id),
		)
		.map((norm) => [
			`\`${norm.id}\``,
			norm.title,
			reportText(norm),
			DEFAULT_LABELS[norm.default],
			KIND_LABELS[norm.kind],
		]);
	const fromTheDictionary = builtinEntries
		.filter((entry) => hasRule(entry.ruleName))
		.map((entry) => [
			`\`${entry.ruleName}\``,
			entry.patterns.join().replaceAll("|", "\\|"),
			reportText(entry),
			DEFAULT_LABELS[entry.default],
			DICTIONARY_LABEL,
		]);
	return table(
		["ID", "規範", "メッセージ", "既定", "検出の種類"],
		[...fromTheList, ...fromTheDictionary],
	);
}

export function renderContextOnlyTable(norms: readonly Norm[]): string {
	return table(
		["ID", "規範", "理由"],
		norms
			.filter((norm): norm is ContextOnlyNorm => norm.default === "none")
			.map((norm) => [`\`${norm.id}\``, norm.title, reportText(norm)]),
	);
}

function replaceBetween(readme: string, name: string, content: string) {
	const startMarker = `<!-- ${name}:start -->`;
	const endMarker = `<!-- ${name}:end -->`;
	const start = readme.indexOf(startMarker);
	const end = readme.indexOf(endMarker);
	if (start === -1 || end === -1 || end < start) {
		throw new Error(
			`README must contain ${startMarker} followed by ${endMarker}`,
		);
	}
	return `${readme.slice(0, start + startMarker.length)}\n${content}\n${readme.slice(end)}`;
}

export function replaceNormTables(
	readme: string,
	norms: readonly Norm[],
	builtinEntries: readonly BuiltinEntry[],
	ruleIds: readonly string[],
): string {
	return replaceBetween(
		replaceBetween(
			readme,
			"detected-norms",
			renderDetectedTable(norms, builtinEntries, ruleIds),
		),
		"context-only-norms",
		renderContextOnlyTable(norms),
	);
}
