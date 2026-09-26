'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import SearchBar from '@/components/search-bar';
import { Music, Users, Calendar, Library, PlusCircle, Sparkles, Feather, Disc3 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Header() {
  const pathname = usePathname();

  const navLinks = [
    { href: '/songs', label: 'সকল গান', icon: Music },
    { href: '/artists', label: 'শিল্পী', icon: Users },
    { href: '/lyricists', label: 'গীতিকার', icon: Feather },
    { href: '/composers', label: 'সুরকার', icon: Disc3 },
    { href: '/genres', label: 'ঘরানা', icon: Library },
    { href: '/timeline', label: 'টাইমলাইন', icon: Calendar },
    { href: '/contribute', label: 'তথ্য যোগ করুন', icon: PlusCircle, highlight: true },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60 shadow-sm transition-all">
      <div className="container flex h-16 items-center justify-between gap-4 px-4 mx-auto">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative w-9 h-9 rounded-xl overflow-hidden shadow-md group-hover:scale-105 transition-transform bg-primary/10 flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="বাংলা গান লোগো"
                width={36}
                height={36}
                className="object-cover"
                onError={(e) => {
                  // Fallback if logo not found
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <Music className="w-5 h-5 text-primary absolute" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-primary to-amber-600 bg-clip-text text-transparent">
                বাংলা গান
              </span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                সংগীত জ্ঞানভাণ্ডার
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all text-muted-foreground hover:text-foreground hover:bg-accent/60",
                    isActive && "text-primary font-semibold bg-primary/10",
                    item.highlight && "text-amber-600 dark:text-amber-400 font-semibold hover:bg-amber-500/10"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.highlight && <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-48 sm:w-64 md:w-80">
            <SearchBar />
          </div>
        </div>
      </div>
    </header>
  );
}
