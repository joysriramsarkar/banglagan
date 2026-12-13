import type { MetadataRoute } from 'next';
import { getAllWorks, getAllArtists, getAllGenres } from '@/services/v2-database';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://banglagan.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const currentDate = new Date().toISOString();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: currentDate, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE_URL}/songs`, lastModified: currentDate, changeFrequency: 'daily', priority: 0.8 },
    { url: `${BASE_URL}/artists`, lastModified: currentDate, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/lyricists`, lastModified: currentDate, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/composers`, lastModified: currentDate, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/genres`, lastModified: currentDate, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/timeline`, lastModified: currentDate, changeFrequency: 'weekly', priority: 0.6 },
  ];

  const [works, artists, genres] = await Promise.all([
    getAllWorks(),
    getAllArtists(),
    getAllGenres(),
  ]);

  const songEntries: MetadataRoute.Sitemap = works.map(work => ({
    url: `${BASE_URL}/song/${encodeURIComponent(work.slug)}`,
    lastModified: currentDate,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  const artistEntries: MetadataRoute.Sitemap = artists.map(artist => ({
    url: `${BASE_URL}/artists/${encodeURIComponent(artist.slug || artist.id)}`,
    lastModified: currentDate,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const genreEntries: MetadataRoute.Sitemap = genres.map(genre => ({
    url: `${BASE_URL}/genres/${encodeURIComponent(genre.slug || genre.id)}`,
    lastModified: currentDate,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  return [...staticPages, ...songEntries, ...artistEntries, ...genreEntries];
}
