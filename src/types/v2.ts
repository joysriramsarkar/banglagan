export interface WorkV2 {
  id: string;
  uuid?: string;
  title_bn: string;
  title_en?: string; // roman search alias only — never displayed as the song name
  slug: string;
  alias_slugs?: string[]; // legacy roman/ID links, kept so old URLs still resolve
  language: string;
  type: string;
  subtype?: string;
  genre: string[];
  lyricist: string[];
  lyricist_name?: string;
  composer: string[];
  composer_name?: string;
  year?: number | null;
  year_accuracy?: string | null;
  lyrics_id?: string | null;
  lyrics_preview?: string | null;
  copyright_status?: 'public' | 'restricted' | 'pending_review' | 'expired';
  subjects?: string[];
  parjaay?: {
    category: string;
    sub_category?: string | null;
  } | null;
  tags?: string[];
  recording_ids: string[];
  source_ids: string[];
  verification_status: string;
  data_origin: string;
  created_at: string;
  updated_at: string;
  revision_history?: Array<{
    date: string;
    editor: string;
    action: string;
    detail?: string;
  }>;
}

export interface ArtistV2 {
  id: string;
  uuid?: string;
  name_bn: string;
  name_en?: string; // roman search alias only — never displayed as the artist name
  slug?: string;
  aliases?: string[];
  type: 'person' | 'group' | 'organization';
  gender?: string | null;
  birth_date?: string | null;
  death_date?: string | null;
  roles: string[];
  bio?: string | null;
  image_url?: string | null;
  external_ids?: {
    musicbrainz?: string | null;
    wikidata?: string | null;
    spotify?: string | null;
    youtube_music?: string | null;
    wikipedia_bn?: string | null;
    wikipedia_en?: string | null;
  };
  source_ids: string[];
  verification_status: string;
  data_origin: string;
  created_at: string;
  updated_at: string;
}

export interface RecordingV2 {
  id: string;
  uuid?: string;
  work_id: string;
  title: string;
  title_en?: string;
  artists: string[];
  artist_names?: string[];
  duration_ms?: number | null;
  recording_date?: string | null;
  release_date?: string | null;
  genre?: string[];
  official_links?: Array<{
    platform: string;
    url: string;
    version?: string;
    is_official?: boolean;
  }>;
  source_ids: string[];
}

export interface LyricsV2 {
  id: string;
  uuid?: string;
  work_id?: string | null;
  recording_id?: string | null;
  language: string;
  text: string;
  text_preview?: string | null;
  copyright_status: 'public' | 'restricted' | 'pending_review' | 'expired';
  copyright_holder?: string | null;
  transcription_status: string;
  source?: string | null;
  source_ids: string[];
}

export interface GenreV2 {
  id: string;
  name_bn: string;
  name_en?: string; // roman search alias only — never displayed as the genre name
  slug?: string;
  category?: string;
  description?: string;
  verification_status: string;
}

export interface SourceV2 {
  id: string;
  type: string;
  title: string;
  author?: string | null;
  publisher?: string | null;
  year?: number | null;
  url?: string | null;
  reliability: 'high' | 'medium' | 'low';
}

export interface ContributionV2 {
  id: string;
  timestamp: string;
  type: 'new_song' | 'correction' | 'source_add' | 'lyrics_edit';
  target_id?: string;
  data: Record<string, any>;
  contributor_name: string;
  contributor_email?: string;
  status: 'pending' | 'verified' | 'rejected';
  notes?: string;
}
