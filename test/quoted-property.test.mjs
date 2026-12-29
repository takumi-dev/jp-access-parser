import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { parseAccess } from '../dist/index.js';

// Fictional access times, not quotations from individual property listings.
test('rail labels and explicitly quoted station names without an eki suffix', () => {
  for (const [input, line, station, legs] of [
    ['ＪＲ中央線「高円寺」歩９分', 'JR中央線','高円寺',[['walk',9]]],
    ['ＪＲ中央線（快速）「阿佐ケ谷」バス11分 「広場」下車 徒歩３分','JR中央線(快速)','阿佐ケ谷',[['bus',11],['walk',3]]],
    ['西武新宿線（都立家政）徒歩７分','西武新宿線','都立家政',[['walk',7]]],
    ['宇都宮芳賀ライトレール線「宇都宮駅東口」徒歩５分','宇都宮芳賀ライトレール線','宇都宮駅東口',[['walk',5]]],
    ['京王線『明大前』徒歩6分','京王線','明大前',[['walk',6]]],
    ['東急田園都市線【二子玉川】バス９分 徒歩４分','東急田園都市線','二子玉川',[['bus',9],['walk',4]]],
  ]) {
    const [route]=parseAccess(input);
    assert.equal(route.line,line,input);
    assert.equal(route.station,station,input);
    assert.deepEqual(route.legs.map(x=>[x.mode,x.minutes]),legs,input);
    assert.equal(route.raw,input);
  }
});
test('multiple quoted origins but not bus stops',()=>{
  const routes=parseAccess('山手線「品川」バス７分、バス８分、停歩２分／京急本線「青物横丁」徒歩５分、東急大井町線「大井町」徒歩６分');
  assert.deepEqual(routes.map(x=>[x.station,x.legs.map(y=>[y.mode,y.minutes])]),[
    ['品川',[['bus',7],['bus',8],['walk',2]]],['青物横丁',[['walk',5]]],['大井町',[['walk',6]]]
  ]);
  for (const input of ['公園「中央広場」徒歩5分','「正面入口」徒歩3分','バス9分「駅前広場」下車徒歩4分']) {
    assert.equal(parseAccess(input)[0].station,null,input);
  }
});

test('CommonJS consumer exports the same parser as ESM', () => {
  const cjs = createRequire(import.meta.url)('jp-access-parser');
  const input = 'JR中央線「高円寺」徒歩7分';
  assert.deepEqual(cjs.parseAccess(input), parseAccess(input));
});
