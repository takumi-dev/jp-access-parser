import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

// 更新時は出典・版と全件テストの件数も確認する。座標、読み、ID は使用しない。
const source = readFileSync(process.argv[2] ?? '../jp-station-data/data/stations.json');
const hash = createHash('sha256').update(source).digest('hex');
if (hash !== '0ea7f8c3bd0219b3ce2f3ae4784033eb584a1dc6cd02313161188d86faf4f53f') {
  throw new Error('jp-station-data 0.1.0 のスナップショットと一致しません');
}
const records = JSON.parse(source).map(([, name, , , pairs]) => [name, ...pairs]);
writeFileSync(new URL('../test/fixtures/stations.json', import.meta.url),
  '[\n' + records.map(row => JSON.stringify(row)).join(',\n') + '\n]\n');
