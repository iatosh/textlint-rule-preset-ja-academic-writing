# textlint-rule-preset-ja-academic-writing

日本語の学術文（論文・予稿・学位論文・研究計画書など）向けの textlint ルールプリセット．

> [!NOTE]
> 設計中．

## 役割

静的層と文脈層の2層で添削する．このプリセットは静的層を担い，文脈を読まずに判定できる規範の違反を指摘として出す．文脈を読まないと判定できないものは，このプリセットの出力を受け取るエージェントが文脈層として判定する．

用語は [CONTEXT.md](CONTEXT.md)，設計判断は [docs/adr/](docs/adr/) にある．

## LaTeX の原稿

`.tex` の原稿は `textlint-plugin-latex2e` を入れて検査する．設定と，検査される範囲は [docs/latex.md](docs/latex.md) を参照．

## 開発

[CONTRIBUTING.md](CONTRIBUTING.md) を参照．
