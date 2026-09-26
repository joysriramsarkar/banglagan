'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, CheckCircle2, ShieldCheck, History, Send, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function ContributePage() {
  const [formData, setFormData] = useState({
    title_bn: '',
    artist_name: '',
    lyricist_name: '',
    composer_name: '',
    year: '',
    genre: '',
    source_title: '',
    lyrics_text: '',
    contributor_name: '',
    contributor_email: '',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title_bn.trim() || !formData.contributor_name.trim()) {
      setError('গানের নাম এবং আপনার নাম বাধ্যতামূলক।');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v2/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'new_song',
          contributor_name: formData.contributor_name,
          contributor_email: formData.contributor_email,
          data: formData,
          notes: formData.notes
        })
      });

      const json = await res.json();
      if (json.success) {
        setSuccess(true);
        setFormData({
          title_bn: '',
          artist_name: '',
          lyricist_name: '',
          composer_name: '',
          year: '',
          genre: '',
          source_title: '',
          lyrics_text: '',
          contributor_name: '',
          contributor_email: '',
          notes: '',
        });
      } else {
        setError(json.error || 'তথ্য পাঠাতে সমস্যা হয়েছে।');
      }
    } catch (err: any) {
      setError('সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="text-center space-y-2">
        <Badge variant="outline" className="px-3 py-1 border-primary/40 text-primary">
          <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
          উন্মুক্ত সংগীত অবদান প্রকল্প
        </Badge>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
          বাংলা গানের জ্ঞানভাণ্ডারে তথ্য যোগ বা সংশোধন করুন
        </h1>
        <p className="text-muted-foreground text-sm">
          উইকিপিডিয়ার মতো কমিউনিটি-পরিচালিত বাংলা সংগীত এনসাইক্লোপিডিয়ায় আপনার অবদান মূল্যবান
        </p>
      </div>

      {/* Workflow Explanation Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-secondary/30 border border-border/40 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center shrink-0">১</span>
          <span>তথ্য সাবমিট করুন (Pending)</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center shrink-0">২</span>
          <span>গবেষক দল দ্বারা যাচাই (Review)</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-600 font-bold flex items-center justify-center shrink-0">৩</span>
          <span>ডেটাবেসে প্রকাশ (Verified)</span>
        </div>
      </div>

      {success && (
        <Alert className="bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          <AlertTitle className="font-bold">সফলভাবে জমা হয়েছে!</AlertTitle>
          <AlertDescription className="text-sm">
            আপনার পাঠানো তথ্য আমাদের রিভিউয়ারদের কাছে জমা হয়েছে। যাচাইয়ের পর এটি বাংলা গানের জ্ঞানভাণ্ডারে যুক্ত হবে।
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>ত্রুটি</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Form Card */}
      <Card className="shadow-lg border-border/60">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-foreground">গানের তথ্য ফর্ম</CardTitle>
          <CardDescription className="text-xs">
            নির্ভরযোগ্য তথ্যের জন্য অনুগ্রহ করে নির্ভরযোগ্য বই, রেকর্ড বা সঠিক উৎস উল্লেখ করুন
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="title_bn" className="text-xs font-semibold">গানের নাম (বাংলায়) *</Label>
                <Input
                  id="title_bn"
                  placeholder="যেমন: এই পথ যদি না শেষ হয়"
                  value={formData.title_bn}
                  onChange={(e) => setFormData({ ...formData, title_bn: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="artist_name" className="text-xs font-semibold">শিল্পী / কণ্ঠশিল্পী</Label>
                <Input
                  id="artist_name"
                  placeholder="যেমন: হেমন্ত মুখোপাধ্যায়"
                  value={formData.artist_name}
                  onChange={(e) => setFormData({ ...formData, artist_name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lyricist_name" className="text-xs font-semibold">গীতিকার</Label>
                <Input
                  id="lyricist_name"
                  placeholder="যেমন: গৌরীপ্রসন্ন মজুমদার"
                  value={formData.lyricist_name}
                  onChange={(e) => setFormData({ ...formData, lyricist_name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="composer_name" className="text-xs font-semibold">সুরকার</Label>
                <Input
                  id="composer_name"
                  placeholder="যেমন: হেমন্ত মুখোপাধ্যায়"
                  value={formData.composer_name}
                  onChange={(e) => setFormData({ ...formData, composer_name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="year" className="text-xs font-semibold">প্রকাশ বা সৃষ্টির সাল</Label>
                <Input
                  id="year"
                  placeholder="যেমন: 1961"
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="genre" className="text-xs font-semibold">ঘরানা / পর্যায়</Label>
                <Input
                  id="genre"
                  placeholder="যেমন: চলচ্চিত্রের গান / আধুনিক"
                  value={formData.genre}
                  onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="source_title" className="text-xs font-semibold">তথ্যের উৎস (বই / এলপি রেকর্ড / বিশ্বস্ত ওয়েবসাইট)</Label>
              <Input
                id="source_title"
                placeholder="যেমন: সপ্তপদী (১৯৬১) চলচ্চিত্রের সাউন্ডট্র্যাক ক্যাটালগ"
                value={formData.source_title}
                onChange={(e) => setFormData({ ...formData, source_title: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lyrics_text" className="text-xs font-semibold">গানের কথা (যদি জানা থাকে)</Label>
              <Textarea
                id="lyrics_text"
                rows={4}
                placeholder="গানের সম্পূর্ণ কথা লিখুন বা পেস্ট করুন..."
                value={formData.lyrics_text}
                onChange={(e) => setFormData({ ...formData, lyrics_text: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/40">
              <div className="space-y-1.5">
                <Label htmlFor="contributor_name" className="text-xs font-semibold">আপনার নাম *</Label>
                <Input
                  id="contributor_name"
                  placeholder="যেমন: অনির্বাণ সরকার"
                  value={formData.contributor_name}
                  onChange={(e) => setFormData({ ...formData, contributor_name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contributor_email" className="text-xs font-semibold">ইমেইল (ঐচ্ছিক)</Label>
                <Input
                  id="contributor_email"
                  type="email"
                  placeholder="name@example.com"
                  value={formData.contributor_email}
                  onChange={(e) => setFormData({ ...formData, contributor_email: e.target.value })}
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full mt-4 font-semibold text-sm">
              {loading ? 'জমা হচ্ছে...' : 'তথ্য জমা দিন'}
              <Send className="w-4 h-4 ml-2" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
