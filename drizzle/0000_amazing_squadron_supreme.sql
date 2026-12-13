-- BanglaGan catalogue schema (initial migration).
-- Extensions: pgcrypto for gen_random_uuid(), pg_trgm for fuzzy/Bengali
-- trigram search over normalized text. Both are available on Neon and on
-- any stock PostgreSQL, keeping the schema provider-portable.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
--> statement-breakpoint
CREATE TABLE "artist_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"artist_id" uuid NOT NULL,
	"alias" text NOT NULL,
	"normalized" text NOT NULL,
	"script" text,
	"kind" text DEFAULT 'alternate' NOT NULL,
	"is_display" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "artist_relationships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_artist_id" uuid NOT NULL,
	"to_artist_id" uuid NOT NULL,
	"type" text NOT NULL,
	"start_year" integer,
	"end_year" integer,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "artist_roles" (
	"artist_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	CONSTRAINT "artist_roles_artist_id_role_id_pk" PRIMARY KEY("artist_id","role_id")
);
--> statement-breakpoint
CREATE TABLE "artists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"slug" text NOT NULL,
	"type" text DEFAULT 'person' NOT NULL,
	"name_bn" text NOT NULL,
	"gender" text,
	"birth_date" date,
	"birth_date_precision" text DEFAULT 'unknown' NOT NULL,
	"birth_circa" boolean DEFAULT false NOT NULL,
	"birth_year" integer,
	"birth_year_min" integer,
	"birth_year_max" integer,
	"death_date" date,
	"death_date_precision" text DEFAULT 'unknown' NOT NULL,
	"death_circa" boolean DEFAULT false NOT NULL,
	"death_year" integer,
	"death_year_min" integer,
	"death_year_max" integer,
	"birth_place_id" uuid,
	"death_place_id" uuid,
	"bio" text,
	"disambiguation" text,
	"merged_into_id" uuid,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "artists_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "artists_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "citations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"field_name" text,
	"locator" text,
	"quote" text,
	"confidence" text,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collection_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"collection_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"curator_user_id" uuid,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collections_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "contributions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"type" text NOT NULL,
	"target_type" text,
	"target_id" uuid,
	"target_legacy_id" text,
	"proposed_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"contributor_user_id" uuid,
	"contributor_name" text NOT NULL,
	"contributor_email" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewer_id" uuid,
	"review_notes" text,
	"notes" text,
	"applied_revision_id" uuid,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contributions_legacy_id_unique" UNIQUE("legacy_id")
);
--> statement-breakpoint
CREATE TABLE "credit_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"label_bn" text,
	"label_en" text,
	"applies_to" text DEFAULT 'all' NOT NULL,
	"sort_order" integer DEFAULT 999 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_roles_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "entity_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"media_asset_id" uuid NOT NULL,
	"role" text DEFAULT 'primary_image' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "external_identifiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"system" text NOT NULL,
	"value" text NOT NULL,
	"url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "external_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"url" text NOT NULL,
	"external_id" text,
	"version" text,
	"is_official" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favorites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "film_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"film_id" uuid NOT NULL,
	"artist_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"credit_order" integer DEFAULT 0 NOT NULL,
	"character_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "film_recordings" (
	"film_id" uuid NOT NULL,
	"recording_id" uuid NOT NULL,
	"sequence" integer,
	"context" text,
	CONSTRAINT "film_recordings_film_id_recording_id_pk" PRIMARY KEY("film_id","recording_id")
);
--> statement-breakpoint
CREATE TABLE "films" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"slug" text NOT NULL,
	"title_bn" text NOT NULL,
	"year" integer,
	"year_precision" text DEFAULT 'unknown' NOT NULL,
	"country_code" text,
	"language_id" uuid,
	"synopsis" text,
	"soundtrack_release_id" uuid,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "films_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "films_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"artist_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "genre_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"genre_id" uuid NOT NULL,
	"alias" text NOT NULL,
	"normalized" text NOT NULL,
	"kind" text DEFAULT 'alternate' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "genres" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"slug" text NOT NULL,
	"name_bn" text NOT NULL,
	"category" text,
	"description" text,
	"parent_id" uuid,
	"merged_into_id" uuid,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "genres_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "genres_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "import_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_name" text NOT NULL,
	"source_file" text,
	"checksum" text,
	"record_count" integer,
	"status" text DEFAULT 'completed' NOT NULL,
	"notes" text,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "instruments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text,
	"category" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "instruments_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "labels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"founded_year" integer,
	"dissolved_year" integer,
	"parent_label_id" uuid,
	"country_code" text,
	"website" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "labels_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "languages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"code" text NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text,
	"cultural_region" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "languages_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "languages_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "lyrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"work_id" uuid,
	"recording_id" uuid,
	"language_id" uuid,
	"script" text DEFAULT 'Bengali' NOT NULL,
	"version_label" text,
	"text" text NOT NULL,
	"first_line" text,
	"structure" jsonb,
	"transcription_status" text DEFAULT 'transcribed' NOT NULL,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lyrics_legacy_id_unique" UNIQUE("legacy_id")
);
--> statement-breakpoint
CREATE TABLE "lyrics_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lyrics_id" uuid NOT NULL,
	"artist_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"credit_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text DEFAULT 'image' NOT NULL,
	"storage_provider" text DEFAULT 'external' NOT NULL,
	"bucket" text,
	"storage_key" text,
	"external_url" text,
	"mime_type" text,
	"size_bytes" bigint,
	"width" integer,
	"height" integer,
	"duration_ms" integer,
	"checksum" text,
	"alt_text" text,
	"credit" text,
	"license" text,
	"source_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text,
	"body" text,
	"target_type" text,
	"target_id" uuid,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "places" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text,
	"country_code" text,
	"region" text,
	"district" text,
	"historical_name" text,
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "playlist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"playlist_id" uuid NOT NULL,
	"recording_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "playlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "playlists_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "recording_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recording_id" uuid NOT NULL,
	"alias" text NOT NULL,
	"normalized" text NOT NULL,
	"script" text,
	"kind" text DEFAULT 'alternate' NOT NULL,
	"is_display" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recording_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recording_id" uuid NOT NULL,
	"artist_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"instrument_id" uuid,
	"credit_order" integer DEFAULT 0 NOT NULL,
	"credited_as" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recording_works" (
	"recording_id" uuid NOT NULL,
	"work_id" uuid NOT NULL,
	"sequence" integer DEFAULT 1 NOT NULL,
	"is_primary" boolean DEFAULT true NOT NULL,
	CONSTRAINT "recording_works_recording_id_work_id_pk" PRIMARY KEY("recording_id","work_id")
);
--> statement-breakpoint
CREATE TABLE "recordings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"language_id" uuid,
	"duration_ms" integer,
	"recorded_date" date,
	"recorded_date_precision" text DEFAULT 'unknown' NOT NULL,
	"recorded_circa" boolean DEFAULT false NOT NULL,
	"recorded_year" integer,
	"release_date" date,
	"release_date_precision" text DEFAULT 'unknown' NOT NULL,
	"release_circa" boolean DEFAULT false NOT NULL,
	"release_year" integer,
	"recording_type" text DEFAULT 'studio' NOT NULL,
	"isrc" text,
	"place_id" uuid,
	"notes" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recordings_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "recordings_slug_unique" UNIQUE("slug"),
	CONSTRAINT "recordings_isrc_unique" UNIQUE("isrc"),
	CONSTRAINT "recordings_duration_check" CHECK ("recordings"."duration_ms" IS NULL OR "recordings"."duration_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "release_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"release_id" uuid NOT NULL,
	"artist_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"credit_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "release_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"group_type" text DEFAULT 'album' NOT NULL,
	"first_release_year" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "release_groups_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "release_recordings" (
	"release_id" uuid NOT NULL,
	"recording_id" uuid NOT NULL,
	"disc_number" integer DEFAULT 1 NOT NULL,
	"track_number" integer,
	CONSTRAINT "release_recordings_release_id_recording_id_pk" PRIMARY KEY("release_id","recording_id")
);
--> statement-breakpoint
CREATE TABLE "releases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"type" text DEFAULT 'album' NOT NULL,
	"release_date" date,
	"release_date_precision" text DEFAULT 'unknown' NOT NULL,
	"release_circa" boolean DEFAULT false NOT NULL,
	"release_year" integer,
	"label_id" uuid,
	"release_group_id" uuid,
	"catalog_number" text,
	"barcode" text,
	"country_code" text,
	"language_id" uuid,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "releases_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "releases_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_user_id" uuid,
	"reporter_name" text,
	"reporter_email" text,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"details" text,
	"status" text DEFAULT 'open' NOT NULL,
	"handled_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"rating" integer,
	"title" text,
	"body" text,
	"moderation_status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_rating_check" CHECK ("reviews"."rating" IS NULL OR ("reviews"."rating" >= 1 AND "reviews"."rating" <= 5))
);
--> statement-breakpoint
CREATE TABLE "revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"revision_number" integer,
	"actor_user_id" uuid,
	"actor_name" text,
	"action" text NOT NULL,
	"diff" jsonb,
	"snapshot" jsonb,
	"reason" text,
	"contribution_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_type" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"right_type" text DEFAULT 'lyrics' NOT NULL,
	"status" text DEFAULT 'unknown' NOT NULL,
	"holder_artist_id" uuid,
	"holder_label_id" uuid,
	"holder_name" text,
	"territory" text,
	"valid_from_year" integer,
	"valid_until_year" integer,
	"license" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"code" text PRIMARY KEY NOT NULL,
	"name_bn" text,
	"name_en" text,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "search_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"legacy_id" text,
	"slug" text,
	"title" text NOT NULL,
	"normalized_text" text NOT NULL,
	"popularity" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "slug_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"publisher" text,
	"year" integer,
	"url" text,
	"isbn" text,
	"doi" text,
	"archive_url" text,
	"accessed_at" date,
	"reliability" text DEFAULT 'medium' NOT NULL,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sources_legacy_id_unique" UNIQUE("legacy_id")
);
--> statement-breakpoint
CREATE TABLE "takedown_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claimant_name" text NOT NULL,
	"claimant_email" text,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"right_type" text,
	"claim_details" text,
	"status" text DEFAULT 'open' NOT NULL,
	"handled_by" uuid,
	"resolution" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taxonomy_terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vocabulary_id" uuid NOT NULL,
	"parent_id" uuid,
	"slug" text NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taxonomy_vocabularies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name_bn" text,
	"name_en" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "taxonomy_vocabularies_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "timeline_event_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"role" text
);
--> statement-breakpoint
CREATE TABLE "timeline_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"event_type" text,
	"event_date" date,
	"date_precision" text DEFAULT 'unknown' NOT NULL,
	"circa" boolean DEFAULT false NOT NULL,
	"year" integer,
	"year_min" integer,
	"year_max" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "timeline_events_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"user_id" uuid NOT NULL,
	"role_code" text NOT NULL,
	CONSTRAINT "user_roles_user_id_role_code_pk" PRIMARY KEY("user_id","role_code")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_subject" text,
	"email" text,
	"display_name" text,
	"artist_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_auth_subject_unique" UNIQUE("auth_subject")
);
--> statement-breakpoint
CREATE TABLE "work_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_id" uuid NOT NULL,
	"alias" text NOT NULL,
	"normalized" text NOT NULL,
	"script" text,
	"kind" text DEFAULT 'alternate' NOT NULL,
	"is_display" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work_credits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_id" uuid NOT NULL,
	"artist_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"credit_order" integer DEFAULT 0 NOT NULL,
	"credited_as" text,
	"certainty" text DEFAULT 'confirmed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work_genres" (
	"work_id" uuid NOT NULL,
	"genre_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "work_genres_work_id_genre_id_pk" PRIMARY KEY("work_id","genre_id")
);
--> statement-breakpoint
CREATE TABLE "work_relationships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_id" uuid NOT NULL,
	"related_work_id" uuid NOT NULL,
	"type" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work_terms" (
	"work_id" uuid NOT NULL,
	"term_id" uuid NOT NULL,
	CONSTRAINT "work_terms_work_id_term_id_pk" PRIMARY KEY("work_id","term_id")
);
--> statement-breakpoint
CREATE TABLE "works" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legacy_id" text,
	"slug" text NOT NULL,
	"title_bn" text NOT NULL,
	"language_id" uuid,
	"work_type" text DEFAULT 'song' NOT NULL,
	"subtype" text,
	"composed_date" date,
	"composed_date_precision" text DEFAULT 'unknown' NOT NULL,
	"composed_circa" boolean DEFAULT false NOT NULL,
	"composed_year" integer,
	"composed_year_min" integer,
	"composed_year_max" integer,
	"year_accuracy" text,
	"description" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"publication_status" text DEFAULT 'published' NOT NULL,
	"data_origin" text DEFAULT 'manual' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "works_legacy_id_unique" UNIQUE("legacy_id"),
	CONSTRAINT "works_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "artist_aliases" ADD CONSTRAINT "artist_aliases_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artist_relationships" ADD CONSTRAINT "artist_relationships_from_artist_id_artists_id_fk" FOREIGN KEY ("from_artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artist_relationships" ADD CONSTRAINT "artist_relationships_to_artist_id_artists_id_fk" FOREIGN KEY ("to_artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artist_roles" ADD CONSTRAINT "artist_roles_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artist_roles" ADD CONSTRAINT "artist_roles_role_id_credit_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."credit_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artists" ADD CONSTRAINT "artists_birth_place_id_places_id_fk" FOREIGN KEY ("birth_place_id") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artists" ADD CONSTRAINT "artists_death_place_id_places_id_fk" FOREIGN KEY ("death_place_id") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artists" ADD CONSTRAINT "artists_merged_into_id_artists_id_fk" FOREIGN KEY ("merged_into_id") REFERENCES "public"."artists"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_curator_user_id_users_id_fk" FOREIGN KEY ("curator_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_contributor_user_id_users_id_fk" FOREIGN KEY ("contributor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entity_media" ADD CONSTRAINT "entity_media_media_asset_id_media_assets_id_fk" FOREIGN KEY ("media_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "film_credits" ADD CONSTRAINT "film_credits_film_id_films_id_fk" FOREIGN KEY ("film_id") REFERENCES "public"."films"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "film_credits" ADD CONSTRAINT "film_credits_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "film_credits" ADD CONSTRAINT "film_credits_role_id_credit_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."credit_roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "film_recordings" ADD CONSTRAINT "film_recordings_film_id_films_id_fk" FOREIGN KEY ("film_id") REFERENCES "public"."films"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "film_recordings" ADD CONSTRAINT "film_recordings_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "films" ADD CONSTRAINT "films_language_id_languages_id_fk" FOREIGN KEY ("language_id") REFERENCES "public"."languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "films" ADD CONSTRAINT "films_soundtrack_release_id_releases_id_fk" FOREIGN KEY ("soundtrack_release_id") REFERENCES "public"."releases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genre_aliases" ADD CONSTRAINT "genre_aliases_genre_id_genres_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genres" ADD CONSTRAINT "genres_parent_id_genres_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."genres"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genres" ADD CONSTRAINT "genres_merged_into_id_genres_id_fk" FOREIGN KEY ("merged_into_id") REFERENCES "public"."genres"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labels" ADD CONSTRAINT "labels_parent_label_id_labels_id_fk" FOREIGN KEY ("parent_label_id") REFERENCES "public"."labels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics" ADD CONSTRAINT "lyrics_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics" ADD CONSTRAINT "lyrics_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics" ADD CONSTRAINT "lyrics_language_id_languages_id_fk" FOREIGN KEY ("language_id") REFERENCES "public"."languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics_credits" ADD CONSTRAINT "lyrics_credits_lyrics_id_lyrics_id_fk" FOREIGN KEY ("lyrics_id") REFERENCES "public"."lyrics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics_credits" ADD CONSTRAINT "lyrics_credits_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lyrics_credits" ADD CONSTRAINT "lyrics_credits_role_id_credit_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."credit_roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_playlist_id_playlists_id_fk" FOREIGN KEY ("playlist_id") REFERENCES "public"."playlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlists" ADD CONSTRAINT "playlists_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_aliases" ADD CONSTRAINT "recording_aliases_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_credits" ADD CONSTRAINT "recording_credits_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_credits" ADD CONSTRAINT "recording_credits_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_credits" ADD CONSTRAINT "recording_credits_role_id_credit_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."credit_roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_credits" ADD CONSTRAINT "recording_credits_instrument_id_instruments_id_fk" FOREIGN KEY ("instrument_id") REFERENCES "public"."instruments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_works" ADD CONSTRAINT "recording_works_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_works" ADD CONSTRAINT "recording_works_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordings" ADD CONSTRAINT "recordings_language_id_languages_id_fk" FOREIGN KEY ("language_id") REFERENCES "public"."languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordings" ADD CONSTRAINT "recordings_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "release_credits" ADD CONSTRAINT "release_credits_release_id_releases_id_fk" FOREIGN KEY ("release_id") REFERENCES "public"."releases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "release_credits" ADD CONSTRAINT "release_credits_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "release_credits" ADD CONSTRAINT "release_credits_role_id_credit_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."credit_roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "release_recordings" ADD CONSTRAINT "release_recordings_release_id_releases_id_fk" FOREIGN KEY ("release_id") REFERENCES "public"."releases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "release_recordings" ADD CONSTRAINT "release_recordings_recording_id_recordings_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recordings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "releases" ADD CONSTRAINT "releases_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."labels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "releases" ADD CONSTRAINT "releases_release_group_id_release_groups_id_fk" FOREIGN KEY ("release_group_id") REFERENCES "public"."release_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "releases" ADD CONSTRAINT "releases_language_id_languages_id_fk" FOREIGN KEY ("language_id") REFERENCES "public"."languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_handled_by_users_id_fk" FOREIGN KEY ("handled_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisions" ADD CONSTRAINT "revisions_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisions" ADD CONSTRAINT "revisions_contribution_id_contributions_id_fk" FOREIGN KEY ("contribution_id") REFERENCES "public"."contributions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rights" ADD CONSTRAINT "rights_holder_artist_id_artists_id_fk" FOREIGN KEY ("holder_artist_id") REFERENCES "public"."artists"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rights" ADD CONSTRAINT "rights_holder_label_id_labels_id_fk" FOREIGN KEY ("holder_label_id") REFERENCES "public"."labels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "takedown_requests" ADD CONSTRAINT "takedown_requests_handled_by_users_id_fk" FOREIGN KEY ("handled_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "taxonomy_terms" ADD CONSTRAINT "taxonomy_terms_vocabulary_id_taxonomy_vocabularies_id_fk" FOREIGN KEY ("vocabulary_id") REFERENCES "public"."taxonomy_vocabularies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "taxonomy_terms" ADD CONSTRAINT "taxonomy_terms_parent_id_taxonomy_terms_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."taxonomy_terms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_event_links" ADD CONSTRAINT "timeline_event_links_event_id_timeline_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."timeline_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_code_roles_code_fk" FOREIGN KEY ("role_code") REFERENCES "public"."roles"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_aliases" ADD CONSTRAINT "work_aliases_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_credits" ADD CONSTRAINT "work_credits_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_credits" ADD CONSTRAINT "work_credits_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_credits" ADD CONSTRAINT "work_credits_role_id_credit_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."credit_roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_genres" ADD CONSTRAINT "work_genres_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_genres" ADD CONSTRAINT "work_genres_genre_id_genres_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genres"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_relationships" ADD CONSTRAINT "work_relationships_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_relationships" ADD CONSTRAINT "work_relationships_related_work_id_works_id_fk" FOREIGN KEY ("related_work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_terms" ADD CONSTRAINT "work_terms_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_terms" ADD CONSTRAINT "work_terms_term_id_taxonomy_terms_id_fk" FOREIGN KEY ("term_id") REFERENCES "public"."taxonomy_terms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "works" ADD CONSTRAINT "works_language_id_languages_id_fk" FOREIGN KEY ("language_id") REFERENCES "public"."languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "artist_aliases_uniq" ON "artist_aliases" USING btree ("artist_id","normalized","kind");--> statement-breakpoint
CREATE INDEX "artist_aliases_alias_idx" ON "artist_aliases" USING btree ("normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "artist_rel_uniq" ON "artist_relationships" USING btree ("from_artist_id","to_artist_id","type");--> statement-breakpoint
CREATE INDEX "artist_roles_role_idx" ON "artist_roles" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "artists_name_idx" ON "artists" USING btree ("name_bn");--> statement-breakpoint
CREATE INDEX "artists_type_idx" ON "artists" USING btree ("type");--> statement-breakpoint
CREATE INDEX "citations_target_idx" ON "citations" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "citations_source_idx" ON "citations" USING btree ("source_id");--> statement-breakpoint
CREATE UNIQUE INDEX "collection_items_uniq" ON "collection_items" USING btree ("collection_id","target_type","target_id");--> statement-breakpoint
CREATE INDEX "collection_items_target_idx" ON "collection_items" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "contributions_status_idx" ON "contributions" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "entity_media_entity_idx" ON "entity_media" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "external_ids_uniq" ON "external_identifiers" USING btree ("system","value");--> statement-breakpoint
CREATE INDEX "external_ids_entity_idx" ON "external_identifiers" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "external_links_uniq" ON "external_links" USING btree ("entity_type","entity_id","platform","url");--> statement-breakpoint
CREATE INDEX "external_links_entity_idx" ON "external_links" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "favorites_uniq" ON "favorites" USING btree ("user_id","target_type","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "follows_uniq" ON "follows" USING btree ("user_id","artist_id");--> statement-breakpoint
CREATE UNIQUE INDEX "genre_aliases_uniq" ON "genre_aliases" USING btree ("genre_id","normalized","kind");--> statement-breakpoint
CREATE INDEX "genre_aliases_alias_idx" ON "genre_aliases" USING btree ("normalized");--> statement-breakpoint
CREATE INDEX "genres_name_idx" ON "genres" USING btree ("name_bn");--> statement-breakpoint
CREATE INDEX "genres_parent_idx" ON "genres" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "lyrics_work_idx" ON "lyrics" USING btree ("work_id");--> statement-breakpoint
CREATE INDEX "lyrics_recording_idx" ON "lyrics" USING btree ("recording_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lyrics_credits_uniq" ON "lyrics_credits" USING btree ("lyrics_id","artist_id","role_id");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","is_read","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "playlist_items_rec_uniq" ON "playlist_items" USING btree ("playlist_id","recording_id");--> statement-breakpoint
CREATE INDEX "playlist_items_pos_idx" ON "playlist_items" USING btree ("playlist_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "recording_aliases_uniq" ON "recording_aliases" USING btree ("recording_id","normalized","kind");--> statement-breakpoint
CREATE INDEX "recording_credits_artist_idx" ON "recording_credits" USING btree ("artist_id","role_id");--> statement-breakpoint
CREATE INDEX "recording_credits_rec_idx" ON "recording_credits" USING btree ("recording_id","role_id");--> statement-breakpoint
CREATE INDEX "recording_works_work_idx" ON "recording_works" USING btree ("work_id");--> statement-breakpoint
CREATE INDEX "recordings_title_idx" ON "recordings" USING btree ("title");--> statement-breakpoint
CREATE UNIQUE INDEX "release_track_uniq" ON "release_recordings" USING btree ("release_id","disc_number","track_number");--> statement-breakpoint
CREATE INDEX "release_recordings_rec_idx" ON "release_recordings" USING btree ("recording_id");--> statement-breakpoint
CREATE INDEX "reviews_target_idx" ON "reviews" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "revisions_entity_idx" ON "revisions" USING btree ("entity_type","entity_id","created_at");--> statement-breakpoint
CREATE INDEX "rights_subject_idx" ON "rights" USING btree ("subject_type","subject_id");--> statement-breakpoint
CREATE UNIQUE INDEX "search_docs_entity_uniq" ON "search_documents" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "search_docs_title_idx" ON "search_documents" USING btree ("title");--> statement-breakpoint
CREATE UNIQUE INDEX "slug_history_uniq" ON "slug_history" USING btree ("entity_type","slug");--> statement-breakpoint
CREATE INDEX "slug_history_entity_idx" ON "slug_history" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "taxonomy_terms_uniq" ON "taxonomy_terms" USING btree ("vocabulary_id","slug");--> statement-breakpoint
CREATE INDEX "taxonomy_terms_vocab_idx" ON "taxonomy_terms" USING btree ("vocabulary_id");--> statement-breakpoint
CREATE UNIQUE INDEX "timeline_links_uniq" ON "timeline_event_links" USING btree ("event_id","target_type","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "work_aliases_uniq" ON "work_aliases" USING btree ("work_id","normalized","kind");--> statement-breakpoint
CREATE INDEX "work_aliases_alias_idx" ON "work_aliases" USING btree ("normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "work_credits_uniq" ON "work_credits" USING btree ("work_id","artist_id","role_id");--> statement-breakpoint
CREATE INDEX "work_credits_artist_idx" ON "work_credits" USING btree ("artist_id","role_id");--> statement-breakpoint
CREATE INDEX "work_credits_work_idx" ON "work_credits" USING btree ("work_id","role_id");--> statement-breakpoint
CREATE INDEX "work_genres_genre_idx" ON "work_genres" USING btree ("genre_id");--> statement-breakpoint
CREATE UNIQUE INDEX "work_rel_uniq" ON "work_relationships" USING btree ("work_id","related_work_id","type");--> statement-breakpoint
CREATE INDEX "work_terms_term_idx" ON "work_terms" USING btree ("term_id");--> statement-breakpoint
CREATE INDEX "works_title_idx" ON "works" USING btree ("title_bn");--> statement-breakpoint
CREATE INDEX "works_year_idx" ON "works" USING btree ("composed_year_min");--> statement-breakpoint
CREATE INDEX "works_lang_idx" ON "works" USING btree ("language_id");--> statement-breakpoint
-- Trigram indexes for fast fuzzy search over normalized Bengali/roman text.
CREATE INDEX search_documents_trgm_idx ON search_documents USING gin (normalized_text gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX works_title_trgm_idx ON works USING gin (title_bn gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX artists_name_trgm_idx ON artists USING gin (name_bn gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX lyrics_first_line_trgm_idx ON lyrics USING gin (first_line gin_trgm_ops);
