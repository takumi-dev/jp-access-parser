# jp-access-parser

[English](README.md) · [Demo](docs/index.html) · [Example](example/main.ts) · [Data](NOTICE.md)

交通アクセス文の解析のための TypeScript ライブラリです。オフライン対応、実行時の外部依存・APIキー不要です。

## 使い方

docs/index.html をブラウザで開くとそのまま試せます。ソースから使う場合は、このリポジトリで npm ci と npm pack を実行し、アプリ側で生成物をインストールしてください。

```sh
npm install /path/to/jp-access-parser-0.1.0.tgz
```

```ts
import { parseAccess } from 'jp-access-parser';

console.log(
  parseAccess(
    'JR大阪環状線「天王寺」駅 徒歩約１２分／南海高野線 新今宮駅 バス8分 下車徒歩3分',
  ),
);
```

## 設定

改行や駅名の前のスラッシュで候補を分け、徒歩・車・自転車・バス・タクシーを区間ごとに返します。modes で表現を追加し、splitName で駅名と路線の分割方法を変更できます。

## データと精度



一般的な物件情報を想定したルールベースの処理です。停留所名などは unparsed で確認してください。時刻や経路は推定しません。

## 開発

```sh
npm ci
npm test
npm run demo
```

Node 22.14以降または24を推奨します。[開発手順](CONTRIBUTING.md)と[出典](NOTICE.md)もご覧ください。コードはMITライセンスです。
