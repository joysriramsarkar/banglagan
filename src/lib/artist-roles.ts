/**
 * Controlled vocabulary for artist roles.
 * Role IDs are stored in the data; Bengali labels are rendered in the UI.
 */
export const ARTIST_ROLE_LABELS: Record<string, string> = {
  singer: 'কণ্ঠশিল্পী',
  composer: 'সুরকার',
  lyricist: 'গীতিকার',
  songwriter: 'গীতরচয়িতা',
  music_director: 'সংগীত পরিচালক',
  musician: 'সংগীতশিল্পী',
  poet: 'কবি',
  writer: 'লেখক',
  reciter: 'আবৃত্তিকার',
  dancer: 'নৃত্যশিল্পী',
  actor: 'অভিনয়শিল্পী',
  director: 'পরিচালক',
  producer: 'প্রযোজক',
  presenter: 'উপস্থাপক',
  journalist: 'সাংবাদিক',
  academic: 'শিক্ষাবিদ',
  linguist: 'ভাষাবিদ',
  researcher: 'গবেষক',
  philosopher: 'দার্শনিক',
  social_reformer: 'সমাজ সংস্কারক',
  freedom_fighter: 'স্বাধীনতা সংগ্রামী',
  politician: 'রাজনীতিবিদ',
  lawyer: 'আইনজীবী',
  monk: 'সন্ন্যাসী',
  entrepreneur: 'উদ্যোক্তা',
  architect: 'স্থপতি',
  civil_servant: 'সরকারি কর্মকর্তা',
  soldier: 'সৈনিক',
  activist: 'কর্মী',
};

export const ARTIST_ROLE_ORDER: string[] = [
  'singer', 'composer', 'lyricist', 'songwriter', 'music_director', 'musician',
  'poet', 'writer', 'reciter', 'dancer', 'actor', 'director', 'producer', 'presenter',
  'journalist', 'academic', 'linguist', 'researcher', 'philosopher',
  'social_reformer', 'freedom_fighter', 'politician', 'lawyer', 'monk',
  'entrepreneur', 'architect', 'civil_servant', 'soldier', 'activist',
];

export function artistRoleLabel(role: string): string {
  return ARTIST_ROLE_LABELS[role] || role;
}

/** Sorts roles by the vocabulary order and maps them to Bengali labels. */
export function artistRoleLabels(roles: string[] | undefined | null, limit?: number): string[] {
  if (!roles || roles.length === 0) return [];
  const sorted = [...new Set(roles)].sort(
    (a, b) => (ARTIST_ROLE_ORDER.indexOf(a) + 1 || 999) - (ARTIST_ROLE_ORDER.indexOf(b) + 1 || 999)
  );
  const labels = sorted.map(artistRoleLabel);
  return typeof limit === 'number' ? labels.slice(0, limit) : labels;
}
