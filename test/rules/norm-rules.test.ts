import { TextlintKernel } from "@textlint/kernel";
import markdown from "@textlint/textlint-plugin-markdown";
import { describe, expect, it } from "vitest";
import preset from "../../src/index";

const kernel = new TextlintKernel();

async function reports(ruleId: string, text: string, options = {}) {
	const rule = preset.rules[ruleId];
	if (rule === undefined) {
		throw new Error(`the preset has no rule ${ruleId}`);
	}
	const result = await kernel.lintText(text, {
		ext: ".md",
		plugins: [{ pluginId: "markdown", plugin: markdown }],
		rules: [{ ruleId, rule, options }],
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

describe("no-consecutive-joshi", () => {
	cases("no-consecutive-joshi", [
		["私は彼は好きだ．", [[3, 4]]],
		["手法が精度が高い．", [[5, 6]]],
		["モデルにデータに含まれる雑音を与えた．", [[7, 8]]],
		["実験で提案手法で精度を測った．", [[7, 8]]],
		["東京から大阪から来た．", [[6, 8]]],
		["精度は高いが，速度は遅い．", []],
		["精度は高い．速度は遅い．", []],
		["精度が高く，速度が速い．", []],
		["被験者に刺激を提示し，被験者に回答を求めた．", []],
		["これは精度は高い．", [[5, 6]]],
		["これは，精度は高い．", []],
		["私は昨日彼に本は渡した．", []],
		["脳波の振幅の平均を求めた．", []],
		["手法の精度の向上の要因を調べた．", [[8, 9]]],
		["被験者の脳波の振幅の平均の差を求めた．", [[9, 10]]],
		["手法の精度を調べ，脳波の振幅の平均を求めた．", []],
		["この手法の精度の向上は大きい．", []],
		["精度の高い手法の計算の速さを調べた．", []],
		["手法の精度の，向上の要因．", []],
		["走るのは速いのだが，疲れるのが早い．", []],
		["精度も速度も高い．", []],
		["AとBとCを比べた．", []],
		["AかBかを選ぶ．", []],
		["走ったり歩いたりした．", []],
	]);

	it("reports a が inside a clause that modifies a noun, which needs a parser to tell apart", async () => {
		expect(
			await reportedRanges(
				"no-consecutive-joshi",
				"精度が高い手法が提案された．",
			),
		).toEqual([[7, 8]]);
	});

	it("says how many の are in a row", async () => {
		expect(
			await messagesOf(
				"no-consecutive-joshi",
				"手法の精度の向上の要因を調べた．",
			),
		).toEqual([
			"助詞「の」が3回続いています． 助詞が重なると，語と語の関係を読み違えやすくなります．",
		]);
	});

	it("names the particle before the reason", async () => {
		expect(
			await messagesOf("no-consecutive-joshi", "私は彼は好きだ．"),
		).toEqual([
			"助詞「は」が2回続いています． 助詞が重なると，語と語の関係を読み違えやすくなります．",
		]);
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

describe("consistent-comma-and-period", () => {
	const id = "consistent-comma-and-period";
	const ranges = async (text: string, options = {}) =>
		(await reports(id, text, options)).map((message) => message.range);

	it.each([
		["精度は高く，速度も速い．誤差も小さい．", []],
		["精度は高く、速度も速い。誤差も小さい。", []],
		["精度は高く，速度も速い。誤差も小さい。", []],
		["精度は高く，速度も速く，誤差は、小さい．", [[15, 16]]],
		["精度は高い．速度も速い．誤差も小さい。", [[18, 19]]],
		["精度は高く、速度も速い．", []],
		["値は１，０００である．誤差は、小さく、無視できる．", []],
		["`a，b、c` を実行する．", []],
		["> 引用の中、です。\n\n本文は，こう書く．", []],
	])(
		"with no style, reports only the less used mark in %j",
		async (text, expected) => {
			expect(await ranges(text)).toEqual(expected);
		},
	);

	it("keeps the mark seen first when two are used equally often", async () => {
		expect(await ranges("精度は高く，速度は遅く、誤差は小さい．")).toEqual([
			[11, 12],
		]);
	});

	it.each([
		[
			"，．",
			"精度は高く、速度も速い。",
			[
				[5, 6],
				[11, 12],
			],
		],
		["，．", "精度は高く，速度も速い．", []],
		[
			"、。",
			"精度は高く，速度も速い．",
			[
				[5, 6],
				[11, 12],
			],
		],
		["，。", "精度は高く，速度も速い．", [[11, 12]]],
		["，。", "精度は高く、速度も速い。", [[5, 6]]],
	])(
		"with style %s, reports every other mark in %j",
		async (style, text, expected) => {
			expect(await ranges(text, { style })).toEqual(expected);
		},
	);

	it("rejects a style it does not know", async () => {
		await expect(ranges("精度は高い．", { style: ",." })).rejects.toThrow(
			'"style" must be one of',
		);
	});

	it("says only which mark to use", async () => {
		const [message] = await reports(
			id,
			"精度は高い．速度も速い．誤差も小さい。",
		);
		expect(message?.message).toBe("「。」ではなく「．」を使います．");
	});

	it("points at the mark after a character that takes two code units", async () => {
		expect(
			await ranges("😀精度は高く、速度も速い．", { style: "，．" }),
		).toEqual([[7, 8]]);
	});

	it("fixes the marks and leaves code alone", async () => {
		const rule = preset.rules[id];
		if (rule === undefined) {
			throw new Error("no rule");
		}
		const result = await kernel.fixText("精度は高く、`a、b` は速い。", {
			ext: ".md",
			plugins: [{ pluginId: "markdown", plugin: markdown }],
			rules: [{ ruleId: id, rule, options: { style: "，．" } }],
		});
		expect(result.output).toBe("精度は高く，`a、b` は速い．");
	});
});

describe("no-renyo-chushi", () => {
	cases("no-renyo-chushi", [
		["データを集め，特徴を抽出した．", [[4, 6]]],
		["データを集め、特徴を抽出した。", [[4, 6]]],
		["雑音を除去し，信号を得た．", [[5, 6]]],
		["精度が高く，速度が速い．", [[3, 5]]],
		["新しい手法であり，精度が高い．", [[6, 8]]],
		["実験を行っており，結果を得た．", [[6, 8]]],
		["条件を満たさず，失敗した．", [[6, 7]]],
		["効果がなく，採用しなかった．", [[3, 5]]],
		["この式に基づき，値を求めた．", [[4, 7]]],
		["データを集めて，特徴を抽出した．", []],
		["精度が高いので，採用した．", []],
		["結果を得たが，誤差は大きい．", []],
		["走ったり，歩いたりした．", []],
		["先行研究により，効果が示された．", []],
		["入力に対し，出力を返す．", []],
		["東京をはじめ，各地で行った．", []],
		["まず，データを集めた．", []],
		[
			"データを集め，並べ，比べた．",
			[
				[4, 6],
				[7, 9],
			],
		],
	]);

	it("reports verbs used as nouns in a list, which have the same form", async () => {
		expect(
			await reportedRanges("no-renyo-chushi", "読み，書き，計算を教える．"),
		).toEqual([
			[0, 2],
			[3, 5],
		]);
	});

	it("misses a clause joined without a comma", async () => {
		expect(
			await reportedRanges("no-renyo-chushi", "データを集め特徴を抽出した．"),
		).toEqual([]);
	});
});

describe("no-passive-voice", () => {
	cases("no-passive-voice", [
		["手法が提案された．", [[5, 7]]],
		["手法が提案されなかった．", [[5, 7]]],
		["雑音が除去される．", [[5, 8]]],
		["被験者に課題が課された．", [[7, 10]]],
		["広く知られている．", [[2, 5]]],
		["脳波と呼ばれる信号．", [[3, 7]]],
		["論文に書かれた式．", [[3, 6]]],
		["我々は手法を提案した．", []],
		["被験者に答えさせた．", []],
		["雑音を除去できる．", []],
		["本を読める．", []],
		["紙が切れる．", []],
		["流れる水．", []],
		["と思われる．", []],
	]);

	it.each([
		"値が得られた．",
		"傾向が見られた．",
		"評価に用いられる指標．",
		"条件を満たすことが求められる．",
		"雑音の影響を見られる．",
		"と考えられる．",
	])(
		"does not report %j, where られる is the passive or possibility",
		async (text) => {
			expect(await reportedRanges("no-passive-voice", text)).toEqual([]);
		},
	);

	it("reports respect, which has the same form", async () => {
		expect(
			await reportedRanges("no-passive-voice", "先生が話された．"),
		).toHaveLength(1);
	});
});
