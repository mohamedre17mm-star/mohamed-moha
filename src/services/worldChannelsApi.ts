export type WorldRegionId =
  | 'sports'
  | 'ara'
  | 'news'
  | 'dz'
  | 'ma'
  | 'tn'
  | 'eg'
  | 'sa'
  | 'qa'
  | 'fr'
  | 'es'
  | 'it'
  | 'de'
  | 'gb'
  | 'tr'
  | 'pt'
  | 'nl'
  | 'br'
  | 'us';

export interface WorldChannel {
  id: string;
  name: string;
  url: string;
  logo: string;
  group: string;
  region: WorldRegionId;
}

export interface WorldRegionMeta {
  id: WorldRegionId;
  labelAr: string;
  labelEn: string;
  playlistPath: string;
}

export const WORLD_REGIONS: WorldRegionMeta[] = [
  { id: 'sports', labelAr: 'رياضة العالم', labelEn: 'World Sports', playlistPath: 'categories/sports.m3u' },
  { id: 'ara', labelAr: 'العربية (الكل)', labelEn: 'All Arabic', playlistPath: 'languages/ara.m3u' },
  { id: 'news', labelAr: 'أخبار العالم', labelEn: 'World News', playlistPath: 'categories/news.m3u' },
  { id: 'dz', labelAr: 'الجزائر', labelEn: 'Algeria', playlistPath: 'countries/dz.m3u' },
  { id: 'ma', labelAr: 'المغرب', labelEn: 'Morocco', playlistPath: 'countries/ma.m3u' },
  { id: 'tn', labelAr: 'تونس', labelEn: 'Tunisia', playlistPath: 'countries/tn.m3u' },
  { id: 'eg', labelAr: 'مصر', labelEn: 'Egypt', playlistPath: 'countries/eg.m3u' },
  { id: 'sa', labelAr: 'السعودية', labelEn: 'Saudi Arabia', playlistPath: 'countries/sa.m3u' },
  { id: 'qa', labelAr: 'قطر', labelEn: 'Qatar', playlistPath: 'countries/qa.m3u' },
  { id: 'fr', labelAr: 'فرنسا', labelEn: 'France', playlistPath: 'countries/fr.m3u' },
  { id: 'es', labelAr: 'إسبانيا', labelEn: 'Spain', playlistPath: 'countries/es.m3u' },
  { id: 'it', labelAr: 'إيطاليا', labelEn: 'Italy', playlistPath: 'countries/it.m3u' },
  { id: 'de', labelAr: 'ألمانيا', labelEn: 'Germany', playlistPath: 'countries/de.m3u' },
  { id: 'gb', labelAr: 'بريطانيا', labelEn: 'United Kingdom', playlistPath: 'countries/gb.m3u' },
  { id: 'tr', labelAr: 'تركيا', labelEn: 'Turkey', playlistPath: 'countries/tr.m3u' },
  { id: 'pt', labelAr: 'البرتغال', labelEn: 'Portugal', playlistPath: 'countries/pt.m3u' },
  { id: 'nl', labelAr: 'هولندا', labelEn: 'Netherlands', playlistPath: 'countries/nl.m3u' },
  { id: 'br', labelAr: 'البرازيل', labelEn: 'Brazil', playlistPath: 'countries/br.m3u' },
  { id: 'us', labelAr: 'أمريكا', labelEn: 'United States', playlistPath: 'countries/us.m3u' },
];

const BLOCKED_HOSTS = [
  'ranapkz',
  'alwaysdata',
  'omxx',
  'iptv-restream',
  'myiptv',
  'fubo',
  'daddylive',
  'crackstreams',
  'streameast',
];

const BLOCKED_NAME_PATTERN =
  /\b(bein\s*(sports?|max|movies|series|drama|hd)?\s*[1-9]|ssc\s*[1-5]|ssc\s*extra|sky\s*sports|canal\+\s*(foot|sport)|tnt\s*sports|bt\s*sport|osn\s*sports|dazn\s*[1-4]|star\s*sports|supersport\s*[1-9]|movistar\s*laliga|eurosport\s*[12])\b/i;

function isSafeLegalStream(url: string, name: string): boolean {
  if (!url.startsWith('https://')) return false;
  if (!/\.m3u8(\?.*)?$/i.test(url)) return false;
  const lowUrl = url.toLowerCase();
  if (BLOCKED_HOSTS.some((bad) => lowUrl.includes(bad))) return false;
  if (BLOCKED_NAME_PATTERN.test(name)) return false;
  // Allow official free beIN XTRA FAST channel only
  if (/bein/i.test(name) && !/xtra|news/i.test(name)) return false;
  return true;
}

function parseM3U(text: string, region: WorldRegionId): WorldChannel[] {
  const lines = text.split(/\r?\n/);
  const out: WorldChannel[] = [];
  const seenUrls = new Set<string>();
  let pendingName = '';
  let pendingLogo = '';
  let pendingGroup = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const commaIdx = line.lastIndexOf(',');
      pendingName = (commaIdx >= 0 ? line.slice(commaIdx + 1) : '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\(\d+p\)/gi, '')
        .trim()
        .slice(0, 64);
      const rawLogo = logoMatch?.[1]?.trim() || '';
      pendingLogo = rawLogo.startsWith('https://') ? rawLogo : '';
      pendingGroup = (groupMatch?.[1]?.trim() || '').slice(0, 36);
    } else if (!line.startsWith('#') && pendingName) {
      const url = line;
      if (!seenUrls.has(url) && isSafeLegalStream(url, pendingName)) {
        seenUrls.add(url);
        out.push({
          id: `world-${region}-${out.length}-${pendingName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12)}`,
          name: pendingName,
          url,
          logo: pendingLogo,
          group: pendingGroup,
          region,
        });
      }
      pendingName = '';
      pendingLogo = '';
      pendingGroup = '';
      if (out.length >= 320) break;
    }
  }
  return out;
}

const CACHE_TTL_MS = 6 * 3600_000;

export async function loadWorldChannels(region: WorldRegionId): Promise<WorldChannel[]> {
  const meta = WORLD_REGIONS.find((r) => r.id === region);
  if (!meta) return [];

  const cacheKey = `algeria_sports_world_tv_v2_${region}`;
  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw) as { ts: number; items: WorldChannel[] };
      if (Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.items)) {
        return parsed.items;
      }
    }
  } catch {
    // ignore cache read errors
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`https://iptv-org.github.io/iptv/${meta.playlistPath}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const text = await res.text();
    const items = parseM3U(text, region);
    try {
      window.localStorage.setItem(
        cacheKey,
        JSON.stringify({ ts: Date.now(), items })
      );
    } catch {
      // ignore storage quota errors
    }
    return items;
  } catch {
    clearTimeout(timer);
    return [];
  }
}
