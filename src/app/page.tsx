import React from 'react';
import Link from 'next/link';
import { getAllWorks, getAllArtists, getPlatformStats, getAllGenres } from '@/services/v2-database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Music, Users, Calendar, Library, Sparkles, ArrowRight, 
  Search, ShieldCheck, PlusCircle, BookOpen, Disc3, Feather
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toBengaliNumerals } from '@/lib/utils';

export const revalidate = 3600;

export default async function HomePage() {
  const [works, artists, stats, genres] = await Promise.all([
    getAllWorks(12),
    getAllArtists(8),
    getPlatformStats(),
    getAllGenres()
  ]);

  const featuredWorks = works.slice(0, 6);

  return (
    <div className="space-y-16 max-w-6xl mx-auto pb-20">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden p-8 sm:p-14 bg-gradient-to-br from-primary/15 via-background to-amber-500/10 border border-primary/20 shadow-2xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs sm:text-sm font-semibold">
          <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
          <span>উন্মুক্ত বাংলা সংগীত বিশ্বকোষ ও নলেজ গ্রাফ</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground max-w-4xl mx-auto leading-tight">
          বাংলা সংগীতের পূর্ণাঙ্গ <span className="bg-gradient-to-r from-primary via-amber-600 to-rose-600 bg-clip-text text-transparent">জ্ঞানভাণ্ডার</span>
        </h1>

        <p className="text-base sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          গীতবিতান, নজরুল-গীতি ও লোকধারা থেকে সমকালীন মেলোডি — প্রতিটি গানের সুরকার, গীতিকার, রেকর্ডিং ও প্রামাণ্য ইতিহাস অন্বেষণ করুন।
        </p>

        {/* Quick Search Action */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link href="/songs">
            <Button size="lg" className="rounded-xl font-semibold shadow-md gap-2">
              <Music className="w-5 h-5" />
              <span>সকল গান ব্রাউজ করুন</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/timeline">
            <Button size="lg" variant="outline" className="rounded-xl font-semibold gap-2">
              <Calendar className="w-5 h-5" />
              <span>কালানুক্রমিক টাইমলাইন</span>
            </Button>
          </Link>
          <Link href="/contribute">
            <Button size="lg" variant="secondary" className="rounded-xl font-semibold gap-2">
              <PlusCircle className="w-5 h-5 text-amber-500" />
              <span>তথ্য যোগ করুন</span>
            </Button>
          </Link>
        </div>

        {/* Quick Search Prompts */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-4 text-xs text-muted-foreground">
          <span>জনপ্রিয় অনুসন্ধান:</span>
          {['আমার সোনার বাংলা', 'একলা চলো রে', 'রবীন্দ্রনাথ ঠাকুর', 'কাজী নজরুল ইসলাম', 'হেমন্ত মুখোপাধ্যায়'].map((q) => (
            <Link
              key={q}
              href={`/search?q=${encodeURIComponent(q)}`}
              className="px-2.5 py-1 rounded-lg bg-background/60 hover:bg-accent border border-border/40 transition-colors"
            >
              {q}
            </Link>
          ))}
        </div>
      </section>

      {/* Live Statistics Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10 text-primary">
            <Music className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {toBengaliNumerals(stats.total_works || 1838)}টি
            </p>
            <p className="text-xs text-muted-foreground">সংগৃহীত প্রামাণ্য গান</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {toBengaliNumerals(stats.total_artists || 868)} জন
            </p>
            <p className="text-xs text-muted-foreground">শিল্পী ও সংগীতস্রষ্টা</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Library className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {toBengaliNumerals(genres.length)}টি
            </p>
            <p className="text-xs text-muted-foreground">ঘরানা ও পর্যায়</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold text-foreground">
              ১০০+ বছর
            </p>
            <p className="text-xs text-muted-foreground">ঐতিহাসিক কালক্রম</p>
          </div>
        </div>
      </section>

      {/* Featured Works Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-border/40 pb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
              <Music className="w-6 h-6 text-primary" />
              <span>উল্লেখযোগ্য বাংলা গান</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              ক্যানোনিকাল ডেটাবেস থেকে নির্বাচিত অমর সৃষ্টিসমূহ
            </p>
          </div>
          <Link href="/songs" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1">
            সব গান দেখুন <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredWorks.map((work) => (
            <Link
              key={work.id}
              href={`/song/${work.slug}`}
              className="p-5 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all group flex flex-col justify-between shadow-sm hover:shadow-md"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-base sm:text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {work.title_bn}
                  </h3>
                  {work.year && (
                    <Badge variant="secondary" className="text-[11px] shrink-0">
                      {toBengaliNumerals(work.year)}
                    </Badge>
                  )}
                </div>

                {work.title_en && (
                  <p className="text-xs text-muted-foreground italic line-clamp-1">
                    {work.title_en}
                  </p>
                )}

                <div className="text-xs text-muted-foreground space-y-1 pt-1">
                  <p className="flex items-center gap-1.5">
                    <Feather className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                    <span>গীতিকার: {work.lyricist_name || 'অজানা'}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Disc3 className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                    <span>সুরকার: {work.composer_name || 'অজানা'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 mt-3 border-t border-border/30 text-xs text-primary font-medium">
                <span>বিস্তারিত ও লিরিক্স</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Prominent Creators Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-border/40 pb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              <span>বাংলা সংগীতের দিকপালগণ</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              কবি, গীতিকার, সুরকার ও কালজয়ী কণ্ঠশিল্পীদের প্রোফাইল
            </p>
          </div>
          <Link href="/artists" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1">
            সকল শিল্পী ({toBengaliNumerals(stats.total_artists || 868)}) <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {artists.map((artist) => (
            <Link
              key={artist.id}
              href={`/artists/${artist.id}`}
              className="p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all text-center space-y-3 group"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden shadow">
                {artist.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={artist.image_url} alt={artist.name_bn} className="w-full h-full object-cover" />
                ) : (
                  <Users className="w-8 h-8" />
                )}
              </div>
              <div>
                <p className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                  {artist.name_bn}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 capitalize line-clamp-1">
                  {(artist.roles || []).slice(0, 2).map(r => r === 'singer' ? 'কণ্ঠশিল্পী' : r === 'composer' ? 'সুরকার' : r === 'lyricist' ? 'গীতিকার' : r).join(', ')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Community Contribution Callout Banner */}
      <section className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-amber-500/10 via-primary/10 to-rose-500/10 border border-border/50 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>কমিউনিটি অবদান</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
            আপনার সংগ্রহে কি কোনো বাংলা গানের বিরল তথ্য আছে?
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            কোনো গানের গীতিকার, সুরকার, সঠিক প্রকাশকাল বা নির্ভুল কথা যোগ করে বাংলা গানের এই উন্মুক্ত ডিজিটাল সংরক্ষণাগারকে আরও সমৃদ্ধ করতে সাহায্য করুন।
          </p>
        </div>
        <Link href="/contribute" className="shrink-0">
          <Button size="lg" className="rounded-xl font-bold gap-2">
            <PlusCircle className="w-5 h-5" />
            <span>তথ্য যোগ করুন</span>
          </Button>
        </Link>
      </section>
    </div>
  );
}
