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
import { InteractiveTeaserSection, type InteractiveTab } from './components/InteractiveTeaserSection';
import { MusicAmbience } from './components/MusicAmbience';
import { RetroMicCursor } from './components/RetroMicCursor';
import { Reviews } from './components/Reviews';
import { VinylPlayer } from './components/VinylPlayer';
import { VoiceTestTrigger } from './components/VoiceTestTrigger';
import { NAV_LINKS, SITE_CONFIG } from './data/content';

// Heavy interactive views & modals stay lazy-loaded so initial landing page loads fast
const BookingModal = lazy(() =>
  import('./components/BookingModal').then((m) => ({ default: m.BookingModal }))
);
const VoiceTestModal = lazy(() =>
  import('./components/VoiceTestModal').then((m) => ({ default: m.VoiceTestModal }))
);
const InteractiveStudioPage = lazy(() =>
  import('./components/InteractiveStudioPage').then((m) => ({
    default: m.InteractiveStudioPage,
  }))
);

function parseInteractiveRoute(hash: string): {
  isInteractive: boolean;
  tab: InteractiveTab;
} {
  if (hash === '#/anatomy' || hash === '#/interactive' || hash === '#/interactive/anatomy') {
    return { isInteractive: true, tab: 'anatomy' };
  }
  if (hash === '#/interactive/piano') {
    return { isInteractive: true, tab: 'piano' };
  }
  if (hash === '#/interactive/test') {
    return { isInteractive: true, tab: 'test' };
  }
  return { isInteractive: false, tab: 'anatomy' };
}

export function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [bookingOpen, setBookingOpen] = useState(false);
  const [voiceTestOpen, setVoiceTestOpen] = useState(false);
  const initialRoute =
    typeof window !== 'undefined' ? parseInteractiveRoute(window.location.hash) : { isInteractive: false, tab: 'anatomy' as InteractiveTab };
  const [routePage, setRoutePage] = useState<'home' | 'interactive'>(
    initialRoute.isInteractive ? 'interactive' : 'home'
  );
  const [interactiveTab, setInteractiveTab] = useState<InteractiveTab>(initialRoute.tab);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseInteractiveRoute(window.location.hash);
      setRoutePage(parsed.isInteractive ? 'interactive' : 'home');
      if (parsed.isInteractive) {
        setInteractiveTab(parsed.tab);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openInteractiveTab = (tab: InteractiveTab, autoLaunchModal = false) => {
    window.location.hash = `#/interactive/${tab}`;
    setRoutePage('interactive');
    setInteractiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (autoLaunchModal && tab === 'test') {
      setVoiceTestOpen(true);
    }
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
      {routePage !== 'interactive' && <RetroMicCursor />}
      {routePage !== 'interactive' && <MusicAmbience />}
      {routePage !== 'interactive' && <VinylPlayer />}
      {routePage !== 'interactive' && <VoiceTestTrigger onOpen={openVoiceTest} />}
      {routePage !== 'interactive' && <CookieNotice />}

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
        onOpenInteractive={openInteractiveTab}
        onNavigateHomeSection={navigateHomeSection}
        isInteractivePage={routePage === 'interactive'}
        activeInteractiveTab={interactiveTab}
      />

      {routePage === 'interactive' ? (
        <Suspense
          fallback={
            <div className="flex min-h-[75vh] items-center justify-center bg-[#090D16] text-sm text-zinc-300">
              Загрузка интерактивной студии…
            </div>
          }
        >
          <InteractiveStudioPage
            isDarkTheme={isDark}
            activeTab={interactiveTab}
            onSelectTab={(tab) => openInteractiveTab(tab)}
            onOpenVoiceTest={openVoiceTest}
          />
        </Suspense>
      ) : (
        <>
          <main className="overflow-x-clip">
            <Hero onOpenBooking={openBooking} />
            <About />
            <Formats onOpenBooking={openBooking} />
            <InteractiveTeaserSection onOpenTab={openInteractiveTab} />
            <Certificates />
            <Reviews />
            <FaqAccordion />
            <Contacts isDark={isDark} onOpenBooking={openBooking} />
          </main>

          <footer
            id="site-footer"
            className="relative z-10 border-t border-zinc-900/10 pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-sm text-zinc-500 dark:border-white/10 dark:text-zinc-400 md:pb-24"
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
                  className="group inline-flex md:hidden items-center gap-2 rounded-full border border-[#B45309]/45 bg-[#B45309]/10 px-5 py-2 text-xs font-bold text-[#B45309] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B45309] hover:text-white dark:border-[#E2A856]/55 dark:bg-[#E2A856]/12 dark:text-[#E2A856] dark:hover:bg-[#E2A856] dark:hover:text-[#0D0C10]"
                >
                  <span>Наверх</span>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#B45309]/15 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:bg-white/20 dark:bg-[#E2A856]/20 dark:group-hover:bg-black/15">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </span>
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
