# textlint-rule-preset-ja-academic-writing

日本語の学術文（論文・予稿・学位論文・研究計画書など）向けの textlint ルールプリセット．

> [!NOTE]
> 設計中．

## 役割

静的層と文脈層の2層で添削する．このプリセットは静的層を担い，文脈を読まずに判定できる規範の違反を指摘として出す．文脈を読まないと判定できないものは，このプリセットの出力を受け取るエージェントが文脈層として判定する．

用語は [CONTEXT.md](CONTEXT.md) にある．設計の決定はコードとテストで強制し，その理由と見送った案の記録は，リポジトリの外の[設計の記録](https://app.notion.com/p/433cfe47387d81bebfc1cd0cae5a3204)に置く．

## 開発

[CONTRIBUTING.md](CONTRIBUTING.md) を参照．
