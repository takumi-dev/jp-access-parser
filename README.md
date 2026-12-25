# jp-access-parser

[日本語](README.ja.md) · [Demo](docs/index.html) · [Example](example/main.ts) · [Data](NOTICE.md)

Parse Japanese station access descriptions into travel legs. TypeScript, offline, no runtime dependencies or API keys.

## Quick start

Open docs/index.html directly in a browser. For a local install, run npm ci and npm pack in the repository, then install the archive from your application.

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
