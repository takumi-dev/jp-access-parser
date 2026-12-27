import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAccess } from '../dist/index.js';

// 実在の経路や所要時間とは無関係な施設案内・募集広告の例。
for (const [input, mode, minutes, maxMinutes, approximate] of [
  ['歩いて７分', 'walk', 7, 7, false],
  ['お車で10分', 'car', 10, 10, false],
  ['自家用車にて約２０分', 'car', 20, 20, true],
  ['クルマで15分', 'car', 15, 15, false],
  ['路線バス乗車12分', 'bus', 12, 12, false],
  ['送迎バスに乗車 １０分', 'bus', 10, 10, false],
  ['シャトルバス利用約５分', 'bus', 5, 5, true],
  ['ﾀｸｼｰ利用 8分', 'taxi', 8, 8, false],
  ['約徒歩5分', 'walk', 5, 5, true],
  ['およそ 自転車で 15分', 'bicycle', 15, 15, true],
  ['タクシーでおおよそ8分', 'taxi', 8, 8, true],
  ['歩きで５分程度', 'walk', 5, 5, true],
  ['自転車10分ほど', 'bicycle', 10, 10, true],
  ['自動車20分前後', 'car', 20, 20, true],
  ['バスで15分くらい', 'bus', 15, 15, true],
  ['徒歩で３分ぐらい', 'walk', 3, 3, true],
  ['徒歩5分から8分', 'walk', 5, 8, false],
  ['バス約１０分～１５分程度', 'bus', 10, 15, true],
  ['車20—30分', 'car', 20, 30, false],
  ['徒歩1時間', 'walk', 60, 60, false],
  ['バスで約１時間半', 'bus', 90, 90, true],
  ['自転車 1 時間 05 分', 'bicycle', 65, 65, false],
  ['車にて2時間30分ほど', 'car', 150, 150, true],
  ['約5分（徒歩）', 'walk', 5, 5, true],
  ['１０分 ( ﾀｸｼｰ )', 'taxi', 10, 10, false],
  ['徒歩0分', 'walk', 0, 0, false],
]) {
  test(input, () => {
    const raw = '大阪駅から' + input;
    assert.deepEqual(parseAccess(raw), [{
      raw, station: '大阪', line: null, unparsed: [],
      legs: [{ mode, minutes, maxMinutes, approximate, raw: input.normalize('NFKC') }],
    }]);
  });
}

// 出口の番号、距離、停留所名、運行条件を分数に混ぜない。
for (const [raw, station, legs, remaining] of [
  ['大阪駅→徒歩5分⇒バス8分→徒歩2分', '大阪', ['徒歩5分', 'バス8分', '徒歩2分'], []],
  ['大阪駅8分（バス）→3分（徒歩）', '大阪', ['8分(バス)', '3分(徒歩)'], []],
  ['大阪駅：徒歩4分。', '大阪', ['徒歩4分'], []],
  ['大阪駅 から 徒歩約７分（約５００ｍ）', '大阪', ['徒歩約7分'], ['(約500m)']],
  ['京都駅（八条口）よりタクシーで10分', '京都', ['タクシーで10分'], ['(八条口)より']],
  ['大阪駅発 シャトルバス10分（要予約）', '大阪', ['シャトルバス10分'], ['発', '(要予約)']],
  ['大阪駅下車、徒歩5分', '大阪', ['徒歩5分'], ['下車']],
  ['天王寺駅からバスに乗車約１０分→市役所前で下車→徒歩５分', '天王寺',
    ['バスに乗車約10分', '徒歩5分'], ['市役所前で下車']],
  ['天王寺駅バス8分、新今宮駅下車徒歩2分', '天王寺', ['バス8分', '徒歩2分'], ['新今宮駅下車']],
  ['渋谷駅バス10分、「新宿駅」下車徒歩3分', '渋谷', ['バス10分', '徒歩3分'], ['「新宿駅」下車']],
  ['バス10分、「新宿駅」下車徒歩3分', null, ['バス10分', '徒歩3分'], ['「新宿駅」下車']],
  ['バス10分、北口駅 下車後徒歩3分', null, ['バス10分', '徒歩3分'], ['北口駅 下車後']],
  ['駅前バス停 徒歩2分', null, ['徒歩2分'], ['駅前バス停']],
  ['バス停「公園前」から徒歩４分', null, ['徒歩4分'], ['バス停「公園前」から']],
  ['空港からタクシーで約20分', null, ['タクシーで約20分'], ['空港から']],
  ['高速道路 南ICから車で15分', null, ['車で15分'], ['高速道路 南ICから']],
  ['徒歩5分以内', null, ['徒歩5分'], ['以内']],
  ['徒歩8分以上（坂道あり）', null, ['徒歩8分'], ['以上(坂道あり)']],
  ['車で約10分 ※渋滞時を除く', null, ['車で約10分'], ['※渋滞時を除く']],
  ['徒歩3分 電車10分 徒歩2分', null, ['徒歩3分', '徒歩2分'], ['電車10分']],
  ['大阪駅 徒歩7分／自転車3分', '大阪', ['徒歩7分', '自転車3分'], []],
  ['大阪駅', '大阪', [], []],
]) {
  test(raw, () => {
    const routes = parseAccess(raw);
    assert.equal(routes.length, 1);
    assert.equal(routes[0].raw, raw);
    assert.equal(routes[0].station, station);
    assert.equal(routes[0].line, null);
    assert.deepEqual(routes[0].legs.map(l => l.raw), legs);
    assert.deepEqual(routes[0].unparsed, remaining);
  });
}

for (const exit of ['A1出口', 'Ｂ２出口', '3番出口', '第２出口', '1番口', '出口', '改札口',
  '中央改札', '新南口', '北東口', '南西口', '東北口']) {
  test('出口を残す ' + exit, () => {
    const raw = '新宿駅' + exit + 'より徒歩3分';
    const routes = parseAccess('東京駅徒歩5分／' + raw);
    assert.equal(routes.length, 2);
    assert.deepEqual(routes[1], {
      raw, station: '新宿', line: null, unparsed: [exit.normalize('NFKC') + 'より'],
      legs: [{ mode: 'walk', minutes: 3, maxMinutes: 3, approximate: false, raw: '徒歩3分' }],
    });
  });
}

for (const quote of ['「」', '『』', '【】', '""', '“”', '＂＂', '｢｣']) {
  for (const suffix of ['徒歩8分', 'ﾊﾞｽ5分', 'ﾀｸｼｰ3分']) {
    const raw = '南海高野線' + quote[0] + '新今宮駅' + quote[1] + suffix;
    test('候補の引用符 ' + raw, () => {
      const routes = parseAccess('天王寺駅徒歩3分／' + raw);
      assert.equal(routes.length, 2);
      assert.equal(routes[1].raw, raw);
      assert.equal(routes[1].line, '南海高野線');
      assert.equal(routes[1].station, '新今宮');
      assert.deepEqual(routes[1].legs.map(l => l.raw), [suffix.normalize('NFKC')]);
    });
  }
}

for (const raw of ['電車10分', '列車で8分', '乗車5分', '下車3分', '駐車15分', '停車2分',
  '発車10分前', '降車1分', '徒歩1時間60分', '車999999999999999時間',
  '徒歩約500メートル', '毎時15分発', '所要時間10分', '徒歩5分から3分',
  '自転車0.5時間', '0.5分（徒歩）', '10分（電車）', 'バス運休', '徒歩約十分', 'タクシー1,200円']) {
  test('時間を推測しない ' + raw, () => {
    assert.deepEqual(parseAccess(raw), [{ raw, line: null, station: null, legs: [], unparsed: [raw.normalize('NFKC')] }]);
  });
}

for (const description of ['直結', 'すぐ', '前すぐ', 'そば', '徒歩圏内', 'から約400m',
  'より徒歩数分', 'から徒歩約5km', 'から徒歩で30秒']) {
  test('分数や手段が確定しない案内 ' + description, () => {
    const raw = '東京駅' + description;
    assert.deepEqual(parseAccess(raw), [{
      raw, line: null, station: '東京', legs: [],
      unparsed: [description.normalize('NFKC').replace(/^(?:から|より)/u, '')],
    }]);
  });
}

test('徒歩・バス・徒歩の区切りと停留所', () => {
  const [route] = parseAccess('京都駅前から徒歩：３分＋バス１２分＋「図書館前」下車、停歩２分');
  assert.equal(route.station, '京都');
  assert.deepEqual(route.legs.map(l => [l.mode, l.minutes]), [['walk', 3], ['bus', 12], ['walk', 2]]);
  assert.deepEqual(route.unparsed, ['前から', '「図書館前」下車']);
});

test('独自の移動手段を他の呼び出しに持ち越さない', () => {
  const input = '博多駅送迎5分';
  assert.equal(parseAccess(input, { modes: { 送迎: 'taxi' } })[0].legs[0].mode, 'taxi');
  assert.equal(parseAccess(input, { modes: { 送迎: 'bus' } })[0].legs[0].mode, 'bus');
  assert.deepEqual(parseAccess(input)[0].legs, []);
});
