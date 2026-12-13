# ডেটাবেস (Neon PostgreSQL)

বাংলাগানের মূল ডেটাবেস এখন **Neon (PostgreSQL 18)**। স্কিমা Drizzle ORM দিয়ে
কোড আকারে রাখা আছে (`src/db/schema.ts`), মাইগ্রেশন `drizzle/` ফোল্ডারে।

## কমান্ড

```bash
npm run db:generate   # স্কিমা বদলালে নতুন মাইগ্রেশন SQL তৈরি
npm run db:migrate    # Neon-এ মাইগ্রেশন প্রয়োগ (direct/unpooled সংযোগে)
npm run db:import     # src/data/v2/*.json থেকে ডেটা ইমপোর্ট (খালি DB-তে)
npm run db:import -- --force   # সব টেবিল মুছে আবার ইমপোর্ট (শুধু dev/seed-এ)
npm run db:check      # read-only ইন্টেগ্রিটি যাচাই
npm run db:studio     # Drizzle Studio (ব্রাউজারে টেবিল দেখা)
```

সংযোগ: `.env.local`-এ `DATABASE_URL` (pooled — অ্যাপের জন্য) ও
`DATABASE_URL_UNPOOLED` (direct — মাইগ্রেশনের জন্য)। দুটোই gitignore-এ থাকে,
কখনো কমিট করবেন না।

## অ্যাপ কীভাবে ডেটা পড়ে

- `src/services/v2-database.ts` — প্রাথমিক বাস্তবায়ন। Neon থেকে normalized
  টেবিল পড়ে পুরনো DTO আকারে (`WorkV2`, `ArtistV2`, ...) সাজিয়ে দেয়, তাই
  পেজ/API বদলাতে হয়নি। ক্যাটালগ ৬০ সেকেন্ড in-memory cache থাকে।
- `src/services/v2-json-data.ts` — আগের JSON-ভিত্তিক বাস্তবায়ন, এখন শুধু
  fallback: DB কনফিগার না থাকলে, মাইগ্রেট না হলে, বা সাময়িক বিফল হলে সাইট
  JSON থেকে চলতে থাকে। Contribution তখন মেমরিতে থাকে (হারাতে পারে)।
- Contribution এখন স্থায়ী: `contributions` টেবিলে pending অবস্থায় জমা হয়।

## স্কিমার মূলনীতি

- **Work ≠ Recording ≠ Release** — রচনা, পরিবেশনা, প্রকাশনা আলাদা টেবিল
  (MusicBrainz মডেল)। নতুন ফিচার = নতুন join টেবিল, মূল টেবিলে বদল নয়।
- **অ্যারে কলাম নেই** — `lyricist[]`, `genre[]`, `source_ids[]`-এর বদলে
  `work_credits`, `work_genres`, `citations` ইত্যাদি join টেবিল।
- **অনিশ্চিত তারিখ** — `*_date + *_date_precision + *_circa + *_year_min/max`।
  ভুয়া placeholder তারিখ (2000 সাল) কখনো তথ্য হিসেবে জমা হয় না।
- **UUID primary key**, পাবলিক পরিচয় `legacy_id` (WORK000001...)। বাংলা slug
  কখনো key নয়; পুরনো slug `slug_history`-তে থাকে, ফলে পুরনো লিঙ্ক বাঁচে।
- JSONB শুধু: contribution প্রস্তাব, revision diff, লিরিক্সের stanza-কাঠামো।
- রোমান লিপ্যন্তর সবসময় `kind='roman_search'` অ্যালিয়াস — সার্চে মেলে,
  নাম হিসেবে কখনো দেখায় না।

## টেবিল মানচিত্র (৫৯টি)

- **রেফারেন্স:** `languages`, `places`, `credit_roles`, `instruments`, `roles`
- **শিল্পী:** `artists`, `artist_aliases`, `artist_roles`, `artist_relationships`
- **ঘরানা/শ্রেণি:** `genres` (parent + merged_into), `genre_aliases`,
  `taxonomy_vocabularies`, `taxonomy_terms` (পর্যায়/বিষয়/রাগ/তাল)
- **রচনা:** `works`, `work_aliases`, `work_credits`, `work_genres`,
  `work_terms`, `work_relationships`
- **রেকর্ডিং/প্রকাশনা:** `recordings`, `recording_aliases`, `recording_works`,
  `recording_credits`, `labels`, `release_groups`, `releases`,
  `release_recordings`, `release_credits`, `films`, `film_credits`,
  `film_recordings`
- **লিরিক্স/স্বত্ব:** `lyrics`, `lyrics_credits`, `rights`
- **উৎস/প্রমাণ:** `sources`, `citations` (কোন তথ্য কোন উৎসের), 
  `external_identifiers`, `external_links`, `media_assets`, `entity_media`,
  `slug_history`, `import_batches`
- **সম্পাদনা:** `users`, `user_roles`, `contributions`, `revisions`,
  `reports`, `takedown_requests`
- **ভবিষ্যৎ ফিচারের জন্য তৈরি:** `favorites`, `follows`, `playlists`,
  `playlist_items`, `reviews`, `collections`, `collection_items`,
  `timeline_events`, `timeline_event_links`, `notifications`
- **উৎপন্ন (derived):** `search_documents` — বাংলা + রোমান + credit + প্রথম
  লাইন দিয়ে তৈরি সার্চ-পাঠ্য, `pg_trgm` GIN index সহ। হাতে সম্পাদনা নয়।

## ইমপোর্টে যেসব ডেটা-সমস্যা ঠিক করা হয়েছে

1. ডুপ্লিকেট ঘরানা মার্জ: `নজরুল গীতি` → canonical `নজরুলগীতি`-র alias
   (`getWorksByGenre('নজরুল গীতি')` এখন ১০৯টি গান ফেরত দেয়)।
2. Placeholder সাল/তারিখ (2000 / 2000-01-01) বাদ — `db:check`-এ গণনা ০।
3. কোডে হার্ডকোড করা যাচাইকৃত সাল/জন্মতারিখ এখন ডেটা হিসেবে ইমপোর্ট হয়।
4. একই Wikidata/MusicBrainz ID একাধিক শিল্পীর গায়ে থাকা ২০টি ডুপ্লিকেট
   বাদ গেছে (প্রথমটি রাখা হয়েছে) — মূল JSON-এ এগুলো দেখে ঠিক করা উচিত।
5. এমবেডেড `revision_history` অ্যারে → `revisions` টেবিলে ৬,৩৫৭টি সারি।

## যাচাইকৃত অবস্থা (প্রথম মাইগ্রেশন)

`npm run db:check` — works ১,৮৩৯, artists ৮৪৩, recordings ১,৮৩৮,
lyrics ১,৮৩৮, canonical genres ১৬, work_credits ৩,৬৭৬, citations ২,৬৯৮,
সব hard check পাস। `npm run typecheck` ও `npm run build` পাস; production
সার্ভারে home/song/genres/timeline/sitemap ও `/api/v2/*` smoke test পাস।

## সিদ্ধান্ত ও সীমাবদ্ধতা

- প্রোভাইডার বদল (Supabase/Cloud SQL/নিজস্ব Postgres) চাইলে `pg_dump` দিয়েই
  সম্ভব — স্কিমা provider-নির্দিষ্ট ফিচারে আটকানো নয় (শুধু `pg_trgm` +
  `pgcrypto` এক্সটেনশন, যা সব Postgres-এ পাওয়া যায়)।
- সার্চ এখন Postgres `pg_trgm` + `search_documents` দিয়ে চলে। ডেটা
  লক্ষাধিক হলে Typesense/Meilisearch `search_documents` থেকে sync করে বসবে;
  মূল স্কিমা বদলাবে না।
- পুরনো `dataconnect/` (Firebase Data Connect-এর কমেন্ট-করা উদাহরণ) ও
  অব্যবহৃত `mongodb` প্যাকেজ সরিয়ে দেওয়া হয়েছে — এখন একটাই ডেটাবেস।
- ব্যাকআপ: Neon branch/snapshot ছাড়াও নিয়মিত `pg_dump` আলাদা জায়গায়
  রাখুন (DATABASE_URL_UNPOOLED দিয়ে)।
