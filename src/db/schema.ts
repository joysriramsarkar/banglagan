/**
 * BanglaGan database schema (PostgreSQL / Neon, Drizzle ORM).
 *
 * Design notes:
 * - Work (composition) != Recording (performance) != Release (publication).
 *   This mirrors the MusicBrainz model and is the core stability guarantee:
 *   new features arrive as new join tables, not as core-table changes.
 * - No array columns for relationships. Every many-to-many link is a join
 *   table (work_credits, work_genres, recording_credits, ...).
 * - Uncertain historical dates use date + precision + circa + year range,
 *   never fake placeholder dates (e.g. year 2000 stored as a fact).
 * - JSONB only where structure is genuinely irregular: contribution
 *   proposals, revision diffs, lyric stanza structure, import payloads.
 * - Every entity keeps its legacy public id (WORK000001, ART000001, ...) in
 *   `legacy_id`; the UUID is the internal primary key. Bengali slugs are
 *   URL values, never primary keys; old slugs live in slug_history.
 */
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

const id = () => uuid('id').defaultRandom().primaryKey();
const legacyId = () => text('legacy_id').unique();
const timestamps = () => ({
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});
const publication = () => ({
  verificationStatus: text('verification_status').default('unverified').notNull(),
  publicationStatus: text('publication_status').default('published').notNull(),
  dataOrigin: text('data_origin').default('manual').notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

export const languages = pgTable('languages', {
  id: id(),
  legacyId: legacyId(),
  code: text('code').notNull().unique(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en'),
  culturalRegion: text('cultural_region'),
  ...timestamps(),
});

export const places = pgTable('places', {
  id: id(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en'),
  countryCode: text('country_code'),
  region: text('region'),
  district: text('district'),
  historicalName: text('historical_name'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  ...timestamps(),
});

export const creditRoles = pgTable('credit_roles', {
  id: id(),
  code: text('code').notNull().unique(),
  labelBn: text('label_bn'),
  labelEn: text('label_en'),
  appliesTo: text('applies_to').default('all').notNull(),
  sortOrder: integer('sort_order').default(999).notNull(),
  ...timestamps(),
});

export const instruments = pgTable('instruments', {
  id: id(),
  code: text('code').notNull().unique(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en'),
  category: text('category'),
  ...timestamps(),
});

export const roles = pgTable('roles', {
  code: text('code').primaryKey(),
  nameBn: text('name_bn'),
  nameEn: text('name_en'),
  description: text('description'),
});

// ---------------------------------------------------------------------------
// Artists (person / group / organization in one table)
// ---------------------------------------------------------------------------

export const artists = pgTable(
  'artists',
  {
    id: id(),
    legacyId: legacyId(),
    slug: text('slug').notNull().unique(),
    type: text('type').default('person').notNull(),
    nameBn: text('name_bn').notNull(),
    gender: text('gender'),
    birthDate: date('birth_date'),
    birthDatePrecision: text('birth_date_precision').default('unknown').notNull(),
    birthCirca: boolean('birth_circa').default(false).notNull(),
    birthYear: integer('birth_year'),
    birthYearMin: integer('birth_year_min'),
    birthYearMax: integer('birth_year_max'),
    deathDate: date('death_date'),
    deathDatePrecision: text('death_date_precision').default('unknown').notNull(),
    deathCirca: boolean('death_circa').default(false).notNull(),
    deathYear: integer('death_year'),
    deathYearMin: integer('death_year_min'),
    deathYearMax: integer('death_year_max'),
    birthPlaceId: uuid('birth_place_id').references(() => places.id),
    deathPlaceId: uuid('death_place_id').references(() => places.id),
    bio: text('bio'),
    disambiguation: text('disambiguation'),
    mergedIntoId: uuid('merged_into_id').references((): AnyPgColumn => artists.id),
    ...publication(),
    ...timestamps(),
  },
  (t) => [index('artists_name_idx').on(t.nameBn), index('artists_type_idx').on(t.type)],
);

export const artistAliases = pgTable(
  'artist_aliases',
  {
    id: id(),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    normalized: text('normalized').notNull(),
    script: text('script'),
    kind: text('kind').default('alternate').notNull(),
    isDisplay: boolean('is_display').default(true).notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('artist_aliases_uniq').on(t.artistId, t.normalized, t.kind),
    index('artist_aliases_alias_idx').on(t.normalized),
  ],
);

export const artistRoles = pgTable(
  'artist_roles',
  {
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => creditRoles.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.artistId, t.roleId] }), index('artist_roles_role_idx').on(t.roleId)],
);

export const artistRelationships = pgTable(
  'artist_relationships',
  {
    id: id(),
    fromArtistId: uuid('from_artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    toArtistId: uuid('to_artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    startYear: integer('start_year'),
    endYear: integer('end_year'),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [uniqueIndex('artist_rel_uniq').on(t.fromArtistId, t.toArtistId, t.type)],
);

// ---------------------------------------------------------------------------
// Genres (hierarchical, mergeable) + generic taxonomy (parjaay/subject/raga...)
// ---------------------------------------------------------------------------

export const genres = pgTable(
  'genres',
  {
    id: id(),
    legacyId: legacyId(),
    slug: text('slug').notNull().unique(),
    nameBn: text('name_bn').notNull(),
    category: text('category'),
    description: text('description'),
    parentId: uuid('parent_id').references((): AnyPgColumn => genres.id),
    mergedIntoId: uuid('merged_into_id').references((): AnyPgColumn => genres.id),
    verificationStatus: text('verification_status').default('unverified').notNull(),
    ...timestamps(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [index('genres_name_idx').on(t.nameBn), index('genres_parent_idx').on(t.parentId)],
);

export const genreAliases = pgTable(
  'genre_aliases',
  {
    id: id(),
    genreId: uuid('genre_id')
      .notNull()
      .references(() => genres.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    normalized: text('normalized').notNull(),
    kind: text('kind').default('alternate').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('genre_aliases_uniq').on(t.genreId, t.normalized, t.kind),
    index('genre_aliases_alias_idx').on(t.normalized),
  ],
);

export const taxonomyVocabularies = pgTable('taxonomy_vocabularies', {
  id: id(),
  code: text('code').notNull().unique(),
  nameBn: text('name_bn'),
  nameEn: text('name_en'),
  ...timestamps(),
});

export const taxonomyTerms = pgTable(
  'taxonomy_terms',
  {
    id: id(),
    vocabularyId: uuid('vocabulary_id')
      .notNull()
      .references(() => taxonomyVocabularies.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => taxonomyTerms.id),
    slug: text('slug').notNull(),
    nameBn: text('name_bn').notNull(),
    nameEn: text('name_en'),
    description: text('description'),
    sortOrder: integer('sort_order').default(0).notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('taxonomy_terms_uniq').on(t.vocabularyId, t.slug),
    index('taxonomy_terms_vocab_idx').on(t.vocabularyId),
  ],
);

// ---------------------------------------------------------------------------
// Works (compositions)
// ---------------------------------------------------------------------------

export const works = pgTable(
  'works',
  {
    id: id(),
    legacyId: legacyId(),
    slug: text('slug').notNull().unique(),
    titleBn: text('title_bn').notNull(),
    languageId: uuid('language_id').references(() => languages.id),
    workType: text('work_type').default('song').notNull(),
    subtype: text('subtype'),
    composedDate: date('composed_date'),
    composedDatePrecision: text('composed_date_precision').default('unknown').notNull(),
    composedCirca: boolean('composed_circa').default(false).notNull(),
    composedYear: integer('composed_year'),
    composedYearMin: integer('composed_year_min'),
    composedYearMax: integer('composed_year_max'),
    yearAccuracy: text('year_accuracy'),
    description: text('description'),
    ...publication(),
    ...timestamps(),
  },
  (t) => [
    index('works_title_idx').on(t.titleBn),
    index('works_year_idx').on(t.composedYearMin),
    index('works_lang_idx').on(t.languageId),
  ],
);

export const workAliases = pgTable(
  'work_aliases',
  {
    id: id(),
    workId: uuid('work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    normalized: text('normalized').notNull(),
    script: text('script'),
    kind: text('kind').default('alternate').notNull(),
    isDisplay: boolean('is_display').default(true).notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('work_aliases_uniq').on(t.workId, t.normalized, t.kind),
    index('work_aliases_alias_idx').on(t.normalized),
  ],
);

export const workCredits = pgTable(
  'work_credits',
  {
    id: id(),
    workId: uuid('work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'restrict' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => creditRoles.id, { onDelete: 'restrict' }),
    creditOrder: integer('credit_order').default(0).notNull(),
    creditedAs: text('credited_as'),
    certainty: text('certainty').default('confirmed').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('work_credits_uniq').on(t.workId, t.artistId, t.roleId),
    index('work_credits_artist_idx').on(t.artistId, t.roleId),
    index('work_credits_work_idx').on(t.workId, t.roleId),
  ],
);

export const workGenres = pgTable(
  'work_genres',
  {
    workId: uuid('work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'cascade' }),
    genreId: uuid('genre_id')
      .notNull()
      .references(() => genres.id, { onDelete: 'restrict' }),
    isPrimary: boolean('is_primary').default(false).notNull(),
  },
  (t) => [primaryKey({ columns: [t.workId, t.genreId] }), index('work_genres_genre_idx').on(t.genreId)],
);

export const workTerms = pgTable(
  'work_terms',
  {
    workId: uuid('work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'cascade' }),
    termId: uuid('term_id')
      .notNull()
      .references(() => taxonomyTerms.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.workId, t.termId] }), index('work_terms_term_idx').on(t.termId)],
);

export const workRelationships = pgTable(
  'work_relationships',
  {
    id: id(),
    workId: uuid('work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'cascade' }),
    relatedWorkId: uuid('related_work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [uniqueIndex('work_rel_uniq').on(t.workId, t.relatedWorkId, t.type)],
);

// ---------------------------------------------------------------------------
// Recordings (performances), releases, films
// ---------------------------------------------------------------------------

export const recordings = pgTable(
  'recordings',
  {
    id: id(),
    legacyId: legacyId(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    languageId: uuid('language_id').references(() => languages.id),
    durationMs: integer('duration_ms'),
    recordedDate: date('recorded_date'),
    recordedDatePrecision: text('recorded_date_precision').default('unknown').notNull(),
    recordedCirca: boolean('recorded_circa').default(false).notNull(),
    recordedYear: integer('recorded_year'),
    releaseDate: date('release_date'),
    releaseDatePrecision: text('release_date_precision').default('unknown').notNull(),
    releaseCirca: boolean('release_circa').default(false).notNull(),
    releaseYear: integer('release_year'),
    recordingType: text('recording_type').default('studio').notNull(),
    isrc: text('isrc').unique(),
    placeId: uuid('place_id').references(() => places.id),
    notes: text('notes'),
    ...publication(),
    ...timestamps(),
  },
  (t) => [
    index('recordings_title_idx').on(t.title),
    check('recordings_duration_check', sql`${t.durationMs} IS NULL OR ${t.durationMs} >= 0`),
  ],
);

export const recordingAliases = pgTable(
  'recording_aliases',
  {
    id: id(),
    recordingId: uuid('recording_id')
      .notNull()
      .references(() => recordings.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    normalized: text('normalized').notNull(),
    script: text('script'),
    kind: text('kind').default('alternate').notNull(),
    isDisplay: boolean('is_display').default(true).notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('recording_aliases_uniq').on(t.recordingId, t.normalized, t.kind)],
);

export const recordingWorks = pgTable(
  'recording_works',
  {
    recordingId: uuid('recording_id')
      .notNull()
      .references(() => recordings.id, { onDelete: 'cascade' }),
    workId: uuid('work_id')
      .notNull()
      .references(() => works.id, { onDelete: 'restrict' }),
    sequence: integer('sequence').default(1).notNull(),
    isPrimary: boolean('is_primary').default(true).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.recordingId, t.workId] }),
    index('recording_works_work_idx').on(t.workId),
  ],
);

export const recordingCredits = pgTable(
  'recording_credits',
  {
    id: id(),
    recordingId: uuid('recording_id')
      .notNull()
      .references(() => recordings.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'restrict' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => creditRoles.id, { onDelete: 'restrict' }),
    instrumentId: uuid('instrument_id').references(() => instruments.id),
    creditOrder: integer('credit_order').default(0).notNull(),
    creditedAs: text('credited_as'),
    ...timestamps(),
  },
  (t) => [
    index('recording_credits_artist_idx').on(t.artistId, t.roleId),
    index('recording_credits_rec_idx').on(t.recordingId, t.roleId),
  ],
);

export const labels = pgTable('labels', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  foundedYear: integer('founded_year'),
  dissolvedYear: integer('dissolved_year'),
  parentLabelId: uuid('parent_label_id').references((): AnyPgColumn => labels.id),
  countryCode: text('country_code'),
  website: text('website'),
  ...timestamps(),
});

export const releaseGroups = pgTable('release_groups', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  groupType: text('group_type').default('album').notNull(),
  firstReleaseYear: integer('first_release_year'),
  ...timestamps(),
});

export const releases = pgTable('releases', {
  id: id(),
  legacyId: legacyId(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  type: text('type').default('album').notNull(),
  releaseDate: date('release_date'),
  releaseDatePrecision: text('release_date_precision').default('unknown').notNull(),
  releaseCirca: boolean('release_circa').default(false).notNull(),
  releaseYear: integer('release_year'),
  labelId: uuid('label_id').references(() => labels.id),
  releaseGroupId: uuid('release_group_id').references(() => releaseGroups.id),
  catalogNumber: text('catalog_number'),
  barcode: text('barcode'),
  countryCode: text('country_code'),
  languageId: uuid('language_id').references(() => languages.id),
  ...publication(),
  ...timestamps(),
});

export const releaseRecordings = pgTable(
  'release_recordings',
  {
    releaseId: uuid('release_id')
      .notNull()
      .references(() => releases.id, { onDelete: 'cascade' }),
    recordingId: uuid('recording_id')
      .notNull()
      .references(() => recordings.id, { onDelete: 'restrict' }),
    discNumber: integer('disc_number').default(1).notNull(),
    trackNumber: integer('track_number'),
  },
  (t) => [
    primaryKey({ columns: [t.releaseId, t.recordingId] }),
    uniqueIndex('release_track_uniq').on(t.releaseId, t.discNumber, t.trackNumber),
    index('release_recordings_rec_idx').on(t.recordingId),
  ],
);

export const releaseCredits = pgTable('release_credits', {
  id: id(),
  releaseId: uuid('release_id')
    .notNull()
    .references(() => releases.id, { onDelete: 'cascade' }),
  artistId: uuid('artist_id')
    .notNull()
    .references(() => artists.id, { onDelete: 'restrict' }),
  roleId: uuid('role_id')
    .notNull()
    .references(() => creditRoles.id, { onDelete: 'restrict' }),
  creditOrder: integer('credit_order').default(0).notNull(),
  ...timestamps(),
});

export const films = pgTable('films', {
  id: id(),
  legacyId: legacyId(),
  slug: text('slug').notNull().unique(),
  titleBn: text('title_bn').notNull(),
  year: integer('year'),
  yearPrecision: text('year_precision').default('unknown').notNull(),
  countryCode: text('country_code'),
  languageId: uuid('language_id').references(() => languages.id),
  synopsis: text('synopsis'),
  soundtrackReleaseId: uuid('soundtrack_release_id').references(() => releases.id),
  ...publication(),
  ...timestamps(),
});

export const filmCredits = pgTable('film_credits', {
  id: id(),
  filmId: uuid('film_id')
    .notNull()
    .references(() => films.id, { onDelete: 'cascade' }),
  artistId: uuid('artist_id')
    .notNull()
    .references(() => artists.id, { onDelete: 'restrict' }),
  roleId: uuid('role_id')
    .notNull()
    .references(() => creditRoles.id, { onDelete: 'restrict' }),
  creditOrder: integer('credit_order').default(0).notNull(),
  characterName: text('character_name'),
  ...timestamps(),
});

export const filmRecordings = pgTable(
  'film_recordings',
  {
    filmId: uuid('film_id')
      .notNull()
      .references(() => films.id, { onDelete: 'cascade' }),
    recordingId: uuid('recording_id')
      .notNull()
      .references(() => recordings.id, { onDelete: 'restrict' }),
    sequence: integer('sequence'),
    context: text('context'),
  },
  (t) => [primaryKey({ columns: [t.filmId, t.recordingId] })],
);

// ---------------------------------------------------------------------------
// Lyrics (multiple versions per work) + rights
// ---------------------------------------------------------------------------

export const lyrics = pgTable(
  'lyrics',
  {
    id: id(),
    legacyId: legacyId(),
    workId: uuid('work_id').references(() => works.id, { onDelete: 'cascade' }),
    recordingId: uuid('recording_id').references(() => recordings.id, { onDelete: 'set null' }),
    languageId: uuid('language_id').references(() => languages.id),
    script: text('script').default('Bengali').notNull(),
    versionLabel: text('version_label'),
    text: text('text').notNull(),
    firstLine: text('first_line'),
    structure: jsonb('structure'),
    transcriptionStatus: text('transcription_status').default('transcribed').notNull(),
    ...publication(),
    ...timestamps(),
  },
  (t) => [index('lyrics_work_idx').on(t.workId), index('lyrics_recording_idx').on(t.recordingId)],
);

export const lyricsCredits = pgTable(
  'lyrics_credits',
  {
    id: id(),
    lyricsId: uuid('lyrics_id')
      .notNull()
      .references(() => lyrics.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'restrict' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => creditRoles.id, { onDelete: 'restrict' }),
    creditOrder: integer('credit_order').default(0).notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('lyrics_credits_uniq').on(t.lyricsId, t.artistId, t.roleId)],
);

// ---------------------------------------------------------------------------
// Users & editorial workflow
// ---------------------------------------------------------------------------

export const users = pgTable('users', {
  id: id(),
  authSubject: text('auth_subject').unique(),
  email: text('email'),
  displayName: text('display_name'),
  artistId: uuid('artist_id').references(() => artists.id),
  status: text('status').default('active').notNull(),
  ...timestamps(),
});

export const userRoles = pgTable(
  'user_roles',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleCode: text('role_code')
      .notNull()
      .references(() => roles.code, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleCode] })],
);

export const contributions = pgTable(
  'contributions',
  {
    id: id(),
    legacyId: legacyId(),
    type: text('type').notNull(),
    targetType: text('target_type'),
    targetId: uuid('target_id'),
    targetLegacyId: text('target_legacy_id'),
    proposedData: jsonb('proposed_data').default({}).notNull(),
    contributorUserId: uuid('contributor_user_id').references(() => users.id),
    contributorName: text('contributor_name').notNull(),
    contributorEmail: text('contributor_email'),
    status: text('status').default('pending').notNull(),
    reviewerId: uuid('reviewer_id').references(() => users.id),
    reviewNotes: text('review_notes'),
    notes: text('notes'),
    appliedRevisionId: uuid('applied_revision_id'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [index('contributions_status_idx').on(t.status, t.submittedAt)],
);

export const revisions = pgTable(
  'revisions',
  {
    id: id(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    revisionNumber: integer('revision_number'),
    actorUserId: uuid('actor_user_id').references(() => users.id),
    actorName: text('actor_name'),
    action: text('action').notNull(),
    diff: jsonb('diff'),
    snapshot: jsonb('snapshot'),
    reason: text('reason'),
    contributionId: uuid('contribution_id').references(() => contributions.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('revisions_entity_idx').on(t.entityType, t.entityId, t.createdAt)],
);

export const reports = pgTable('reports', {
  id: id(),
  reporterUserId: uuid('reporter_user_id').references(() => users.id),
  reporterName: text('reporter_name'),
  reporterEmail: text('reporter_email'),
  targetType: text('target_type').notNull(),
  targetId: uuid('target_id').notNull(),
  reason: text('reason').notNull(),
  details: text('details'),
  status: text('status').default('open').notNull(),
  handledBy: uuid('handled_by').references(() => users.id),
  ...timestamps(),
});

export const takedownRequests = pgTable('takedown_requests', {
  id: id(),
  claimantName: text('claimant_name').notNull(),
  claimantEmail: text('claimant_email'),
  targetType: text('target_type').notNull(),
  targetId: uuid('target_id').notNull(),
  rightType: text('right_type'),
  claimDetails: text('claim_details'),
  status: text('status').default('open').notNull(),
  handledBy: uuid('handled_by').references(() => users.id),
  resolution: text('resolution'),
  ...timestamps(),
});

// ---------------------------------------------------------------------------
// Sources, citations, rights, external ids/links, media, slugs, imports
// ---------------------------------------------------------------------------

export const sources = pgTable('sources', {
  id: id(),
  legacyId: legacyId(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  author: text('author'),
  publisher: text('publisher'),
  year: integer('year'),
  url: text('url'),
  isbn: text('isbn'),
  doi: text('doi'),
  archiveUrl: text('archive_url'),
  accessedAt: date('accessed_at'),
  reliability: text('reliability').default('medium').notNull(),
  ...publication(),
  ...timestamps(),
});

export const citations = pgTable(
  'citations',
  {
    id: id(),
    sourceId: uuid('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    fieldName: text('field_name'),
    locator: text('locator'),
    quote: text('quote'),
    confidence: text('confidence'),
    verifiedBy: uuid('verified_by').references(() => users.id),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [index('citations_target_idx').on(t.targetType, t.targetId), index('citations_source_idx').on(t.sourceId)],
);

export const rights = pgTable(
  'rights',
  {
    id: id(),
    subjectType: text('subject_type').notNull(),
    subjectId: uuid('subject_id').notNull(),
    rightType: text('right_type').default('lyrics').notNull(),
    status: text('status').default('unknown').notNull(),
    holderArtistId: uuid('holder_artist_id').references(() => artists.id),
    holderLabelId: uuid('holder_label_id').references(() => labels.id),
    holderName: text('holder_name'),
    territory: text('territory'),
    validFromYear: integer('valid_from_year'),
    validUntilYear: integer('valid_until_year'),
    license: text('license'),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [index('rights_subject_idx').on(t.subjectType, t.subjectId)],
);

export const externalIdentifiers = pgTable(
  'external_identifiers',
  {
    id: id(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    system: text('system').notNull(),
    value: text('value').notNull(),
    url: text('url'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('external_ids_uniq').on(t.system, t.value),
    index('external_ids_entity_idx').on(t.entityType, t.entityId),
  ],
);

export const externalLinks = pgTable(
  'external_links',
  {
    id: id(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    platform: text('platform').notNull(),
    url: text('url').notNull(),
    externalId: text('external_id'),
    version: text('version'),
    isOfficial: boolean('is_official').default(false).notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('external_links_uniq').on(t.entityType, t.entityId, t.platform, t.url),
    index('external_links_entity_idx').on(t.entityType, t.entityId),
  ],
);

export const mediaAssets = pgTable('media_assets', {
  id: id(),
  kind: text('kind').default('image').notNull(),
  storageProvider: text('storage_provider').default('external').notNull(),
  bucket: text('bucket'),
  storageKey: text('storage_key'),
  externalUrl: text('external_url'),
  mimeType: text('mime_type'),
  sizeBytes: bigint('size_bytes', { mode: 'number' }),
  width: integer('width'),
  height: integer('height'),
  durationMs: integer('duration_ms'),
  checksum: text('checksum'),
  altText: text('alt_text'),
  credit: text('credit'),
  license: text('license'),
  sourceId: uuid('source_id').references(() => sources.id),
  ...timestamps(),
});

export const entityMedia = pgTable(
  'entity_media',
  {
    id: id(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    mediaAssetId: uuid('media_asset_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'cascade' }),
    role: text('role').default('primary_image').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    ...timestamps(),
  },
  (t) => [index('entity_media_entity_idx').on(t.entityType, t.entityId)],
);

export const slugHistory = pgTable(
  'slug_history',
  {
    id: id(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    slug: text('slug').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('slug_history_uniq').on(t.entityType, t.slug),
    index('slug_history_entity_idx').on(t.entityType, t.entityId),
  ],
);

export const importBatches = pgTable('import_batches', {
  id: id(),
  sourceName: text('source_name').notNull(),
  sourceFile: text('source_file'),
  checksum: text('checksum'),
  recordCount: integer('record_count'),
  status: text('status').default('completed').notNull(),
  notes: text('notes'),
  importedAt: timestamp('imported_at', { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Engagement & curation (tables ready now; UI can arrive later)
// ---------------------------------------------------------------------------

export const favorites = pgTable(
  'favorites',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('favorites_uniq').on(t.userId, t.targetType, t.targetId)],
);

export const follows = pgTable(
  'follows',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    artistId: uuid('artist_id')
      .notNull()
      .references(() => artists.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('follows_uniq').on(t.userId, t.artistId)],
);

export const playlists = pgTable('playlists', {
  id: id(),
  ownerUserId: uuid('owner_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  isPublic: boolean('is_public').default(false).notNull(),
  ...timestamps(),
});

export const playlistItems = pgTable(
  'playlist_items',
  {
    id: id(),
    playlistId: uuid('playlist_id')
      .notNull()
      .references(() => playlists.id, { onDelete: 'cascade' }),
    recordingId: uuid('recording_id')
      .notNull()
      .references(() => recordings.id, { onDelete: 'restrict' }),
    position: integer('position').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('playlist_items_rec_uniq').on(t.playlistId, t.recordingId),
    index('playlist_items_pos_idx').on(t.playlistId, t.position),
  ],
);

export const reviews = pgTable(
  'reviews',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    rating: integer('rating'),
    title: text('title'),
    body: text('body'),
    moderationStatus: text('moderation_status').default('pending').notNull(),
    ...timestamps(),
  },
  (t) => [
    index('reviews_target_idx').on(t.targetType, t.targetId),
    check('reviews_rating_check', sql`${t.rating} IS NULL OR (${t.rating} >= 1 AND ${t.rating} <= 5)`),
  ],
);

export const collections = pgTable('collections', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  curatorUserId: uuid('curator_user_id').references(() => users.id),
  isPublic: boolean('is_public').default(true).notNull(),
  ...timestamps(),
});

export const collectionItems = pgTable(
  'collection_items',
  {
    id: id(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    position: integer('position').default(0).notNull(),
    note: text('note'),
  },
  (t) => [
    uniqueIndex('collection_items_uniq').on(t.collectionId, t.targetType, t.targetId),
    index('collection_items_target_idx').on(t.targetType, t.targetId),
  ],
);

export const timelineEvents = pgTable('timeline_events', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  eventType: text('event_type'),
  eventDate: date('event_date'),
  datePrecision: text('date_precision').default('unknown').notNull(),
  circa: boolean('circa').default(false).notNull(),
  year: integer('year'),
  yearMin: integer('year_min'),
  yearMax: integer('year_max'),
  ...timestamps(),
});

export const timelineEventLinks = pgTable(
  'timeline_event_links',
  {
    id: id(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => timelineEvents.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id').notNull(),
    role: text('role'),
  },
  (t) => [uniqueIndex('timeline_links_uniq').on(t.eventId, t.targetType, t.targetId)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    title: text('title'),
    body: text('body'),
    targetType: text('target_type'),
    targetId: uuid('target_id'),
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.isRead, t.createdAt)],
);

// ---------------------------------------------------------------------------
// Derived search documents (rebuilt from canonical tables; never edited by hand)
// ---------------------------------------------------------------------------

export const searchDocuments = pgTable(
  'search_documents',
  {
    id: id(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    legacyId: text('legacy_id'),
    slug: text('slug'),
    title: text('title').notNull(),
    normalizedText: text('normalized_text').notNull(),
    popularity: integer('popularity').default(0).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('search_docs_entity_uniq').on(t.entityType, t.entityId),
    index('search_docs_title_idx').on(t.title),
  ],
);

