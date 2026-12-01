import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { About } from './components/About';
import { Certificates } from './components/Certificates';
import { Contacts } from './components/Contacts';
import { CookieNotice } from './components/CookieNotice';
import { FaqAccordion } from './components/FaqAccordion';
import { Formats } from './components/Formats';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MusicAmbience } from './components/MusicAmbience';
import { RetroMicCursor } from './components/RetroMicCursor';
import { Reviews } from './components/Reviews';
import { VinylPlayer } from './components/VinylPlayer';
import { VocalAtlasSection } from './components/VocalAtlasSection';
import { VocalPiano } from './components/VocalPiano';
import { VoiceTestTrigger } from './components/VoiceTestTrigger';
import { NAV_LINKS, SITE_CONFIG } from './data/content';

// Only heavy interactive modals stay lazy-loaded so initial page layout has zero CLS shifts
const BookingModal = lazy(() =>
  import('./components/BookingModal').then((m) => ({ default: m.BookingModal }))
);
const VoiceTestModal = lazy(() =>
  import('./components/VoiceTestModal').then((m) => ({ default: m.VoiceTestModal }))
);
const VoiceAnatomyPage = lazy(() =>
  import('./components/VoiceAnatomyPage/VoiceAnatomyPage').then((m) => ({
    default: m.VoiceAnatomyPage,
  }))
);

export function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [bookingOpen, setBookingOpen] = useState(false);
  const [voiceTestOpen, setVoiceTestOpen] = useState(false);
  const [routePage, setRoutePage] = useState<'home' | 'anatomy'>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#/anatomy') {
      return 'anatomy';
    }
    return 'home';
  });

  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash === '#/anatomy' ? 'anatomy' : 'home';
      setRoutePage(next);
      if (next === 'anatomy') window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openAnatomyPage = () => {
    window.location.hash = '#/anatomy';
    setRoutePage('anatomy');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const navigateHomeSection = (href: string) => {
    window.location.hash = href === '#top' ? '' : href;
    setRoutePage('home');
    window.setTimeout(() => {
      if (href === '#top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const id = href.replace(/^#/, '');
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('vocal-studio-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const openBooking = () => setBookingOpen(true);
  const openVoiceTest = () => setVoiceTestOpen(true);

  return (
    <div className="relative min-h-screen bg-[#FAF8F5] text-[#18181B] transition-colors duration-300 dark:bg-[#0D0C10] dark:text-[#F5F3EF]">
      {routePage !== 'anatomy' && <RetroMicCursor />}
      <MusicAmbience />
      {routePage !== 'anatomy' && <VinylPlayer />}
      {routePage !== 'anatomy' && <VoiceTestTrigger onOpen={openVoiceTest} />}
      <CookieNotice />

      <Suspense fallback={null}>
        {bookingOpen && (
          <BookingModal isOpen={bookingOpen} onClose={() => setBookingOpen(false)} />
        )}
        {voiceTestOpen && (
          <VoiceTestModal
            isOpen={voiceTestOpen}
            onClose={() => setVoiceTestOpen(false)}
            onOpenBooking={openBooking}
          />
        )}
      </Suspense>

      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenBooking={openBooking}
        onOpenVoiceTest={openVoiceTest}
        onOpenAnatomyPage={openAnatomyPage}
        onNavigateHomeSection={navigateHomeSection}
        isAnatomyPage={routePage === 'anatomy'}
      />

      {routePage === 'anatomy' ? (
        <Suspense
          fallback={
            <div className="flex min-h-[75vh] items-center justify-center bg-[#090D16] text-sm text-zinc-300">
              Загрузка 3D-страницы «Анатомия голоса»…
            </div>
          }
        >
          <VoiceAnatomyPage
            isDarkTheme={isDark}
            onBackHome={() => navigateHomeSection('#top')}
          />
        </Suspense>
      ) : (
        <>
          <main className="overflow-x-clip">
            <Hero onOpenBooking={openBooking} />
            <About />
            <Formats onOpenBooking={openBooking} />
            <VocalPiano />
            <Certificates />
            <VocalAtlasSection
              isDarkTheme={isDark}
              onOpenAnatomyPage={openAnatomyPage}
            />
            <Reviews />
            <FaqAccordion />
            <Contacts isDark={isDark} onOpenBooking={openBooking} />
          </main>

          <footer
            id="site-footer"
            className="relative z-10 border-t border-zinc-900/10 pt-8 pb-24 text-sm text-zinc-500 dark:border-white/10 dark:text-zinc-400 md:pb-28"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-center justify-between gap-4 border-b border-zinc-900/8 pb-6 dark:border-white/8 md:flex-row">
                <nav aria-label="Навигация в подвале" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  {NAV_LINKS.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-xs font-medium text-zinc-600 transition-colors hover:text-[#B45309] dark:text-zinc-400 dark:hover:text-[#E2A856]"
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>

                <a
                  href="#top"
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-900/12 bg-[#F2EDE6]/80 px-3.5 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:border-[#B45309]/45 hover:text-[#B45309] dark:border-white/12 dark:bg-[#16151C] dark:text-zinc-200 dark:hover:border-[#E2A856]/45 dark:hover:text-[#E2A856]"
                >
                  <span>Наверх</span>
                  <ArrowUp className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-5 flex flex-col items-center justify-between gap-2 text-center text-xs sm:flex-row sm:text-left">
                <p>
                  © {new Date().getFullYear()} {SITE_CONFIG.brandName} — {SITE_CONFIG.brandSubtitle}
                </p>
                <p>Очно в оборудованной студии и онлайн • Современная вокальная механика и фонопедия</p>
              </div>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

export default App;
