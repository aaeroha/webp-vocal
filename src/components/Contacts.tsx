import { useEffect, useState } from 'react';
import { Clock3, ExternalLink, Globe2 } from 'lucide-react';
import { CONTACTS_CONTENT, SITE_CONFIG, type SocialLink } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import { AnimBookingCalendarIcon, AnimStudioPinIcon } from './AnimatedIcons';

interface ContactsProps {
  isDark: boolean;
  onOpenBooking: () => void;
}

function SocialLogo({ id }: { id: SocialLink['id'] }) {
  if (id === 'youtube') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
        <rect x="2" y="4.5" width="20" height="15" rx="4.2" fill="#FF0000" />
        <path d="M10 9.2L15.5 12L10 14.8V9.2Z" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id === 'telegram') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#229ED9" />
        <path
          d="M17.4 7.5L15.1 17.3C14.9 18 14.5 18.2 13.9 17.9L10.7 15.5L9.1 17C8.9 17.2 8.7 17.4 8.3 17.4L8.5 14.1L14.6 8.6C14.9 8.3 14.5 8.2 14.2 8.4L6.7 13.1L3.5 12.1C2.8 11.9 2.8 11.4 3.7 11.1L16.3 6.2C16.9 6 17.5 6.4 17.4 7.5Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  if (id === 'whatsapp') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#25D366" />
        <path
          d="M12 5.7C8.5 5.7 5.7 8.4 5.7 11.8C5.7 13 6 14.1 6.7 15.1L6 17.9L8.9 17.1C9.8 17.7 10.9 18 12 18C15.5 18 18.3 15.2 18.3 11.8C18.3 8.4 15.5 5.7 12 5.7ZM15.4 14.3C15.2 14.7 14.5 15.1 14 15.2C13.6 15.3 13.1 15.3 12.1 14.9C10.5 14.3 9.4 12.7 9.3 12.5C9.2 12.4 8.6 11.6 8.6 10.8C8.6 10 9 9.6 9.2 9.4C9.4 9.2 9.6 9.1 9.8 9.1H10.2C10.4 9.1 10.6 9.2 10.7 9.5C10.9 10 11.2 10.7 11.3 10.8C11.4 10.9 11.4 11.1 11.3 11.3C11.2 11.4 11.1 11.5 11 11.7C10.9 11.8 10.7 11.9 10.6 12.1C10.5 12.2 10.4 12.3 10.5 12.5C10.6 12.7 11 13.3 11.6 13.8C12.3 14.4 12.9 14.6 13.1 14.7C13.3 14.8 13.5 14.8 13.6 14.6C13.7 14.5 14.1 14 14.3 13.8C14.4 13.6 14.6 13.6 14.8 13.7C15 13.8 15.7 14.1 15.9 14.2C16.1 14.3 16.2 14.4 16.2 14.5C16.2 14.6 16.1 14.8 15.4 14.3Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  if (id === 'max') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
        <defs>
          <linearGradient id="maxBrandGradContacts" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#9333EA" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#maxBrandGradContacts)" />
        <path
          d="M12 5.8C8.35 5.8 5.5 8.48 5.5 11.88C5.5 14.3 6.65 17.55 7.45 18.22C7.82 18.52 8.75 17.42 9.48 16.96C10.28 17.28 11.12 17.45 12 17.45C15.65 17.45 18.5 14.77 18.5 11.62C18.5 8.48 15.65 5.8 12 5.8ZM12 14.15C10.62 14.15 9.5 13.05 9.5 11.68C9.5 10.31 10.62 9.2 12 9.2C13.38 9.2 14.5 10.31 14.5 11.68C14.5 13.05 13.38 14.15 12 14.15Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  // Rutube logo badge
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#001F3F" />
      <path
        d="M7.5 16.5V7.5H12.4C14.6 7.5 15.8 8.6 15.8 10.3C15.8 11.7 15 12.6 13.7 12.9L16 16.5H13.5L11.5 13.2H9.7V16.5H7.5ZM9.7 11.4H12.1C13.1 11.4 13.6 11 13.6 10.3C13.6 9.6 13.1 9.2 12.1 9.2H9.7V11.4Z"
        fill="#FFFFFF"
      />
      <circle cx="17.8" cy="6.4" r="1.4" fill="#EF4444" />
    </svg>
  );
}

export function Contacts({ isDark, onOpenBooking }: ContactsProps) {
  const { ref, isVisible } = useReveal({ threshold: 0.08 });
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapInteractive, setMapInteractive] = useState(false);

  useEffect(() => {
    setMapLoaded(false);
    setMapInteractive(false);
  }, [isDark]);

  useEffect(() => {
    return () => {
      window.dispatchEvent(new CustomEvent('mic-cursor-suspend', { detail: false }));
    };
  }, []);

  const activateMapInteraction = () => {
    setMapInteractive(true);
    window.dispatchEvent(new CustomEvent('mic-cursor-suspend', { detail: true }));
  };

  const deactivateMapInteraction = () => {
    setMapInteractive(false);
    window.dispatchEvent(new CustomEvent('mic-cursor-suspend', { detail: false }));
  };

  const mapSrc = isDark
    ? SITE_CONFIG.yandexMapWidgetDarkUrl
    : SITE_CONFIG.yandexMapWidgetLightUrl;

  return (
    <section id="contacts" className="relative z-10 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          ref={ref}
          className={`reveal-scale overflow-hidden rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/90 dark:border-white/10 dark:bg-[#16151C]/95 ${
            isVisible ? 'is-visible' : ''
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* 1. Heading + Primary CTA (Top on mobile, top-left on desktop) */}
            <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 p-6 pb-5 sm:p-8 sm:pb-6 lg:px-10 lg:pt-10 lg:pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
                {CONTACTS_CONTENT.eyebrow}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.75rem]">
                {CONTACTS_CONTENT.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
                {CONTACTS_CONTENT.subtitle}
              </p>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="btn-sheen inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-[#B45309] px-8 py-4 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] dark:gold-glow cursor-pointer"
                >
                  <AnimBookingCalendarIcon className="h-4.5 w-4.5" />
                  <span>Записаться на урок</span>
                </button>
              </div>
            </div>

            {/* 2. Yandex Map mounted only when visible, masked by matching dark/cream cover until loaded */}
            <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 flex flex-col bg-[#FAF8F5]/85 dark:bg-[#0D0C10]/80">
              <div
                onMouseLeave={deactivateMapInteraction}
                className="relative min-h-[300px] flex-1 w-full overflow-hidden bg-[#EFE8DD] dark:bg-[#121117] sm:min-h-[360px] lg:min-h-[460px]"
              >
                {!mapLoaded && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#EFE8DD] text-sm text-zinc-500 dark:bg-[#121117] dark:text-zinc-400">
                    Загрузка карты студии...
                  </div>
                )}
                {isVisible && (
                  <iframe
                    key={isDark ? 'yandex-dark' : 'yandex-light'}
                    title="Карта студии — г. Москва, Ватутинки"
                    src={mapSrc}
                    onLoad={() => setMapLoaded(true)}
                    className={`h-full w-full border-0 transition-opacity duration-500 ${
                      mapLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                    loading="lazy"
                    allowFullScreen
                  />
                )}
                {/* Desktop hover shield keeps 1950s mic cursor active & stops scroll-trapping until clicked */}
                {mapLoaded && !mapInteractive && (
                  <button
                    type="button"
                    onClick={activateMapInteraction}
                    data-interactive="true"
                    aria-label="Активировать управление картой"
                    className="group/map hidden md:flex absolute inset-0 z-20 items-end justify-end bg-transparent p-3.5 cursor-none focus-visible:outline-none"
                  >
                    <span className="rounded-full border border-zinc-900/12 bg-[#FAF8F5]/90 px-3 py-1.5 text-[11px] font-semibold text-zinc-800 shadow-md backdrop-blur-sm opacity-0 transition-opacity duration-200 group-hover/map:opacity-100 dark:border-white/15 dark:bg-[#16151C]/90 dark:text-[#F5F3EF]">
                      Нажмите, чтобы управлять картой
                    </span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b lg:border-b-0 border-zinc-900/10 px-5 py-3.5 text-xs dark:border-white/10">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Москва, Ватутинки
                </span>
                <a
                  href={SITE_CONFIG.yandexMapRouteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:underline dark:text-[#E2A856]"
                >
                  <span>Построить маршрут в Яндекс Картах</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* 3. Studio Address & Larger Social Buttons (Below map on mobile, bottom-left on desktop) */}
            <div className="lg:col-span-5 lg:col-start-1 lg:row-start-2 flex flex-col justify-between p-6 pt-5 sm:p-8 sm:pt-6 lg:px-10 lg:pt-2 lg:pb-10">
              <div className="space-y-3.5 border-t border-zinc-900/10 pt-5 dark:border-white/10">
                <div className="flex items-start gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <AnimStudioPinIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#B45309] dark:text-[#E2A856]" />
                  <span>{SITE_CONFIG.studioAddress}</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <Globe2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#B45309] dark:text-[#E2A856]" />
                  <span>{SITE_CONFIG.onlinePlatform}</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <Clock3 className="mt-0.5 h-4.5 w-4.5 shrink-0 animate-icon-sway text-[#B45309] dark:text-[#E2A856]" />
                  <span>{SITE_CONFIG.schedule}</span>
                </div>
              </div>

              <div className="mt-6 border-t border-zinc-900/10 pt-5 dark:border-white/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Социальные сети и материалы
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
                  {CONTACTS_CONTENT.socialLinks.map((social) => (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group flex w-full items-center justify-center gap-2.5 rounded-2xl border border-zinc-900/12 bg-[#FAF8F5] px-4 py-3 text-sm font-semibold text-zinc-800 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B45309]/45 hover:text-[#B45309] dark:border-white/12 dark:bg-[#0D0C10] dark:text-zinc-200 dark:hover:border-[#E2A856]/45 dark:hover:text-[#E2A856] sm:px-5 ${
                        social.id === 'max' ? 'col-span-2' : ''
                      }`}
                    >
                      <SocialLogo id={social.id} />
                      <span>{social.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
