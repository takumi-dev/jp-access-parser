import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseAccess } from '../dist/index.js';

const stations = JSON.parse(readFileSync(new URL('fixtures/stations.json', import.meta.url)));
const services = stations.flatMap(([station, ...pairs]) =>
  pairs.map(([operator, line]) => ({ station, operator, line })));

test('駅データの欠落・重複を検出する', () => {
  assert.equal(stations.length, 9043);
  assert.ok(stations.every(row => row.length > 1));
  assert.equal(services.length, 10153);
  assert.equal(new Set(services.map(row => JSON.stringify(row))).size, 10153);
  assert.equal(new Set(services.map(r => r.operator)).size, 176);
  assert.equal(new Set(services.map(r => r.line)).size, 552);
});

// 失敗時は入力と実測値を示す。駅名末尾の「駅」も名称の一部として保持する。
function check(route, raw, line, station) {
  assert.deepEqual(route, {
    raw, line: line?.normalize('NFKC') ?? null, station: station.normalize('NFKC'),
    legs: [{ mode: 'walk', minutes: 5, maxMinutes: 5, approximate: false, raw: '徒歩5分' }],
    unparsed: [],
  }, raw);
}

test('全駅の単独表記', () => {
  for (const [station] of stations) {
    const raw = station + '駅徒歩5分';
    const routes = parseAccess(raw);
    assert.equal(routes.length, 1, raw);
    check(routes[0], raw, null, station);
  }
});

// 引用符の内外、路線名中の「線」、事業者名中の空白などを全組で確認する。
const formats = [
  ['路線直結', (o, l, s) => [l, l + s + '駅']],
  ['路線と半角空白', (o, l, s) => [l, l + ' ' + s + '駅']],
  ['事業者と全角空白', (o, l, s) => [o, o + '　' + s + '駅']],
  ['事業者・路線直結', (o, l, s) => [o + l, o + l + s + '駅']],
  ['事業者・路線と空白', (o, l, s) => [o + l, o + l + ' ' + s + '駅']],
  ['駅名を引用', (o, l, s) => [o + l, o + l + '「' + s + '」駅']],
  ['駅を含めて引用', (o, l, s) => [l, l + '『' + s + '駅』']],
];

for (const [label, format] of formats) {
  test('全路線・全駅 ' + label, () => {
    for (const { station, operator, line } of services) {
      const [prefix, name] = format(operator, line, station);
      const raw = name + 'より徒歩５分';
      const routes = parseAccess(raw);
      assert.equal(routes.length, 1, raw);
      check(routes[0], raw, prefix, station);
    }
  });
}

test('全路線・全駅を前後の候補と区別する', () => {
  for (const { station, operator, line } of services) {
    const raw = operator + line + '「' + station + '駅」徒歩5分';
    const routes = parseAccess('天王寺駅バス8分／' + raw + '、新今宮駅車2分');
    assert.equal(routes.length, 3, raw);
    assert.equal(routes[0].station, '天王寺', raw);
    check(routes[1], raw, operator + line, station);
    assert.equal(routes[2].station, '新今宮', raw);
  }
});

// 同名駅や乗換駅を駅名だけでまとめると別路線の案内が失われる。
test('同名の別駅・乗換駅は入力した路線ごとに残す', () => {
  const groups = new Map();
  for (const [station, ...pairs] of stations) {
    if (!groups.has(station)) groups.set(station, []);
    groups.get(station).push(...pairs);
  }
  for (const [station, pairs] of groups) {
    if (pairs.length < 2) continue;
    const lines = pairs.map(([operator, line]) => operator + line);
    const inputs = lines.map(line => line + station + '駅徒歩5分');
    const routes = parseAccess(inputs.join('／'));
    assert.equal(routes.length, pairs.length, station);
    routes.forEach((route, i) => check(route, inputs[i], lines[i], station));
  }
});

// 「事業者名＋駅名」の直結は語尾だけでは判定できないため、公開 API の辞書を使う。
test('事業者名と駅名を空白なしで辞書に渡す', () => {
  const dictionary = new Map();
  for (const { station, operator } of services) {
    dictionary.set((operator + station).normalize('NFKC'), {
      line: operator.normalize('NFKC'), station: station.normalize('NFKC'),
    });
  }
  assert.equal(dictionary.size, 9507);
  const splitName = text => dictionary.get(text);
  for (const { station, operator } of services) {
    const raw = operator + station + '駅徒歩5分';
    const routes = parseAccess(raw, { splitName });
    assert.equal(routes.length, 1, raw);
    check(routes[0], raw, operator, station);
  }
});
