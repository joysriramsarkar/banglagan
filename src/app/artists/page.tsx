import React from 'react';
import Link from 'next/link';
import { getAllArtists } from '@/services/v2-database';
import { Card, CardContent } from '@/components/ui/card';
import { Users, User, ArrowRight } from 'lucide-react';
import { toBengaliNumerals } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export const revalidate = 3600;

export const metadata = {
  title: 'সকল শিল্পী - বাংলা গান সংগীত জ্ঞানভাণ্ডার',
  description: 'বাংলা গানের সকল প্রথিতযশা গায়ক, সুরকার এবং গীতিকারদের তালিকা ব্রাউজ করুন।',
};

export default async function ArtistsPage() {
  const artists = await getAllArtists();

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground flex items-center gap-3">
            <span className="p-2 rounded-2xl bg-primary/10 text-primary">
              <Users className="w-8 h-8" />
            </span>
            <span>বাংলা গানের শিল্পী ও স্রষ্টাবৃন্দ</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            কণ্ঠশিল্পী, গীতিকার, সুরকার ও সংগীত নির্দেশকদের সম্পূর্ণ তালিকা
          </p>
        </div>
        <Badge variant="outline" className="text-sm px-4 py-1.5 self-start sm:self-auto border-primary/30 text-primary">
          মোট শিল্পী: {toBengaliNumerals(artists.length)} জন
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {artists.map((artist) => (
          <Link
            key={artist.id}
            href={`/artists/${artist.id}`}
            className="group p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all shadow-sm hover:shadow-md flex items-center gap-3.5"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden">
              {artist.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={artist.image_url} alt={artist.name_bn} className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6" />
              )}
            </div>
            <div className="flex-grow min-w-0">
              <p className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                {artist.name_bn}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {artist.name_en || (artist.roles || []).join(', ')}
              </p>
              <div className="flex gap-1 mt-1">
                {(artist.roles || []).slice(0, 2).map((r, i) => (
                  <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary/80 text-muted-foreground">
                    {r === 'singer' ? 'কণ্ঠ' : r === 'composer' ? 'সুর' : r === 'lyricist' ? 'গীত' : r}
                  </span>
                ))}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </Link>
        ))}
      </div>
    </div>
  );
}
