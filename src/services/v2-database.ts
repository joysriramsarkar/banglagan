import worksData from '@/data/v2/works.json';
import artistsData from '@/data/v2/artists.json';
import recordingsData from '@/data/v2/recordings.json';
import lyricsData from '@/data/v2/lyrics.json';
import genresData from '@/data/v2/genres.json';
import sourcesData from '@/data/v2/sources.json';
import statsData from '@/data/v2/stats.json';
import searchIndexData from '@/data/v2/search-index.json';
import type { WorkV2, ArtistV2, RecordingV2, LyricsV2, GenreV2, SourceV2, ContributionV2 } from '@/types/v2';

// Type casts for loaded data
const works: WorkV2[] = worksData as WorkV2[];
const artists: ArtistV2[] = artistsData as ArtistV2[];
const recordings: RecordingV2[] = recordingsData as RecordingV2[];
const lyricsList: LyricsV2[] = lyricsData as LyricsV2[];
const genres: GenreV2[] = genresData as GenreV2[];
const sources: SourceV2[] = sourcesData as SourceV2[];

// In-memory lookup maps for instant O(1) access
const worksById = new Map<string, WorkV2>();
const worksBySlug = new Map<string, WorkV2>();
for (const w of works) {
  worksById.set(w.id, w);
  if (w.slug) {
    worksBySlug.set(w.slug.toLowerCase(), w);
  }
}

const artistsById = new Map<string, ArtistV2>();
for (const a of artists) {
  artistsById.set(a.id, a);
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

export async function getAllWorks(limit?: number): Promise<WorkV2[]> {
  if (limit && limit > 0) {
    return works.slice(0, limit);
  }
  return works;
}

export async function getWorkBySlug(slug: string): Promise<WorkV2 | undefined> {
  if (!slug) return undefined;
  const cleanSlug = slug.trim().toLowerCase();
  
  // Direct lookup
  let found = worksBySlug.get(cleanSlug);
  if (found) return found;

  // Fallback slug matching
  return works.find(w => w.slug === cleanSlug || w.slug.endsWith(`-${cleanSlug}`) || w.id.toLowerCase() === cleanSlug);
}

export async function getWorkById(id: string): Promise<WorkV2 | undefined> {
  if (!id) return undefined;
  return worksById.get(id.toUpperCase()) || works.find(w => w.id === id);
}

export async function getAllArtists(limit?: number): Promise<ArtistV2[]> {
  if (limit && limit > 0) {
    return artists.slice(0, limit);
  }
  return artists;
}

export async function getArtistById(id: string): Promise<ArtistV2 | undefined> {
  if (!id) return undefined;
  return artistsById.get(id.toUpperCase()) || artists.find(a => a.id === id || a.name_bn === id);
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
  return statsData;
}

export async function searchV2(query: string, options?: { genre?: string; year?: number }) {
  if (!query || !query.trim()) {
    return [];
  }

  const q = query.trim().toLowerCase();
  const qClean = q.replace(/[^\w\s\u0980-\u09FF]/g, '').trim();
  const qTokens = qClean.split(/\s+/).filter(Boolean);

  const matched = searchIndexData.filter((item: any) => {
    // 1. Direct title/english title match
    const titleBn = item.title_bn.toLowerCase();
    const titleEn = (item.title_en || '').toLowerCase();
    if (titleBn.includes(q) || titleEn.includes(q)) return true;

    // 2. Lyricist / Composer match
    if (item.lyricist.toLowerCase().includes(q) || item.composer.toLowerCase().includes(q)) return true;

    // 3. Token-based phonetic transliteration matching
    if (item.tokens && qTokens.every((qt: string) => item.tokens.some((tk: string) => tk.toLowerCase().includes(qt)))) {
      return true;
    }

    return false;
  });

  // Convert matched to full Work objects with ranking
  const results = matched.map((item: any) => {
    const work = worksById.get(item.id);
    let score = 0;
    if (item.title_bn.toLowerCase().includes(q)) score += 10;
    if ((item.title_en || '').toLowerCase().includes(q)) score += 8;
    if (item.lyricist.toLowerCase().includes(q)) score += 5;
    if (item.composer.toLowerCase().includes(q)) score += 4;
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
