# jp-access-parser

物件情報や施設案内の文章から、駅名、路線名、移動手段、所要時間を取り出します。複数の経路を別々に保存したり、一覧で比べたりできます。

物件の交通案内を天王寺駅からの徒歩と、新今宮駅からのバスと徒歩の2経路に分けます。

[デモ](../docs/index.html) を保存してブラウザで開くと、インストールせずに操作を確認できます。

空のフォルダに [main.ts](main.ts) をコピーし、Node.js 24で次のコマンドを実行します。

```sh
npm init -y
npm pkg set type=module
npm install jp-access-parser
node main.ts
```

## English

Turn Japanese directions into separate routes, stations and timed legs for search or comparison.

Split a listing’s directions into a walk from Tennoji and a bus ride followed by a walk from Shin-Imamiya.

Copy [main.ts](main.ts) into an empty folder and run the commands above with Node.js 24.
