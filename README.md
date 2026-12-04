# বাংলাগান (BanglaGan)

বাংলা গানের একটি ডিজিটাল সংগ্রহশালা — গান, শিল্পী, সুরকার, গীতিকার, ঘরানা ও সময়রেখা এক জায়গায়।

## ফিচার

- **গানের সংগ্রহ** — শিরোনাম/অর্থ অনুযায়ী গান ব্রাউজ ও সার্চ।
- **শিল্পী, সুরকার, গীতিকার** — আলাদা প্রোফাইল ও তাদের কাজ।
- **ঘরানা** — ঘরানা অনুযায়ী গান দেখার সুবিধা।
- **সময়রেখা** — বাংলা গানের ইতিহাস-ভিত্তিক সময়রেখা।
- **অনুসন্ধান** — ইনডেক্সড সার্চ (`src/data/v2/search-index.json`)।
- **অবদান** — নতুন গান/তথ্য জমা দেওয়ার ফর্ম।

## প্রযুক্তি

- Next.js 15 (App Router) + React 18 + TypeScript
- Tailwind CSS + Radix UI / shadcn-ui
- ফাইল-ভিত্তিক ডেটা: `src/data/v2/*.json`
- Firebase/Genkit ডিপেন্ডেন্সি ঐচ্ছিক ইন্টিগ্রেশনের জন্য

## চালানো

```bash
npm install
npm run dev        # http://localhost:9002
npm run build
npm run typecheck
```

## ডেটা

```
src/data/v2/
  works.json        # গান/রচনা
  lyrics.json       # লিরিক্স
  artists.json      # শিল্পী
  recordings.json   # রেকর্ডিং
  genres.json       # ঘরানা
  search-index.json # সার্চ ইনডেক্স
  stats.json        # পরিসংখ্যান
```

## রুট

`/songs`, `/song/[slug]`, `/artists`, `/composers`, `/lyricists`, `/genres`, `/timeline`, `/search`, `/contribute`

## লাইসেন্স

ডেটা/কোডের লাইসেন্স `LICENSE` ফাইলে (CC0 1.0) দেখুন। গানের মূল স্বত্ব সংশ্লিষ্ট শিল্পী/স্বত্বাধিকারীদের।
