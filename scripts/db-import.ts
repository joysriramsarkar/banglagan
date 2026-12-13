/**
 * Imports the bundled JSON catalogue (src/data/v2/*.json) into Neon Postgres.
 *
 * Fixes applied during import (the "database problems" cleanup):
 * - Array relationships (genre[], lyricist[], artists[], source_ids[]) become
 *   proper join tables (work_genres, work_credits, recording_credits, citations).
 * - Duplicate genres (নজরুলগীতি/নজরুল গীতি, আধুনিক/আধুনিক বাংলা গান) are merged
 *   into one canonical genre; the other name becomes a genre_alias.
 * - Fake placeholder dates (year 2000 / 2000-01-01) are stored as unknown,
 *   never as facts. Documented years/dates that used to be hard-coded in
 *   src/services/v2-database.ts are applied here as data.
 * - Roman transliterations are stored as search-only aliases, never as
 *   display names.
 * - Embedded revision_history arrays become rows in `revisions`.
 * - Legacy ids (WORK000001...) and UUIDs are preserved.
 *
 * Usage: npm run db:import           (refuses to run if works already exist)
 *        npm run db:import -- --force (truncate + re-import)
 */
import { config as loadEnv } from 'dotenv';
import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { sql } from 'drizzle-orm';
import * as schema from '../src/db/schema';
import { bengaliUrlSlug, normalizeSearchQuery, romanVariantsForSearch, toBengaliNumerals } from '../src/lib/utils';
import { ARTIST_ROLE_LABELS, ARTIST_ROLE_ORDER } from '../src/lib/artist-roles';

loadEnv({ path: '.env.local' });
loadEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (.env.local)');
  process.exit(1);
}
const db = drizzle(neon(url), { schema });
const force = process.argv.includes('--force');

const readJson = <T,>(name: string): T => JSON.parse(readFileSync(`src/data/v2/${name}`, 'utf8')) as T;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuid = (v: unknown): string => (typeof v === 'string' && UUID_RE.test(v) ? v : randomUUID());
const asDate = (v: unknown): Date | undefined => {
  if (typeof v !== 'string' || !v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

interface FlexibleDate { date: string | null; precision: string; year: number | null; min: number | null; max: number | null }
const unknownDate: FlexibleDate = { date: null, precision: 'unknown', year: null, min: null, max: null };
function parseFlexible(value: unknown): FlexibleDate {
  if (typeof value !== 'string' || !value.trim()) return unknownDate;
  const v = value.trim();
  const full = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (full) {
    const y = Number(full[1]);
    return { date: v, precision: 'day', year: y, min: y, max: y };
  }
  const yearOnly = v.match(/^(\d{4})$/);
  if (yearOnly) {
    const y = Number(yearOnly[1]);
    return { date: null, precision: 'year', year: y, min: y, max: y };
  }
  return unknownDate;
}

function buildSlugMap<T extends { id: string }>(items: T[], nameOf: (item: T) => string): Map<string, string> {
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

async function insertMany(table: any, rows: any[], chunkSize = 250) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    if (chunk.length) await db.insert(table).values(chunk);
  }
}

// Documented facts that used to be hard-coded overrides in the service layer.
const VERIFIED_WORK_YEARS: Record<string, { year: number; accuracy: string }> = {
  WORK000001: { year: 1905, accuracy: 'documented' },
  WORK000003: { year: 1905, accuracy: 'documented' },
};
const VERIFIED_ARTIST_DATES: Record<string, { birth_date?: string; death_date?: string }> = {
  ART000001: { birth_date: '1861-05-07', death_date: '1941-08-07' },
  ART000002: { birth_date: '1899-05-11', death_date: '1976-08-29' },
  ART000003: { birth_date: '1863-07-17', death_date: '1913-12-10' },
  ART000005: { birth_date: '1871-08-13', death_date: '1934-01-26' },
  ART000026: { birth_date: '1925-11-19', death_date: '1995-09-11' },
  ART000036: { birth_date: '1926-09-08', death_date: '2011-11-09' },
  ART000227: { birth_date: '1920-06-16', death_date: '1989-08-26' },
  ART000720: { birth_date: '1919-05-03', death_date: '2013-10-24' },
};
const PLACEHOLDER_YEAR = 2000;

async function main() {
  const existing = await db.select({ id: schema.works.id }).from(schema.works).limit(1);
  if (existing.length && !force) {
    console.log('Works already imported. Re-run with --force to truncate and re-import.');
    return;
  }

  const languagesJson = readJson<any[]>('languages.json');
  const genresJson = readJson<any[]>('genres.json');
  const artistsJson = readJson<any[]>('artists.json');
  const worksJson = readJson<any[]>('works.json');
  const recordingsJson = readJson<any[]>('recordings.json');
  const lyricsJson = readJson<any[]>('lyrics.json');
  const sourcesJson = readJson<any[]>('sources.json');

  if (force) {
    await db.execute(sql.raw(`TRUNCATE TABLE
      search_documents, revisions, contributions, notifications, timeline_event_links, timeline_events,
      collection_items, collections, reviews, playlist_items, playlists, follows, favorites,
      reports, takedown_requests, user_roles, users, roles, citations, sources, rights,
      external_identifiers, external_links, entity_media, media_assets,
      slug_history, lyrics_credits, lyrics, film_recordings, film_credits, films,
      release_credits, release_recordings, releases, release_groups, labels,
      recording_credits, recording_works, recording_aliases, recordings,
      work_relationships, work_terms, work_genres, work_credits, work_aliases, works,
      taxonomy_terms, taxonomy_vocabularies, genre_aliases, genres,
      artist_relationships, artist_roles, artist_aliases, artists,
      credit_roles, instruments, languages, places, import_batches
      RESTART IDENTITY CASCADE`));
    console.log('Truncated existing catalogue tables.');
  }

  // --- languages -----------------------------------------------------------
  const langByCode = new Map<string, string>();
  const langByLegacy = new Map<string, string>();
  const langRows = languagesJson.map((l) => {
    const uuid = asUuid(l.uuid);
    langByCode.set(l.code, uuid);
    langByLegacy.set(l.id, uuid);
    return { id: uuid, legacyId: l.id, code: l.code, nameBn: l.name_bn, nameEn: l.name_en ?? null, culturalRegion: l.cultural_region ?? null };
  });
  await insertMany(schema.languages, langRows);
  const defaultLang = langByCode.get('bn') ?? langRows[0]?.id;

  // --- credit roles (controlled vocabulary from src/lib/artist-roles.ts) ---
  const extraRoles: Record<string, string> = {
    arranger: 'সংগীত আয়োজক', conductor: 'পরিচালক (অর্কেস্ট্রা)', translator: 'অনুবাদক',
    collector: 'সংগ্রাহক', engineer: 'শব্দ প্রকৌশলী', instrumentalist: 'যন্ত্রশিল্পী',
  };
  const roleCodes = [...new Set([...Object.keys(ARTIST_ROLE_LABELS), ...Object.keys(extraRoles), 'singer', 'lyricist', 'composer'])];
  const roleByCode = new Map<string, string>();
  await insertMany(schema.creditRoles, roleCodes.map((code) => {
    const uuid = randomUUID();
    roleByCode.set(code, uuid);
    const order = ARTIST_ROLE_ORDER.indexOf(code);
    return { id: uuid, code, labelBn: ARTIST_ROLE_LABELS[code] ?? extraRoles[code] ?? null, labelEn: code, appliesTo: 'all', sortOrder: order >= 0 ? order : 999 };
  }));
  await insertMany(schema.roles, [
    { code: 'user', nameEn: 'User' }, { code: 'contributor', nameEn: 'Contributor' },
    { code: 'editor', nameEn: 'Editor' }, { code: 'reviewer', nameEn: 'Reviewer' }, { code: 'admin', nameEn: 'Admin' },
  ]);

  // --- genres: merge duplicates into canonical rows ------------------------
  const normGenre = (name: string) => normalizeSearchQuery(String(name || '').normalize('NFC').replace(/[\s_]+/g, ''));
  const genreGroups = new Map<string, any[]>();
  for (const g of genresJson) {
    const key = normGenre(g.name_bn);
    genreGroups.set(key, [...(genreGroups.get(key) || []), g]);
  }
  const genreSlugMap = buildSlugMap(genresJson, (g) => g.name_bn);
  const genreUuidByLegacy = new Map<string, string>();
  const canonicalByNorm = new Map<string, string>(); // normalized name/alias -> canonical uuid
  const genreRows: any[] = [];
  const genreAliasRows: any[] = [];
  for (const [, group] of genreGroups) {
    const canonical = group.find((g) => g.description) || group[0];
    const cUuid = asUuid(canonical.uuid);
    genreUuidByLegacy.set(canonical.id, cUuid);
    canonicalByNorm.set(normGenre(canonical.name_bn), cUuid);
    genreRows.push({
      id: cUuid, legacyId: canonical.id, slug: genreSlugMap.get(canonical.id), nameBn: canonical.name_bn,
      category: canonical.category ?? null, description: canonical.description ?? null,
      verificationStatus: canonical.verification_status || 'unverified',
      createdAt: asDate(canonical.created_at), updatedAt: asDate(canonical.updated_at),
    });
    if (canonical.name_en) {
      genreAliasRows.push({ genreId: cUuid, alias: canonical.name_en, normalized: normalizeSearchQuery(canonical.name_en), kind: 'roman_search' });
    }
    for (const dup of group) {
      if (dup.id === canonical.id) continue;
      genreUuidByLegacy.set(dup.id, cUuid);
      canonicalByNorm.set(normGenre(dup.name_bn), cUuid);
      genreAliasRows.push({ genreId: cUuid, alias: dup.name_bn, normalized: normalizeSearchQuery(dup.name_bn), kind: 'alternate' });
    }
  }
  await insertMany(schema.genres, genreRows);
  // merged_into pointers for duplicate legacy rows are represented by aliases;
  // canonicalByNorm resolves every old genre name to the canonical genre.
  const genreUuidForName = (name: string): string | undefined => {
    const direct = canonicalByNorm.get(normGenre(name));
    if (direct) return direct;
    for (const g of genresJson) if (g.name_bn === name) return genreUuidByLegacy.get(g.id);
    return undefined;
  };
  await insertMany(schema.genreAliases, genreAliasRows);

  // --- taxonomy vocabularies (parjaay etc.) --------------------------------
  const vocabByCode = new Map<string, string>();
  for (const code of ['parjaay', 'subject', 'tag', 'mood', 'occasion', 'raga', 'tala', 'form']) {
    const uuid = randomUUID();
    vocabByCode.set(code, uuid);
    await db.insert(schema.taxonomyVocabularies).values({ id: uuid, code });
  }

  // --- artists ---------------------------------------------------------------
  const artistSlugMap = buildSlugMap(artistsJson, (a) => a.name_bn);
  const artistUuidByLegacy = new Map<string, string>();
  const artistRows = artistsJson.map((a) => {
    const uuid = asUuid(a.uuid);
    artistUuidByLegacy.set(a.id, uuid);
    const verified = VERIFIED_ARTIST_DATES[a.id];
    const birth = parseFlexible(verified?.birth_date ?? a.birth_date);
    const death = parseFlexible(verified?.death_date ?? a.death_date);
    return {
      id: uuid, legacyId: a.id, slug: artistSlugMap.get(a.id), type: a.type || 'person', nameBn: a.name_bn,
      gender: a.gender ?? null,
      birthDate: birth.date, birthDatePrecision: birth.precision, birthYear: birth.year, birthYearMin: birth.min, birthYearMax: birth.max,
      deathDate: death.date, deathDatePrecision: death.precision, deathYear: death.year, deathYearMin: death.min, deathYearMax: death.max,
      bio: a.bio ?? null, verificationStatus: a.verification_status || 'unverified', dataOrigin: a.data_origin || 'manual',
      createdAt: asDate(a.created_at), updatedAt: asDate(a.updated_at),
    };
  });
  await insertMany(schema.artists, artistRows);

  const artistAliasRows: any[] = [];
  const artistRoleRows: any[] = [];
  const externalIdRows: any[] = [];
  const mediaRows: any[] = [];
  const entityMediaRows: any[] = [];
  for (const a of artistsJson) {
    const uuid = artistUuidByLegacy.get(a.id)!;
    const seen = new Set<string>();
    for (const alias of a.aliases || []) {
      const norm = normalizeSearchQuery(alias);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      const isLatin = !/[\u0980-\u09FF]/.test(alias);
      artistAliasRows.push({ artistId: uuid, alias, normalized: norm, script: isLatin ? 'Latin' : 'Bengali', kind: isLatin ? 'roman_search' : 'alternate', isDisplay: !isLatin });
    }
    if (a.name_en && !seen.has(normalizeSearchQuery(a.name_en))) {
      artistAliasRows.push({ artistId: uuid, alias: a.name_en, normalized: normalizeSearchQuery(a.name_en), script: 'Latin', kind: 'roman_search', isDisplay: false });
    }
    for (const role of a.roles || []) {
      const roleId = roleByCode.get(role);
      if (roleId) artistRoleRows.push({ artistId: uuid, roleId });
    }
    for (const [system, value] of Object.entries(a.external_ids || {})) {
      if (!value) continue;
      const v = String(value);
      const isUrl = v.startsWith('http');
      externalIdRows.push({ entityType: 'artist', entityId: uuid, system, value: v, url: isUrl ? v : null });
    }
    if (a.image_url) {
      const mediaId = randomUUID();
      mediaRows.push({ id: mediaId, kind: 'image', storageProvider: 'external', externalUrl: a.image_url });
      entityMediaRows.push({ entityType: 'artist', entityId: uuid, mediaAssetId: mediaId, role: 'primary_image' });
    }
  }
  await insertMany(schema.artistAliases, artistAliasRows);
  await insertMany(schema.artistRoles, artistRoleRows);

  // --- works -------------------------------------------------------------------
  const workSlugMap = buildSlugMap(worksJson, (w) => w.title_bn);
  const workUuidByLegacy = new Map<string, string>();
  const parjaayTermBySlug = new Map<string, string>();
  const workRows: any[] = [];
  const workAliasRows: any[] = [];
  const workCreditRows: any[] = [];
  const workGenreRows: any[] = [];
  const workTermRows: any[] = [];
  const termRows: any[] = [];

  for (const w of worksJson) {
    const uuid = asUuid(w.uuid);
    workUuidByLegacy.set(w.id, uuid);
    const verified = VERIFIED_WORK_YEARS[w.id];
    const plausible = w.year && w.year !== PLACEHOLDER_YEAR && w.year >= 1800 && w.year <= 2100 ? w.year : null;
    const year = verified ? verified.year : plausible;
    workRows.push({
      id: uuid, legacyId: w.id, slug: workSlugMap.get(w.id), titleBn: w.title_bn,
      languageId: langByCode.get(w.language) ?? defaultLang, workType: w.type || 'song', subtype: w.subtype ?? null,
      composedYear: year, composedYearMin: year, composedYearMax: year,
      composedDatePrecision: year ? 'year' : 'unknown', yearAccuracy: year ? (verified ? verified.accuracy : (w.year_accuracy ?? null)) : null,
      verificationStatus: w.verification_status || 'unverified', dataOrigin: w.data_origin || 'manual',
      createdAt: asDate(w.created_at), updatedAt: asDate(w.updated_at),
    });
    if (w.title_en) {
      workAliasRows.push({ workId: uuid, alias: w.title_en, normalized: normalizeSearchQuery(w.title_en), script: 'Latin', kind: 'roman_search', isDisplay: false });
    }
    const addCredits = (ids: string[], role: string, creditedAs?: string) => {
      (ids || []).forEach((legacy, i) => {
        const artistUuid = artistUuidByLegacy.get(legacy);
        const roleId = roleByCode.get(role);
        if (artistUuid && roleId) workCreditRows.push({ workId: uuid, artistId: artistUuid, roleId, creditOrder: i, creditedAs: (ids.length === 1 ? creditedAs : undefined) ?? null });
      });
    };
    addCredits(w.lyricist || [], 'lyricist', w.lyricist_name);
    addCredits(w.composer || [], 'composer', w.composer_name);
    for (const gName of w.genre || []) {
      const gUuid = genreUuidForName(gName);
      if (gUuid) workGenreRows.push({ workId: uuid, genreId: gUuid, isPrimary: (w.genre || [])[0] === gName });
    }
    if (w.parjaay?.category) {
      const vocabId = vocabByCode.get('parjaay')!;
      const catSlug = bengaliUrlSlug(w.parjaay.category) || normalizeSearchQuery(w.parjaay.category);
      if (!parjaayTermBySlug.has(catSlug)) {
        const termId = randomUUID();
        parjaayTermBySlug.set(catSlug, termId);
        termRows.push({ id: termId, vocabularyId: vocabId, slug: catSlug, nameBn: w.parjaay.category });
      }
      workTermRows.push({ workId: uuid, termId: parjaayTermBySlug.get(catSlug)! });
      if (w.parjaay.sub_category) {
        const subSlug = `${catSlug}--${bengaliUrlSlug(w.parjaay.sub_category) || normalizeSearchQuery(w.parjaay.sub_category)}`;
        if (!parjaayTermBySlug.has(subSlug)) {
          const termId = randomUUID();
          parjaayTermBySlug.set(subSlug, termId);
          termRows.push({ id: termId, vocabularyId: vocabId, parentId: parjaayTermBySlug.get(catSlug), slug: subSlug, nameBn: w.parjaay.sub_category });
        }
        workTermRows.push({ workId: uuid, termId: parjaayTermBySlug.get(subSlug)! });
      }
    }
    for (const subject of w.subjects || []) {
      const vocabId = vocabByCode.get('subject')!;
      const sSlug = bengaliUrlSlug(subject) || normalizeSearchQuery(subject);
      if (!parjaayTermBySlug.has(`subject:${sSlug}`)) {
        const termId = randomUUID();
        parjaayTermBySlug.set(`subject:${sSlug}`, termId);
        termRows.push({ id: termId, vocabularyId: vocabId, slug: sSlug, nameBn: subject });
      }
      workTermRows.push({ workId: uuid, termId: parjaayTermBySlug.get(`subject:${sSlug}`)! });
    }
  }
  await insertMany(schema.taxonomyTerms, termRows);
  await insertMany(schema.works, workRows);
  await insertMany(schema.workAliases, workAliasRows);
  await insertMany(schema.workCredits, workCreditRows);
  await insertMany(schema.workGenres, workGenreRows);
  await insertMany(schema.workTerms, workTermRows);

  // --- recordings --------------------------------------------------------------
  const recSlugMap = buildSlugMap(recordingsJson, (r) => r.title);
  const recUuidByLegacy = new Map<string, string>();
  const recRows: any[] = [];
  const recAliasRows: any[] = [];
  const recWorkRows: any[] = [];
  const recCreditRows: any[] = [];
  const externalLinkRows: any[] = [];
  for (const r of recordingsJson) {
    const uuid = asUuid(r.uuid);
    recUuidByLegacy.set(r.id, uuid);
    const release = typeof r.release_date === 'string' && r.release_date.startsWith(String(PLACEHOLDER_YEAR)) ? null : r.release_date;
    const rel = parseFlexible(release);
    const rec = parseFlexible(r.recording_date);
    recRows.push({
      id: uuid, legacyId: r.id, slug: recSlugMap.get(r.id), title: r.title,
      languageId: langByCode.get(r.language) ?? defaultLang, durationMs: r.duration_ms ?? null,
      recordedDate: rec.date, recordedDatePrecision: rec.precision, recordedYear: rec.year,
      releaseDate: rel.date, releaseDatePrecision: rel.precision, releaseYear: rel.year,
      verificationStatus: r.verification_status || 'unverified', dataOrigin: r.data_origin || 'manual',
      createdAt: asDate(r.created_at), updatedAt: asDate(r.updated_at),
    });
    if (r.title_en) recAliasRows.push({ recordingId: uuid, alias: r.title_en, normalized: normalizeSearchQuery(r.title_en), script: 'Latin', kind: 'roman_search', isDisplay: false });
    const workUuid = r.work_id ? workUuidByLegacy.get(r.work_id) : undefined;
    if (workUuid) recWorkRows.push({ recordingId: uuid, workId: workUuid, sequence: 1, isPrimary: true });
    (r.artists || []).forEach((legacy: string, i: number) => {
      const artistUuid = artistUuidByLegacy.get(legacy);
      const roleId = roleByCode.get('singer');
      if (artistUuid && roleId) recCreditRows.push({ recordingId: uuid, artistId: artistUuid, roleId, creditOrder: i });
    });
    for (const link of r.official_links || []) {
      if (link?.url) externalLinkRows.push({ entityType: 'recording', entityId: uuid, platform: link.platform || 'web', url: link.url, version: link.version ?? null, isOfficial: !!link.is_official });
    }
  }
  await insertMany(schema.recordings, recRows);
  await insertMany(schema.recordingAliases, recAliasRows);
  await insertMany(schema.recordingWorks, recWorkRows);
  await insertMany(schema.recordingCredits, recCreditRows);

  // --- lyrics + rights ------------------------------------------------------------
  const lyricsUuidByLegacy = new Map<string, string>();
  const lyricsRows: any[] = [];
  const rightsRows: any[] = [];
  for (const l of lyricsJson) {
    const uuid = asUuid(l.uuid);
    lyricsUuidByLegacy.set(l.id, uuid);
    const text = String(l.text || '');
    lyricsRows.push({
      id: uuid, legacyId: l.id,
      workId: l.work_id ? (workUuidByLegacy.get(l.work_id) ?? null) : null,
      recordingId: l.recording_id ? (recUuidByLegacy.get(l.recording_id) ?? null) : null,
      languageId: langByCode.get(l.language) ?? defaultLang, script: 'Bengali',
      text, firstLine: text.split('\n').map((s: string) => s.trim()).find(Boolean)?.slice(0, 200) ?? null,
      transcriptionStatus: l.transcription_status || 'transcribed',
      verificationStatus: l.verification_status || 'unverified', dataOrigin: l.data_origin || 'manual',
      createdAt: asDate(l.created_at), updatedAt: asDate(l.updated_at),
    });
    if (l.copyright_status) rightsRows.push({ subjectType: 'lyrics', subjectId: uuid, rightType: 'lyrics', status: l.copyright_status, holderName: l.copyright_holder ?? null });
  }
  for (const w of worksJson) {
    if (w.copyright_status) rightsRows.push({ subjectType: 'work', subjectId: workUuidByLegacy.get(w.id), rightType: 'composition', status: w.copyright_status });
  }
  await insertMany(schema.lyrics, lyricsRows);
  await insertMany(schema.rights, rightsRows);

  // --- sources + citations ---------------------------------------------------------
  const sourceUuidByLegacy = new Map<string, string>();
  const sourceRows = sourcesJson.map((s: any) => {
    const uuid = asUuid(s.uuid);
    sourceUuidByLegacy.set(s.id, uuid);
    return {
      id: uuid, legacyId: s.id, type: s.type, title: s.title, author: s.author ?? null, publisher: s.publisher ?? null,
      year: s.year ?? null, url: s.url ?? null, reliability: s.reliability || 'medium',
      verificationStatus: s.verification_status || 'unverified', createdAt: asDate(s.created_at), updatedAt: asDate(s.updated_at),
    };
  });
  await insertMany(schema.sources, sourceRows);
  // Source data assigns the same external id (e.g. one Wikidata QID) to more
  // than one artist in a few places. Keep the first mapping, skip duplicates,
  // and report them instead of failing the whole import.
  const seenExt = new Set<string>();
  const dedupedExtIds = externalIdRows.filter((r) => {
    const key = `${r.system}:${r.value}`;
    if (seenExt.has(key)) return false;
    seenExt.add(key);
    return true;
  });
  if (dedupedExtIds.length !== externalIdRows.length) {
    console.warn(`Skipped ${externalIdRows.length - dedupedExtIds.length} duplicate external identifiers (same system+value on multiple artists).`);
  }
  await insertMany(schema.externalIdentifiers, dedupedExtIds);
  await insertMany(schema.externalLinks, externalLinkRows);
  await insertMany(schema.mediaAssets, mediaRows);
  await insertMany(schema.entityMedia, entityMediaRows);

  const citationRows: any[] = [];
  const addCitations = (entityType: string, entityUuid: string | undefined, sourceIds: string[]) => {
    for (const sid of sourceIds || []) {
      const sourceUuid = sourceUuidByLegacy.get(sid);
      if (entityUuid && sourceUuid) citationRows.push({ sourceId: sourceUuid, targetType: entityType, targetId: entityUuid });
    }
  };
  for (const w of worksJson) addCitations('work', workUuidByLegacy.get(w.id), w.source_ids || []);
  for (const a of artistsJson) addCitations('artist', artistUuidByLegacy.get(a.id), a.source_ids || []);
  for (const g of genresJson) addCitations('genre', genreUuidByLegacy.get(g.id), g.source_ids || []);
  await insertMany(schema.citations, citationRows);

  // --- slug history (old roman slugs + legacy ids keep resolving) -------------------
  const slugRows: any[] = [];
  for (const w of worksJson) {
    const uuid = workUuidByLegacy.get(w.id)!;
    for (const old of [w.slug, w.id?.toLowerCase()]) {
      if (old && old !== workSlugMap.get(w.id)) slugRows.push({ entityType: 'work', entityId: uuid, slug: String(old).toLowerCase() });
    }
  }
  for (const a of artistsJson) slugRows.push({ entityType: 'artist', entityId: artistUuidByLegacy.get(a.id)!, slug: a.id.toLowerCase() });
  for (const g of genresJson) slugRows.push({ entityType: 'genre', entityId: genreUuidByLegacy.get(g.id)!, slug: g.id.toLowerCase() });
  await insertMany(schema.slugHistory, slugRows);

  // --- revisions from embedded histories ----------------------------------------------
  const revisionRows: any[] = [];
  const collectRevisions = (entityType: string, entityUuid: string | undefined, history: any[]) => {
    (history || []).forEach((h, i) => {
      if (entityUuid) revisionRows.push({ entityType, entityId: entityUuid, revisionNumber: i + 1, actorName: h.editor ?? null, action: h.action || 'edit', reason: h.detail ?? null, snapshot: h, createdAt: asDate(h.date) });
    });
  };
  for (const w of worksJson) collectRevisions('work', workUuidByLegacy.get(w.id), w.revision_history || []);
  for (const a of artistsJson) collectRevisions('artist', artistUuidByLegacy.get(a.id), a.revision_history || []);
  for (const r of recordingsJson) collectRevisions('recording', recUuidByLegacy.get(r.id), r.revision_history || []);
  for (const l of lyricsJson) collectRevisions('lyrics', lyricsUuidByLegacy.get(l.id), l.revision_history || []);
  await insertMany(schema.revisions, revisionRows);

  // --- sample verified contribution (was hard-coded in the JSON service) --------------
  await db.insert(schema.contributions).values({
    legacyId: 'CONTRIB000001', type: 'new_song',
    proposedData: { title_bn: 'ধনধান্য পুষ্পভরা', lyricist: 'দ্বিজেন্দ্রলাল রায়', composer: 'দ্বিজেন্দ্রলাল রায়', genre: 'দেশাত্মবোধক', year: 1905 },
    contributorName: 'গবেষক পরিষদ', status: 'verified', notes: 'ঐতিহাসিক দেশাত্মবোধক গান', submittedAt: new Date('2026-09-17T12:00:00Z'),
  });

  // --- search documents (derived) -------------------------------------------------------
  const artistNameByLegacy = new Map(artistsJson.map((a) => [a.id, a.name_bn]));
  const lyricsByWorkLegacy = new Map<string, any>();
  for (const l of lyricsJson) if (l.work_id && !lyricsByWorkLegacy.has(l.work_id)) lyricsByWorkLegacy.set(l.work_id, l);
  const workGenreNames = new Map<string, string[]>();
  for (const w of worksJson) workGenreNames.set(w.id, (w.genre || []).slice());

  const searchRows: any[] = [];
  for (const w of worksJson) {
    const lyricistNames = (w.lyricist || []).map((id: string) => artistNameByLegacy.get(id)).filter(Boolean) as string[];
    const composerNames = (w.composer || []).map((id: string) => artistNameByLegacy.get(id)).filter(Boolean) as string[];
    const lyr = lyricsByWorkLegacy.get(w.id);
    const firstLine = lyr ? String(lyr.text || '').split('\n').map((s: string) => s.trim()).find(Boolean) || '' : '';
    const parts = [
      w.title_bn, w.title_en || '', ...romanVariantsForSearch(w.title_bn),
      ...lyricistNames, ...composerNames,
      ...lyricistNames.flatMap((n) => romanVariantsForSearch(n)),
      ...composerNames.flatMap((n) => romanVariantsForSearch(n)),
      ...(workGenreNames.get(w.id) || []), firstLine,
    ];
    searchRows.push({
      entityType: 'work', entityId: workUuidByLegacy.get(w.id), legacyId: w.id, slug: workSlugMap.get(w.id),
      title: w.title_bn, normalizedText: normalizeSearchQuery(parts.join(' ')),
    });
  }
  for (const a of artistsJson) {
    const parts = [a.name_bn, a.name_en || '', ...(a.aliases || []), ...romanVariantsForSearch(a.name_bn)];
    searchRows.push({
      entityType: 'artist', entityId: artistUuidByLegacy.get(a.id), legacyId: a.id, slug: artistSlugMap.get(a.id),
      title: a.name_bn, normalizedText: normalizeSearchQuery(parts.join(' ')),
    });
  }
  for (const g of genreRows) {
    searchRows.push({
      entityType: 'genre', entityId: g.id, legacyId: g.legacyId, slug: g.slug, title: g.nameBn,
      normalizedText: normalizeSearchQuery([g.nameBn, ...romanVariantsForSearch(g.nameBn)].join(' ')),
    });
  }
  await insertMany(schema.searchDocuments, searchRows);

  // --- import batch record ------------------------------------------------------------------
  const counts = {
    languages: langRows.length, genres: genreRows.length, artists: artistRows.length, works: workRows.length,
    workCredits: workCreditRows.length, recordings: recRows.length, lyrics: lyricsRows.length,
    sources: sourceRows.length, citations: citationRows.length, revisions: revisionRows.length, searchDocuments: searchRows.length,
  };
  const checksum = createHash('sha256').update(JSON.stringify(counts)).digest('hex').slice(0, 16);
  await db.insert(schema.importBatches).values({
    sourceName: 'bundled-json-v2', sourceFile: 'src/data/v2/*.json', checksum,
    recordCount: Object.values(counts).reduce((a, b) => a + b, 0),
    notes: JSON.stringify(counts),
  });

  console.log('Import complete:', counts);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  });

