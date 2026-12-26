# jp-access-parser

物件情報や施設案内の文章から、駅名、路線名、移動手段、所要時間を取り出します。複数の経路を別々に保存したり、一覧で比べたりできます。TypeScriptで利用でき、オフラインで動作します。APIキーや実行時の追加パッケージは不要です。

[English](README.md) · [デモ](docs/index.html) · [サンプル](example/main.ts) · [出典](NOTICE.md)

## 使用例　物件情報のバスと徒歩の時間を分ける

「バス8分 下車徒歩3分」は、バスと徒歩の2区間に分かれます。案内文を変更すると、駅名や路線名、区間ごとの所要時間を確認できます。「結果のJSONをコピー」を押すと、表示中の結果をコピーできます。

徒歩とバスを分け、各区間の所要時間を確認します。「スマホ幅の要約を見る」で、表示中の結果を最大3件まで確認できます。全項目を見るには通常表示に戻してください。

<img src="docs/views/compact.svg" width="360" alt="交通アクセス · jp-access-parser">

## 使い方

[docs/index.html](docs/index.html) を保存してブラウザで開くと、インストールせずに試せます。アプリで使う場合は、このリポジトリで `npm ci` と `npm pack` を実行し、作成したファイルをアプリ側でインストールしてください。

```sh
npm install /path/to/jp-access-parser-0.1.0.tgz
```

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

## バスと徒歩の所要時間を分けて取り出す

`parseAccess` の戻り値は経路ごとの配列です。各経路の `legs` に移動順に区間が入ります。`mode` は徒歩（`walk`）、バス（`bus`）、車（`car`）、自転車（`bicycle`）、タクシー（`taxi`）です。所要時間に幅があれば `minutes` が下限、`maxMinutes` が上限です。「約」などの表現は `approximate` で確認できます。

駅や路線を特定できない場合、`station` や `line` は `null` になります。`unparsed` に文字列が残っていたら、所要時間を合計する前に元の案内文（`raw`）を確認してください。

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

一般的な物件情報を想定したルールベースの処理です。時刻や経路は推定しません。

## 開発

```sh
npm ci
npm test
npm run demo
```

Node 22.14以降または24を推奨します。[開発手順](CONTRIBUTING.md)と[出典](NOTICE.md)もご覧ください。コードはMITライセンスです。
