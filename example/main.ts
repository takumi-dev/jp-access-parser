import { parseAccess } from 'jp-access-parser';

console.log(
  parseAccess(
    'JR大阪環状線「天王寺」駅 徒歩約１２分／南海高野線 新今宮駅 バス8分 下車徒歩3分',
  ),
);
