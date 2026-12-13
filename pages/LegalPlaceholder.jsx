import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PacestroLogo from '@/components/landing/PacestroLogo';

// Placeholder for legal pages that do not yet have copy. No legal text is
// invented here — it simply signals that the page is on the roadmap.
export default function LegalPlaceholder({ title }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    const html = document.documentElement;
    const wasDark = html.classList.contains('dark');
    html.classList.remove('dark');
    return () => {
      if (wasDark) html.classList.add('dark');
    };
  }, []);

  return (
    <div className="min-h-screen bg-white text-navy antialiased flex flex-col">
      <header className="h-16 flex items-center px-5 sm:px-6 border-b border-slate-200">
        <Link to="/" className="flex items-center gap-2">
          <PacestroLogo className="h-7 w-7" />
          <span className="font-display text-xl font-extrabold tracking-tight text-navy">Music Magicians</span>
        </Link>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/40">{title}</p>
        <h1 className="mt-4 font-heading text-3xl sm:text-4xl font-extrabold tracking-tight">This page is coming soon.</h1>
        <p className="mt-4 text-navy/60 max-w-md">
          We are still preparing this page. If you have a question in the meantime, please contact support.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center justify-center h-12 px-7 rounded-full bg-navy text-white text-sm font-semibold hover:bg-navy/90 transition"
        >
          Back to Music Magicians
        </Link>
      </main>
    </div>
  );
}