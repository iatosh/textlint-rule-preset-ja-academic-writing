import { TextlintKernel } from "@textlint/kernel";
import markdown from "@textlint/textlint-plugin-markdown";
import { describe, expect, it } from "vitest";
import preset from "../../src/index";

const kernel = new TextlintKernel();

async function reports(ruleId: string, text: string) {
	const rule = preset.rules[ruleId];
	if (rule === undefined) {
		throw new Error(`the preset has no rule ${ruleId}`);
	}
	const result = await kernel.lintText(text, {
		ext: ".md",
		plugins: [{ pluginId: "markdown", plugin: markdown }],
		rules: [{ ruleId, rule, options: {} }],
	});
	return result.messages;
}

const reportedRanges = async (ruleId: string, text: string) =>
	(await reports(ruleId, text)).map((message) => message.range);

const messagesOf = async (ruleId: string, text: string) =>
	(await reports(ruleId, text)).map((message) => message.message);

type Case = [text: string, ranges: [number, number][]];

function cases(ruleId: string, table: Case[]) {
	it.each(table)(`${ruleId}: %j`, async (text, ranges) => {
		expect(await reportedRanges(ruleId, text)).toEqual(ranges);
	});
}

const a = (length: number) => "あ".repeat(length);

describe("max-sentence-length", () => {
	cases("max-sentence-length", [
		[`${a(99)}．`, []],
		[`${a(100)}．`, [[0, 101]]],
		[`${a(100)}。`, [[0, 101]]],
		[a(101), [[0, 101]]],
		[`${a(60)}．${a(60)}．`, []],
		[`${a(60)}\n${a(60)}．`, [[0, 122]]],
		[`# ${a(120)}`, []],
		[`- ${a(120)}．`, [[2, 123]]],
		[`${a(90)}[リンクの文字列](https://example.com/a/long/path)．`, []],
	]);

	it("says how long the sentence is before the reason", async () => {
		expect(await messagesOf("max-sentence-length", `${a(100)}．`)).toEqual([
			"101文字あります（上限100文字）． 長い文は，主語と述語の対応を追うのが難しくなります．",
		]);
	});
});

describe("max-commas", () => {
	cases("max-commas", [
		["走ると，歩くと，止まると，休む．", []],
		["走ると，歩くと，止まると，休むと，眠る．", [[16, 17]]],
		["走ると、歩くと、止まると、休むと、眠る。", [[16, 17]]],
		["走ると，歩くと，止まると，休むと，眠る", [[16, 17]]],
		["走ると，歩くと，止まると，休む．走ると，歩くと，止まると，休む．", []],
		["手法A，手法B，手法C，手法D，手法Eを比較した．", []],
		["- 走ると，歩くと，止まると，休むと，眠る．", [[18, 19]]],
	]);

	it("counts 「，」 and 「、」 separately in a sentence that mixes them", async () => {
		expect(
			await reportedRanges(
				"max-commas",
				"走ると，歩くと，止まると、休むと、眠る．",
			),
		).toEqual([]);
	});
});

describe("no-desu-masu", () => {
	cases("no-desu-masu", [
		["精度が高い手法である．", []],
		["精度が高い手法だ．誤差は小さい．", []],
		["精度が高いのである．", []],
		["誤差はますます増える．", []],
		["精度を増す．鱒を釣る．", []],
		["次の式を見てください．", []],
		[
			"精度が高い手法です．計算も速いです．",
			[
				[7, 9],
				[15, 17],
			],
		],
		[
			"精度が上がります．速度も上がりました．",
			[
				[6, 8],
				[15, 17],
			],
		],
		["誤差は増えるでしょう．", [[6, 9]]],
		["精度は上がりません．", [[6, 8]]],
		["手法であります．", [[5, 7]]],
		["これは新しい手法ですが，計算に時間がかかる．", [[8, 10]]],
		["精度が高い手法である．彼は「できます」と述べた．", []],
		["彼は『できます』と述べたが，誤差は増えます．", [[19, 21]]],
		["# 手法です", [[4, 6]]],
		["- 精度が高いです\n- 速度が速い", [[7, 9]]],
		["> 精度が高いです．", []],
		["`print('です')` を実行する．", []],
	]);
});

describe("no-dropping-ra", () => {
	cases("no-dropping-ra", [
		["見れる．", [[1, 2]]],
		["食べれる．", [[2, 3]]],
		["来れる．", [[1, 2]]],
		["考えれる．", [[2, 3]]],
		["信じれない．", [[2, 3]]],
		["寝れなかった．", [[1, 2]]],
		["見られる．", []],
		["走れる．", []],
		["帰れる．", []],
		["切れる．", []],
		["箱に入れる．", []],
		["起きれば間に合う．", []],
	]);
});

describe("no-doubled-conjunctive-ga", () => {
	cases("no-doubled-conjunctive-ga", [
		["精度は高いが，速度は遅いが，実用には足りる．", [[5, 6]]],
		["精度は高いが速度は遅いが実用には足りる．", [[5, 6]]],
		["精度が高く，速度が速い．", []],
		["精度が高いが，速度が遅い．", []],
		["精度は高いが，速度は遅い．誤差は大きいが，問題はない．", []],
	]);
});

describe("no-doubled-conjunction", () => {
	cases("no-doubled-conjunction", [
		[
			"精度が上がった．しかし，速度は下がった．しかし，実用には足りる．",
			[[20, 23]],
		],
		["しかし精度が上がった．しかし速度は下がった．", [[11, 14]]],
		["また，精度が上がった．また，速度も上がった．", [[11, 13]]],
		["精度が上がった．そして，速度も上がった．しかし，誤差は増えた．", []],
		["しかし，精度が上がった．\n\nしかし，速度は下がった．", []],
	]);

	it("still reports when a sentence without a conjunction comes between", async () => {
		expect(
			await reportedRanges(
				"no-doubled-conjunction",
				"精度が上がった．しかし，速度は下がった．誤差も増えた．しかし，実用には足りる．",
			),
		).toEqual([[27, 30]]);
	});
});

describe("no-double-negative", () => {
	cases("no-double-negative", [
		["効果がないわけではない．", [[3, 11]]],
		["効果がないわけではなく，小さい．", [[3, 11]]],
		["しなくもない．", [[1, 6]]],
		["できなくはなかった．", [[2, 8]]],
		["ないことはない．", [[0, 7]]],
		["行かないでもない．", [[2, 8]]],
		["ないとは限らない．", [[0, 8]]],
		["ないとはかぎらない．", [[0, 9]]],
		["効果がないとはいえない．", [[3, 11]]],
		["ないとは言い切れない．", [[0, 10]]],
		["前例のないことはなかなか受け入れられない．", []],
		["危なくはない．", []],
		["差は少ないとは言えない．", []],
		["危ないとは限らない．", []],
		["結果が出ない．原因はわからない．", []],
		["効果がないし，害もない．", []],
		["できないことも，やらないこともある．", []],
		["しないわけでもない．", [[1, 9]]],
		["切なくもない．", []],
		["少なくはなかった．", []],
		["この例は少なくない．", []],
		["なくてはならない．", []],
		["問題ではない．", []],
		["効果はない．", []],
	]);

	it("reports 少ない written in hiragana, which the tokenizer splits wrongly", async () => {
		expect(
			await reportedRanges("no-double-negative", "例はすくなくはない．"),
		).toEqual([[4, 9]]);
	});
});
