# jp-access-parser

Turn Japanese directions into separate routes, stations and timed legs for search or comparison. Works offline in TypeScript with no API key or runtime dependencies.

[日本語](README.md) · [Demo](docs/index.html) · [Example](example/main.ts) · [Data](NOTICE.md) · [Changelog](CHANGELOG.md)

## What you can build

- **Find homes within a ten-minute walk.** Extract station names and walking times to filter listings for routes that only involve walking.
- **Compare ways to reach a venue.** Separate routes by departure station and compare travel modes and durations.
- **Review imported text.** Show unparsed fragments such as exit names alongside the original directions for manual review.

## Example · Separate the bus ride from the walk in a property listing

Parse バス8分 下車徒歩3分 to get an eight-minute bus ride and a three-minute walk.

Check the duration of each walking or bus leg. Select **スマホ幅の要約を見る** for a narrow preview of up to three results. Switch back for all fields.

<img src="docs/views/compact.svg" width="360" alt="交通アクセス · jp-access-parser">

## Quick start

Open [the demo](docs/index.html) directly in a browser, or install the package in your application.

```sh
npm install jp-access-parser
```

CommonJS projects can use `const { parseAccess } = require("jp-access-parser");`.

The parser also handles quoted station names without a trailing 駅, such as `JR中央線「高円寺」徒歩7分`, and preserves multiple bus legs. Unidentified stations are not guessed; inspect the original and unparsed text for exit or bus-stop names.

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

## Return value

`parseAccess(text)` returns an `Access[]` in input order. Empty or whitespace-only input returns `[]`.

### Route (Access)

| Field | Type | Meaning |
|---|---|---|
| `raw` | `string` | Original route text with surrounding whitespace removed. Full-width digits are preserved. |
| `station` | `string \| null` | Departure station name, or `null` if unidentified. |
| `line` | `string \| null` | Line or operator name, or `null` if unidentified. |
| `legs` | `Leg[]` | Legs in travel order, or `[]` if none were recognized. |
| `unparsed` | `string[]` | Remaining text such as 下車 or exit names. Check it against the original before adding up durations. |

### Travel leg (Leg)

| Field | Type | Meaning |
|---|---|---|
| `mode` | `TravelMode` | One of `walk`, `bus`, `car`, `bicycle` or `taxi`. |
| `minutes` | `number` | Duration in minutes, or the lower bound of a range. |
| `maxMinutes` | `number` | Upper bound in minutes. Equals `minutes` for a single duration. |
| `approximate` | `boolean` | `true` for estimates marked with words such as 約 or 程度. |
| `raw` | `string` | Normalized leg text. For example, 徒歩約１２分 becomes 徒歩約12分. |

### Example output

The `routes` array from the example above contains one walking leg from Tennoji and two legs from Shin-Imamiya.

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

## Read each leg of a route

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

車で1時間半 gives 90 minutes. 約5分（徒歩） gives an approximate five-minute walk. Check `unparsed` for exits, distances and limits such as 以内 or 以上. Use `splitName` for ambiguous operator and station combinations.

## Development

```sh
npm ci
npm test
npm run demo
```

[Test coverage and examples (Japanese)](test/README.md) describe checks across 9,043 stations and 10,153 operator, line and station combinations. The dataset is used only in tests.

Use Node 22.14+ or 24. See [contributing](CONTRIBUTING.md) and [data credits](NOTICE.md). Code is MIT.
