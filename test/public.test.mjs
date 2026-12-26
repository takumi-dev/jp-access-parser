import assert from 'node:assert/strict';
import test from 'node:test';
import * as a from '../dist/index.js';
test('alternatives', () => {
  const [x, y] = a.parseAccess(
    'JR大阪環状線「天王寺」駅 徒歩約１２分／南海高野線 新今宮駅 バス8分 下車徒歩3分',
  );
  assert.equal(x.station, '天王寺');
  assert.equal(x.line, 'JR大阪環状線');
  assert.equal(x.legs[0].minutes, 12);
  assert.ok(x.legs[0].approximate);
  assert.equal(y.station, '新今宮');
  assert.deepEqual(
    y.legs.map((l) => l.mode),
    ['bus', 'walk'],
  );
  assert.deepEqual(y.unparsed, ['下車']);
});
test('ranges and extra modes', () => {
  assert.equal(
    a.parseAccess('大阪駅より徒歩7〜10分')[0].legs[0].maxMinutes,
    10,
  );
  assert.equal(
    a.parseAccess('新宿駅 送迎5分', { modes: { 送迎: 'bus' } })[0].legs[0].mode,
    'bus',
  );
  assert.equal(a.parseAccess('徒歩10〜8分')[0].legs.length, 0);
});
test('missing values', () => {
  assert.deepEqual(a.parseAccess(''), []);
  assert.deepEqual(a.parseAccess('駅近')[0].unparsed, ['駅近']);
  assert.equal(a.parseAccess('東京駅から車で約10分')[0].legs[0].mode, 'car');
});

test('quotation and JR names', () => {
  const x = a.parseAccess('山手線「渋谷駅」徒歩３分')[0];
  assert.equal(x.station, '渋谷');
  assert.equal(x.line, '山手線');
  assert.equal(x.legs[0].minutes, 3);
  assert.equal(a.parseAccess('JR難波駅 歩5分')[0].station, 'JR難波');
});

test('a stop containing eki is not a second origin', () => {
  const [route, other, extra] = a.parseAccess('天王寺駅からバス12分、「駅前通り」下車 徒歩3分／新今宮駅 徒歩8分');
  assert.equal(extra, undefined);
  assert.equal(other.station,'新今宮');
  assert.deepEqual(route.legs.map(l=>[l.mode,l.minutes]),[['bus',12],['walk',3]]);
  assert.deepEqual(route.unparsed,['「駅前通り」下車']);
});
test('line suffix takes precedence over an operator prefix', () => {
  const routes = a.parseAccess('東京メトロ銀座線浅草駅徒歩5分、南海電鉄高野線新今宮駅からバスで約8分、徒歩2分');
  assert.deepEqual(routes.map(r=>[r.line,r.station]),[
    ['東京メトロ銀座線','浅草'],['南海電鉄高野線','新今宮'],
  ]);
  assert.equal(routes[1].legs[0].approximate,true);
  assert.equal(routes[1].legs[1].minutes,2);
});
test('preserve the exit and accept an adjacent custom mode', () => {
  const [first,second] = a.parseAccess('JR大阪環状線 天王寺駅南口よりバス約10分 徒歩3分／「新宿駅」送迎5分',{modes:{送迎:'bus'}});
  assert.equal(first.station,'天王寺');
  assert.deepEqual(first.unparsed,['南口より']);
  assert.equal(second.station,'新宿');
  assert.equal(second.legs[0].mode,'bus');
});
