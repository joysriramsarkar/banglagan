import React from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { getArtistById, getWorksByArtist, getSourcesForEntity, getSingerWorks } from '@/services/v2-database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Music, Disc3, Feather, ExternalLink, ArrowLeft, BookOpen, CheckCircle, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { decodeSlugParam, toBengaliNumerals } from '@/lib/utils';
import { artistRoleLabel } from '@/lib/artist-roles';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artist = await getArtistById(id);
  if (!artist) {
    return { title: 'শিল্পী পাওয়া যায়নি - বাংলা গান' };
  }
  return {
    title: `${artist.name_bn} - জীবনী, গান ও সুর | বাংলা গান`,
    description: `${artist.name_bn}-এর রচিত, সুরারোপিত এবং পরিবেশিত বাংলা গানের তালিকা ও বিস্তারিত তথ্য।`,
    alternates: { canonical: `/artists/${encodeURIComponent(artist.slug || artist.id)}` },
  };
}

export default async function ArtistProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artist = await getArtistById(id);

  if (!artist) {
    notFound();
  }

  // Old ID/name links keep working but canonicalize to the Bengali slug.
  // Compare decoded values to avoid a self-redirect loop on Bengali URLs.
  if (decodeSlugParam(id) !== (artist.slug || artist.id).toLowerCase()) {
    redirect(`/artists/${encodeURIComponent(artist.slug || artist.id)}`);
  }

  const [works, sources, singerWorks] = await Promise.all([
    getWorksByArtist(artist.id),
    getSourcesForEntity(artist.source_ids || []),
    getSingerWorks(artist.id)
  ]);

  const lyricistWorks = works.filter(w => w.lyricist && w.lyricist.includes(artist.id));
  const composerWorks = works.filter(w => w.composer && w.composer.includes(artist.id));

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Navigation link */}
      <div>
        <Link href="/artists" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          সকল শিল্পীর তালিকা
        </Link>
      </div>

      {/* Artist Profile Header Card */}
      <Card className="border-border/60 shadow-xl overflow-hidden bg-gradient-to-br from-card via-card to-primary/5">
        <CardHeader className="p-6 sm:p-8 border-b border-border/30">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-primary/20 to-amber-500/20 border-2 border-primary/30 flex items-center justify-center shrink-0 shadow-lg overflow-hidden">
              {artist.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={artist.image_url} alt={artist.name_bn} className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-primary/80" />
              )}
            </div>

            <div className="space-y-2 flex-grow">
              <div className="flex flex-wrap items-center gap-2">
                {artist.verification_status === 'verified' && (
                  <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs">
                    <CheckCircle className="w-3 h-3 mr-1" /> যাচাইকৃত প্রোফাইল
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground">
                {artist.name_bn}
              </h1>
              {(artist.birth_date || artist.death_date) && (
                <p className="text-sm text-muted-foreground">
                  {artist.birth_date && `জন্ম ${toBengaliNumerals(artist.birth_date.slice(0, 4))}`}
                  {artist.birth_date && artist.death_date && ' • '}
                  {artist.death_date && `মৃত্যু ${toBengaliNumerals(artist.death_date.slice(0, 4))}`}
                </p>
              )}

              {/* Roles */}
              <div className="flex flex-wrap gap-1.5 pt-2">
                {(artist.roles || []).map((r, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {artistRoleLabel(r)}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* External Links */}
          {artist.external_ids && Object.keys(artist.external_ids).length > 0 && (
            <div className="flex flex-wrap gap-2 pt-6 mt-6 border-t border-border/40">
              {artist.external_ids.wikidata && (
                <a
                  href={`https://www.wikidata.org/wiki/${artist.external_ids.wikidata}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-lg border border-border/50 bg-secondary/40 hover:bg-accent transition-colors"
                >
                  <ExternalLink className="w-3 h-3" /> Wikidata ({artist.external_ids.wikidata})
                </a>
              )}
              {artist.external_ids.wikipedia_bn && (
                <a
                  href={artist.external_ids.wikipedia_bn}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-lg border border-border/50 bg-secondary/40 hover:bg-accent transition-colors"
                >
                  <ExternalLink className="w-3 h-3" /> উইকিপিডিয়া (বাংলা)
                </a>
              )}
              {artist.external_ids.wikipedia_en && (
                <a
                  href={artist.external_ids.wikipedia_en}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-lg border border-border/50 bg-secondary/40 hover:bg-accent transition-colors"
                >
                  <ExternalLink className="w-3 h-3" /> Wikipedia (English)
                </a>
              )}
              {artist.external_ids.musicbrainz && (
                <a
                  href={`https://musicbrainz.org/artist/${artist.external_ids.musicbrainz}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-lg border border-border/50 bg-secondary/40 hover:bg-accent transition-colors"
                >
                  <ExternalLink className="w-3 h-3" /> MusicBrainz
                </a>
              )}
              {artist.external_ids.spotify && (
                <a
                  href={`https://open.spotify.com/artist/${artist.external_ids.spotify}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-lg border border-border/50 bg-secondary/40 hover:bg-accent transition-colors"
                >
                  <ExternalLink className="w-3 h-3" /> Spotify Profile
                </a>
              )}
            </div>
          )}
        </CardHeader>

        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* Biography */}
          {artist.bio && (
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-foreground">সংক্ষিপ্ত পরিচিতি</h2>
              <p className="text-sm sm:text-base leading-relaxed text-muted-foreground bg-secondary/20 p-4 rounded-xl border border-border/30">
                {artist.bio}
              </p>
            </div>
          )}

          {/* Works Tabbed View */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Music className="w-5 h-5 text-primary" />
              <span>সৃষ্টিকর্ম ও গানসমূহ ({toBengaliNumerals(works.length)})</span>
            </h2>

            <Tabs defaultValue={singerWorks.length > 0 ? "singer" : lyricistWorks.length > 0 ? "lyricist" : "all"} className="w-full">
              <TabsList className="grid grid-cols-4 max-w-lg">
                {singerWorks.length > 0 && (
                  <TabsTrigger value="singer">
                    কণ্ঠ ({toBengaliNumerals(singerWorks.length)})
                  </TabsTrigger>
                )}
                <TabsTrigger value="lyricist">
                  রচিত ({toBengaliNumerals(lyricistWorks.length)})
                </TabsTrigger>
                <TabsTrigger value="composer">
                  সুর ({toBengaliNumerals(composerWorks.length)})
                </TabsTrigger>
                <TabsTrigger value="all">
                  সকল ({toBengaliNumerals(works.length)})
                </TabsTrigger>
              </TabsList>

              {singerWorks.length > 0 && (
                <TabsContent value="singer" className="mt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {singerWorks.slice(0, 40).map(w => (
                      <Link
                        key={w.id}
                        href={`/song/${encodeURIComponent(w.slug)}`}
                        className="p-3.5 rounded-xl border border-border/40 bg-card hover:bg-accent/50 transition-colors flex items-center justify-between group"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-sm group-hover:text-primary transition-colors">{w.title_bn}</p>
                          <p className="text-xs text-muted-foreground">
                            {w.year ? `${toBengaliNumerals(w.year)} • ` : ''}{w.subtype || 'গান'}
                          </p>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                      </Link>
                    ))}
                  </div>
                </TabsContent>
              )}

              <TabsContent value="lyricist" className="mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {lyricistWorks.slice(0, 40).map(w => (
                    <Link
                      key={w.id}
                      href={`/song/${encodeURIComponent(w.slug)}`}
                      className="p-3.5 rounded-xl border border-border/40 bg-card hover:bg-accent/50 transition-colors flex items-center justify-between group"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">{w.title_bn}</p>
                        <p className="text-xs text-muted-foreground">
                          {w.year ? `${toBengaliNumerals(w.year)} • ` : ''}{w.subtype || 'গান'}
                        </p>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="composer" className="mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {composerWorks.slice(0, 40).map(w => (
                    <Link
                      key={w.id}
                      href={`/song/${encodeURIComponent(w.slug)}`}
                      className="p-3.5 rounded-xl border border-border/40 bg-card hover:bg-accent/50 transition-colors flex items-center justify-between group"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">{w.title_bn}</p>
                        <p className="text-xs text-muted-foreground">
                          {w.year ? `${toBengaliNumerals(w.year)} • ` : ''}{w.subtype || 'গান'}
                        </p>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="all" className="mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {works.slice(0, 50).map(w => (
                    <Link
                      key={w.id}
                      href={`/song/${encodeURIComponent(w.slug)}`}
                      className="p-3.5 rounded-xl border border-border/40 bg-card hover:bg-accent/50 transition-colors flex items-center justify-between group"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">{w.title_bn}</p>
                        <p className="text-xs text-muted-foreground">
                          {w.year ? `${toBengaliNumerals(w.year)} • ` : ''}{w.subtype || 'গান'}
                        </p>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sources */}
          {sources.length > 0 && (
            <div className="pt-6 border-t border-border/40">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2 mb-2">
                <BookOpen className="w-4 h-4 text-primary" />
                <span>তথ্যের তথ্যসূত্র</span>
              </h3>
              <div className="space-y-1 text-xs text-muted-foreground">
                {sources.map(s => (
                  <p key={s.id}>• {s.title} {s.publisher ? `(${s.publisher})` : ''}</p>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
