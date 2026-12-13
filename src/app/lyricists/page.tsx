import React from 'react';
import Link from 'next/link';
import { getAllArtists, getPlatformStats } from '@/services/v2-database';
import { Feather, Users, ArrowRight, Music } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toBengaliNumerals } from '@/lib/utils';

export const revalidate = 3600;

export const metadata = {
  title: 'সকল গীতিকার - বাংলা গান সংগীত জ্ঞানভাণ্ডার',
  description: 'বাংলা গানের সকল প্রখ্যাত গীতিকার ও কবিদের তালিকা।',
};

export default async function LyricistsPage() {
  const [allArtists, stats] = await Promise.all([
    getAllArtists(),
    getPlatformStats()
  ]);

  // Filter artists who have 'lyricist' or 'poet' role
  const lyricists = allArtists.filter(a =>
    a.roles && (a.roles.includes('lyricist') || a.roles.includes('poet'))
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground flex items-center gap-3">
            <span className="p-2 rounded-2xl bg-primary/10 text-primary">
              <Feather className="w-8 h-8" />
            </span>
            <span>বাংলা গানের গীতিকারবৃন্দ</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            রবীন্দ্রনাথ থেকে সমকালীন — প্রতিটি বাংলা গানের শব্দস্রষ্টা
          </p>
        </div>
        <Badge variant="outline" className="text-sm px-4 py-1.5 self-start sm:self-auto border-primary/30 text-primary">
          মোট গীতিকার: {toBengaliNumerals(lyricists.length)} জন
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {lyricists.map((artist) => (
          <Link
            key={artist.id}
            href={`/artists/${encodeURIComponent(artist.slug || artist.id)}`}
            className="group p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all shadow-sm hover:shadow-md flex items-center gap-3.5"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Feather className="w-5 h-5" />
            </div>
            <div className="flex-grow min-w-0">
              <p className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                {artist.name_bn}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {'গীতিকার'}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </Link>
        ))}
      </div>

      {lyricists.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Music className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>গীতিকারদের তথ্য লোড হচ্ছে...</p>
        </div>
      )}
    </div>
  );
}
