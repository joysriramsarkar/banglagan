import type { ArtistV2, WorkV2 } from '@/types/v2';
import { normalizeSearchQuery, romanVariantsForSearch } from './utils';

/**
 * Word-aware token matching. Substring matching over the whole haystack made
 * 2-letter tokens such as «পা» match «পাখি», «পাওয়া»… and flooded results.
 */
export function tokenMatchesWord(token: string, word: string): boolean {
  if (!token || !word) return false;
  if (word === token) return true;
  if (word.startsWith(token)) return true; // typing a prefix: «রবী» → «রবীন্দ্রনাথ»
  // tolerate one extra trailing character: «পাদ» ↔ «পা», «pad» ↔ «pa»
  if (token.startsWith(word) && word.length >= 2 && token.length - word.length <= 1) return true;
  return false;
}

function textHasToken(text: string, token: string): boolean {
  return normalizeSearchQuery(text).split(' ').some(w => tokenMatchesWord(token, w));
}

function matchesAllTokens(fields: string[], tokens: string[]): boolean {
  return tokens.every(t => fields.some(f => textHasToken(f, t)));
}

export function scoreWorkForQuery(work: WorkV2, query: string): number {
  const q = normalizeSearchQuery(query);
  if (!q) return 0;
  const tokens = q.split(' ').filter(Boolean);

  const title = normalizeSearchQuery(work.title_bn);
  const titleRoman = romanVariantsForSearch(work.title_bn).map(normalizeSearchQuery);
  const lyricist = normalizeSearchQuery(work.lyricist_name || '');
  const composer = normalizeSearchQuery(work.composer_name || '');
  const fields = [
    title,
    ...titleRoman,
    lyricist,
    composer,
    ...romanVariantsForSearch(work.lyricist_name || '').map(normalizeSearchQuery),
    ...romanVariantsForSearch(work.composer_name || '').map(normalizeSearchQuery),
    normalizeSearchQuery(work.title_en || ''), // hidden roman alias, never displayed
  ].filter(Boolean);

  if (!matchesAllTokens(fields, tokens)) return 0;

  let score = 1;
  if (title.includes(q)) score += 12;
  else if (tokens.every(t => textHasToken(title, t))) score += 8;
  if (titleRoman.some(r => r.includes(q))) score += 6;
  if (lyricist.includes(q)) score += 5;
  if (composer.includes(q)) score += 4;
  return score;
}

export function rankWorks(works: WorkV2[], query: string, limit = 50): WorkV2[] {
  return works
    .map(w => ({ w, score: scoreWorkForQuery(w, query) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.w);
}

export function scoreArtistForQuery(artist: ArtistV2, query: string): number {
  const q = normalizeSearchQuery(query);
  if (!q) return 0;
  const tokens = q.split(' ').filter(Boolean);

  const names = [artist.name_bn, ...(artist.aliases || [])].filter(Boolean);
  const normalized = names.map(normalizeSearchQuery);
  const roman = names.flatMap(n => romanVariantsForSearch(n)).map(normalizeSearchQuery);
  const fields = [...normalized, ...roman, normalizeSearchQuery(artist.name_en || '')].filter(Boolean);

  if (!matchesAllTokens(fields, tokens)) return 0;

  let score = 1;
  const bn = normalizeSearchQuery(artist.name_bn);
  if (bn.includes(q)) score += 12;
  else if (tokens.every(t => textHasToken(bn, t))) score += 8;
  if (roman.some(r => r.includes(q))) score += 5;
  return score;
}

export function rankArtists(artists: ArtistV2[], query: string, limit = 50): ArtistV2[] {
  return artists
    .map(a => ({ a, score: scoreArtistForQuery(a, query) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.a);
}
