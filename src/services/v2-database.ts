/**
 * V2 catalogue service — Neon PostgreSQL (via Drizzle) is the primary data
 * source. When the database is not configured, not migrated, or unreachable,
 * functions delegate to the bundled-JSON implementation in
 * `v2-json-data.ts` so the site keeps working offline and during builds.
 *
 * Database rows are mapped to the existing WorkV2/ArtistV2/... DTO shapes
 * (legacy public ids like WORK000001 stay the `id` seen by pages), so no
 * page or API route had to change for the migration.
 */
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { getDb, isDbReady } from '@/db';
import {
  artists as artistsT,
  artistAliases,
  artistRoles,
  citations,
  contributions as contributionsT,
  creditRoles,
  entityMedia,
  externalIdentifiers,
  externalLinks,
  genres as genresT,
  genreAliases,
  languages as languagesT,
  lyrics as lyricsT,
  mediaAssets,
  recordings as recordingsT,
  recordingCredits,
  recordingWorks,
  rights as rightsT,
  searchDocuments,
  slugHistory,
  sources as sourcesT,
  taxonomyTerms,
  taxonomyVocabularies,
  workAliases,
  workCredits,
  workGenres,
  workTerms,
  works as worksT,
} from '@/db/schema';
import type { ArtistV2, ContributionV2, GenreV2, LyricsV2, RecordingV2, SourceV2, WorkV2 } from '@/types/v2';
import { decodeSlugParam, normalizeSearchQuery, romanVariantsForSearch } from '@/lib/utils';
import * as jsonData from './v2-json-data';

const iso = (v: unknown): string => {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'string' && v) return v;
  return new Date(0).toISOString();
};
const publicId = (row: { id: string; legacyId: string | null }) => row.legacyId || row.id;

// ---------------------------------------------------------------------------
// Catalogue bundle (DTOs assembled from normalized tables, cached briefly)
// ---------------------------------------------------------------------------

interface Catalog {
  works: WorkV2[];
  artists: ArtistV2[];
  recordings: RecordingV2[];
  genres: GenreV2[];
  sources: SourceV2[];
  workUuidByLegacy: Map<string, string>;
  artistUuidByLegacy: Map<string, string>;
}

let catalogCache: { at: number; data: Catalog } | null = null;
const CATALOG_TTL_MS = 60_000;

async function loadCatalog(): Promise<Catalog> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) return catalogCache.data;
  const db = getDb();
  if (!db) throw new Error('database not configured');

  const [langRows, workRows, genreRows, artistRows, recRows, sourceRows] = await Promise.all([
    db.select().from(languagesT),
    db.select().from(worksT).where(isNull(worksT.deletedAt)).orderBy(worksT.legacyId),
    db.select().from(genresT).where(isNull(genresT.deletedAt)).orderBy(genresT.legacyId),
    db.select().from(artistsT).where(isNull(artistsT.deletedAt)).orderBy(artistsT.legacyId),
    db.select().from(recordingsT).where(isNull(recordingsT.deletedAt)).orderBy(recordingsT.legacyId),
    db.select().from(sourcesT).where(isNull(sourcesT.deletedAt)).orderBy(sourcesT.legacyId),
  ]);
  const langCodeById = new Map(langRows.map((l) => [l.id, l.code]));
  const workUuids = workRows.map((w) => w.id);
  const artistUuids = artistRows.map((a) => a.id);
  const recUuids = recRows.map((r) => r.id);

  const [creditRows, workGenreRows, recWorkRows, lyricHeadRows, workRightRows, workAliasRows, workTermRows, citationRows, slugRows] =
    await Promise.all([
      workUuids.length
        ? db.select({ workId: workCredits.workId, artistId: workCredits.artistId, role: creditRoles.code, creditedAs: workCredits.creditedAs, creditOrder: workCredits.creditOrder })
            .from(workCredits).innerJoin(creditRoles, eq(workCredits.roleId, creditRoles.id)).where(inArray(workCredits.workId, workUuids))
        : Promise.resolve([] as any[]),
      workUuids.length
        ? db.select({ workId: workGenres.workId, nameBn: genresT.nameBn, isPrimary: workGenres.isPrimary })
            .from(workGenres).innerJoin(genresT, eq(workGenres.genreId, genresT.id)).where(inArray(workGenres.workId, workUuids))
        : Promise.resolve([] as any[]),
      workUuids.length
        ? db.select({ workId: recordingWorks.workId, legacyId: recordingsT.legacyId, recUuid: recordingsT.id })
            .from(recordingWorks).innerJoin(recordingsT, eq(recordingWorks.recordingId, recordingsT.id)).where(inArray(recordingWorks.workId, workUuids))
        : Promise.resolve([] as any[]),
      workUuids.length
        ? db.select({ id: lyricsT.id, legacyId: lyricsT.legacyId, workId: lyricsT.workId, preview: sql<string>`left(${lyricsT.text}, 300)` })
            .from(lyricsT).where(inArray(lyricsT.workId, workUuids)).orderBy(lyricsT.createdAt)
        : Promise.resolve([] as any[]),
      workUuids.length
        ? db.select().from(rightsT).where(and(eq(rightsT.subjectType, 'work'), inArray(rightsT.subjectId, workUuids)))
        : Promise.resolve([] as any[]),
      workUuids.length
        ? db.select().from(workAliases).where(inArray(workAliases.workId, workUuids))
        : Promise.resolve([] as any[]),
      workUuids.length
        ? db.select({ workId: workTerms.workId, vocab: taxonomyVocabularies.code, nameBn: taxonomyTerms.nameBn, parentId: taxonomyTerms.parentId, termId: taxonomyTerms.id })
            .from(workTerms).innerJoin(taxonomyTerms, eq(workTerms.termId, taxonomyTerms.id)).innerJoin(taxonomyVocabularies, eq(taxonomyTerms.vocabularyId, taxonomyVocabularies.id))
            .where(inArray(workTerms.workId, workUuids))
        : Promise.resolve([] as any[]),
      db.select({ targetId: citations.targetId, legacyId: sourcesT.legacyId }).from(citations).innerJoin(sourcesT, eq(citations.sourceId, sourcesT.id)),
      db.select().from(slugHistory),
    ]);

  const artistLegacyByUuid = new Map(artistRows.map((a) => [a.id, publicId(a)]));
  const artistNameByUuid = new Map(artistRows.map((a) => [a.id, a.nameBn]));
  const sourceLegacyByTarget = new Map<string, string[]>();
  for (const c of citationRows as any[]) {
    if (!c.legacyId) continue;
    const list = sourceLegacyByTarget.get(c.targetId) || [];
    if (!list.includes(c.legacyId)) list.push(c.legacyId);
    sourceLegacyByTarget.set(c.targetId, list);
  }
  const aliasSlugsByWork = new Map<string, string[]>();
  for (const s of slugRows as any[]) {
    if (s.entityType !== 'work') continue;
    const list = aliasSlugsByWork.get(s.entityId) || [];
    list.push(s.slug);
    aliasSlugsByWork.set(s.entityId, list);
  }
  const primaryLyricByWork = new Map<string, any>();
  for (const l of lyricHeadRows as any[]) {
    if (l.workId && !primaryLyricByWork.has(l.workId)) primaryLyricByWork.set(l.workId, l);
  }
  const workRightByWork = new Map((workRightRows as any[]).map((r) => [r.subjectId, r]));

  const works: WorkV2[] = workRows.map((w) => {
    const credits = (creditRows as any[]).filter((c) => c.workId === w.id).sort((a, b) => a.creditOrder - b.creditOrder);
    const byRole = (role: string) => credits.filter((c) => c.role === role);
    const names = (list: any[]) => list.map((c) => artistNameByUuid.get(c.artistId) || c.creditedAs || '').filter(Boolean).join(', ');
    const lyric = primaryLyricByWork.get(w.id);
    const terms = (workTermRows as any[]).filter((t) => t.workId === w.id);
    const parjaayCat = terms.find((t) => t.vocab === 'parjaay' && !t.parentId);
    const parjaaySub = terms.find((t) => t.vocab === 'parjaay' && t.parentId && (!parjaayCat || t.parentId === parjaayCat.termId));
    const right = workRightByWork.get(w.id);
    return {
      id: publicId(w), uuid: w.id, title_bn: w.titleBn,
      title_en: (workAliasRows as any[]).find((a) => a.workId === w.id && a.kind === 'roman_search')?.alias,
      slug: w.slug, alias_slugs: aliasSlugsByWork.get(w.id) || [],
      language: (w.languageId && langCodeById.get(w.languageId)) || 'bn',
      type: w.workType, subtype: w.subtype || undefined,
      genre: (workGenreRows as any[]).filter((g) => g.workId === w.id).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map((g) => g.nameBn),
      lyricist: byRole('lyricist').map((c) => artistLegacyByUuid.get(c.artistId)).filter(Boolean),
      lyricist_name: names(byRole('lyricist')) || undefined,
      composer: byRole('composer').map((c) => artistLegacyByUuid.get(c.artistId)).filter(Boolean),
      composer_name: names(byRole('composer')) || undefined,
      year: w.composedYear, year_accuracy: w.yearAccuracy,
      lyrics_id: lyric ? publicId(lyric) : null,
      lyrics_preview: lyric ? String(lyric.preview || '').split('\n').slice(0, 3).join('\n') : null,
      copyright_status: right?.status,
      subjects: terms.filter((t) => t.vocab === 'subject').map((t) => t.nameBn),
      parjaay: parjaayCat ? { category: parjaayCat.nameBn, sub_category: parjaaySub?.nameBn ?? null } : null,
      tags: terms.filter((t) => t.vocab === 'tag').map((t) => t.nameBn),
      recording_ids: (recWorkRows as any[]).filter((r) => r.workId === w.id).map((r) => r.legacyId).filter(Boolean),
      source_ids: sourceLegacyByTarget.get(w.id) || [],
      verification_status: w.verificationStatus, data_origin: w.dataOrigin,
      created_at: iso(w.createdAt), updated_at: iso(w.updatedAt), revision_history: [],
    } as WorkV2;
  });

  const [roleRows, aliasRows, extIdRows, mediaJoinRows, genreAliasRows, recCreditRows, recLinkRows] = await Promise.all([
    artistUuids.length
      ? db.select({ artistId: artistRoles.artistId, code: creditRoles.code }).from(artistRoles).innerJoin(creditRoles, eq(artistRoles.roleId, creditRoles.id)).where(inArray(artistRoles.artistId, artistUuids))
      : Promise.resolve([] as any[]),
    artistUuids.length ? db.select().from(artistAliases).where(inArray(artistAliases.artistId, artistUuids)) : Promise.resolve([] as any[]),
    artistUuids.length ? db.select().from(externalIdentifiers).where(and(eq(externalIdentifiers.entityType, 'artist'), inArray(externalIdentifiers.entityId, artistUuids))) : Promise.resolve([] as any[]),
    artistUuids.length
      ? db.select({ entityId: entityMedia.entityId, url: mediaAssets.externalUrl }).from(entityMedia).innerJoin(mediaAssets, eq(entityMedia.mediaAssetId, mediaAssets.id))
          .where(and(eq(entityMedia.entityType, 'artist'), inArray(entityMedia.entityId, artistUuids)))
      : Promise.resolve([] as any[]),
    db.select().from(genreAliases),
    recUuids.length
      ? db.select({ recordingId: recordingCredits.recordingId, artistId: recordingCredits.artistId, role: creditRoles.code, creditOrder: recordingCredits.creditOrder })
          .from(recordingCredits).innerJoin(creditRoles, eq(recordingCredits.roleId, creditRoles.id)).where(inArray(recordingCredits.recordingId, recUuids))
      : Promise.resolve([] as any[]),
    recUuids.length
      ? db.select().from(externalLinks).where(and(eq(externalLinks.entityType, 'recording'), inArray(externalLinks.entityId, recUuids)))
      : Promise.resolve([] as any[]),
  ]);

  const artists: ArtistV2[] = artistRows.map((a) => {
    const ext: Record<string, string | null> = {};
    for (const e of extIdRows as any[]) if (e.entityId === a.id) ext[e.system] = e.value;
    const aliases = (aliasRows as any[]).filter((x) => x.artistId === a.id);
    return {
      id: publicId(a), uuid: a.id, name_bn: a.nameBn,
      name_en: aliases.find((x) => x.kind === 'roman_search')?.alias,
      slug: a.slug,
      aliases: aliases.filter((x) => x.isDisplay).map((x) => x.alias),
      type: (a.type || 'person') as ArtistV2['type'], gender: a.gender,
      birth_date: a.birthDate || (a.birthYear ? String(a.birthYear) : null),
      death_date: a.deathDate || (a.deathYear ? String(a.deathYear) : null),
      roles: (roleRows as any[]).filter((r) => r.artistId === a.id).map((r) => r.code),
      bio: a.bio, image_url: (mediaJoinRows as any[]).find((m) => m.entityId === a.id)?.url ?? null,
      external_ids: ext, source_ids: sourceLegacyByTarget.get(a.id) || [],
      verification_status: a.verificationStatus, data_origin: a.dataOrigin,
      created_at: iso(a.createdAt), updated_at: iso(a.updatedAt),
    } as ArtistV2;
  });

  const workLegacyByUuid = new Map(workRows.map((w) => [w.id, publicId(w)]));
  const recWorkByRec = new Map((recWorkRows as any[]).map((r) => [r.recUuid, r.workId]));
  const recordings: RecordingV2[] = recRows.map((r) => {
    const singers = (recCreditRows as any[]).filter((c) => c.recordingId === r.id && c.role === 'singer').sort((a, b) => a.creditOrder - b.creditOrder);
    return {
      id: publicId(r), uuid: r.id,
      work_id: (recWorkByRec.get(r.id) && workLegacyByUuid.get(recWorkByRec.get(r.id)!)) || '',
      title: r.title,
      title_en: undefined,
      artists: singers.map((c) => artistLegacyByUuid.get(c.artistId)).filter(Boolean),
      artist_names: singers.map((c) => artistNameByUuid.get(c.artistId)).filter(Boolean),
      duration_ms: r.durationMs, recording_date: r.recordedDate || null, release_date: r.releaseDate || null,
      genre: [], official_links: (recLinkRows as any[]).filter((l) => l.entityId === r.id).map((l) => ({ platform: l.platform, url: l.url, version: l.version || undefined, is_official: l.isOfficial })),
      source_ids: sourceLegacyByTarget.get(r.id) || [],
    } as unknown as RecordingV2;
  });

  const genres: GenreV2[] = genreRows.filter((g) => !g.mergedIntoId).map((g) => ({
    id: publicId(g), name_bn: g.nameBn,
    name_en: (genreAliasRows as any[]).find((a) => a.genreId === g.id && a.kind === 'roman_search')?.alias,
    slug: g.slug, category: g.category || undefined, description: g.description || undefined,
    verification_status: g.verificationStatus,
  } as GenreV2));

  const sources: SourceV2[] = sourceRows.map((s) => ({
    id: publicId(s), type: s.type, title: s.title, author: s.author, publisher: s.publisher,
    year: s.year, url: s.url, reliability: (s.reliability || 'medium') as SourceV2['reliability'],
  }));

  const data: Catalog = {
    works, artists, recordings, genres, sources,
    workUuidByLegacy: new Map(workRows.map((w) => [publicId(w), w.id])),
    artistUuidByLegacy: new Map(artistRows.map((a) => [publicId(a), a.id])),
  };
  catalogCache = { at: Date.now(), data };
  return data;
}

// ---------------------------------------------------------------------------
// Fallback plumbing
// ---------------------------------------------------------------------------

let warnedOnce = false;
async function withDb<T>(dbFn: () => Promise<T>, jsonFn: () => Promise<T>): Promise<T> {
  if (await isDbReady()) {
    try {
      return await dbFn();
    } catch (err) {
      if (!warnedOnce) {
        warnedOnce = true;
        console.warn('[db] Neon query failed, using JSON fallback:', (err as Error)?.message || err);
      }
    }
  }
  return jsonFn();
}

const normalizeLookupKey = (value: string): string => decodeSlugParam(value);

async function findWork(cat: Catalog, keyRaw: string): Promise<WorkV2 | undefined> {
  const key = normalizeLookupKey(keyRaw);
  if (!key) return undefined;
  return cat.works.find(
    (w) => w.slug.toLowerCase() === key || (w.alias_slugs || []).some((a) => a.toLowerCase() === key) || w.id.toLowerCase() === key,
  );
}

async function findArtist(cat: Catalog, keyRaw: string): Promise<ArtistV2 | undefined> {
  const key = normalizeLookupKey(keyRaw);
  if (!key) return undefined;
  return cat.artists.find(
    (a) => (a.slug || '').toLowerCase() === key || a.id.toLowerCase() === key || a.name_bn.toLowerCase() === key,
  );
}

// ---------------------------------------------------------------------------
// Exported service API (same signatures as the JSON implementation)
// ---------------------------------------------------------------------------

export async function getAllWorks(limit?: number): Promise<WorkV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    return limit && limit > 0 ? cat.works.slice(0, limit) : cat.works;
  }, () => jsonData.getAllWorks(limit));
}

export async function getWorkBySlug(slug: string): Promise<WorkV2 | undefined> {
  return withDb(async () => findWork(await loadCatalog(), slug), () => jsonData.getWorkBySlug(slug));
}

export async function getWorkById(id: string): Promise<WorkV2 | undefined> {
  return withDb(async () => {
    const cat = await loadCatalog();
    return cat.works.find((w) => w.id.toUpperCase() === String(id).toUpperCase()) || findWork(cat, id);
  }, () => jsonData.getWorkById(id));
}

export async function getAllArtists(limit?: number): Promise<ArtistV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    return limit && limit > 0 ? cat.artists.slice(0, limit) : cat.artists;
  }, () => jsonData.getAllArtists(limit));
}

export async function getArtistById(id: string): Promise<ArtistV2 | undefined> {
  return withDb(async () => findArtist(await loadCatalog(), id), () => jsonData.getArtistById(id));
}

export async function getGenreById(id: string): Promise<GenreV2 | undefined> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const key = normalizeLookupKey(id);
    return cat.genres.find((g) => (g.slug || '').toLowerCase() === key || g.id.toLowerCase() === key || g.name_bn.toLowerCase() === key);
  }, () => jsonData.getGenreById(id));
}

export async function getRecordingsForWork(workId: string): Promise<RecordingV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const work = cat.works.find((w) => w.id === workId || w.id.toUpperCase() === String(workId).toUpperCase());
    const ids = new Set(work?.recording_ids || []);
    return cat.recordings.filter((r) => ids.has(r.id));
  }, () => jsonData.getRecordingsForWork(workId));
}

export async function getLyricsForWork(lyricsId: string): Promise<LyricsV2 | undefined> {
  return withDb(async () => {
    const db = getDb();
    if (!db) return undefined;
    const rows = await db.select().from(lyricsT).where(isNull(lyricsT.deletedAt));
    const row = rows.find((l) => publicId(l) === lyricsId || l.id === lyricsId);
    if (!row) return undefined;
    const [right] = await db.select().from(rightsT).where(and(eq(rightsT.subjectType, 'lyrics'), eq(rightsT.subjectId, row.id))).limit(1);
    const cat = await loadCatalog();
    const workLegacy = row.workId ? cat.works.find((w) => w.uuid === row.workId)?.id : null;
    const recLegacy = row.recordingId ? cat.recordings.find((r) => r.uuid === row.recordingId)?.id : null;
    return {
      id: publicId(row), uuid: row.id, work_id: workLegacy ?? null, recording_id: recLegacy ?? null,
      language: 'bn', text: row.text, text_preview: row.text.split('\n').slice(0, 3).join('\n'),
      copyright_status: (right?.status || 'pending_review') as LyricsV2['copyright_status'],
      copyright_holder: right?.holderName ?? null, transcription_status: row.transcriptionStatus,
      source: null, source_ids: [],
    } as LyricsV2;
  }, () => jsonData.getLyricsForWork(lyricsId));
}

export async function getAllGenres(): Promise<GenreV2[]> {
  return withDb(async () => (await loadCatalog()).genres, () => jsonData.getAllGenres());
}

export async function getSourcesForEntity(sourceIds: string[]): Promise<SourceV2[]> {
  return withDb(async () => {
    if (!sourceIds?.length) return [];
    const cat = await loadCatalog();
    const wanted = new Set(sourceIds);
    return cat.sources.filter((s) => wanted.has(s.id));
  }, () => jsonData.getSourcesForEntity(sourceIds));
}

export async function getWorksByArtist(artistId: string): Promise<WorkV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const artist = await findArtist(cat, artistId);
    const aid = artist?.id || artistId;
    const sungWorkIds = new Set(cat.recordings.filter((r) => r.artists.includes(aid)).map((r) => r.work_id));
    return cat.works.filter((w) => w.lyricist.includes(aid) || w.composer.includes(aid) || sungWorkIds.has(w.id));
  }, () => jsonData.getWorksByArtist(artistId));
}

export async function getWorksByGenre(genreName: string): Promise<WorkV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const clean = genreName.trim();
    const names = new Set<string>([clean]);
    const genre = cat.genres.find((g) => g.name_bn === clean);
    if (genre) names.add(genre.name_bn);
    // Resolve merged/alias genre names (e.g. "নজরুল গীতি" -> canonical "নজরুলগীতি").
    const db = getDb();
    if (db) {
      const aliasRows = await db
        .select({ genreId: genreAliases.genreId, nameBn: genresT.nameBn })
        .from(genreAliases)
        .innerJoin(genresT, eq(genreAliases.genreId, genresT.id))
        .where(eq(genreAliases.normalized, normalizeSearchQuery(clean)));
      for (const r of aliasRows) names.add(r.nameBn);
    }
    const strip = (s: string) => s.replace(/[\s_]+/g, '');
    const stripped = new Set([...names].map(strip));
    return cat.works.filter((w) =>
      w.genre.some((g) => names.has(g) || stripped.has(strip(g)) || g.includes(clean) || clean.includes(g)),
    );
  }, () => jsonData.getWorksByGenre(genreName));
}

export async function getRecordingsByArtist(artistId: string): Promise<RecordingV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const artist = await findArtist(cat, artistId);
    const aid = artist?.id || artistId;
    return cat.recordings.filter((r) => r.artists.includes(aid));
  }, () => jsonData.getRecordingsByArtist(artistId));
}

export async function getArtistsByRole(role: string): Promise<ArtistV2[]> {
  return withDb(async () => (await loadCatalog()).artists.filter((a) => a.roles?.includes(role)), () => jsonData.getArtistsByRole(role));
}

export async function getSingerWorks(artistId: string): Promise<WorkV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const artist = await findArtist(cat, artistId);
    const aid = artist?.id || artistId;
    const ids = new Set(cat.recordings.filter((r) => r.artists.includes(aid)).map((r) => r.work_id));
    return cat.works.filter((w) => ids.has(w.id));
  }, () => jsonData.getSingerWorks(artistId));
}

export async function getRelatedWorks(work: WorkV2, limit = 6): Promise<WorkV2[]> {
  return withDb(async () => {
    const cat = await loadCatalog();
    const byLyricist = cat.works.filter((w) => w.id !== work.id && w.lyricist.some((l) => work.lyricist.includes(l))).slice(0, limit);
    const byGenre = cat.works.filter(
      (w) => w.id !== work.id && w.genre.some((g) => work.genre.includes(g)) && !byLyricist.find((r) => r.id === w.id),
    ).slice(0, Math.max(0, limit - byLyricist.length));
    return [...byLyricist, ...byGenre].slice(0, limit);
  }, () => jsonData.getRelatedWorks(work, limit));
}

export async function getTimelineData() {
  return withDb(async () => {
    const cat = await loadCatalog();
    const decadesMap: Record<string, WorkV2[]> = {};
    for (const w of cat.works) {
      if (w.year && w.year >= 1800) {
        const decade = `${Math.floor(w.year / 10) * 10}-এর দশক`;
        if (!decadesMap[decade]) decadesMap[decade] = [];
        if (decadesMap[decade].length < 15) decadesMap[decade].push(w);
      }
    }
    return decadesMap;
  }, () => jsonData.getTimelineData());
}

export async function getPlatformStats() {
  return withDb(async () => {
    const cat = await loadCatalog();
    const decades: Record<string, number> = {};
    for (const w of cat.works) {
      if (w.year && w.year >= 1800) {
        const key = `${Math.floor(w.year / 10) * 10}s`;
        decades[key] = (decades[key] || 0) + 1;
      }
    }
    const db = getDb();
    const lyricRows = db ? await db.select({ id: lyricsT.id }).from(lyricsT) : [];
    return {
      total_works: cat.works.length, total_artists: cat.artists.length,
      total_recordings: cat.recordings.length, total_lyrics: lyricRows.length,
      total_genres: cat.genres.length, decades,
    } as any;
  }, () => jsonData.getPlatformStats());
}

/**
 * Search over the derived `search_documents` table (Bengali + hidden roman
 * aliases + credits + first line). Roman text only ever matches; it is never
 * displayed as a name.
 */
export async function searchV2(query: string, options?: { genre?: string; year?: number }) {
  return withDb(async () => {
    const db = getDb();
    if (!db || !query?.trim()) return [];
    const q = normalizeSearchQuery(query);
    if (!q) return [];
    const qTokens = q.split(/\s+/).filter(Boolean);
    const first = `%${qTokens[0]}%`;
    const result: any = await db.execute(sql`
      SELECT entity_id, legacy_id, title, normalized_text,
             similarity(normalized_text, ${q}) AS sim
      FROM ${searchDocuments}
      WHERE entity_type = 'work'
        AND (normalized_text ILIKE ${first} OR similarity(normalized_text, ${q}) > 0.08)
      ORDER BY sim DESC
      LIMIT 300`);
    const rows: any[] = Array.isArray(result) ? result : (result.rows ?? []);
    const cat = await loadCatalog();
    const byLegacy = new Map(cat.works.map((w) => [w.id, w]));
    const matched = rows
      .filter((r) => qTokens.every((t) => String(r.normalized_text).includes(t) || String(r.normalized_text).includes(q)))
      .map((r) => byLegacy.get(r.legacy_id))
      .filter((w): w is WorkV2 => !!w);
    const scored = matched.map((work) => {
      let score = 0;
      const bnTitle = normalizeSearchQuery(work.title_bn);
      if (bnTitle.includes(q)) score += 10;
      if (romanVariantsForSearch(bnTitle).some((v) => v.includes(q))) score += 8;
      if (normalizeSearchQuery(work.lyricist_name || '').includes(q)) score += 5;
      if (normalizeSearchQuery(work.composer_name || '').includes(q)) score += 4;
      return { work, score };
    });
    return scored.sort((a, b) => b.score - a.score).map((s) => s.work).slice(0, 50);
  }, () => jsonData.searchV2(query, options));
}

export async function submitContribution(
  data: Omit<ContributionV2, 'id' | 'timestamp' | 'status'>,
): Promise<ContributionV2> {
  return withDb(async () => {
    const db = getDb();
    if (!db) throw new Error('database not configured');
    const legacyId = `CONTRIB-${Date.now().toString(36).toUpperCase()}`;
    const [row] = await db.insert(contributionsT).values({
      legacyId, type: data.type, targetLegacyId: data.target_id ?? null,
      proposedData: (data.data || {}) as Record<string, unknown>,
      contributorName: data.contributor_name, contributorEmail: data.contributor_email ?? null,
      notes: data.notes ?? null, status: 'pending',
    }).returning();
    return {
      id: row.legacyId || row.id, timestamp: iso(row.submittedAt), type: row.type as ContributionV2['type'],
      target_id: row.targetLegacyId || undefined, data: (row.proposedData || {}) as Record<string, any>,
      contributor_name: row.contributorName, contributor_email: row.contributorEmail || undefined,
      status: row.status as ContributionV2['status'], notes: row.notes || undefined,
    };
  }, () => jsonData.submitContribution(data));
}

export async function getRecentContributions(): Promise<ContributionV2[]> {
  return withDb(async () => {
    const db = getDb();
    if (!db) return [];
    const rows = await db.select().from(contributionsT).orderBy(desc(contributionsT.submittedAt)).limit(50);
    return rows.map((row) => ({
      id: row.legacyId || row.id, timestamp: iso(row.submittedAt), type: row.type as ContributionV2['type'],
      target_id: row.targetLegacyId || undefined, data: (row.proposedData || {}) as Record<string, any>,
      contributor_name: row.contributorName, contributor_email: row.contributorEmail || undefined,
      status: row.status as ContributionV2['status'], notes: row.notes || undefined,
    }));
  }, () => jsonData.getRecentContributions());
}



