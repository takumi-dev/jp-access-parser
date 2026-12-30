# jp-access-parser

物件情報や施設案内の文章から、駅名、路線名、移動手段、所要時間を取り出します。複数の経路を別々に保存したり、一覧で比べたりできます。TypeScriptで利用でき、オフラインで動作します。APIキーや実行時の追加パッケージは不要です。

[English](README.en.md) · [デモ](docs/index.html) · [サンプル](example/main.ts) · [出典](NOTICE.md) · [変更履歴](CHANGELOG.md)

## こんな使い方ができます

- **駅から徒歩10分以内の物件を探す**　案内文から駅名と徒歩分数を取り出し、徒歩だけで行ける物件を検索条件で絞り込めます。
- **複数のアクセス経路を比べる**　施設案内に書かれた駅ごとの経路を分け、移動手段と所要時間を並べられます。
- **取り込み結果を確認する**　解析できなかった出口名などを原文と一緒に表示し、担当者が補足できます。

## 使用例　物件情報のバスと徒歩の時間を分ける

「バス8分 下車徒歩3分」は、バスと徒歩の2区間に分かれます。案内文を変更すると、駅名や路線名、区間ごとの所要時間を確認できます。「結果のJSONをコピー」を押すと、表示中の結果をコピーできます。

徒歩とバスを分け、各区間の所要時間を確認します。「スマホ幅の要約を見る」で、表示中の結果を最大3件まで確認できます。全項目を見るには通常表示に戻してください。

<img src="docs/views/compact.svg" width="360" alt="交通アクセス · jp-access-parser">

## 使い方

[docs/index.html](docs/index.html) を保存してブラウザで開くと、インストールせずに試せます。アプリで使う場合は、次のコマンドでインストールします。

```sh
npm install jp-access-parser
```

CommonJSのプロジェクトでは `const { parseAccess } = require("jp-access-parser");` で利用できます。

`JR中央線「高円寺」徒歩7分` のように、駅名の末尾に「駅」がない案内文にも対応しています。複数のバス区間も個別に取得できますが、駅の特定ができない場合は推測せず、出口や停留所名などは原文・未解析部分で確認できます。

物件の検索結果に表示するために、駅ごとに移動手段と所要時間をまとめます。バスを含む経路を「徒歩11分」として扱わないよう、区間を分けて残します。「下車」は `unparsed` に残るので、確認画面では `route.raw` で元の案内も表示できます。

```ts
import { parseAccess } from 'jp-access-parser';

const directions = 'JR大阪環状線「天王寺」駅 徒歩約１２分／南海高野線 新今宮駅 バス8分 下車徒歩3分';
const routes = parseAccess(directions);
const labels = routes.map(route => {
  if (!route.station || !route.legs.length) return route.raw;
  return route.station + '駅 ' + route.legs.map(leg => leg.raw).join(' → ');
});
console.log(labels.join(' / ')); // => 天王寺駅 徒歩約12分 / 新今宮駅 バス8分 → 徒歩3分
```

## 解析結果のデータ構造

`parseAccess(text)` は経路の候補を入力順に並べた `Access[]` を返します。空文字や空白だけの入力では `[]` を返します。

### 経路（Access）

| フィールド | 型 | 内容 |
|---|---|---|
| `raw` | `string` | 前後の空白を除いた経路ごとの原文。全角数字などはそのまま残ります。 |
| `station` | `string \| null` | 出発駅の名前。読み取れない場合は `null`。 |
| `line` | `string \| null` | 路線名や事業者名。読み取れない場合は `null`。 |
| `legs` | `Leg[]` | 移動順に並んだ区間。読み取れた区間がない場合は `[]`。 |
| `unparsed` | `string[]` | 「下車」や出口名など、解析後に残った文字列。所要時間を合計する前に原文と照らし合わせてください。 |

### 移動区間（Leg）

| フィールド | 型 | 内容 |
|---|---|---|
| `mode` | `TravelMode` | 徒歩（`walk`）、バス（`bus`）、車（`car`）、自転車（`bicycle`）、タクシー（`taxi`）のいずれか。 |
| `minutes` | `number` | 所要時間（分）。幅がある場合は下限。 |
| `maxMinutes` | `number` | 所要時間の上限（分）。幅がない場合は `minutes` と同じ値。 |
| `approximate` | `boolean` | 「約」「程度」などの概算表現がある場合は `true`。 |
| `raw` | `string` | 区間の表記を正規化した文字列。例として「徒歩約１２分」は「徒歩約12分」になります。 |

### 出力例

上の使用例の `routes` を JSON で表示すると、天王寺駅からの徒歩は1区間、新今宮駅からのバスと徒歩は2区間になります。

```json
[
  {
    "raw": "JR大阪環状線「天王寺」駅 徒歩約１２分",
    "station": "天王寺",
    "line": "JR大阪環状線",
    "legs": [
      {
        "mode": "walk",
        "minutes": 12,
        "maxMinutes": 12,
        "approximate": true,
        "raw": "徒歩約12分"
      }
    ],
    "unparsed": []
  },
  {
    "raw": "南海高野線 新今宮駅 バス8分 下車徒歩3分",
    "station": "新今宮",
    "line": "南海高野線",
    "legs": [
      {
        "mode": "bus",
        "minutes": 8,
        "maxMinutes": 8,
        "approximate": false,
        "raw": "バス8分"
      },
      {
        "mode": "walk",
        "minutes": 3,
        "maxMinutes": 3,
        "approximate": false,
        "raw": "徒歩3分"
      }
    ],
    "unparsed": [
      "下車"
    ]
  }
]
```

## バスと徒歩の所要時間を分けて取り出す

次の例をアプリのフォルダに `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行すると、末尾のコメントと同じ結果になります。

```ts
import { parseAccess } from 'jp-access-parser';

const [route] = parseAccess('新今宮駅 バス8分 下車徒歩3分');
const legs = route.legs.map(leg => leg.mode + ':' + leg.minutes);
console.log(legs.join(',')); // => bus:8,walk:3
```

## 設定

改行や駅名の前のスラッシュで候補を分け、徒歩・車・自転車・バス・タクシーを区間ごとに返します。modes で表現を追加し、splitName で駅名と路線の分割方法を変更できます。

候補は入力順で、前後の空白を除いた原文を保持します。`modes: { 送迎: 'bus' }` で表現を追加し、`splitName` で `{ station, line }` を返す辞書も使えます。各区間には `minutes`、`maxMinutes`、`approximate`、正規化後の `raw` が入ります。駅名を引用符で囲むと曖昧さが減ります。停留所名や未対応の表現は `unparsed` で確認してください。

## データと精度

一般的な物件情報を想定したルールベースの処理です。時刻や経路は推定しません。「車で1時間半」は90分、「約5分（徒歩）」は概算の徒歩5分として返します。出口や停留所、距離、時間の「以内」「以上」は `unparsed` で確認してください。

駅名に「駅」や「線」が入る場合は、`「宇都宮駅東口」駅` のように名称を引用すると境界を明示できます。事業者名と駅名を直接つないだ表記には `splitName` で辞書を指定できます。

## 開発

```sh
npm ci
npm test
npm run demo
```

[テスト範囲と表記例](test/README.md)に、全国9,043駅と10,153組の事業者・路線・駅を使った検証方法をまとめています。駅データはテスト専用です。

Node 22.14以降または24を推奨します。[開発手順](CONTRIBUTING.md)と[出典](NOTICE.md)もご覧ください。コードはMITライセンスです。
