export type TravelMode = 'walk' | 'bus' | 'car' | 'bicycle' | 'taxi';
export interface Leg {
  mode: TravelMode;
  minutes: number;
  maxMinutes: number;
  approximate: boolean;
  raw: string;
}
export interface Access {
  raw: string;
  station: string | null;
  line: string | null;
  legs: Leg[];
  unparsed: string[];
}
export interface ParseOptions {
  modes?: Readonly<Record<string, TravelMode>>;
  splitName?: (
    text: string,
  ) => { station: string; line: string | null } | undefined;
}
const defaults: Record<string, TravelMode> = {
  徒歩: 'walk',
  歩き: 'walk',
  歩いて: 'walk',
  歩: 'walk',
  停歩: 'walk',
  バス: 'bus',
  路線バス: 'bus',
  送迎バス: 'bus',
  シャトルバス: 'bus',
  車: 'car',
  自動車: 'car',
  自家用車: 'car',
  お車: 'car',
  クルマ: 'car',
  自転車: 'bicycle',
  タクシー: 'taxi',
};
function splitName(text: string) {
  const quoted = text.match(/^(.*?)[「『"【](.+?)[」』"】]$/u);
  // 駅名だけでも事業者名や路線の末尾に見える表記がある。
  if (/^(?:九州鉄道記念館|神鉄道場|日本ライン今渡|六甲ケーブル下)$/u.test(text))
    return { station: text, line: null };
  const parts =
    quoted ??
    // 「3号線鶴舞線」「1号線(御堂筋線)」は末尾まで路線名。「西線6条」は駅名。
    text.match(/^(.+線\)?)(?!\d+条)(.+)$/u) ??
    text.match(/^(.+)\s+(\S+)$/u) ??
    text.match(/^(ケーブルカー|.+(?:ライン|ライナー|ケーブルカー|ケーブル|鋼索鉄道))(.+)$/u) ??
    text.match(/^(.+?(?:鉄道|電鉄|メトロ))(.+)$/u);
  return parts
    ? { station: parts[2].trim(), line: parts[1].trim() || null }
    : { station: text.trim(), line: null };
}
export function parseAccess(
  input: string,
  options: ParseOptions = {},
): Access[] {
  const modes = { ...defaults, ...options.modes };
  const tokens = Object.keys(modes)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    // 「電車」「乗車」「下車」の末尾だけを自動車として拾わない。
    .map((t) => t === '車'
      ? '(?<![電列乗下停駐発降])車'
      : t.replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
    .join('|');
  const approx = '約|およそ|おおよそ';
  const hours = String.raw`(?<hours>\d+)\s*時間(?:\s*(?<half>半)|\s*(?<rest>\d+)\s*分)?`;
  const minuteRange = String.raw`(?<min>\d+)\s*(?:(?:分\s*)?(?:[-〜~–—]|から)\s*(?<max>\d+)\s*)?分`;
  // 時間が先に来る場合は「約5分（徒歩）」のように手段が明示されたときだけ読む。
  const timeFirst = String.raw`(?<![\d.,])(?:(?<leading>${approx})\s*)?(?<count>\d+)\s*分\s*\(\s*(?<trailing>${tokens})\s*\)`;
  const leg = new RegExp(
    String.raw`(?:(?<before>${approx})\s*)?(?<mode>${tokens})` +
    String.raw`(?:\s*(?:で|にて|利用|に?乗車|:))?(?:\s*(?<about>${approx}))?\s*` +
    `(?:${hours}|${minuteRange})(?<qualifier>程度|ほど|前後|くらい|ぐらい)?|${timeFirst}`,
    'gu',
  );
  // 停留所「駅前通り」や駅名中の「駅東口」「駅・エスタ前」で区切らない。
  const exit = String.raw`(?:[東西南北]|中央|[東西][南北]|[南北][東西]|新[東西南北])(?:口|改札)|[第A-Za-zＡ-Ｚａ-ｚ]?[0-9０-９]+(?:番)?(?:出口|口)|出口|改札`;
  const location = String.raw`直結|すぐ|そば|前(?=から|より|すぐ|\s|$)`;
  const afterStation = String.raw`(?=\s|より|から|発|下車|にて|[0-9０-９]+分[（(]|${location}|${exit}|${approx}|${tokens}|ﾊﾞｽ|ﾀｸｼｰ|$|[、,・:：/→⇒(（])`;
  const closing = '[」』"】”＂｣]';
  const stationPrefix = new RegExp(
    String.raw`^(.+?)駅(?![東西南北]口${closing}?駅|・[^、,。/\s]+駅)(${closing}(?!駅))?` + afterStation, 'u',
  );
  // Property listings frequently quote the station name without an 駅 suffix.
  // Only infer a station when an explicitly rail-like label precedes the quote;
  // a quoted bus stop, venue, or fragment without a line remains unparsed.
  const railLabel = String.raw`(?:(?![^「『"【“＂｢（(\n\r;/／、,，。]{0,70}(?:バス|停留所|乗車|下車|\d+分))[^「『"【“＂｢（(\n\r;/／、,，。]{0,70}(?:線|ライン|ライナー|モノレール|鉄道|電鉄|メトロ|ケーブルカー|ケーブル)(?:[（(][^（）()\n]{1,20}[）)])?|(?:JR|ＪＲ|京王|東急|京成|京急|小田急|東武|西武|相鉄|阪急|阪神|近鉄|南海|都営|ゆりかもめ|つくばエクスプレス))\s*`;
  const quotedStation = String.raw`(?:「[^「」\n\r]{1,50}」|『[^『』\n\r]{1,50}』|"[^"\n\r]{1,50}"|“[^”\n\r]{1,50}”|＂[^＂\n\r]{1,50}＂|｢[^｣\n\r]{1,50}｣|【[^】\n\r]{1,50}】|[（(][^（）()\n\r]{1,50}[）)])`;
  const quotedRail = new RegExp(`^(${railLabel})(${quotedStation})${afterStation}`, 'u');
  const separator = new RegExp(
    String.raw`[\n\r;；]+|[／/、,，。]\s*(?=(?:[^／/、,，。\n\r;；]{1,70}駅${closing}?|${railLabel}${quotedStation})(?!\s*(?:下車|で下車|バス停))${afterStation})`,
    'u',
  );
  const result: Access[] = [];
  for (const chunk of input.split(separator)) {
    const raw = chunk.trim();
    if (!raw) continue;
    const text = raw.normalize('NFKC').replace(/[“”]/gu, '"');
    const match = text.match(stationPrefix);
    // 先に移動時間があれば後続の駅は降車地点。停留所の引用符も原文の位置に残す。
    let m = match && !/\d\s*(?:分|時間)/u.test(match[1]) ? match : null;
    // The old 駅 prefix may stop inside a quoted name such as 「駅東口」.
    // Prefer a complete explicit quoted name over a truncated prefix.
    const explicitMatch = text.match(quotedRail);
    if (m && explicitMatch && explicitMatch[0].length > m[0].length) m = null;
    // 「渋谷駅」と「渋谷」駅の両方を splitName に渡せる形にそろえる。
    const prefix = m ? (m[1] + (m[2] ?? '')).trim() : '';
    const q = !m ? explicitMatch : null;
    const explicit = q ? { line: q[1].trim(), station: q[2].slice(1, -1).trim() } : null;
    const named = prefix
      ? (options.splitName?.(prefix) ?? splitName(prefix))
      : explicit?.station ? (options.splitName?.(q![0].trim()) ?? explicit) : null;
    const rest = text.slice(m?.[0].length ?? q?.[0].length ?? 0);
    const legs: Leg[] = [],
      unparsed: string[] = [];
    function note(value: string) {
      const v = value
        .trim()
        .replace(/^(?:より|から)?[\s・/、,:→⇒+]*/u, '')
        .replace(/[\s・/、,:→⇒+。]+$/u, '');
      if (v) unparsed.push(v);
    }
    let start = 0;
    for (const hit of rest.matchAll(leg)) {
      note(rest.slice(start, hit.index));
      const g = hit.groups!;
      const minutes = g.hours
        ? Number(g.hours) * 60 + (g.half ? 30 : Number(g.rest ?? 0))
        : Number(g.min ?? g.count);
      const maxMinutes = Number(g.max ?? minutes);
      if (!Number.isSafeInteger(maxMinutes) || maxMinutes < minutes || Number(g.rest ?? 0) >= 60)
        unparsed.push(hit[0]);
      else
        legs.push({
          mode: modes[g.mode ?? g.trailing],
          minutes,
          maxMinutes,
          approximate: !!(g.before || g.about || g.qualifier || g.leading),
          raw: hit[0],
        });
      start = hit.index! + hit[0].length;
    }
    note(rest.slice(start));
    result.push({
      raw,
      station: named?.station ?? null,
      line: named?.line ?? null,
      legs,
      unparsed,
    });
  }
  return result;
}
