# LaTeX の原稿を検査する

このプリセットは LaTeX の記法に固有の検出を持たない（[ADR 0001](adr/0001-static-layer-lives-in-preset.md)）．`.tex` の原稿は，利用者が [textlint-plugin-latex2e](https://github.com/textlint/textlint-plugin-latex2e) を入れて本文を取り出し，プリセットの検出にかける．

ここに書いた内容は，`textlint-plugin-latex2e` 1.2.1 と textlint 15.8 で確かめたものである．確かめた項目は [test/latex.test.ts](../test/latex.test.ts) がテストとして持ち，プラグインの動作が変わると失敗する．

## 設定

```sh
npm install --save-dev textlint textlint-plugin-latex2e textlint-filter-rule-comments
```

```json
{
  "plugins": ["latex2e"],
  "filters": { "comments": true },
  "rules": {
    "preset-ja-academic-writing": true
  }
}
```

`filters` は，原稿の一部を検査から外すためのもので，無くても動く．

```latex
% textlint-disable
この範囲は報告されない．
% textlint-enable
```

## 確かめた結果

| 項目 | 結果 |
|---|---|
| 題（`\title`），見出し（`\section` など），段落，箇条書き（`\item`），`\textbf` の中，`tabular` のセル，`abstract` | 検査される |
| コメント（`%`） | 検査されない |
| 数式（`$…$`，`equation`） | 検査されない |
| `\ref`，`\cite`，`\label` の引数 | 検査されない |
| `verbatim` | 検査されない |
| 報告される位置 | 原稿の行と桁に一致する |
| 段落の途中で改行した文 | 1つの文として扱われる（文の長さは改行をまたいで数える） |
| `\documentclass` の無い断片（`\input` で読み込むファイル） | 検査される |
| `textlint-disable` と `textlint-enable` のコメント | 効く |
| 自動修正 | 修正後も LaTeX として正しい（見出し，段落，`\textbf` の中で確かめた） |

## 制限

次の3つは，プラグインが本文として取り出さないため，検査されない．プリセットの側では直せない．

- 図と表の説明（`\caption`）
- 脚注（`\footnote`）
- `\emph` と `\underline` の中

ほかに，次の点に注意する．

- 波括弧の閉じ忘れなど，原稿が LaTeX として解析できないと，解析の失敗が1件だけ報告され，その原稿は全体が検査されない．
- 語が改行で分かれていると，辞書の検出は一致しない．文の途中の改行は，語の切れ目に入れる．
- プラグインの README によると，`equation` 環境の中のコメントは取り出されないので，そこに書いた `textlint-disable` は効かない．
- プラグインの最後のリリースは2023年である．textlint 15 では動くが，今後の textlint で動く保証は無い．
