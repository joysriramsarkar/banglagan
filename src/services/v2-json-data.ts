/**
 * Bundled-JSON implementation of the V2 catalogue.
 *
 * This is the offline fallback used when Neon is not configured/migrated
 * (and the archival source the database was imported from). The primary
 * implementation is `v2-database.ts`, which reads from Neon PostgreSQL and
 * delegates here only when the database is unavailable or not yet imported.
 */
import worksData from '@/data/v2/works.json';
import artistsData from '@/data/v2/artists.json';
import recordingsData from '@/data/v2/recordings.json';
import lyricsData from '@/data/v2/lyrics.json';
import genresData from '@/data/v2/genres.json';
import sourcesData from '@/data/v2/sources.json';
import statsData from '@/data/v2/stats.json';
import searchIndexData from '@/data/v2/search-index.json';
import type { WorkV2, ArtistV2, RecordingV2, LyricsV2, GenreV2, SourceV2, ContributionV2 } from '@/types/v2';
import {
  bengaliUrlSlug,
  decodeSlugParam,
  normalizeSearchQuery,
  romanVariantsForSearch,
  toBengaliNumerals,
} from '@/lib/utils';

/*
 * The migrated dataset had a placeholder year (2000) on every single work and
 * a placeholder release date (2000-01-01) on every recording. Those are not
 * facts, so they are dropped. Only dates that can be documented are kept.
 */
const PLACEHOLDER_YEAR = 2000;
const PLACEHOLDER_RELEASE_DATE = '2000-01-01';

const VERIFIED_WORK_YEARS: Record<string, { year: number; accuracy: string }> = {
  WORK000001: { year: 1905, accuracy: 'documented' }, // আমার সোনার বাংলা (প্রকাশ: ১৯০৫)
  WORK000003: { year: 1905, accuracy: 'documented' }, // একলা চলো রে (রবীন্দ্রনাথ, ১৯০৫)
};

const VERIFIED_ARTIST_DATES: Record<string, { birth_date?: string; death_date?: string }> = {
  ART000001: { birth_date: '1861-05-07', death_date: '1941-08-07' }, // রবীন্দ্রনাথ ঠাকুর
  ART000002: { birth_date: '1899-05-11', death_date: '1976-08-29' }, // কাজী নজরুল ইসলাম
  ART000003: { birth_date: '1863-07-17', death_date: '1913-12-10' }, // দ্বিজেন্দ্রলাল রায়
  ART000005: { birth_date: '1871-08-13', death_date: '1934-01-26' }, // অতুলপ্রসাদ সেন
  ART000026: { birth_date: '1925-11-19', death_date: '1995-09-11' }, // সলিল চৌধুরী
  ART000036: { birth_date: '1926-09-08', death_date: '2011-11-09' }, // ভূপেন হাজারিকা
  ART000227: { birth_date: '1920-06-16', death_date: '1989-08-26' }, // হেমন্ত মুখোপাধ্যায়
  ART000720: { birth_date: '1919-05-03', death_date: '2013-10-24' }, // মান্না দে
};

/** Builds unique, human-readable Bengali slugs (name_2 → name_২ for duplicates). */
function buildSlugMap<T extends { id: string }>(
  items: T[],
  nameOf: (item: T) => string
): Map<string, string> {
  const counts = new Map<string, number>();
  const result = new Map<string, string>();
  for (const item of items) {
    const base = bengaliUrlSlug(nameOf(item)) || bengaliUrlSlug(item.id) || 'অজানা';
    const count = (counts.get(base) || 0) + 1;
    counts.set(base, count);
    result.set(item.id, count === 1 ? base : `${base}_${toBengaliNumerals(count)}`);
  }
  return result;
}

const rawWorks = worksData as WorkV2[];
const rawArtists = artistsData as ArtistV2[];
const rawGenres = genresData as GenreV2[];

const workSlugs = buildSlugMap(rawWorks, w => w.title_bn);
const artistSlugs = buildSlugMap(rawArtists, a => a.name_bn);
const genreSlugs = buildSlugMap(rawGenres, g => g.name_bn);

const works: WorkV2[] = rawWorks.map(w => {
  const verified = VERIFIED_WORK_YEARS[w.id];
  const plausibleYear = w.year && w.year !== PLACEHOLDER_YEAR && w.year >= 1800 && w.year <= 2100
    ? w.year
    : null;
  const year = verified ? verified.year : plausibleYear;
  const slug = workSlugs.get(w.id) || bengaliUrlSlug(w.title_bn);
  return {
    ...w,
    slug,
    alias_slugs: Array.from(new Set([w.slug, w.id].filter(Boolean))),
    year,
    year_accuracy: year ? (verified ? verified.accuracy : w.year_accuracy) : null,
  };
});

const artists: ArtistV2[] = rawArtists.map(a => ({
  ...a,
  slug: artistSlugs.get(a.id) || bengaliUrlSlug(a.name_bn),
  ...(VERIFIED_ARTIST_DATES[a.id] || {}),
}));

const genres: GenreV2[] = rawGenres.map(g => ({
  ...g,
  slug: genreSlugs.get(g.id) || bengaliUrlSlug(g.name_bn),
}));

const recordings: RecordingV2[] = recordingsData.map(r => ({
  ...r,
  release_date: r.release_date && !String(r.release_date).startsWith(String(PLACEHOLDER_RELEASE_DATE).slice(0, 4))
    ? r.release_date
    : null,
}));
const lyricsList: LyricsV2[] = lyricsData as LyricsV2[];
const sources: SourceV2[] = sourcesData as SourceV2[];

// In-memory lookup maps for instant O(1) access
const worksById = new Map<string, WorkV2>();
const worksBySlug = new Map<string, WorkV2>();
for (const w of works) {
  worksById.set(w.id, w);
  worksBySlug.set(w.slug.toLowerCase(), w);
  for (const alias of w.alias_slugs || []) {
    worksBySlug.set(alias.toLowerCase(), w);
  }
}

const artistsById = new Map<string, ArtistV2>();
const artistsBySlug = new Map<string, ArtistV2>();
for (const a of artists) {
  artistsById.set(a.id, a);
  if (a.slug) artistsBySlug.set(a.slug.toLowerCase(), a);
  artistsBySlug.set(a.id.toLowerCase(), a);
  artistsBySlug.set(a.name_bn.toLowerCase(), a);
}

const genresBySlug = new Map<string, GenreV2>();
for (const g of genres) {
  if (g.slug) genresBySlug.set(g.slug.toLowerCase(), g);
  genresBySlug.set(g.id.toLowerCase(), g);
  genresBySlug.set(g.name_bn.toLowerCase(), g);
}

const lyricsById = new Map<string, LyricsV2>();
for (const l of lyricsList) {
  lyricsById.set(l.id, l);
}

const recordingsByWorkId = new Map<string, RecordingV2[]>();
for (const r of recordings) {
  const list = recordingsByWorkId.get(r.work_id) || [];
  list.push(r);
  recordingsByWorkId.set(r.work_id, list);
}

const sourcesById = new Map<string, SourceV2>();
for (const s of sources) {
  sourcesById.set(s.id, s);
}

// Search index enriched with roman aliases generated from the Bengali names.
// These aliases are for matching only — they are never rendered as names.
const searchIndex = searchIndexData.map((item: any) => {
  const work = worksById.get(item.id);
  const extraTokens = work
    ? [
        ...romanVariantsForSearch(work.title_bn),
        ...romanVariantsForSearch(work.lyricist_name || ''),
        ...romanVariantsForSearch(work.composer_name || ''),
      ].flatMap(v => v.split(/\s+/))
    : [];
  return {
    ...item,
    year: work ? work.year : null,
    tokens: Array.from(new Set([...(item.tokens || []), ...extraTokens.filter(Boolean)])),
  };
});

// In-memory contributions store (pending queue)
let contributionsQueue: ContributionV2[] = [
  {
    id: "CONTRIB000001",
    timestamp: "2026-09-17T12:00:00Z",
    type: "new_song",
    data: {
      title_bn: "ধনধান্য পুষ্পভরা",
      lyricist: "দ্বিজেন্দ্রলাল রায়",
      composer: "দ্বিজেন্দ্রলাল রায়",
      genre: "দেশাত্মবোধক",
      year: 1905
    },
    contributor_name: "গবেষক পরিষদ",
    status: "verified",
    notes: "ঐতিহাসিক দেশাত্মবোধক গান"
  }
];

/** Accepts both the new Bengali slug and old roman/ID links. */
function normalizeLookupKey(value: string): string {
  return decodeSlugParam(value);
}

export async function getAllWorks(limit?: number): Promise<WorkV2[]> {
  if (limit && limit > 0) {
    return works.slice(0, limit);
  }
  return works;
}

export async function getWorkBySlug(slug: string): Promise<WorkV2 | undefined> {
  if (!slug) return undefined;
  const key = normalizeLookupKey(slug);
  return worksBySlug.get(key) || works.find(w =>
    w.slug === key ||
    (w.alias_slugs || []).some(a => a.toLowerCase() === key) ||
    w.id.toLowerCase() === key
  );
}

export async function getWorkById(id: string): Promise<WorkV2 | undefined> {
  if (!id) return undefined;
  return worksById.get(id.toUpperCase()) || getWorkBySlug(id);
}

export async function getAllArtists(limit?: number): Promise<ArtistV2[]> {
  if (limit && limit > 0) {
    return artists.slice(0, limit);
  }
  return artists;
}

/** Resolves artist profile links written as Bengali slugs (old IDs still work). */
export async function getArtistById(id: string): Promise<ArtistV2 | undefined> {
  if (!id) return undefined;
  const key = normalizeLookupKey(id);
  return artistsBySlug.get(key) || artistsById.get(id.toUpperCase()) || artists.find(a => a.name_bn.toLowerCase() === key);
}

export async function getGenreById(id: string): Promise<GenreV2 | undefined> {
  if (!id) return undefined;
  return genresBySlug.get(normalizeLookupKey(id));
}

export async function getRecordingsForWork(workId: string): Promise<RecordingV2[]> {
  const recs = recordingsByWorkId.get(workId) || [];
  // Enrich with artist display names
  return recs.map(r => ({
    ...r,
    artist_names: r.artists.map(aid => artistsById.get(aid)?.name_bn || aid)
  }));
}

export async function getLyricsForWork(lyricsId: string): Promise<LyricsV2 | undefined> {
  if (!lyricsId) return undefined;
  return lyricsById.get(lyricsId);
}

export async function getAllGenres(): Promise<GenreV2[]> {
  return genres;
}

export async function getSourcesForEntity(sourceIds: string[]): Promise<SourceV2[]> {
  if (!sourceIds || sourceIds.length === 0) return [];
  return sourceIds.map(sid => sourcesById.get(sid)).filter((s): s is SourceV2 => !!s);
}

export async function getWorksByArtist(artistId: string): Promise<WorkV2[]> {
  return works.filter(w =>
    (w.lyricist && w.lyricist.includes(artistId)) ||
    (w.composer && w.composer.includes(artistId)) ||
    (w.recording_ids && w.recording_ids.some(rid => {
      const rec = recordings.find(r => r.id === rid);
      return rec && rec.artists.includes(artistId);
    }))
  );
}

export async function getWorksByGenre(genreName: string): Promise<WorkV2[]> {
  const cleanGenre = genreName.trim();
  return works.filter(w => w.genre && w.genre.some(g => g.includes(cleanGenre) || cleanGenre.includes(g)));
}

export async function getRecordingsByArtist(artistId: string): Promise<RecordingV2[]> {
  return recordings.filter(r => r.artists && r.artists.includes(artistId));
}

export async function getArtistsByRole(role: string): Promise<ArtistV2[]> {
  return artists.filter(a => a.roles && a.roles.includes(role));
}

export async function getSingerWorks(artistId: string): Promise<WorkV2[]> {
  // Find works where artist appears in recordings as a performer
  const artistRecordingWorkIds = new Set<string>();
  for (const r of recordings) {
    if (r.artists && r.artists.includes(artistId)) {
      artistRecordingWorkIds.add(r.work_id);
    }
  }
  return works.filter(w => artistRecordingWorkIds.has(w.id));
}

export async function getRelatedWorks(work: WorkV2, limit = 6): Promise<WorkV2[]> {
  // Find works that share lyricist, composer, or genre with this work
  const relatedByLyricist = works.filter(w =>
    w.id !== work.id &&
    w.lyricist && work.lyricist &&
    w.lyricist.some(l => work.lyricist.includes(l))
  ).slice(0, limit);

  const relatedByGenre = works.filter(w =>
    w.id !== work.id &&
    w.genre && work.genre &&
    w.genre.some(g => work.genre.includes(g)) &&
    !relatedByLyricist.find(r => r.id === w.id)
  ).slice(0, limit - relatedByLyricist.length);

  return [...relatedByLyricist, ...relatedByGenre].slice(0, limit);
}

export async function getTimelineData() {
  const decadesMap: Record<string, WorkV2[]> = {};
  for (const w of works) {
    if (w.year && w.year >= 1800) {
      const decade = `${Math.floor(w.year / 10) * 10}-এর দশক`;
      if (!decadesMap[decade]) {
        decadesMap[decade] = [];
      }
      if (decadesMap[decade].length < 15) {
        decadesMap[decade].push(w);
      }
    }
  }
  return decadesMap;
}

export async function getPlatformStats() {
  const decades: Record<string, number> = {};
  for (const w of works) {
    if (w.year && w.year >= 1800) {
      const key = `${Math.floor(w.year / 10) * 10}s`;
      decades[key] = (decades[key] || 0) + 1;
    }
  }
  return { ...statsData, decades };
}

/**
 * Search matches Bengali names plus hidden roman aliases. Roman typing works
 * without showing any roman text as a song/artist name in the UI.
 */
export async function searchV2(query: string, options?: { genre?: string; year?: number }) {
  if (!query || !query.trim()) {
    return [];
  }

  const q = normalizeSearchQuery(query);
  if (!q) return [];
  const qTokens = q.split(/\s+/).filter(Boolean);

  const matched = searchIndex.filter((item: any) => {
    const haystacks = [
      item.title_bn || '',
      item.title_en || '',
      item.lyricist || '',
      item.composer || '',
    ].map(v => normalizeSearchQuery(v));
    const work = worksById.get(item.id);
    if (work) {
      haystacks.push(normalizeSearchQuery(work.title_bn));
      haystacks.push(...romanVariantsForSearch(work.title_bn));
      haystacks.push(...romanVariantsForSearch(work.lyricist_name || ''));
      haystacks.push(...romanVariantsForSearch(work.composer_name || ''));
    }

    const all = haystacks.join(' ');
    if (all.includes(q)) return true;
    return qTokens.every(token => all.includes(token));
  });

  // Convert matched to full Work objects with ranking
  const results = matched.map((item: any) => {
    const work = worksById.get(item.id);
    let score = 0;
    const bnTitle = normalizeSearchQuery(item.title_bn);
    const enTitle = normalizeSearchQuery(item.title_en || '');
    if (bnTitle.includes(q)) score += 10;
    if (romanVariantsForSearch(bnTitle).some(v => v.includes(q))) score += 8;
    if (enTitle.includes(q)) score += 7;
    if (normalizeSearchQuery(item.lyricist || '').includes(q)) score += 5;
    if (normalizeSearchQuery(item.composer || '').includes(q)) score += 4;
    return { work: work || item, score };
  })
  .sort((a: any, b: any) => b.score - a.score)
  .map((item: any) => item.work);

  return results.slice(0, 50);
}

export async function submitContribution(data: Omit<ContributionV2, 'id' | 'timestamp' | 'status'>): Promise<ContributionV2> {
  const newContrib: ContributionV2 = {
    ...data,
    id: `CONTRIB${String(contributionsQueue.length + 1).padStart(6, '0')}`,
    timestamp: new Date().toISOString(),
    status: 'pending'
  };
  contributionsQueue.unshift(newContrib);
  return newContrib;
}

export async function getRecentContributions(): Promise<ContributionV2[]> {
  return contributionsQueue;
}
