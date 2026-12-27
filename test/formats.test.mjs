import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAccess } from '../dist/index.js';

// 原文は経路に残し、区間では全角文字などを正規化する。
const modes = [
  ['徒歩', 'walk'], ['歩き', 'walk'], ['歩', 'walk'], ['停歩', 'walk'],
  ['バス', 'bus'], ['車', 'car'], ['自動車', 'car'],
  ['自転車', 'bicycle'], ['タクシー', 'taxi'],
];
const times = [
  // 入力、正規化後の表記、下限、上限、概算かどうか
  ['1分', '1分', 1, 1, false],
  ['約１２分', '約12分', 12, 12, true],
  ['  約  7 分', '  約  7 分', 7, 7, true],
  ['3〜8分', '3〜8分', 3, 8, false],
  ['約５～１０分', '約5~10分', 5, 10, true],
  ['2分-4分', '2分-4分', 2, 4, false],
  ['約 8 – 15 分', '約 8 – 15 分', 8, 15, true],
  ['１０分　〜　２０分', '10分 〜 20分', 10, 20, false],
  ['9~9分', '9~9分', 9, 9, false],
  ['約100分', '約100分', 100, 100, true],
];

for (const [label, mode] of modes) {
  for (const particle of ['', 'で', 'にて']) {
    const prefix = label + particle;
    for (const [input, normalized, minutes, maxMinutes, approximate] of times) {
      const raw = '大阪駅から' + prefix + input;
      test(raw, () => {
        assert.deepEqual(parseAccess('　' + raw + '  '), [{
          raw, line: null, station: '大阪', unparsed: [],
          legs: [{ mode, minutes, maxMinutes, approximate, raw: prefix + normalized }],
        }]);
      });
    }
  }
}

// 同じ区切り文字でも、次の駅から始まる経路と途中の乗り換えを区別する。
for (const separator of ['\n', '\r', '\r\n', ';', '；', '/', '／', '、', ',', '，', '。']) {
  for (const name of ['新今宮駅', '「新今宮駅」', '『新今宮』駅', '【新今宮駅】']) {
    const first = '天王寺駅徒歩12分';
    const second = '南海高野線' + name + 'バス8分、徒歩3分';
    test('経路の区切り ' + JSON.stringify(separator) + name, () => {
      const routes = parseAccess(first + ' ' + separator + ' ' + second);
      assert.deepEqual(routes.map(r => [
        r.raw, r.line, r.station, r.legs.map(l => [l.mode, l.minutes]), r.unparsed,
      ]), [
        [first, null, '天王寺', [['walk', 12]], []],
        [second, '南海高野線', '新今宮', [['bus', 8], ['walk', 3]], []],
      ]);
    });
  }
}

for (const exit of ['東口', '西口', '南口', '北口', '中央口']) {
  for (const from of ['', 'より', 'から']) {
    const raw = '大宮駅' + exit + from + 'バス10分、「駅前通り」下車 停歩2分';
    test(raw, () => {
      const routes = parseAccess(raw);
      assert.equal(routes.length, 1);
      assert.equal(routes[0].station, '大宮');
      assert.deepEqual(routes[0].unparsed, [exit + from, '「駅前通り」下車']);
      assert.deepEqual(routes[0].legs.map(l => l.raw), ['バス10分', '停歩2分']);
    });
  }
}

// 所要時間の欠落や範囲の逆転を、正常な区間の時間として扱わない。
for (const [input, remainder] of [
  ['徒歩', '徒歩'], ['徒歩約分', '徒歩約分'], ['徒歩五分', '徒歩五分'],
  ['徒歩-3分', '徒歩-3分'], ['車1.5分', '車1.5分'], ['徒歩300m', '徒歩300m'],
  ['バス１０分〜５分', 'バス10分〜5分'], ['自転車約20-12分', '自転車約20-12分'],
  ['徒歩9007199254740992分', '徒歩9007199254740992分'],
  ['車2〜9007199254740992分', '車2〜9007199254740992分'],
  ['送迎5分', '送迎5分'], ['時刻未定', '時刻未定'],
]) {
  test('未解析 ' + input, () => {
    const raw = '京都駅から' + input;
    assert.deepEqual(parseAccess(raw), [{
      raw, station: '京都', line: null, legs: [], unparsed: [remainder],
    }]);
  });
}

for (const input of ['', '　 \t ', '\r\n；;\n', ' ; ； \n ']) {
  test('空の経路 ' + JSON.stringify(input), () => {
    assert.deepEqual(parseAccess(input), []);
  });
}

for (const [raw, legs, unparsed] of [
  ['徒歩3分／バス10分／徒歩2分', ['徒歩3分', 'バス10分', '徒歩2分'], []],
  ['ﾊﾞｽで約８分、下車後徒歩２分', ['バスで約8分', '徒歩2分'], ['下車後']],
  ['徒歩5分・自転車10分・車3分', ['徒歩5分', '自転車10分', '車3分'], []],
  ['バス7分「駅前広場」下車 徒歩4分', ['バス7分', '徒歩4分'], ['「駅前広場」下車']],
  ['徒歩2分 バス12〜8分 徒歩3分', ['徒歩2分', '徒歩3分'], ['バス12〜8分']],
  ['駐車場から徒歩5分（雨天時）', ['徒歩5分'], ['駐車場から', '(雨天時)']],
  ['タクシーで10分、料金別途', ['タクシーで10分'], ['料金別途']],
]) {
  test('駅の指定なし ' + raw, () => {
    const routes = parseAccess(raw);
    assert.equal(routes.length, 1);
    assert.equal(routes[0].station, null);
    assert.equal(routes[0].line, null);
    assert.deepEqual(routes[0].legs.map(l => l.raw), legs);
    assert.deepEqual(routes[0].unparsed, unparsed);
  });
}

for (const label of ['送迎', '送迎バス', '施設(送迎)', 'A+B', '便[1]', '乗合.車']) {
  test('独自の移動手段 ' + label, () => {
    const raw = '博多駅' + label + '5分徒歩2分';
    const [route] = parseAccess(raw, { modes: { [label]: 'bus' } });
    assert.equal(route.station, '博多');
    assert.deepEqual(route.legs.map(l => [l.mode, l.raw]), [['bus', label + '5分'], ['walk', '徒歩2分']]);
    assert.deepEqual(route.unparsed, []);
  });
}

test('辞書にない駅は通常の規則で解析する', () => {
  const routes = parseAccess('ＪＲ大阪駅徒歩3分／南海高野線新今宮駅徒歩5分', {
    splitName: text => text === 'JR大阪' ? { station: '大阪', line: 'JR' } : undefined,
  });
  assert.deepEqual(routes.map(r => [r.line, r.station]), [['JR', '大阪'], ['南海高野線', '新今宮']]);
});
