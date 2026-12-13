import React from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  getWorkBySlug, 
  getWorkById, 
  getRecordingsForWork, 
  getLyricsForWork, 
  getSourcesForEntity,
  getAllArtists,
  getRelatedWorks
} from '@/services/v2-database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Music, User, Disc3, Tag, Calendar, Feather, ShieldAlert, 
  Share2, ArrowLeft, History, BookOpen, ExternalLink, Headphones, Sparkles, CheckCircle2
} from 'lucide-react';
import { decodeSlugParam, toBengaliNumerals } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const work = (await getWorkBySlug(slug)) || (await getWorkById(slug));
  if (!work) {
    return { title: 'গান পাওয়া যায়নি - বাংলা গান' };
  }
  return {
    title: `${work.title_bn} - গানের কথা ও তথ্য | বাংলা গান`,
    description: `${work.title_bn} গানের কথা, সুরকার, গীতিকার, রেকর্ডিং এবং ঐতিহাসিক তথ্য।`,
    alternates: { canonical: `/song/${encodeURIComponent(work.slug)}` },
  };
}

export default async function SongDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const work = (await getWorkBySlug(slug)) || (await getWorkById(slug));

  if (!work) {
    notFound();
  }

  // Old roman/ID links keep working but are redirected to the Bengali URL.
  // Compare decoded values: Next.js may hand over an encoded non-ASCII param.
  if (decodeSlugParam(slug) !== work.slug.toLowerCase()) {
    redirect(`/song/${encodeURIComponent(work.slug)}`);
  }

  const [recordings, lyrics, sources, allArtists, relatedWorks] = await Promise.all([
    getRecordingsForWork(work.id),
    work.lyrics_id ? getLyricsForWork(work.lyrics_id) : Promise.resolve(null),
    getSourcesForEntity(work.source_ids || []),
    getAllArtists(),
    getRelatedWorks(work, 6)
  ]);

  const artistsById = new Map(allArtists.map(a => [a.id, a]));

  const lyricistNames = (work.lyricist || []).map(id => ({
    id,
    slug: artistsById.get(id)?.slug || id,
    name: artistsById.get(id)?.name_bn || work.lyricist_name || 'অজানা গীতিকার'
  }));

  const composerNames = (work.composer || []).map(id => ({
    id,
    slug: artistsById.get(id)?.slug || id,
    name: artistsById.get(id)?.name_bn || work.composer_name || 'অজানা সুরকার'
  }));

  const isPublicLyrics = lyrics?.copyright_status === 'public' || lyrics?.copyright_status === 'expired';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Back button & header navigation */}
      <div className="flex items-center justify-between">
        <Link href="/songs" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          সকল গানের তালিকা
        </Link>
        <Badge variant="outline" className="text-xs px-3 py-1 border-primary/30 text-primary">
          {work.subtype || 'বাংলা সংগীত'}
        </Badge>
      </div>

      {/* Main Work Card */}
      <Card className="border-border/60 shadow-xl overflow-hidden bg-gradient-to-br from-card via-card to-secondary/15">
        <CardHeader className="pb-4 pt-8 px-6 sm:px-8 border-b border-border/30">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Music className="w-6 h-6" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {work.subtype || 'বাংলা সংগীত'}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
                {work.title_bn}
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              {(work.genre || []).map((g, idx) => (
                <Link key={idx} href={`/genres`}>
                  <Badge variant="secondary" className="px-3 py-1 font-medium hover:bg-accent cursor-pointer transition-colors">
                    {g}
                  </Badge>
                </Link>
              ))}
              {work.parjaay?.category && (
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3 py-1">
                  পর্যায়: {work.parjaay.category}
                </Badge>
              )}
            </div>
          </div>

          {/* Credits Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6 pt-6 border-t border-border/40 text-sm">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border border-border/40">
              <Feather className="w-5 h-5 text-primary/80 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">গীতিকার</p>
                <div className="font-semibold text-foreground">
                  {lyricistNames.length > 0 ? (
                    lyricistNames.map((l, i) => (
                      <Link key={i} href={`/artists/${encodeURIComponent(l.slug || l.id)}`} className="hover:text-primary transition-colors">
                        {l.name}{i < lyricistNames.length - 1 ? ', ' : ''}
                      </Link>
                    ))
                  ) : (
                    <span>{work.lyricist_name || 'অজানা গীতিকার'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border border-border/40">
              <Disc3 className="w-5 h-5 text-primary/80 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">সুরকার</p>
                <div className="font-semibold text-foreground">
                  {composerNames.length > 0 ? (
                    composerNames.map((c, i) => (
                      <Link key={i} href={`/artists/${encodeURIComponent(c.slug || c.id)}`} className="hover:text-primary transition-colors">
                        {c.name}{i < composerNames.length - 1 ? ', ' : ''}
                      </Link>
                    ))
                  ) : (
                    <span>{work.composer_name || 'অজানা সুরকার'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border border-border/40">
              <Calendar className="w-5 h-5 text-primary/80 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">রচনাকাল / প্রকাশ</p>
                <p className="font-semibold text-foreground">
                  {work.year ? `${toBengaliNumerals(work.year)} খ্রিষ্টাব্দ` : 'সাল জানা যায়নি'}
                </p>
              </div>
            </div>
          </div>
        </CardHeader>

        {/* Lyrics Section */}
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>গানের কথা (Lyrics)</span>
            </h2>
            <div className="flex items-center gap-2 text-xs">
              {isPublicLyrics ? (
                <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/5">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> উন্মুক্ত (Public Domain)
                </Badge>
              ) : (
                <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/5">
                  <ShieldAlert className="w-3 h-3 mr-1" /> কপিরাইট সংরক্ষিত
                </Badge>
              )}
            </div>
          </div>

          {lyrics ? (
            <div className="relative p-6 sm:p-8 rounded-xl bg-background/80 border border-border/50 shadow-inner">
              {isPublicLyrics ? (
                <div className="whitespace-pre-wrap font-serif text-base sm:text-lg leading-relaxed sm:leading-loose text-foreground/90 select-text">
                  {lyrics.text}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="whitespace-pre-wrap font-serif text-base sm:text-lg leading-relaxed text-foreground/80 italic">
                    {lyrics.text_preview || lyrics.text.split('\n').slice(0, 3).join('\n')}
                  </div>
                  <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
                    <div>
                      <p className="font-semibold">কপিরাইট তথ্য:</p>
                      <p className="mt-1 text-muted-foreground">
                        গানটির স্বত্বাধিকার সংশ্লিষ্ট শিল্পী, সুরকার বা প্রকাশনা সংস্থার অধীন। কপিরাইট আইনের বিধান অনুসারে শুধুমাত্র প্রথম অংশের প্রিভিউ প্রদর্শিত হচ্ছে।
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground italic text-center py-6">
              এই গানের পূর্ণাঙ্গ কথা এখনো সংযুক্ত করা হয়নি। আপনি চাইলে নিচে তথ্য যোগ করতে পারেন।
            </p>
          )}

          {/* Recordings Section */}
          <div className="pt-6 border-t border-border/40">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
              <Headphones className="w-5 h-5 text-primary" />
              <span>রেকর্ডিং ও পরিবেশনা ({recordings.length})</span>
            </h3>

            {recordings.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recordings.map((rec, i) => (
                  <div key={rec.id} className="p-4 rounded-xl border border-border/40 bg-card/60 hover:bg-accent/40 transition-colors flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-primary">সংস্করণ #{toBengaliNumerals(i + 1)}</span>
                      </div>
                      <p className="font-semibold text-base mt-1 text-foreground">{rec.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        শিল্পী: {(rec.artist_names || []).join(', ') || 'বিভিন্ন শিল্পী'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">কোনো নির্দিষ্ট রেকর্ডিং তথ্য পাওয়া যায়নি।</p>
            )}
          </div>

          {/* Sources Section */}
          {sources.length > 0 && (
            <div className="pt-6 border-t border-border/40">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-primary" />
                <span>তথ্যের উৎস ও নির্ভরযোগ্যতা</span>
              </h3>
              <div className="space-y-2">
                {sources.map(src => (
                  <div key={src.id} className="text-xs p-3 rounded-lg bg-secondary/30 border border-border/30 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-foreground">{src.title}</p>
                      <p className="text-muted-foreground">
                        {src.author ? `${src.author} • ` : ''}{src.publisher || ''} {src.year ? `(${toBengaliNumerals(src.year)})` : ''}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                      নির্ভরযোগ্যতা: {src.reliability === 'high' ? 'উচ্চ' : src.reliability === 'medium' ? 'মধ্যম' : 'কম'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Related Works Section */}
          {relatedWorks.length > 0 && (
            <div className="pt-6 border-t border-border/40">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                <Music className="w-4 h-4 text-primary" />
                <span>সম্পর্কিত গান</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {relatedWorks.map(rw => (
                  <Link
                    key={rw.id}
                    href={`/song/${encodeURIComponent(rw.slug)}`}
                    className="p-3 rounded-lg border border-border/40 bg-card/60 hover:bg-accent/40 hover:border-primary/40 transition-all flex items-center justify-between group/rel"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-sm group-hover/rel:text-primary transition-colors truncate">{rw.title_bn}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {rw.lyricist_name || ''}{rw.year ? ` • ${toBengaliNumerals(rw.year)}` : ''}
                      </p>
                    </div>
                    <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground rotate-180 group-hover/rel:text-primary group-hover/rel:translate-x-1 transition-all shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Revision History & Contribute action */}
          <div className="pt-6 border-t border-border/40 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4" />
              <span>উপাত্ত সংস্করণ: {work.data_origin === 'manual' ? 'যাচাইকৃত ক্যানোনিকাল ডেটা' : 'স্বয়ংক্রিয় সংগৃহীত'}</span>
            </div>
            <Link href={`/contribute?target=${encodeURIComponent(work.slug)}`}>
              <Button variant="outline" size="sm" className="text-xs hover:bg-primary/10">
                তথ্য সংশোধন বা যোগ করুন
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}