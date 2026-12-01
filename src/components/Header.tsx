import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioWaveform,
  Award,
  CalendarCheck,
  ChevronDown,
  HelpCircle,
  MapPin,
  Menu,
  Mic,
  MicVocal,
  Music2,
  Piano,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/content';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenBooking: () => void;
  onOpenVoiceTest: () => void;
  onOpenAnatomyPage: () => void;
  onNavigateHomeSection?: (href: string) => void;
  isAnatomyPage?: boolean;
}

const PRIMARY_LINKS = [
  { label: 'Обо мне', href: '#about', icon: MicVocal },
  { label: 'Занятия', href: '#formats', icon: Music2 },
  { label: 'Пианино', href: '#vocal-piano', icon: Piano },
];

const INFO_DROPDOWN_LINKS = [
  { label: 'Дипломы и база', href: '#certificates', icon: Award },
  { label: 'Отзывы учеников', href: '#reviews', icon: Star },
  { label: 'Частые вопросы', href: '#faq', icon: HelpCircle },
  { label: 'Контакты и карта', href: '#contacts', icon: MapPin },
];

export function Header({
  isDark,
  onToggleTheme,
  onOpenBooking,
  onOpenVoiceTest,
  onOpenAnatomyPage,
  onNavigateHomeSection,
  isAnatomyPage = false,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const infoMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setInfoOpen(false);
      }
    };
    const onDocPointerDown = (e: PointerEvent) => {
      if (infoMenuRef.current && !infoMenuRef.current.contains(e.target as Node)) {
        setInfoOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onDocPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onDocPointerDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
          scrolled
            ? 'border-b border-zinc-900/10 bg-[#FAF8F5]/97 md:bg-[#FAF8F5]/95 md:backdrop-blur-md shadow-xs dark:border-white/10 dark:bg-[#0D0C10]/96 md:dark:bg-[#0D0C10]/94'
            : 'bg-[#FAF8F5]/95 md:bg-[#FAF8F5]/88 md:backdrop-blur-sm dark:bg-[#0D0C10]/94 md:dark:bg-[#0D0C10]/85'
        }`}
      >
        <div
          className={`mx-auto flex h-16 max-w-7xl items-center justify-between ${
            isAnatomyPage ? 'gap-1.5 px-2.5 sm:gap-2 sm:px-6' : 'gap-2 px-4 sm:px-6'
          } sm:h-18 lg:px-8`}
        >
          {/* Left: Monogram + Compact Studio Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              if (isAnatomyPage && onNavigateHomeSection) {
                e.preventDefault();
                onNavigateHomeSection('#top');
              }
            }}
            aria-label={`${SITE_CONFIG.brandName} — наверх`}
            className="group flex shrink-0 items-center gap-2.5 rounded-full text-left"
          >
            <span
              className={`flex shrink-0 items-center justify-center rounded-full border border-[#B45309]/35 bg-[#F2EDE6] font-serif font-semibold text-[#B45309] transition-all duration-300 group-hover:scale-105 group-hover:border-[#B45309] dark:border-[#E2A856]/40 dark:bg-[#16151C] dark:text-[#E2A856] ${
                isAnatomyPage ? 'h-9 w-9 text-base sm:h-10 sm:w-10 sm:text-lg' : 'h-10 w-10 text-lg'
              }`}
            >
              ВЕ
            </span>
            <span className="hidden xl:flex flex-col leading-tight">
              <span className="font-serif text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-[#F5F3EF]">
                {SITE_CONFIG.brandName}
              </span>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {SITE_CONFIG.brandSubtitle}
              </span>
            </span>
          </a>

          {/* Center: Cohesive Pill Track with Clear Section Architecture (Zero Duplicate Items) */}
          <nav
            aria-label="Основная навигация"
            className="hidden lg:flex items-center gap-1 rounded-full border border-zinc-900/10 bg-[#F2EDE6]/80 p-1 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#16151C]/88"
          >
            {PRIMARY_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    if (isAnatomyPage && onNavigateHomeSection) {
                      e.preventDefault();
                      onNavigateHomeSection(link.href);
                    }
                  }}
                  className="group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13.5px] font-medium text-zinc-700 transition-colors hover:bg-[#FAF8F5] hover:text-[#B45309] dark:text-zinc-300 dark:hover:bg-[#0D0C10] dark:hover:text-[#E2A856] xl:px-3"
                >
                  <Icon className="h-3.5 w-3.5 text-[#B45309]/80 transition-transform duration-200 group-hover:scale-110 dark:text-[#E2A856]/85" />
                  <span>{link.label}</span>
                </a>
              );
            })}

            <a
              href="#/anatomy"
              onClick={(e) => {
                e.preventDefault();
                onOpenAnatomyPage();
              }}
              aria-current={isAnatomyPage ? 'page' : undefined}
              className={`group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold transition-all ${
                isAnatomyPage
                  ? 'bg-[#B45309] text-white shadow-xs dark:bg-[#E2A856] dark:text-[#0D0C10]'
                  : 'text-[#B45309] hover:bg-[#B45309]/12 dark:text-[#E2A856] dark:hover:bg-[#E2A856]/16'
              }`}
            >
              <AudioWaveform className="h-3.5 w-3.5 shrink-0" />
              <span>3D-анатомия</span>
            </a>

            {/* Pure Information Dropdown (No overlap with 3D-анатомия) */}
            <div
              ref={infoMenuRef}
              className="relative"
              onMouseEnter={() => setInfoOpen(true)}
              onMouseLeave={() => setInfoOpen(false)}
            >
              <button
                type="button"
                onClick={() => setInfoOpen((prev) => !prev)}
                aria-expanded={infoOpen}
                className="group inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13.5px] font-medium text-zinc-700 transition-colors hover:bg-[#FAF8F5] hover:text-[#B45309] dark:text-zinc-300 dark:hover:bg-[#0D0C10] dark:hover:text-[#E2A856] xl:px-3 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#B45309]/80 dark:text-[#E2A856]/85" />
                <span>Информация</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    infoOpen ? 'rotate-180 text-[#B45309] dark:text-[#E2A856]' : ''
                  }`}
                />
              </button>

              <div
                className={`absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-2.5 transition-all duration-200 ${
                  infoOpen
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-1 opacity-0'
                }`}
              >
                <div className="rounded-2xl border border-zinc-900/10 bg-[#FAF8F5]/98 p-1.5 shadow-xl backdrop-blur-md dark:border-white/12 dark:bg-[#16151C]/98">
                  {INFO_DROPDOWN_LINKS.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={(e) => {
                          setInfoOpen(false);
                          if (isAnatomyPage && onNavigateHomeSection) {
                            e.preventDefault();
                            onNavigateHomeSection(item.href);
                          }
                        }}
                        className="group flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-[#F2EDE6] hover:text-[#B45309] dark:text-[#F5F3EF] dark:hover:bg-[#0D0C10] dark:hover:text-[#E2A856]"
                      >
                        <ItemIcon className="h-4 w-4 shrink-0 text-[#B45309]/80 transition-transform group-hover:scale-110 dark:text-[#E2A856]/85" />
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </nav>

          {/* Right: Voice Test + (Mobile Home on 3D page) + Primary Booking CTA -> Mobile Burger -> ThemeToggle */}
          <div className={`flex items-center ${isAnatomyPage ? 'gap-1.5 sm:gap-2' : 'gap-2'}`}>
            {isAnatomyPage && onNavigateHomeSection && (
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHomeSection('#top');
                }}
                className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-zinc-900/15 bg-[#F2EDE6]/95 px-2.5 text-[11px] font-semibold text-zinc-900 transition-colors hover:border-[#B45309]/50 hover:text-[#B45309] dark:border-white/15 dark:bg-[#16151C] dark:text-[#F5F3EF] dark:hover:border-[#E2A856]/60 dark:hover:text-[#E2A856] sm:h-10 sm:px-3 sm:text-xs lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-[#E2A856]" />
                <span>На главную</span>
              </a>
            )}

            <button
              type="button"
              onClick={onOpenVoiceTest}
              className="hidden lg:inline-flex h-10 items-center gap-1.5 rounded-full border border-[#B45309]/40 bg-[#F2EDE6]/95 px-3.5 text-[13.5px] font-semibold text-[#B45309] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B45309] hover:bg-[#FAF8F5] dark:border-[#E2A856]/45 dark:bg-[#16151C] dark:text-[#E2A856] dark:hover:border-[#E2A856] cursor-pointer"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#B45309] dark:bg-[#E2A856]" />
              </span>
              <Mic className="h-3.5 w-3.5 shrink-0" />
              <span>Тест голоса</span>
            </button>

            <button
              type="button"
              onClick={onOpenBooking}
              className={`btn-sheen inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#B45309] font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] dark:gold-glow cursor-pointer ${
                isAnatomyPage
                  ? 'h-9 px-2.5 text-[11px] sm:h-10 sm:gap-1.5 sm:px-4 sm:text-sm'
                  : 'h-10 gap-1.5 px-3.5 text-xs sm:px-4 sm:text-sm'
              }`}
            >
              <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Записаться</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Открыть меню навигации"
              aria-expanded={menuOpen}
              className={`inline-flex items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 transition-colors hover:border-[#B45309]/40 hover:text-[#B45309] dark:border-white/10 dark:bg-[#16151C] dark:text-[#F5F3EF] dark:hover:border-[#E2A856]/50 dark:hover:text-[#E2A856] lg:hidden cursor-pointer ${
                isAnatomyPage ? 'h-9 w-9 sm:h-10 sm:w-10' : 'h-10 w-10'
              }`}
            >
              <Menu className="h-5 w-5" />
            </button>

            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* Slide-out drawer for tablet & mobile (< 1024px) */}
      <div
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          menuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className="absolute inset-0 bg-black/45 backdrop-blur-xs"
        />

        <aside
          className={`absolute top-0 right-0 flex h-full w-[min(85vw,340px)] flex-col justify-between border-l border-zinc-900/10 bg-[#FAF8F5] p-6 shadow-2xl transition-transform duration-300 ease-out dark:border-white/10 dark:bg-[#121117] ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-900/10 pb-4 dark:border-white/10">
              <div>
                <p className="font-serif text-xl font-semibold text-zinc-900 dark:text-[#F5F3EF]">
                  {SITE_CONFIG.brandName}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {SITE_CONFIG.brandSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Закрыть меню"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 dark:border-white/10 dark:bg-[#16151C] dark:text-[#F5F3EF] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Мобильная навигация" className="mt-5 flex flex-col gap-1">
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Интерактивная лаборатория
              </div>
              <a
                href="#/anatomy"
                onClick={(e) => {
                  e.preventDefault();
                  setMenuOpen(false);
                  onOpenAnatomyPage();
                }}
                className="flex items-center gap-2.5 rounded-xl bg-[#B45309]/10 px-4 py-2.5 text-base font-semibold text-[#B45309] transition-colors hover:bg-[#B45309]/18 dark:bg-[#E2A856]/15 dark:text-[#E2A856]"
              >
                <AudioWaveform className="h-4 w-4 shrink-0" />
                <span>3D-анатомия голоса</span>
              </a>

              <div className="mt-3 px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Студия и обучение
              </div>
              {[...PRIMARY_LINKS, ...INFO_DROPDOWN_LINKS].map((link) => {
                const Icon = link.icon;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => {
                      setMenuOpen(false);
                      if (isAnatomyPage && onNavigateHomeSection) {
                        e.preventDefault();
                        onNavigateHomeSection(link.href);
                      }
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-base font-medium text-zinc-800 transition-colors hover:bg-[#F2EDE6] hover:text-[#B45309] dark:text-[#F5F3EF] dark:hover:bg-[#16151C] dark:hover:text-[#E2A856]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#B45309]/80 dark:text-[#E2A856]/85" />
                    <span>{link.label}</span>
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2.5 border-t border-zinc-900/10 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenVoiceTest();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#B45309]/40 bg-[#F2EDE6] px-5 py-3 text-sm font-semibold text-[#B45309] dark:border-[#E2A856]/40 dark:bg-[#16151C] dark:text-[#E2A856] cursor-pointer"
            >
              <AudioWaveform className="h-4 w-4" />
              Пройти тест голоса
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenBooking();
              }}
              className="btn-sheen flex w-full items-center justify-center gap-2 rounded-full bg-[#B45309] px-5 py-3.5 text-sm font-semibold text-white dark:bg-[#E2A856] dark:text-[#0D0C10] cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              Записаться на урок
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
