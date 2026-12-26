import { parseAccess } from 'jp-access-parser';

const directions = 'JR大阪環状線「天王寺」駅 徒歩約１２分／南海高野線 新今宮駅 バス8分 下車徒歩3分';
const routes = parseAccess(directions);
const labels = routes.map(route => {
  if (!route.station || !route.legs.length) return route.raw;
  return route.station + '駅 ' + route.legs.map(leg => leg.raw).join(' → ');
});
console.log(labels.join(' / '));
