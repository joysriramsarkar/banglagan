'use client';

import * as React from 'react';
import Link from 'next/link';
import { Music, ArrowRight, Sparkles } from 'lucide-react';
import { normalizeSearchQuery, romanVariantsForSearch, toBengaliNumerals } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { WorkV2 } from '@/types/v2';

const PAGE_SIZE = 36;

export default function AllSongsPage() {
  const [works, setWorks] = React.useState<WorkV2[]>([]);
  const [filteredWorks, setFilteredWorks] = React.useState<WorkV2[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/v2/works?limit=2500')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setWorks(data.data || []);
          setFilteredWorks(data.data || []);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredWorks(works);
      setCurrentPage(1);
      return;
    }

    const term = normalizeSearchQuery(searchTerm);
    const tokens = term.split(/\s+/).filter(Boolean);
    const filtered = works.filter(w => {
      // Roman aliases stay searchable but are never shown as the song name.
      const searchable = [
        w.title_bn,
        w.title_en || '',
        w.lyricist_name || '',
        w.composer_name || '',
        ...(w.genre || []),
        ...romanVariantsForSearch(w.title_bn),
        ...romanVariantsForSearch(w.lyricist_name || ''),
        ...romanVariantsForSearch(w.composer_name || ''),
      ].map(v => normalizeSearchQuery(v)).join(' ');
      return tokens.every(t => searchable.includes(t));
    });
    setFilteredWorks(filtered);
    setCurrentPage(1);
  }, [searchTerm, works]);

  const totalPages = Math.ceil(filteredWorks.length / PAGE_SIZE) || 1;
  const paginatedWorks = filteredWorks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground flex items-center gap-3">
            <span className="p-2 rounded-2xl bg-primary/10 text-primary">
              <Music className="w-8 h-8" />
            </span>
            <span>সকল বাংলা গান</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            ক্যানোনিকাল ডেটাবেসে সংরক্ষিত সকল প্রামাণ্য গানের তালিকা
          </p>
        </div>

        <Badge variant="outline" className="text-sm px-4 py-1.5 self-start sm:self-auto border-primary/30 text-primary">
          মোট গান: {toBengaliNumerals(works.length)}টি
        </Badge>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex items-center gap-3">
        <Input
          placeholder="গানের নাম, গীতিকার বা সুরকার দিয়ে খুঁজুন..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md bg-card"
        />
        {searchTerm && (
          <span className="text-xs text-muted-foreground">
            {toBengaliNumerals(filteredWorks.length)}টি পাওয়া গেছে
          </span>
        )}
      </div>

      {/* Songs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="p-4 rounded-2xl border border-border/40 bg-card h-24 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {paginatedWorks.map((work) => (
            <Link
              key={work.id}
              href={`/song/${encodeURIComponent(work.slug)}`}
              className="p-4 rounded-2xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {work.title_bn}
                  </span>
                  {work.year && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground shrink-0">
                      {toBengaliNumerals(work.year)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                  {work.lyricist_name ? `গীতিকার: ${work.lyricist_name}` : work.subtype || 'বাংলা গান'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 mt-2 border-t border-border/30 text-xs text-muted-foreground">
                <span className="truncate">
                  {work.genre && work.genre[0] ? work.genre[0] : 'গান'}
                </span>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 pt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          >
            পূর্ববর্তী
          </Button>
          <span className="text-sm px-3 text-muted-foreground">
            পৃষ্ঠা {toBengaliNumerals(currentPage)} / {toBengaliNumerals(totalPages)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          >
            পরবর্তী
          </Button>
        </div>
      )}
    </div>
  );
}
