import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '../data/content';
import {
  AnimAnatomy3DIcon,
  AnimBookingCalendarIcon,
  AnimDiplomaSealIcon,
  AnimFaqQuestionIcon,
  AnimInfoIcon,
  AnimInteractiveIcon,
  AnimLessonsIcon,
  AnimPhilosophyIcon,
  AnimPianoKeysIcon,
  AnimReviewsStarIcon,
  AnimStudioPinIcon,
  AnimVoiceMicTestIcon,
} from './AnimatedIcons';
import type { InteractiveTab } from './InteractiveTeaserSection';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenBooking: () => void;
  onOpenInteractive: (tab: InteractiveTab, autoLaunchModal?: boolean) => void;
  onNavigateHomeSection?: (href: string) => void;
  isInteractivePage?: boolean;
  activeInteractiveTab?: InteractiveTab;
}

const PRIMARY_LINKS = [
  { label: 'Обо мне', href: '#about', icon: AnimPhilosophyIcon },
  { label: 'Занятия', href: '#formats', icon: AnimLessonsIcon },
];

const INFO_DROPDOWN_LINKS: {
  label: string;
  desc: string;
  href: string;
  icon: typeof AnimDiplomaSealIcon;
}[] = [
  {
    label: 'Дипломы и база',
    desc: 'Образование МПГУ и сертификаты',
    href: '#certificates',
    icon: AnimDiplomaSealIcon,
  },
  {
    label: 'Отзывы учеников',
    desc: 'Рейтинг 5.0 на Авито и Яндексе',
    href: '#reviews',
    icon: AnimReviewsStarIcon,
  },
  {
    label: 'Частые вопросы',
    desc: 'О формате уроков, возрасте и слухе',
    href: '#faq',
    icon: AnimFaqQuestionIcon,
  },
  {
    label: 'Контакты и карта',
    desc: 'Студия в Ватутинках и онлайн',
    href: '#contacts',
    icon: AnimStudioPinIcon,
  },
];

const INTERACTIVE_DROPDOWN_ITEMS: {
  id: InteractiveTab;
  label: string;
  desc: string;
  autoLaunchModal?: boolean;
  icon: typeof AnimVoiceMicTestIcon;
}[] = [
  {
    id: 'test',
    label: 'Тест голоса',
    desc: 'Определить диапазон и тембр в Гц',
    autoLaunchModal: true,
    icon: AnimVoiceMicTestIcon,
  },
  {
    id: 'piano',
    label: 'Вокальное пианино',
    desc: 'Распевки, тембры и транспозиция',
    icon: AnimPianoKeysIcon,
  },
  {
    id: 'anatomy',
    label: '3D-анатомия голоса',
    desc: 'Связки, гортань и спектр тракта',
    icon: AnimAnatomy3DIcon,
  },
];

export function Header({
  isDark,
  onToggleTheme,
  onOpenBooking,
  onOpenInteractive,
  onNavigateHomeSection,
  isInteractivePage = false,
  activeInteractiveTab,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [interactiveOpen, setInteractiveOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const infoMenuRef = useRef<HTMLDivElement | null>(null);
  const interactiveMenuRef = useRef<HTMLDivElement | null>(null);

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
        setInteractiveOpen(false);
      }
    };
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (infoMenuRef.current && !infoMenuRef.current.contains(target)) {
        setInfoOpen(false);
      }
      if (interactiveMenuRef.current && !interactiveMenuRef.current.contains(target)) {
        setInteractiveOpen(false);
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
            isInteractivePage ? 'gap-1.5 px-2.5 sm:gap-2 sm:px-6' : 'gap-2 px-4 sm:px-6'
          } sm:h-18 lg:px-8`}
        >
          {/* Left: Monogram + Studio Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              if (isInteractivePage && onNavigateHomeSection) {
                e.preventDefault();
                onNavigateHomeSection('#top');
              }
            }}
            aria-label={`${SITE_CONFIG.brandName} — наверх`}
            className="group flex shrink-0 items-center gap-2.5 rounded-full text-left"
          >
            <span
              className={`flex shrink-0 items-center justify-center rounded-full border border-[#B45309]/35 bg-[#F2EDE6] font-serif font-semibold text-[#B45309] transition-all duration-300 group-hover:scale-105 group-hover:border-[#B45309] dark:border-[#E2A856]/40 dark:bg-[#16151C] dark:text-[#E2A856] ${
                isInteractivePage ? 'h-9 w-9 text-base sm:h-10 sm:w-10 sm:text-lg' : 'h-10 w-10 text-lg'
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

          {/* Center: Flat Editorial Nav (without outer rounded pill wrapper) */}
          <nav
            aria-label="Основная навигация"
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {PRIMARY_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    if (isInteractivePage && onNavigateHomeSection) {
                      e.preventDefault();
                      onNavigateHomeSection(link.href);
                    }
                  }}
                  className="group inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-zinc-700 transition-colors hover:bg-zinc-900/5 hover:text-[#B45309] dark:text-zinc-200 dark:hover:bg-white/6 dark:hover:text-[#E2A856] xl:px-3.5"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#B45309]/90 dark:text-[#E2A856]" />
                  <span>{link.label}</span>
                </a>
              );
            })}

            {/* Интерактив Dropdown (Тест голоса · Пианино · 3D-анатомия) */}
            <div
              ref={interactiveMenuRef}
              className="relative"
              onMouseEnter={() => {
                setInteractiveOpen(true);
                setInfoOpen(false);
              }}
              onMouseLeave={() => setInteractiveOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setInteractiveOpen((prev) => !prev);
                  setInfoOpen(false);
                }}
                aria-expanded={interactiveOpen}
                aria-current={isInteractivePage ? 'page' : undefined}
                className={`group inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors xl:px-3.5 cursor-pointer ${
                  isInteractivePage || interactiveOpen
                    ? 'bg-zinc-900/5 text-[#B45309] dark:bg-white/6 dark:text-[#E2A856]'
                    : 'text-zinc-700 hover:bg-zinc-900/5 hover:text-[#B45309] dark:text-zinc-200 dark:hover:bg-white/6 dark:hover:text-[#E2A856]'
                }`}
              >
                <AnimInteractiveIcon className="h-4 w-4 shrink-0 text-[#B45309]/90 dark:text-[#E2A856]" />
                <span>Интерактив</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    interactiveOpen ? 'rotate-180 text-[#B45309] dark:text-[#E2A856]' : ''
                  }`}
                />
              </button>

              <div
                className={`absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-2.5 transition-all duration-200 ${
                  interactiveOpen
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-1 opacity-0'
                }`}
              >
                <div className="rounded-2xl border border-zinc-900/12 bg-[#FAF8F5]/98 p-2 shadow-2xl backdrop-blur-md dark:border-white/14 dark:bg-[#16151C]/98">
                  <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    Вокальная лаборатория
                  </div>
                  <div className="space-y-1">
                    {INTERACTIVE_DROPDOWN_ITEMS.map((item) => {
                      const ItemIcon = item.icon;
                      const isCurrent = isInteractivePage && activeInteractiveTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setInteractiveOpen(false);
                            onOpenInteractive(item.id, item.autoLaunchModal);
                          }}
                          className={`group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-[#B45309]/12 text-[#B45309] dark:bg-[#E2A856]/16 dark:text-[#E2A856]'
                              : 'text-zinc-800 hover:bg-[#F2EDE6] hover:text-[#B45309] dark:text-[#F5F3EF] dark:hover:bg-[#0D0C10] dark:hover:text-[#E2A856]'
                          }`}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B45309]/25 bg-[#F2EDE6] text-[#B45309] dark:border-[#E2A856]/30 dark:bg-[#0D0C10] dark:text-[#E2A856]">
                            <ItemIcon className="h-4.5 w-4.5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold leading-snug">
                              {item.label}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                              {item.desc}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Информация Dropdown (Unified Style Matching Интерактив) */}
            <div
              ref={infoMenuRef}
              className="relative"
              onMouseEnter={() => {
                setInfoOpen(true);
                setInteractiveOpen(false);
              }}
              onMouseLeave={() => setInfoOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setInfoOpen((prev) => !prev);
                  setInteractiveOpen(false);
                }}
                aria-expanded={infoOpen}
                className={`group inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors xl:px-3.5 cursor-pointer ${
                  infoOpen
                    ? 'bg-zinc-900/5 text-[#B45309] dark:bg-white/6 dark:text-[#E2A856]'
                    : 'text-zinc-700 hover:bg-zinc-900/5 hover:text-[#B45309] dark:text-zinc-200 dark:hover:bg-white/6 dark:hover:text-[#E2A856]'
                }`}
              >
                <AnimInfoIcon className="h-4 w-4 shrink-0 text-[#B45309]/90 dark:text-[#E2A856]" />
                <span>Информация</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    infoOpen ? 'rotate-180 text-[#B45309] dark:text-[#E2A856]' : ''
                  }`}
                />
              </button>

              <div
                className={`absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-2.5 transition-all duration-200 ${
                  infoOpen
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-1 opacity-0'
                }`}
              >
                <div className="rounded-2xl border border-zinc-900/12 bg-[#FAF8F5]/98 p-2 shadow-2xl backdrop-blur-md dark:border-white/14 dark:bg-[#16151C]/98">
                  <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    О студии и полезное
                  </div>
                  <div className="space-y-1">
                    {INFO_DROPDOWN_LINKS.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <a
                          key={item.href}
                          href={item.href}
                          onClick={(e) => {
                            setInfoOpen(false);
                            if (isInteractivePage && onNavigateHomeSection) {
                              e.preventDefault();
                              onNavigateHomeSection(item.href);
                            }
                          }}
                          className="group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-zinc-800 transition-colors hover:bg-[#F2EDE6] hover:text-[#B45309] dark:text-[#F5F3EF] dark:hover:bg-[#0D0C10] dark:hover:text-[#E2A856]"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B45309]/25 bg-[#F2EDE6] text-[#B45309] dark:border-[#E2A856]/30 dark:bg-[#0D0C10] dark:text-[#E2A856]">
                            <ItemIcon className="h-4.5 w-4.5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold leading-snug">
                              {item.label}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                              {item.desc}
                            </span>
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </nav>

          {/* Right: Mobile Home Shortcut (on Interactive Page) -> Primary Booking CTA -> Mobile Burger -> ThemeToggle */}
          <div className={`flex items-center ${isInteractivePage ? 'gap-1.5 sm:gap-2' : 'gap-2'}`}>
            {isInteractivePage && onNavigateHomeSection && (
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
              onClick={onOpenBooking}
              className={`btn-sheen inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#B45309] font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] dark:gold-glow cursor-pointer ${
                isInteractivePage
                  ? 'h-9 px-2.5 text-[11px] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm'
                  : 'h-10 px-3.5 text-xs sm:px-4.5 sm:text-sm'
              }`}
            >
              <AnimBookingCalendarIcon className="h-4 w-4 shrink-0" />
              <span>Записаться</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Открыть меню навигации"
              aria-expanded={menuOpen}
              className={`inline-flex items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 transition-colors hover:border-[#B45309]/40 hover:text-[#B45309] dark:border-white/10 dark:bg-[#16151C] dark:text-[#F5F3EF] dark:hover:border-[#E2A856]/50 dark:hover:text-[#E2A856] lg:hidden cursor-pointer ${
                isInteractivePage ? 'h-9 w-9 sm:h-10 sm:w-10' : 'h-10 w-10'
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
        inert={!menuOpen ? true : undefined}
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
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMenuOpen(false);
                }}
                aria-label="Закрыть меню"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 dark:border-white/10 dark:bg-[#16151C] dark:text-[#F5F3EF] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Мобильная навигация" className="mt-5 flex flex-col gap-1">
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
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
                      if (isInteractivePage && onNavigateHomeSection) {
                        e.preventDefault();
                        onNavigateHomeSection(link.href);
                      }
                    }}
                    className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-base font-medium text-zinc-800 transition-colors hover:bg-[#F2EDE6] hover:text-[#B45309] dark:text-[#F5F3EF] dark:hover:bg-[#16151C] dark:hover:text-[#E2A856]"
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0 text-[#B45309]/90 dark:text-[#E2A856]" />
                    <span>{link.label}</span>
                  </a>
                );
              })}

              <div className="mt-4 px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#B45309] dark:text-[#E2A856]">
                Интерактив
              </div>
              {INTERACTIVE_DROPDOWN_ITEMS.map((item) => {
                const ItemIcon = item.icon;
                const isCurrent = isInteractivePage && activeInteractiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenInteractive(item.id, item.autoLaunchModal);
                    }}
                    className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-left text-base font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#B45309]/14 text-[#B45309] dark:bg-[#E2A856]/18 dark:text-[#E2A856]'
                        : 'bg-[#B45309]/8 text-[#B45309] hover:bg-[#B45309]/14 dark:bg-[#E2A856]/10 dark:text-[#E2A856]'
                    }`}
                  >
                    <ItemIcon className="h-4.5 w-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-zinc-900/10 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenBooking();
              }}
              className="btn-sheen flex w-full items-center justify-center gap-2 rounded-full bg-[#B45309] px-5 py-3.5 text-sm font-semibold text-white dark:bg-[#E2A856] dark:text-[#0D0C10] cursor-pointer"
            >
              <AnimBookingCalendarIcon className="h-4.5 w-4.5" />
              <span>Записаться на урок</span>
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
