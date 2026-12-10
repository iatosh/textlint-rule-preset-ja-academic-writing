import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TextlintKernel } from "@textlint/kernel";
import type { TextlintRuleModule } from "@textlint/types";
import filterComments from "textlint-filter-rule-comments";
import latex2e from "textlint-plugin-latex2e";
import sentenceLength from "textlint-rule-sentence-length";
import { describe, expect, it } from "vitest";

// What docs/latex.md states about linting .tex through textlint-plugin-latex2e.
// A change in the plugin that alters any of it fails here.

const WORD = "禁止語";

/** Reports every occurrence of WORD in plain text, and can replace it. */
const reportWord: TextlintRuleModule = (context) => ({
	[context.Syntax.Str](node) {
		const text = context.getSource(node);
		let index = text.indexOf(WORD);
		while (index !== -1) {
			const range = [index, index + WORD.length] as const;
			context.report(
				node,
				new context.RuleError("found", {
					padding: context.locator.range(range),
					fix: context.fixer.replaceTextRange(range, "許可語"),
				}),
			);
			index = text.indexOf(WORD, index + 1);
		}
	},
});

const kernel = new TextlintKernel();
const options = {
	ext: ".tex",
	plugins: [{ pluginId: "latex2e", plugin: latex2e }],
	rules: [
		{ ruleId: "word", rule: { linter: reportWord, fixer: reportWord } },
		{ ruleId: "sentence-length", rule: sentenceLength, options: { max: 80 } },
	],
	filterRules: [{ ruleId: "comments", rule: filterComments }],
};

async function reportedLines(text: string, ruleId = "word") {
	const result = await kernel.lintText(text, options);
	return result.messages
		.filter((message) => message.ruleId === ruleId)
		.map((message) => message.loc.start.line);
}

const sample = readFileSync(
	join(__dirname, "fixtures", "latex", "sample.tex"),
	"utf8",
);
const body = (text: string) =>
	`\\documentclass{jsarticle}\n\\begin{document}\n${text}\n\\end{document}\n`;

describe("linting .tex through textlint-plugin-latex2e", () => {
	it("reports prose in the title, headings, paragraphs, bold text, and list items", async () => {
		expect(await reportedLines(sample)).toEqual([4, 8, 10, 16, 30]);
	});

	it("points at the line and column of the source", async () => {
		const result = await kernel.lintText(sample, options);
		const first = result.messages.find((message) => message.ruleId === "word");
		expect(first?.loc.start).toEqual({ line: 4, column: 14 });
		expect(sample.slice(first?.range[0], first?.range[1])).toBe(WORD);
	});

	it("skips comments, math, labels, citations, and verbatim text", async () => {
		const lines = await reportedLines(sample);
		for (const line of [3, 12, 14, 15, 19, 35]) {
			expect(lines).not.toContain(line);
		}
	});

	it("reads a sentence broken across lines as one sentence", async () => {
		const text = body(
			"この文は改行をはさんで続く文であり，\n読点で区切りながら説明を続け，\nさらに条件を足し，例を挙げ，\n補足を加えて，最後まで句点を打たずに進むので，\n文の長さを数える検出が報告するはずである．\n短い文．",
		);
		expect(await reportedLines(text, "sentence-length")).toEqual([3]);
		expect(await reportedLines(sample, "sentence-length")).toEqual([38]);
	});

	it("reports prose in subsections, numbered lists, table cells, and the abstract", async () => {
		const text = body(
			[
				`\\subsection{小節の${WORD}}`,
				`\\begin{enumerate}\n\\item 番号つきの${WORD}\n\\end{enumerate}`,
				`\\begin{tabular}{ll}\n${WORD} & 値 \\\\\n\\end{tabular}`,
				`\\begin{abstract}\n概要の${WORD}．\n\\end{abstract}`,
			].join("\n\n"),
		);
		expect(await reportedLines(text)).toEqual([3, 6, 10, 14]);
	});

	it("does not match a word that is split by a line break", async () => {
		const [head, tail] = [WORD.slice(0, 2), WORD.slice(2)];
		expect(
			await reportedLines(body(`行末で${head}\n${tail}が分かれる．`)),
		).toEqual([]);
	});

	it("lints a fragment with no document class", async () => {
		expect(await reportedLines(`断片の中の${WORD}．\n`)).toEqual([1]);
	});

	it("honours textlint-disable comments", async () => {
		const text = body(
			`1つ目の${WORD}．\n\n% textlint-disable\n無視される${WORD}．\n\n% textlint-enable\n2つ目の${WORD}．`,
		);
		expect(await reportedLines(text)).toEqual([3, 9]);
	});

	it("writes valid LaTeX when a fix is applied", async () => {
		const text = body(
			`\\section{${WORD}の節}\n本文の${WORD}と\\textbf{強調の${WORD}}．`,
		);
		const result = await kernel.fixText(text, options);
		expect(result.output).toBe(text.replaceAll(WORD, "許可語"));
	});

	// Limitations recorded in docs/latex.md.

	it("does not lint captions, footnotes, or text in \\emph and \\underline", async () => {
		const text = body(
			[
				`\\begin{figure}\n\\caption{図の${WORD}}\n\\end{figure}`,
				`脚注\\footnote{脚注の${WORD}}がある．`,
				`\\emph{斜体の${WORD}}と\\underline{下線の${WORD}}．`,
			].join("\n\n"),
		);
		expect(await reportedLines(text)).toEqual([]);
	});

	it("reports one parse error and lints nothing when a brace is not closed", async () => {
		const result = await kernel.lintText(
			body(`${WORD}と，閉じていない \\textbf{強調`),
			options,
		);
		expect(result.messages).toHaveLength(1);
		expect(result.messages[0]?.message).toContain(
			"Failed to parse text by plugin: latex2e",
		);
	});
});
