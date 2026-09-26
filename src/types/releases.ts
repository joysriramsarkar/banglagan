export interface ReleaseV2 {
  id: string;
  uuid?: string;
  title: string;
  title_en?: string;
  slug?: string;
  type: 'album' | 'single' | 'compilation' | 'ep' | 'soundtrack';
  year?: number | null;
  country?: string;
  language?: string;
  label?: string;
  recording_ids: string[];
  artist_ids: string[];
  source_ids: string[];
  verification_status: string;
  data_origin: string;
  created_at: string;
  updated_at: string;
}

export interface FilmV2 {
  id: string;
  uuid?: string;
  title_bn: string;
  title_en?: string;
  slug?: string;
  year?: number | null;
  country?: string;
  language?: string;
  director?: string[];
  producer?: string[];
  music_director?: string[];
  lyricist?: string[];
  cast?: string[];
  recording_ids: string[];
  soundtrack_release_id?: string;
  source_ids: string[];
  verification_status: string;
  data_origin: string;
  created_at: string;
  updated_at: string;
}

export interface RecordingInRelease {
  recording_id: string;
  release_id: string;
  track_number?: number;
  disc_number?: number;
  duration_ms?: number;
}
