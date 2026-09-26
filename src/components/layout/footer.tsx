import Link from 'next/link';
import { Music } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="py-8 md:py-10 border-t bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8 text-xs">
          <div className="space-y-2">
            <p className="font-semibold text-foreground text-sm">অন্বেষণ করুন</p>
            <ul className="space-y-1 text-muted-foreground">
              <li><Link href="/songs" className="hover:text-primary transition-colors">সকল গান</Link></li>
              <li><Link href="/artists" className="hover:text-primary transition-colors">শিল্পী</Link></li>
              <li><Link href="/lyricists" className="hover:text-primary transition-colors">গীতিকার</Link></li>
              <li><Link href="/composers" className="hover:text-primary transition-colors">সুরকার</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-foreground text-sm">বিভাগ</p>
            <ul className="space-y-1 text-muted-foreground">
              <li><Link href="/genres" className="hover:text-primary transition-colors">ঘরানা ও পর্যায়</Link></li>
              <li><Link href="/timeline" className="hover:text-primary transition-colors">কালানুক্রমিক ইতিহাস</Link></li>
              <li><Link href="/search" className="hover:text-primary transition-colors">অনুসন্ধান</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-foreground text-sm">অবদান</p>
            <ul className="space-y-1 text-muted-foreground">
              <li><Link href="/contribute" className="hover:text-primary transition-colors">তথ্য যোগ করুন</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-primary" />
              <span className="font-bold text-sm bg-gradient-to-r from-primary to-amber-600 bg-clip-text text-transparent">বাংলা গান</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              বাংলা সংগীতের উন্মুক্ত জ্ঞানভাণ্ডার। সকলের জন্য, সকলের দ্বারা।
            </p>
          </div>
        </div>

        <div className="border-t border-border/40 pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            © {currentYear} বাংলা গান। তথ্য ও মৌলিক লেখা সর্বসাধারণের জন্য উন্মুক্ত (
            <a
              href="https://creativecommons.org/publicdomain/zero/1.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary underline"
            >
              CC0
            </a>
            )। গানের স্বত্ব তার মূল স্বত্বাধিকারীর।
          </p>
        </div>
      </div>
    </footer>
  );
}
