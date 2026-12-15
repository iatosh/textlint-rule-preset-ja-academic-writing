# textlint-rule-preset-ja-academic-writing

日本語の学術文（論文・予稿・学位論文・研究計画書など）向けの textlint ルールプリセット．

> [!NOTE]
> 設計中．

## 役割

静的層と文脈層の2層で添削する．このプリセットは静的層を担い，文脈を読まずに判定できる規範の違反を指摘として出す．文脈を読まないと判定できないものは，このプリセットの出力を受け取るエージェントが文脈層として判定する．

用語は [CONTEXT.md](CONTEXT.md) にある．設計の決定はコードとテストで強制し，その理由と見送った案の記録は，リポジトリの外の[設計の記録](https://app.notion.com/p/433cfe47387d81bebfc1cd0cae5a3204)に置く．

## 規範

### このプリセットが検出する規範

IDがそのまま textlint のルール名になる．「無効（候補）」は既定では報告せず，文脈を読んで判定する利用者（添削スキルなど）が有効にする．

<!-- detected-norms:start -->
| ID | 規範 | メッセージ | 既定 | 検出の種類 |
| --- | --- | --- | --- | --- |
| `no-renyo-chushi` | 連用形で文をつながない | 前後の関係が，時間の順なのか，原因と結果なのか，並列なのかを読み手が決められません． | warning | 形態素 |
| `no-passive-voice` | 受動態をなるべく使わない | 受動態は動作主がわかりにくくなります．能動態で書けないか確かめましょう． | warning | 形態素 |
| `no-consecutive-joshi` | 同じ助詞を続けない（「の」は3回から） | 助詞が重なると，語と語の関係を読み違えやすくなります． | warning | 形態素 |
| `no-desu-masu` | です・ます調を使わない | です・ます調です．だ・である調で書きましょう． | warning | 形態素 |
| `no-double-negative` | 二重否定を使わない | 否定を2つ重ねると，読み手は肯定に直してから読むことになります． | warning | 形態素 |
| `no-dropping-ra` | ら抜き言葉を使わない | ら抜き言葉は避けましょう． | warning | 形態素 |
| `no-doubled-conjunctive-ga` | 1文に逆接の「が」を2回使わない | 逆接が2回続くと，どちらを言いたいのかが読み取りにくくなります． | warning | 形態素 |
| `no-doubled-conjunction` | 同じ接続詞を続けて使わない | 同じ接続詞が続くと，文と文の関係の違いが読み取れません． | warning | 形態素 |
| `max-sentence-length` | 1文を長くしすぎない | 長い文は，主語と述語の対応を追うのが難しくなります． | warning | 回数と構造 |
| `max-commas` | 1文に読点を打ちすぎない | 読点が多い文は，たいてい複数の内容を1文に詰め込んでいます． | warning | 回数と構造 |
| `consistent-comma-and-period` | 句読点の種類を文書の中でそろえる | 句読点の種類をそろえましょう． | error | 約物 |
| `no-vague-time-words` | /近年\|最近\|昨今/ | 受け取る人によって，指す期間の長さが変わる言葉です． | warning | 辞書 |
| `no-colloquial-intensifier` | /とても\|すごく/ | 程度が客観的に伝わりません．数値や比較で示します． | error | 辞書 |
| `no-koto-ga-dekiru` | /ことが(?:でき\|出来)/ | 可能動詞で短く書けることが多いためです． | 無効（候補） | 辞書 |
<!-- detected-norms:end -->

### このプリセットが検出しない規範

文脈を読まないと判定できないので，このプリセットにはルールが無い．添削スキルが文脈層として判定する．

<!-- context-only-norms:start -->
| ID | 規範 | 理由 |
| --- | --- | --- |
| `predictable-order` | 次に何が来るかを読み手が予想できる順に書く | 予想できる文は，前に戻って読み直さずに済みます． |
| `known-before-new` | 読み手が知っていることから始め，新しいことは後に置く | 新しい情報が先に来ると，それが何の話なのかが後まで分かりません． |
| `conclusion-first` | 言いたいことを先に書き，理由や詳細は後に書く | 先に結論があれば，読み手は後に続く説明の役割を分かって読めます． |
| `topic-sentence-first` | 段落の主題を最初の文に書く | 最初の文を拾い読みするだけで，文書の流れが追えるようになります． |
| `general-before-specific` | 大きな話から細かい話へ進める | 全体を知らずに細部を読むと，その細部の位置づけが分かりません． |
| `concept-before-example` | 具体例や固有の名前より先に，一般的な概念を示す | 何の例なのかを知らないまま例を読むことになります． |
| `no-backward-reference` | 前の節や頁に戻らないと分からない書き方を避ける | 読み手が頁をめくって戻る手間が，そのまま読みにくさになります． |
| `parallel-granularity` | 並べる要素の粒度をそろえる | 語と節，大きな分類と小さな項目が並ぶと，並列の関係が崩れて読めます． |
| `consistent-omitted-elements` | 省略した主語や目的語が，並べた要素で食い違わないようにする | 省略したものが要素ごとに違うと，読み手は誤った語を補います． |
| `connective-matches-logic` | 接続詞を前後の論理に合わせる | 逆接でないところに「しかし」があると，読み手は存在しない対立を探します． |
<!-- context-only-norms:end -->

2つの表は，[norms/norms.yml](norms/norms.yml)，[dict/phrases.yml](dict/phrases.yml)，プリセットに登録されたルールから `npm run docs:norms` で作る．ルールがまだ無い規範は表に出ない．手で書き換えない．

## 使い方

textlint 15 と一緒に入れる．

```bash
npm install --save-dev textlint@15 textlint-rule-preset-ja-academic-writing
```

`.textlintrc.json` に書く．

```json
{
  "rules": {
    "preset-ja-academic-writing": true
  }
}
```

規範は1つずつが textlint のルールで，ルール名が規範のIDである．有効・無効と severity は，textlint の標準の設定で変える．

```json
{
  "rules": {
    "preset-ja-academic-writing": {
      "no-vague-time-words": false,
      "no-colloquial-intensifier": { "severity": "warning" },
      "no-koto-ga-dekiru": { "severity": "warning" }
    }
  }
}
```

設定を書くときは，textlint の次の2つの動作に注意する．

- 既定で無効の規範（候補）は，`true` では有効にならない．textlint は `true` を「プリセットの既定を使う」と読むためである．上の `no-koto-ga-dekiru` のように，severity を持つ設定を書く．
- ある規範にオプションを書くと，プリセットの既定の severity は引き継がれず，`error` になる．`warning` のままにするには，オプションに `"severity": "warning"` を書く．

### 閾値

次の規範は，閾値をオプションで変えられる．使っている既存のルールは，どれも MIT License である．

| ID | オプション | 既定 | 使っているルール |
| --- | --- | --- | --- |
| `max-sentence-length` | `max`（1文の文字数の上限） | 100 | [textlint-rule-sentence-length](https://github.com/textlint-rule/textlint-rule-sentence-length) |
| `max-commas` | `max`（1文の読点の数の上限） | 3 | [textlint-rule-max-ten](https://github.com/textlint-ja/textlint-rule-max-ten) |
| `no-consecutive-joshi` | `maxNo`（続けてよい「の」の数） | 2 | [textlint-rule-no-doubled-joshi](https://github.com/textlint-ja/textlint-rule-no-doubled-joshi)（「の」以外），このプリセットのルール（「の」） |

```json
{
  "rules": {
    "preset-ja-academic-writing": {
      "max-sentence-length": { "max": 80, "severity": "warning" }
    }
  }
}
```

読点は「，」と「、」のどちらも数える．名詞に挟まれた読点（並列）は数えない．`no-consecutive-joshi` は，並列の「も」を報告しない．

次の規範も，既存のルール（いずれも MIT License）で検出する．

| ID | 使っているルール |
| --- | --- |
| `no-dropping-ra` | [textlint-rule-no-dropping-the-ra](https://github.com/textlint-ja/textlint-rule-no-dropping-the-ra) |
| `no-doubled-conjunctive-ga` | [textlint-rule-no-doubled-conjunctive-particle-ga](https://github.com/textlint-ja/textlint-rule-no-doubled-conjunctive-particle-ga) |
| `no-doubled-conjunction` | [textlint-rule-no-doubled-conjunction](https://github.com/textlint-ja/textlint-rule-no-doubled-conjunction) |

### 句読点の種類

`consistent-comma-and-period` は，句読点の種類を `style` で決める．使える値は `"，．"`，`"、。"`，`"，。"` である．

```json
{
  "rules": {
    "preset-ja-academic-writing": {
      "consistent-comma-and-period": { "style": "，．" }
    }
  }
}
```

`style` を書かないと，文書の中で多く使われているほうに合わせ，少ないほうを報告する．同じ数のときは，先に出たほうに合わせる．`textlint --fix` で置き換えられる．数字に挟まれたもの（１，０００）と，コード，リンク，引用の中は見ない．

## 辞書

特定の言い回しを避けるという規範は，辞書（YAML）の項目である．組み込みの辞書は [dict/phrases.yml](dict/phrases.yml) にあり，項目ごとに1つのルールになる．

### 自分の辞書を足す

`user-dictionary` に辞書ファイルのパスを渡す．パスは textlint の設定ファイルがあるディレクトリから解決する．

```json
{
  "rules": {
    "preset-ja-academic-writing": {
      "user-dictionary": {
        "dictPaths": ["./my-dict.yml"],
        "severity": "warning"
      }
    }
  }
}
```

必須なのはパターンだけで，語を1行書けば1項目になる．

```yaml
# my-dict.yml
- 大幅に
- /いろいろ|色々/

- id: my-kanari
  patterns: ["かなり"]
  reason: 読み手によって受け取る大きさが変わります．
  suggest: 約2倍
```

| 欄 | 内容 | 省略したとき |
|---|---|---|
| `patterns` | 文字列，または `/正規表現/` の形の文字列の一覧（[regexp-string-matcher](https://github.com/textlint/regexp-string-matcher) の書式） | 省略できない |
| `message` | 書き手に見せる文．どうするかを言う | 付かない |
| `reason` | 避ける理由．`message` の後ろに付く | 付かない |
| `suggest` | 言い換えの例．後ろに出すだけで，自動修正はしない | 付かない |
| `id` | 項目の目印．メッセージの末尾に `[id]` と付く | 付かない |

`message` と `reason` は，片方だけ書けばそれが，両方書けば `message`，`reason` の順に出る．どちらも書かないと，一致した語から文を作る（「大幅に」は避ける表現です．）．

自分の辞書の項目は，全体で1つの severity を共有する．textlint が severity をルール単位で決めるためである．項目を1つだけ止めるには，辞書からその行を消す．

コード，リンクの文字列，画像の代替文，引用の中は報告しない．表記ゆれの統一のように置き換え先が決まるものは，このプリセットの横に [textlint-rule-prh](https://github.com/textlint-rule/textlint-rule-prh) を足して扱える．

### 組み込みの辞書の形式

組み込みの項目は，`id`，`patterns`，`message` と `reason` の少なくとも片方，それに既定を表す `default`（`error`，`warning`，`off`）が必須である．`off` の項目は候補で，プリセットに含まれるが既定では無効である．

## 開発

[CONTRIBUTING.md](CONTRIBUTING.md) を参照．
