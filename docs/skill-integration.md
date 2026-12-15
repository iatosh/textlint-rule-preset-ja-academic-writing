# 添削スキルとのつなぎ方

添削スキル（ja-academic-proofreader）は，検出を自分では持たない．静的層はこのプリセットを実行し，文脈層は規範の一覧を読んで判定する．規範の文面は，`norms/norms.yml` と `dict/phrases.yml` だけにある．

## スキルが使う設定

```bash
npx -y -p textlint-rule-preset-ja-academic-writing@0.1 ja-academic-writing > <スキルの設定ファイル>
npx -y -p textlint@15 -p textlint-rule-preset-ja-academic-writing@0.1 textlint -c <スキルの設定ファイル> --format json <file>
```

スキルは，依存を自分では持たない．`npx` が textlint とこのプリセットを取ってくる．textlint は 15 を指定する（16 にはまだ対応していない）．プリセットは版の範囲（`@0.1`）を指定する．1.0.0 より前は，マイナーの版で既定や規範の文面が変わりうるためである．

設定ファイルは，スキルのフォルダの中に書く．書き手の作業フォルダに書くと，書き手の `.textlintrc.json` を上書きしてしまう．

このリポジトリでは `npm run --silent config:skill` が同じものを出力する．

設定は，プリセットに，既定で無効（`off`）のルールを warning として足したものである．`off` のルールは，文脈を読まないと決まらない候補を報告する．スキルは，候補を1件ずつ読んで判定する．

## スキルが読む検出の結果

各指摘の `ruleId` は `ja-academic-writing/<規範または辞書の項目の id>` である．`severity` は 2 が error，1 が warning である．warning は，スキルが読んで，問題のないものを落とす．

## スキルが読んで判定する規範

```bash
npx -y -p textlint-rule-preset-ja-academic-writing@0.1 ja-academic-writing norms
```

まだルールのない規範を，`id`，`title`，`message`，`reason` の一覧で出力する．`message` と `reason` は，どちらか一方だけのこともある．次の2種類が入る．

- `default` が `none` の規範．検出を持たない．
- 検出の種類は決まっているが，ルールがまだない規範（係り受けを見るものなど）．ルールが入ると，一覧から自動で外れる．

## スキルに残すもの

学術文の組み立て方の規範（序論の構成，図表の書き方など）は，このプリセットに載せない．スキルが持つ．
