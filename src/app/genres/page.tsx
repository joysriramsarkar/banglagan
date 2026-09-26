import React from 'react';
import Link from 'next/link';
import { getAllGenres, getAllWorks } from '@/services/v2-database';
import { Library, Sparkles, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toBengaliNumerals } from '@/lib/utils';

export const revalidate = 3600;

export const metadata = {
  title: 'সকল ঘরানা ও পর্যায় (Genres & Parjaay) - বাংলা গান',
  description: 'রবীন্দ্রসংগীত পর্যায়, নজরুলগীতি, লোকসংগীত, আধুনিক গানসহ সকল সংগীত বিভাগ।',
};

// Bengali labels for English category strings
const categoryBengali: Record<string, string> = {
  semi_classical: 'আধা-শাস্ত্রীয়',
  classical: 'শাস্ত্রীয়',
  modern: 'আধুনিক',
  film: 'চলচ্চিত্র',
  folk: 'লোকসংগীত',
  patriotic: 'দেশাত্মবোধক',
  devotional: 'ভক্তিমূলক',
  western: 'পাশ্চাত্য',
  fusion: 'ফিউশন',
  indie: 'ইন্ডি',
  rap: 'র‍্যাপ',
};

export default async function GenresPage() {
  const [genres] = await Promise.all([
    getAllGenres(),
    getAllWorks()
  ]);

  // Rabindrasangeet Parjaay list
  const rabindraParjaay = [
    { name: 'পূজা', desc: 'ভক্তি, আত্মনিবেদন ও আধ্যাত্মিক গান', count: 617 },
    { name: 'প্রেম', desc: 'প্রণয়, বিরহ, অনুভূতি ও মিলনের গান', count: 395 },
    { name: 'প্রকৃতি', desc: 'ঋতুভিত্তিক বৈচিত্র্য: বর্ষা, বসন্ত, শরৎ ও শীত', count: 283 },
    { name: 'স্বদেশ', desc: 'দেশাত্মবোধক ও জাতীয় উদ্দীপনার গান', count: 46 },
    { name: 'আনুষ্ঠানিক', desc: 'উৎসব, জন্মদিন, বিদায় ও মাঙ্গলিক গান', count: 18 },
    { name: 'বিচিত্র', desc: 'নানা বিচিত্র ভাব ও স্বাদের গান', count: 58 },
    { name: 'নৃত্যনাট্য', desc: 'চিত্রাঙ্গদা, চণ্ডালিকা, মায়ার খেলা ও শ্যামা', count: 200 }
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-16">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <Badge variant="outline" className="px-3 py-1 border-primary/40 text-primary">
          <Library className="w-3.5 h-3.5 mr-1.5" />
          সংগীত ধারা ও পর্যায় বিন্যাস
        </Badge>
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground">
          বাংলা গানের ঘরানা ও রবীন্দ্রসংগীত পর্যায়
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          গীতবিতানের প্রামাণ্য পর্যায় থেকে আধুনিক মেলোডি ও লোকসংগীতের ঐতিহ্যবাহী শ্রেণিকরণ
        </p>
      </div>

      {/* Special Feature: Geetobitan Parjaay Explorer */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-border/40 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>রবীন্দ্রসংগীত পর্যায় (গীতবিতান অনুযায়ী)</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              রবীন্দ্রনাথ ঠাকুরের গানের বিষয়ভিত্তিক প্রামাণ্য পর্যায় বিভাগ
            </p>
          </div>
          <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            ৭টি মূল পর্যায়
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rabindraParjaay.map((p) => (
            <Link
              key={p.name}
              href={`/search?q=${encodeURIComponent(p.name)}`}
              className="p-5 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-card to-amber-500/5 hover:border-amber-500/50 hover:shadow-lg transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl font-extrabold text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {p.name} পর্যায়
                </span>
                <Badge variant="outline" className="text-xs border-amber-500/30">
                  প্রায় {toBengaliNumerals(p.count)}টি গান
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                {p.desc}
              </p>
              <div className="mt-4 flex items-center text-xs font-semibold text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform">
                গানগুলো দেখুন <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Broad Genres List */}
      <div className="space-y-6">
        <div className="border-b border-border/40 pb-4">
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Library className="w-5 h-5 text-primary" />
            <span>সকল সাধারণ সংগীত ধারা (Genres)</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {genres.map((genre) => (
            <Link
              key={genre.id}
              href={`/genres/${genre.id}`}
              className="p-4 rounded-xl border border-border/50 bg-card hover:bg-accent/40 hover:border-primary/40 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                    {genre.name_bn}
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    {categoryBengali[genre.category || ''] || genre.category || 'সংগীত'}
                  </Badge>
                </div>
                {genre.description && (
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    {genre.description}
                  </p>
                )}
              </div>
              <div className="mt-3 text-xs text-primary font-medium flex items-center gap-1">
                অন্বেষণ করুন <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
