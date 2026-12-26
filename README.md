# jp-access-parser

Turn Japanese directions into separate routes, stations and timed legs for search or comparison. Works offline in TypeScript with no API key or runtime dependencies.

[日本語](README.ja.md) · [Demo](docs/index.html) · [Example](example/main.ts) · [Data](NOTICE.md)

## Example · Separate the bus ride from the walk in a property listing

Parse バス8分 下車徒歩3分 to get an eight-minute bus ride and a three-minute walk.

Check the duration of each walking or bus leg. Select **スマホ幅の要約を見る** for a narrow preview of up to three results. Switch back for all fields.

<img src="docs/views/compact.svg" width="360" alt="交通アクセス · jp-access-parser">

## Quick start

Open docs/index.html directly in a browser. For a local install, run npm ci and npm pack in the repository, then install the archive from your application.

```sh
npm install /path/to/jp-access-parser-0.1.0.tgz
```

Keep each leg in the listing so a bus ride and a walk are displayed separately. The word 下車 remains in `unparsed`, so keep `route.raw` available for review.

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

## Read each leg of a route

Each route returned by `parseAccess` has an ordered `legs` array. Read `mode` (walk, bus, car, bicycle or taxi), `minutes` and `maxMinutes` for the lower and upper bounds, and `approximate` for qualifiers such as 約.

`station` and `line` can be null. If `unparsed` contains text, check the original `raw` description before adding up the minutes.

Save the following block as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The last comment shows the expected output.

```ts
import { parseAccess } from 'jp-access-parser';

const [route] = parseAccess('新今宮駅 バス8分 下車徒歩3分');
const legs = route.legs.map(leg => leg.mode + ':' + leg.minutes);
console.log(legs.join(',')); // => bus:8,walk:3
```

## Options

`parseAccess(text, { modes, splitName })` returns alternatives in input order. Add terms with `modes: { 送迎: "bus" }` or supply a dictionary-based splitter returning `{ station, line }`. Each leg contains `minutes`, `maxMinutes`, `approximate` and normalized `raw`. Each alternative retains its original trimmed text.

## Scope and accuracy



A deterministic grammar for common Japanese listings. Separate alternatives with newlines or a slash. Quoted station names are the least ambiguous. Check `unparsed` for stop names and unsupported formats. No journey planning or timetable inference.

## Development

```sh
npm ci
npm test
npm run demo
```

Use Node 22.14+ or 24. See [contributing](CONTRIBUTING.md) and [data credits](NOTICE.md). Code is MIT.
