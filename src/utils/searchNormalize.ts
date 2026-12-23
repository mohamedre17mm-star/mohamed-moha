/**
 * Normalizes Arabic, French, and English text for forgiving football search:
 * - Lowercases text
 * - Strips Latin diacritics (e.g. Sétif -> setif, Algérie -> algerie)
 * - Strips Arabic tashkeel diacritics & tatweel
 * - Normalizes Arabic letter variants (أ/إ/آ/ٱ -> ا, ة -> ه, ى -> ي, ؤ -> و, ئ -> ي)
 * - Collapses extra punctuation and whitespace
 */
export function normalizeSearchText(raw: string): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Latin accents
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Arabic tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns true if every non-empty token in rawQuery matches inside the normalized haystack.
 * Supports out-of-order multi-word queries (e.g. "الجزائر مولودية").
 */
export function matchesSearchQuery(haystack: string, rawQuery: string): boolean {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) return true;
  const normHay = normalizeSearchText(haystack);
  if (!normHay) return false;
  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((tok) => {
    if (normHay.includes(tok)) return true;
    // Allow matching Arabic words typed without/with leading "ال"
    if (tok.startsWith('ال') && tok.length > 3) {
      return normHay.includes(tok.slice(2));
    }
    return false;
  });
}
