import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getGenreById, getAllWorks, getAllArtists } from '@/services/v2-database';
import { Library, Music, User, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { decodeSlugParam, toBengaliNumerals } from '@/lib/utils';

export const revalidate = 3600;

// Bengali labels for categories
const categoryBengali: Record<string, string> = {
  semi_classical: 'আধা-শাস্ত্রীয় সংগীত',
  classical: 'শাস্ত্রীয় সংগীত',
  modern: 'আধুনিক গান',
  film: 'চলচ্চিত্রের গান',
  folk: 'লোকসংগীত',
  patriotic: 'দেশাত্মবোধক গান',
  devotional: 'ভক্তিমূলক গান',
  western: 'পাশ্চাত্য ঘরানা',
  fusion: 'ফিউশন সংগীত',
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const genre = await getGenreById(id);
  if (!genre) {
    return { title: 'ঘরানা পাওয়া যায়নি - বাংলা গান' };
  }
  return {
    title: `${genre.name_bn} — বাংলা গান সংগীত জ্ঞানভাণ্ডার`,
    description: genre.description || `${genre.name_bn} ঘরানার গান, শিল্পী ও ইতিহাস।`,
    alternates: { canonical: `/genres/${encodeURIComponent(genre.slug || genre.id)}` },
  };
}

export default async function GenreDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [genre, allWorks, allArtists] = await Promise.all([
    getGenreById(id),
    getAllWorks(),
    getAllArtists()
  ]);

  if (!genre) {
    notFound();
  }

  if (decodeSlugParam(id) !== (genre.slug || genre.id).toLowerCase()) {
    redirect(`/genres/${encodeURIComponent(genre.slug || genre.id)}`);
  }

  // Find works that belong to this genre
  const genreWorks = allWorks.filter(w =>
    w.genre && w.genre.some(g =>
      g.includes(genre.name_bn) || genre.name_bn.includes(g) ||
      (genre.name_en && g.toLowerCase().includes((genre.name_en || '').toLowerCase()))
    )
  );

  // Find unique artists involved in this genre (as lyricist or composer)
  const artistIdSet = new Set<string>();
  for (const w of genreWorks) {
    (w.lyricist || []).forEach(id => artistIdSet.add(id));
    (w.composer || []).forEach(id => artistIdSet.add(id));
  }
  const genreArtists = allArtists.filter(a => artistIdSet.has(a.id)).slice(0, 12);

  // Decade breakdown
  const decadeMap: Record<string, number> = {};
  for (const w of genreWorks) {
    if (w.year && w.year >= 1800) {
      const decade = `${Math.floor(w.year / 10) * 10}`;
      decadeMap[decade] = (decadeMap[decade] || 0) + 1;
    }
  }
  const sortedDecades = Object.entries(decadeMap)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .slice(-6); // last 6 decades

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-16">
      {/* Navigation */}
      <div>
        <Link href="/genres" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          সকল ঘরানা
        </Link>
      </div>

      {/* Hero */}
      <div className="p-8 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-amber-500/10 shadow-xl">
        <div className="flex flex-wrap items-start gap-4 justify-between">
          <div className="space-y-2">
            <Badge className="bg-primary/10 text-primary border border-primary/30">
              <Library className="w-3.5 h-3.5 mr-1.5" />
              {categoryBengali[genre.category || ''] || genre.category || 'সংগীত ঘরানা'}
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight">
              {genre.name_bn}
            </h1>
            {genre.description && (
              <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-xl leading-relaxed">
                {genre.description}
              </p>
            )}
          </div>
          <div className="space-y-2 text-right">
            <p className="text-4xl font-extrabold text-primary">{toBengaliNumerals(genreWorks.length)}</p>
            <p className="text-xs text-muted-foreground">গান নথিভুক্ত</p>
          </div>
        </div>

        {/* Decade visualization */}
        {sortedDecades.length > 0 && (
          <div className="mt-8 pt-6 border-t border-border/40">
            <p className="text-xs font-semibold text-muted-foreground mb-3">দশকভিত্তিক বিন্যাস</p>
            <div className="flex items-end gap-2 h-16">
              {sortedDecades.map(([decade, count]) => {
                const maxCount = Math.max(...sortedDecades.map(([, c]) => c));
                const height = Math.max(10, (count / maxCount) * 100);
                return (
                  <div key={decade} className="flex flex-col items-center gap-1 flex-1">
                    <span className="text-[10px] text-muted-foreground">{toBengaliNumerals(count)}</span>
                    <div
                      className="w-full rounded-t-sm bg-primary/60 hover:bg-primary transition-colors"
                      style={{ height: `${height}%` }}
                      title={`${decade}-এর দশক: ${count}টি গান`}
                    />
                    <span className="text-[9px] text-muted-foreground rotate-45 origin-left ml-1">{toBengaliNumerals(decade)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Related Artists */}
      {genreArtists.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border/40 pb-3">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              <span>সংশ্লিষ্ট শিল্পী ও স্রষ্টা</span>
            </h2>
            <Link href="/artists" className="text-xs text-primary hover:underline">
              সকল শিল্পী →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {genreArtists.map(artist => (
              <Link
                key={artist.id}
                href={`/artists/${encodeURIComponent(artist.slug || artist.id)}`}
                className="px-3 py-1.5 rounded-full border border-border/50 bg-card hover:bg-accent/50 hover:border-primary/40 transition-all text-sm font-medium flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-muted-foreground" />
                {artist.name_bn}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Songs Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/40 pb-3">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Music className="w-5 h-5 text-primary" />
            <span>গানের তালিকা</span>
          </h2>
          <Badge variant="outline" className="text-xs">
            {toBengaliNumerals(genreWorks.length)}টি গান
          </Badge>
        </div>

        {genreWorks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {genreWorks.slice(0, 60).map((work) => (
              <Link
                key={work.id}
                href={`/song/${encodeURIComponent(work.slug)}`}
                className="p-4 rounded-xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all group flex items-center justify-between"
              >
                <div className="space-y-1 min-w-0 pr-2">
                  <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                    {work.title_bn}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {work.lyricist_name || 'অজানা গীতিকার'}
                    {work.year ? ` • ${toBengaliNumerals(work.year)}` : ''}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">এই ঘরানার গানগুলো শীঘ্রই যোগ করা হবে</p>
            <Link href="/contribute" className="mt-3 inline-block text-xs text-primary hover:underline">
              আপনি তথ্য যোগ করতে পারেন →
            </Link>
          </div>
        )}

        {genreWorks.length > 60 && (
          <div className="text-center pt-4">
            <Link href={`/search?q=${encodeURIComponent(genre.name_bn)}`}>
              <Badge variant="outline" className="px-4 py-2 cursor-pointer hover:bg-accent transition-colors text-sm">
                আরও {toBengaliNumerals(genreWorks.length - 60)}টি গান দেখুন →
              </Badge>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
