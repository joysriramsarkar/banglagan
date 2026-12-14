
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Cleans a string for use in slugs or general processing.
 * Converts to lowercase, normalizes, replaces spaces and problematic chars with hyphens.
 * @param str The string to clean.
 * @param defaultVal The default string to return if cleaning fails or input is invalid.
 * @returns The cleaned string, suitable for slugs, or the defaultVal.
 */
export function cleanString(str: string | undefined | null, defaultVal: string = 'unknown'): string {
  if (!str || typeof str !== 'string' || !str.trim()) {
    return defaultVal.toLowerCase().replace(/\s+/g, '-').replace(/-+/g, '-');
  }

  let cleaned = str
    .normalize('NFC') // Normalize Unicode
    .toLowerCase()    // Convert to lowercase
    .trim();

  // Replace common separators and some problematic characters with a single hyphen
  cleaned = cleaned.replace(/[\s_,\.;!\?"'\(\)\[\]\{\}&*+%#@\^~\\\/<>]+/g, '-');

  // Keep Bengali characters, English letters, numbers, and hyphens. Remove others.
  // \u0980-\u09FF is the Unicode range for Bengali characters.
  cleaned = cleaned.replace(/[^\u0980-\u09FFa-z0-9-]/g, '');

  // Consolidate multiple hyphens into a single hyphen
  cleaned = cleaned.replace(/-+/g, '-');

  // Remove leading or trailing hyphens
  cleaned = cleaned.replace(/^-+|-+$/g, '');

  return cleaned || defaultVal.toLowerCase().replace(/\s+/g, '-').replace(/-+/g, '-');
}


/**
 * Cleans a string for display purposes.
 * Removes soft hyphens, zero-width spaces. Replaces hyphens surrounded by spaces with a single space.
 * Removes trailing parenthetical notes (e.g., " (Live)"). Trims and normalizes multiple spaces to one.
 * This function does NOT convert to lowercase to preserve display casing.
 * @param str The string to clean.
 * @returns The cleaned string, or undefined if input is invalid/empty or results in junk.
 */
export function cleanDisplayString(str: string | undefined | null): string | undefined {
    if (!str || typeof str !== 'string' || !str.trim()) {
        return undefined;
    }
    let cleaned = str.normalize('NFC');

    cleaned = cleaned.replace(/[\u200B-\u200D\uFEFF\u00AD]/g, ''); // Remove zero-width spaces and soft hyphens
    // cleaned = cleaned.replace(/\s+-\s+/g, ' '); // Hyphens surrounded by spaces become a single space - this might be too aggressive for some names
    cleaned = cleaned.replace(/\s*\([^)]*\)\s*$/, ''); // Remove trailing parenthetical notes like (Live), (Remix)
    cleaned = cleaned.trim().replace(/\s+/g, ' '); // Trim and normalize multiple spaces to one

    // Specific problematic character sequence removals or replacements related to Bengali
    cleaned = cleaned.replace(/Ç/g, 'চ'); // Example: Correct specific mistyped characters if known

    if (cleaned === "" || cleaned === "ঃ" || cleaned === ":" || cleaned === "-" || cleaned === "undefined") {
        return undefined;
    }

    // Filter out strings that are only Bengali diacritics or isolated problematic characters
    if (cleaned.length === 1 && /^[\u0981-\u0983\u09BE-\u09C4\u09C7-\u09C8\u09CB-\u09CC\u09D7\u09BC\u09CD]$/.test(cleaned)) {
        return undefined;
    }
    // Avoid strings starting with a lone halant (common cleaning artifact)
    if (cleaned.startsWith('\u09CD')) return undefined;


    // Correct common misspellings or alternative forms for display
    const corrections: { [key: string]: string } = {
        'কাজী নজরুল ইসলম': 'কাজী নজরুল ইসলাম',
        'দ্বিজেন্দ্রলাল রয়': 'দ্বিজেন্দ্রলাল রায়',
        'আর ডি বর্মন': 'রাহুল দেববর্মণ',
        'আর. ডি. বর্মন': 'রাহুল দেববর্মণ',
        // 'বিভিন্ন বাউল': 'বিভিন্ন শিল্পী', // This is handled in the data processing step
        'সংগৃহিত': 'সংগৃহীত',
        'নিরেন্দ্রনাথ চক্রবর্তী': 'নীরেন্দ্রনাথ চক্রবর্তী',
        // 'অজানা': 'অজানা', // This might be too broad if "অজানা" is genuinely part of a name
        'অজানা গীতিকার': 'অজানা গীতিকার',
        'অজানা শিল্পী': 'অজানা শিল্পী',
        'অজানা সুরকার': 'অজানা সুরকার',
        'অজানা ধরণ': 'অজানা ধরণ',
        'মাহমুদুজ্জামান বাবু': 'মাহমুদুজ্জামান বাবু',
    };

    if (corrections[cleaned]) {
        cleaned = corrections[cleaned];
    }
    
    const problematicFragments = ["িন্দু", "ঁভূল", "িভিয়", "ঃ", ":", "-", "undefined"];
    if (problematicFragments.some(fragment => cleaned === fragment)) {
        return undefined;
    }

    return cleaned === "" ? undefined : cleaned;
}


/**
 * Cleans lyrics text for display. Removes problematic characters, normalizes horizontal spaces,
 * preserves multiple consecutive newlines, and removes stray hyphens.
 * @param text The lyrics string to clean.
 * @returns The cleaned lyrics string. Returns a default message if input is invalid/empty.
 */
export function cleanLyricsForDisplay(text: string | undefined | null): string {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return 'গানের কথা পাওয়া যায়নি';
  }

  let cleanedText = text
    .normalize('NFC')
    .replace(/\u00AD/g, '') // Remove soft hyphens
    .replace(/[\u200B-\u200D\uFEFF]/g, ''); // Remove zero-width spaces

  cleanedText = cleanedText.replace(/\r\n/g, '\n'); // Normalize CRLF to LF

  // Preserve multiple newlines correctly by first marking them
  const newlinePlaceholder = '___NEWLINE_PLACEHOLDER___';
  cleanedText = cleanedText.replace(/\n(\s*\n)+/g, (match) => {
    const newlineCount = (match.match(/\n/g) || []).length;
    return `\n${newlinePlaceholder.repeat(newlineCount - 1)}\n`;
  });
  
  cleanedText = cleanedText
    .split('\n')
    .map(line => line
        .replace(/[ \t]+/g, ' ') // Normalize horizontal spacing to single space
        .trim() // Trim leading/trailing spaces from each line
    )
    .join('\n');

  // Restore multiple newlines
  cleanedText = cleanedText.replace(new RegExp(newlinePlaceholder, 'g'), '\n');

  // Remove spaces at the beginning of a line if they somehow re-appeared or were part of placeholder logic
  cleanedText = cleanedText.replace(/^\s+/gm, '');

  // Remove isolated hyphens on a line if they are the only content of the line
  // And remove lines that are just "---" or similar
  cleanedText = cleanedText.split('\n').map(line => {
    const trimmedLine = line.trim();
    if (trimmedLine === '-' || trimmedLine.match(/^--+$/)) {
      return '';
    }
    return line; // Keep original line if not just hyphens
  }).join('\n');


  // Final trim of the whole block
  cleanedText = cleanedText.trim();

  // Ensure lines are not just whitespace and filter out empty lines that might result from cleaning
  cleanedText = cleanedText.split('\n').filter(line => line.trim().length > 0).join('\n');


  return cleanedText || 'গানের কথা পাওয়া যায়নি';
}

/**
 * Creates a Bengali-only URL slug. Words are joined with underscores so the
 * link itself reads like the Bengali name, e.g. `রবীন্দ্রনাথ_ঠাকুর`.
 * Non-Bengali characters (punctuation, latin letters, etc.) are treated as
 * separators and removed.
 */
export const bengaliUrlSlug = (text: string | undefined | null): string => {
  if (!text || typeof text !== 'string') return '';
  const normalized = text.normalize('NFC').trim();
  if (!normalized) return '';
  return normalized
    .replace(/[^\u0980-\u09FF0-9]+/gu, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
};

/**
 * Bengali → Latin phonetic transliteration used ONLY for search aliases.
 * Nothing produced here is ever shown as a song/artist name on the site.
 */
const ROMAN_CONSONANTS: Record<string, string> = {
  'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
  'চ': 'ch', 'ছ': 'ch', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
  'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
  'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
  'প': 'p', 'ফ': 'ph', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
  'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh',
  'স': 's', 'হ': 'h', 'য়': 'y', 'ড়': 'r', 'ঢ়': 'r', 'ৎ': 't',
};

const ROMAN_VOWELS: Record<string, string> = {
  'অ': 'a', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u',
  'ঋ': 'ri', 'ৠ': 'ri', 'ঌ': 'li', 'ৡ': 'li',
  'এ': 'e', 'ঐ': 'ai', 'ও': 'o', 'ঔ': 'au',
};

const ROMAN_SIGNS: Record<string, string> = {
  'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ে': 'e',
  'ৈ': 'ai', 'ো': 'o', 'ৌ': 'au', 'ৃ': 'ri',
  'ং': 'ng', 'ঃ': 'h', 'ঁ': 'n',
};

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

// Placeholder for the inherent "a" of a consonant. It is stripped at the end
// of a word so `আমার` → `amar` (not `amara`), while `বাংলা` → `bangla`.
const INHERENT_A = '\u0001';

// `ড়`, `ঢ়` and `য়` are often stored as a base letter plus a nukta (়).
function romanConsonantAt(chars: string[], index: number): { base: string; extra: number } | null {
  const ch = chars[index];
  if (!ch) return null;
  if (chars[index + 1] === '়') {
    if (ch === 'য') return { base: 'y', extra: 1 };
    if (ch === 'ড' || ch === 'ঢ') return { base: 'r', extra: 1 };
  }
  return ROMAN_CONSONANTS[ch] ? { base: ROMAN_CONSONANTS[ch], extra: 0 } : null;
}

export const romanizeBengaliForSearch = (
  text: string | undefined | null,
  options?: { aAsO?: boolean }
): string => {
  if (!text || typeof text !== 'string') return '';
  const chars = Array.from(text.normalize('NFC'));
  let out = '';

  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];

    const consonant = romanConsonantAt(chars, i);
    if (consonant) {
      const { base, extra } = consonant;
      // য inside a conjunct is the glide "y" (ধ্যান → dhyan), not "j".
      const isConjunctY = ch === 'য' && chars[i - 1] === '্';
      // ঙ inside a conjunct is "n" (তীর্থঙ্কর → tirthankar, অঙ্ক → ank).
      const isConjunctNg = ch === 'ঙ' && chars[i + 1] === '্';
      // ব after স/দ/জ inside a conjunct is the glide "w" (স্বপন → swapan,
      // দ্বিজেন্দ্রলাল → dwijendralal), but শব্দ keeps "b".
      const isConjunctW = ch === 'ব' && chars[i - 1] === '্' && ['স', 'দ', 'জ'].includes(chars[i - 2]);
      out += isConjunctY ? 'y' : isConjunctNg ? 'n' : isConjunctW ? 'w' : base;
      i += 1 + extra;
      const next = chars[i];

      if (next === '্') {
        // Conjunct: drop this consonant's inherent vowel and move on to the
        // next consonant. The vowel, if any, belongs after the *last*
        // consonant of the cluster (e.g. অঞ্জন → anjan, not anjn).
        i++;
        continue;
      }

      if (next === 'ং' || next === 'ঃ' || next === 'ঁ') {
        // Anusvara / visarga / candrabindu occupy the vowel slot, but the
        // inherent vowel is still pronounced (সংগীত → sangit).
        out += INHERENT_A + ROMAN_SIGNS[next];
        i++;
        continue;
      }

      if (next && ROMAN_SIGNS[next] !== undefined) {
        out += ROMAN_SIGNS[next];
        i++;
        continue;
      }

      out += INHERENT_A;
      continue;
    }

    if (ch === 'অ' && options?.aAsO) {
      out += 'o';
      i++;
      continue;
    }
    if (ROMAN_VOWELS[ch] !== undefined) {
      out += ROMAN_VOWELS[ch];
      i++;
      continue;
    }
    if (ROMAN_SIGNS[ch] !== undefined) {
      out += ROMAN_SIGNS[ch];
      i++;
      continue;
    }
    if (ch === '্') {
      i++;
      continue;
    }
    if (BENGALI_DIGITS[ch] !== undefined) {
      out += BENGALI_DIGITS[ch];
      i++;
      continue;
    }
    if (/[a-z]/i.test(ch)) {
      out += ch.toLowerCase();
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      out += ' ';
      i++;
      continue;
    }
    i++;
  }

  return out
    .replace(new RegExp(`${INHERENT_A}(?=\\s|$)`, 'g'), '')
    .replace(new RegExp(INHERENT_A, 'g'), 'a')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Common roman typing variants (Bengali অ is often typed as "a" or "o"). */
export const romanVariantsForSearch = (text: string | undefined | null): string[] => {
  if (!text || !text.trim()) return [];
  return Array.from(new Set([
    romanizeBengaliForSearch(text),
    romanizeBengaliForSearch(text, { aAsO: true }),
  ].filter(Boolean)));
};

/** Decodes a Next.js dynamic route param (non-ASCII params may arrive encoded). */
export const decodeSlugParam = (value: string): string => {
  if (!value) return '';
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    // Already decoded
  }
  return decoded.normalize('NFC').trim().replace(/\s+/g, '_').toLowerCase();
};

/** Normalizes a search query for matching (keeps Bengali and Latin letters). */
export const normalizeSearchQuery = (query: string): string => {
  if (!query || typeof query !== 'string') return '';
  return query
    .normalize('NFC')
    .toLowerCase()
    // Keep letters, combining marks (Bengali vowel signs are marks), numbers, spaces
    .replace(/[^\p{L}\p{M}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Creates a URL-friendly slug from the display name. Kept for the legacy
 * song database; all v2 links are generated with `bengaliUrlSlug`.
 */
export const createSlug = (title?: string, artist?: string, uniqueId?: string | number): string => {
  const fromTitle = bengaliUrlSlug(title);
  if (fromTitle) return fromTitle;
  const idStr = String(uniqueId || `fallback-id-${Date.now()}`);
  return bengaliUrlSlug(idStr) || idStr.toLowerCase();
};


/**
 * Converts a number or string containing Arabic numerals to Bengali numerals.
 * @param num The number or string to convert.
 * @returns A string with Bengali numerals. Returns an empty string if input is undefined or null.
 */
export const toBengaliNumerals = (num: number | string | undefined | null): string => {
  if (num === undefined || num === null) return '';
  const numStr = String(num);
  const bengaliDigits: { [key: string]: string } = {
    '0': '০',
    '1': '১',
    '2': '২',
    '3': '৩',
    '4': '৪',
    '5': '৫',
    '6': '৬',
    '7': '৭',
    '8': '৮',
    '9': '৯',
  };
  return numStr.replace(/[0-9]/g, (digit) => bengaliDigits[digit] || digit);
};
