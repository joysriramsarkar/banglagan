import React from 'react';
import Link from 'next/link';
import { getTimelineData, getPlatformStats } from '@/services/v2-database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Music, ArrowRight, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toBengaliNumerals } from '@/lib/utils';

export const revalidate = 3600;

export const metadata = {
  title: 'বাংলা গানের কালক্রম ও টাইমলাইন (Timeline) - বাংলা গান',
  description: 'কালানুক্রমিকভাবে বাংলা গানের বিবর্তন ও ইতিহাস অন্বেষণ করুন।',
};

export default async function TimelinePage() {
  const timeline = await getTimelineData();
  const stats = await getPlatformStats();

  const sortedDecades = Object.entries(timeline).sort((a, b) => {
    const numA = parseInt(a[0], 10) || 0;
    const numB = parseInt(b[0], 10) || 0;
    return numA - numB;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-16">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <Badge variant="outline" className="px-3 py-1 border-primary/40 text-primary">
          <Calendar className="w-3.5 h-3.5 mr-1.5" />
          ঐতিহাসিক কালক্রম
        </Badge>
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground">
          বাংলা গানের কালানুক্রমিক ইতিহাস
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          ঊনবিংশ শতাব্দীর পঞ্চকবির স্বর্ণযুগ থেকে স্বাধীন বাংলা বেতার কেন্দ্র ও সমকালীন আধুনিক গান পর্যন্ত সংগীতধারা
        </p>
        <p className="text-xs text-muted-foreground">
          এখানে শুধু সেইসব গান দেখানো হয় যেগুলোর সাল নির্ভরযোগ্য উৎস থেকে যাচাই করা যেছে। বাকি গানের সাল এখনো অনিশ্চিত।
        </p>
      </div>

      {/* Timeline Stream */}
      {sortedDecades.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-border/40 bg-secondary/10 text-muted-foreground">
          <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">এখনো যাচাইকৃত সালসহ কোনো গান যোগ করা হয়নি।</p>
        </div>
      ) : (
      <div className="relative border-l-2 border-primary/20 ml-4 sm:ml-8 space-y-12 pl-6 sm:pl-8">
        {sortedDecades.map(([decade, songs]) => (
          <div key={decade} className="relative group">
            {/* Timeline node marker */}
            <div className="absolute -left-[33px] sm:-left-[41px] top-1.5 w-6 h-6 rounded-full bg-background border-4 border-primary shadow group-hover:scale-110 transition-transform" />

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-foreground bg-secondary/50 px-3 py-1 rounded-xl">
                  {toBengaliNumerals(decade)}
                </h2>
                <Badge variant="outline" className="text-xs">
                  {toBengaliNumerals(songs.length)}টি গান নথিভুক্ত
                </Badge>
              </div>

              {/* Songs in this decade */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {songs.map((song) => (
                  <Link
                    key={song.id}
                    href={`/song/${encodeURIComponent(song.slug)}`}
                    className="p-4 rounded-xl border border-border/50 bg-card/70 hover:bg-accent/40 hover:border-primary/40 transition-all flex items-center justify-between group/card"
                  >
                    <div className="space-y-1 min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <Music className="w-4 h-4 text-primary shrink-0" />
                        <span className="font-semibold text-sm text-foreground truncate group-hover/card:text-primary transition-colors">
                          {song.title_bn}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate pl-6">
                        গীতিকার: {song.lyricist_name || 'অজানা'} {song.year ? `• ${toBengaliNumerals(song.year)} সাল` : ''}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover/card:text-primary group-hover/card:translate-x-1 transition-all shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
