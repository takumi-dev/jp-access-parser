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
  歩: 'walk',
  停歩: 'walk',
  バス: 'bus',
  車: 'car',
  自動車: 'car',
  自転車: 'bicycle',
  タクシー: 'taxi',
};
function splitName(text: string) {
  const quoted = text.match(/^(.*?)[「『"【](.+?)[」』"】]$/u);
  const parts =
    quoted ??
    text.match(/^(.+?線)\s*(.+)$/iu) ??
    text.match(/^(.+?(?:鉄道|電鉄|メトロ))\s*(.+)$/iu) ??
    text.match(/^(JR)\s+(.+)$/iu) ??
    text.match(/^(.+?)\s+(\S+)$/u);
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
    .map((t) => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
    .join('|');
  const leg = new RegExp(
    '(' +
      tokens +
      ')\\s*(?:で|にて)?\\s*(約)?\\s*(\\d+)\\s*(?:分?\\s*[-〜~–]\\s*(\\d+))?\\s*分',
    'gu',
  );
  // A stop like 「駅前通り」 belongs to the bus leg, not a new route.
  const afterStation = String.raw`(?=\s|より|から|(?:東|西|南|北|中央)口|${tokens}|$|[、,・:/])`;
  const stationPrefix = new RegExp('^(.+?)駅' + afterStation, 'u');
  const separator = new RegExp(
    String.raw`[\n\r;；]+|[／/、,，。]\s*(?=[^／/、,，。\n\r;；]{1,70}駅[」』"】]?${afterStation})`,
    'u',
  );
  const result: Access[] = [];
  for (const chunk of input.split(separator)) {
    const raw = chunk.trim();
    if (!raw) continue;
    // Normalize both 「渋谷駅」 and 「渋谷」駅, preserving the original in raw.
    const text = raw.normalize('NFKC').replace(/駅([」』"】])(?!駅)/gu, '$1駅');
    const m = text.match(stationPrefix);
    const prefix = m?.[1].trim() ?? '';
    const named = prefix
      ? (options.splitName?.(prefix) ?? splitName(prefix))
      : null;
    const rest = text.slice(m?.[0].length ?? 0);
    const legs: Leg[] = [],
      unparsed: string[] = [];
    function note(value: string) {
      const v = value
        .replace(/^(?:より|から)?[\s・/、,:]*/u, '')
        .replace(/[\s・/、,:]+$/u, '');
      if (v) unparsed.push(v);
    }
    let start = 0;
    for (const hit of rest.matchAll(leg)) {
      note(rest.slice(start, hit.index));
      const minutes = Number(hit[3]),
        maxMinutes = Number(hit[4] ?? hit[3]);
      if (!Number.isSafeInteger(maxMinutes) || maxMinutes < minutes)
        unparsed.push(hit[0]);
      else
        legs.push({
          mode: modes[hit[1]],
          minutes,
          maxMinutes,
          approximate: !!hit[2],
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
