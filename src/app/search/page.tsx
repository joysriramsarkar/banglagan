'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Frown, Search as SearchIcon, User, ArrowRight, Sparkles, Disc3 } from 'lucide-react';
import { toBengaliNumerals } from '@/lib/utils';
import { artistRoleLabels } from '@/lib/artist-roles';
import { Badge } from '@/components/ui/badge';
import type { ArtistV2, WorkV2 } from '@/types/v2';

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const [works, setWorks] = React.useState<WorkV2[]>([]);
  const [artists, setArtists] = React.useState<ArtistV2[]>([]);
  const [albums, setAlbums] = React.useState<unknown[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!query.trim()) {
      setLoading(false);
      setWorks([]);
      setArtists([]);
      setAlbums([]);
      return;
    }

    setLoading(true);
    setError(null);

    fetch(`/api/v2/search?q=${encodeURIComponent(query)}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setWorks(data.data || []);
          setArtists(data.artists || []);
          setAlbums(data.albums || []);
        } else {
          setError(data.error || 'অনুসন্ধান করতে ব্যর্থ হয়েছে।');
        }
      })
      .catch(err => {
        console.error('Search error:', err);
        setError('সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে।');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query]);

  const total = works.length + artists.length + albums.length;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Search Result Header */}
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-2xl bg-primary/10 text-primary">
            <SearchIcon className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {query ? `"${query}"-এর অনুসন্ধান ফলাফল` : 'গান ও শিল্পী অনুসন্ধান'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              বাংলা এবং রোমান লিপ্যন্তর (Transliteration) উভয় মাধ্যমেই অনুসন্ধান সমর্থিত
            </p>
          </div>
        </div>

        {!loading && !error && query && (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>মোট {toBengaliNumerals(total)}টি ফলাফল পাওয়া গেছে</span>
          </div>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="p-4 rounded-2xl border border-border/40 bg-card space-y-3">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && (
        <Alert variant="destructive">
          <AlertTitle>ত্রুটি</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Empty query state */}
      {!loading && !query && (
        <div className="text-center py-16 space-y-3">
          <SearchIcon className="w-12 h-12 text-muted-foreground/40 mx-auto" />
          <p className="text-lg font-semibold text-foreground">অনুসন্ধান করতে উপরে লিখুন</p>
          <p className="text-xs text-muted-foreground">
            উদাহরণ: &ldquo;একলা চলো&rdquo;, &ldquo;ekla chalo&rdquo;, &ldquo;রবীন্দ্রনাথ&rdquo;, &ldquo;হেমন্ত&rdquo;
          </p>
        </div>
      )}

      {/* No results */}
      {!loading && query && total === 0 && !error && (
        <div className="text-center py-16 space-y-4 rounded-2xl border border-border/40 bg-secondary/10 p-8">
          <Frown className="w-12 h-12 text-muted-foreground mx-auto" />
          <div>
            <p className="text-lg font-bold text-foreground">&ldquo;{query}&rdquo; এর কোনো ফলাফল পাওয়া যায়নি</p>
            <p className="text-xs text-muted-foreground mt-1">
              বানান পরীক্ষা করুন অথবা ইংরেজি ফোনেটিক টাইপিং ব্যবহার করুন (যেমন: &ldquo;amar sonar bangla&rdquo;)
            </p>
          </div>
          <Link href="/contribute">
            <Badge variant="outline" className="mt-2 text-xs py-1.5 px-4 cursor-pointer hover:bg-primary/10">
              গানটি কি অনুপস্থিত? তথ্য যোগ করুন
            </Badge>
          </Link>
        </div>
      )}

      {/* Grouped results */}
      {!loading && query && total > 0 && !error && (
        <Tabs defaultValue="songs" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="songs">গান ({toBengaliNumerals(works.length)})</TabsTrigger>
            <TabsTrigger value="artists">শিল্পী ({toBengaliNumerals(artists.length)})</TabsTrigger>
            <TabsTrigger value="albums">অ্যালবাম ({toBengaliNumerals(albums.length)})</TabsTrigger>
          </TabsList>

          <TabsContent value="songs" className="mt-6">
            {works.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">কোনো গান পাওয়া যায়নি।</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {works.map((work) => (
                  <Link
                    key={work.id}
                    href={`/song/${encodeURIComponent(work.slug)}`}
                    className="p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all group flex items-center justify-between"
                  >
                    <div className="space-y-1.5 min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base text-foreground group-hover:text-primary transition-colors truncate">
                          {work.title_bn}
                        </span>
                        {work.year && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground shrink-0">
                            {toBengaliNumerals(work.year)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pt-1">
                        <span>গীতিকার: {work.lyricist_name || 'অজানা'}</span>
                        <span>•</span>
                        <span>সুরকার: {work.composer_name || 'অজানা'}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="artists" className="mt-6">
            {artists.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">কোনো শিল্পী পাওয়া যায়নি।</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {artists.map((artist) => (
                  <Link
                    key={artist.id}
                    href={`/artists/${encodeURIComponent(artist.slug || artist.id)}`}
                    className="p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all group flex items-center gap-3"
                  >
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 overflow-hidden">
                      {artist.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={artist.image_url} alt={artist.name_bn} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-grow">
                      <p className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                        {artist.name_bn}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {artistRoleLabels(artist.roles, 3).join(', ') || 'শিল্পী'}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="albums" className="mt-6">
            <div className="text-center py-12 rounded-2xl border border-border/40 bg-secondary/10">
              <Disc3 className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">অ্যালবামের তথ্য এখনো প্রকাশিত হয়নি।</p>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
