import { useEffect } from 'react';
import { X } from 'lucide-react';
import { SITE_CONFIG } from '../data/content';
import { useScrollLock } from '../hooks/useScrollLock';
import { AnimStudioPinIcon } from './AnimatedIcons';

function YandexMapsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
      <path
        d="M12 2C7.86 2 4.5 5.36 4.5 9.5C4.5 14.9 10.65 20.9 11.55 21.74C11.81 21.98 12.19 21.98 12.45 21.74C13.35 20.9 19.5 14.9 19.5 9.5C19.5 5.36 16.14 2 12 2Z"
        fill="#FC3F1D"
      />
      <circle cx="12" cy="9.5" r="3.4" fill="#FFFFFF" />
    </svg>
  );
}

function WhatsAppBrandIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="#25D366" />
      <path
        d="M12 5.7C8.5 5.7 5.7 8.4 5.7 11.8C5.7 13 6 14.1 6.7 15.1L6 17.9L8.9 17.1C9.8 17.7 10.9 18 12 18C15.5 18 18.3 15.2 18.3 11.8C18.3 8.4 15.5 5.7 12 5.7ZM15.4 14.3C15.2 14.7 14.5 15.1 14 15.2C13.6 15.3 13.1 15.3 12.1 14.9C10.5 14.3 9.4 12.7 9.3 12.5C9.2 12.4 8.6 11.6 8.6 10.8C8.6 10 9 9.6 9.2 9.4C9.4 9.2 9.6 9.1 9.8 9.1H10.2C10.4 9.1 10.6 9.2 10.7 9.5C10.9 10 11.2 10.7 11.3 10.8C11.4 10.9 11.4 11.1 11.3 11.3C11.2 11.4 11.1 11.5 11 11.7C10.9 11.8 10.7 11.9 10.6 12.1C10.5 12.2 10.4 12.3 10.5 12.5C10.6 12.7 11 13.3 11.6 13.8C12.3 14.4 12.9 14.6 13.1 14.7C13.3 14.8 13.5 14.8 13.6 14.6C13.7 14.5 14.1 14 14.3 13.8C14.4 13.6 14.6 13.6 14.8 13.7C15 13.8 15.7 14.1 15.9 14.2C16.1 14.3 16.2 14.4 16.2 14.5C16.2 14.6 16.1 14.8 15.4 14.3Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function TelegramBrandIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="#229ED9" />
      <path
        d="M17.4 7.5L15.1 17.3C14.9 18 14.5 18.2 13.9 17.9L10.7 15.5L9.1 17C8.9 17.2 8.7 17.4 8.3 17.4L8.5 14.1L14.6 8.6C14.9 8.3 14.5 8.2 14.2 8.4L6.7 13.1L3.5 12.1C2.8 11.9 2.8 11.4 3.7 11.1L16.3 6.2C16.9 6 17.5 6.4 17.4 7.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function MaxBrandIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none">
      <defs>
        <linearGradient id="maxBrandGradModal" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#maxBrandGradModal)" />
      <path
        d="M12 5.8C8.35 5.8 5.5 8.48 5.5 11.88C5.5 14.3 6.65 17.55 7.45 18.22C7.82 18.52 8.75 17.42 9.48 16.96C10.28 17.28 11.12 17.45 12 17.45C15.65 17.45 18.5 14.77 18.5 11.62C18.5 8.48 15.65 5.8 12 5.8ZM12 14.15C10.62 14.15 9.5 13.05 9.5 11.68C9.5 10.31 10.62 9.2 12 9.2C13.38 9.2 14.5 10.31 14.5 11.68C14.5 13.05 13.38 14.15 12 14.15Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BookingModal({ isOpen, onClose }: BookingModalProps) {
  useScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none p-3 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 touch-none bg-black/65 backdrop-blur-sm transition-opacity"
      />

      {/* Unified Modal Card */}
      <div className="animate-modal-enter relative z-10 flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-zinc-900/12 bg-[#FAF8F5] shadow-2xl dark:border-white/15 dark:bg-[#16151C]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-900/8 px-4 py-3.5 dark:border-white/10 sm:px-6 sm:py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
              Запись на занятие
            </p>
            <h3
              id="booking-modal-title"
              className="mt-1 font-serif text-xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-2xl"
            >
              Выберите удобный способ
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно записи"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-700 transition-colors hover:border-[#B45309]/40 hover:text-[#B45309] dark:border-white/10 dark:bg-[#0D0C10] dark:text-zinc-300 dark:hover:text-[#E2A856] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Available booking channels */}
        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-6 sm:py-5">
          <div className="space-y-2.5 sm:space-y-3">
          {SITE_CONFIG.whatsappUrl && (
            <a
              href={SITE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="group flex w-full items-center gap-3 rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/90 p-3 sm:p-3.5 text-left transition-all duration-200 md:hover:-translate-y-0.5 hover:border-[#22C55E]/55 hover:bg-[#F2EDE6] hover:shadow-md dark:border-white/10 dark:bg-[#0D0C10]/85 dark:hover:border-[#22C55E]/55"
            >
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/12 transition-transform duration-200 group-hover:scale-105 dark:bg-[#25D366]/15">
                <WhatsAppBrandIcon />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-zinc-900 dark:text-[#F5F3EF]">
                  Написать в WhatsApp
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Быстрая переписка или голосовое сообщение
                </p>
              </div>
            </a>
          )}

          {/* Telegram */}
          <a
            href={SITE_CONFIG.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="group flex w-full items-center gap-3 rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/90 p-3 sm:p-3.5 text-left transition-all duration-200 md:hover:-translate-y-0.5 hover:border-[#38BDF8]/55 hover:bg-[#F2EDE6] hover:shadow-md dark:border-white/10 dark:bg-[#0D0C10]/85 dark:hover:border-[#38BDF8]/55"
          >
            <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-[#229ED9]/12 transition-transform duration-200 group-hover:scale-105 dark:bg-[#229ED9]/15">
              <TelegramBrandIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-900 dark:text-[#F5F3EF]">
                Написать в Telegram
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Уточнить график и подобрать формат урока
              </p>
            </div>
          </a>

          {/* MAX */}
          {SITE_CONFIG.maxUrl && (
            <a
              href={SITE_CONFIG.maxUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="group flex w-full items-center gap-3 rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/90 p-3 sm:p-3.5 text-left transition-all duration-200 md:hover:-translate-y-0.5 hover:border-indigo-500/55 hover:bg-[#F2EDE6] hover:shadow-md dark:border-white/10 dark:bg-[#0D0C10]/85 dark:hover:border-indigo-400/55"
            >
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 transition-transform duration-200 group-hover:scale-105 dark:bg-indigo-500/15">
                <MaxBrandIcon />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-zinc-900 dark:text-[#F5F3EF]">
                  Написать в MAX
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Быстрая связь в российском мессенджере
                </p>
              </div>
            </a>
          )}

          {/* Yandex Maps Route */}
          <a
            href={SITE_CONFIG.yandexMapRouteUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="group flex w-full items-center gap-3 rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/90 p-3 sm:p-3.5 text-left transition-all duration-200 md:hover:-translate-y-0.5 hover:border-[#FC3F1D]/50 hover:bg-[#F2EDE6] hover:shadow-md dark:border-white/10 dark:bg-[#0D0C10]/85 dark:hover:border-[#FC3F1D]/55"
          >
            <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-[#FC3F1D]/12 transition-transform duration-200 group-hover:scale-105 dark:bg-[#FC3F1D]/16">
              <YandexMapsIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-900 dark:text-[#F5F3EF]">
                Построить маршрут в Яндекс Картах
              </p>
              <p className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                <AnimStudioPinIcon className="h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-[#E2A856]" />
                <span>г. Москва, Ватутинки • Очно в студии</span>
              </p>
            </div>
          </a>
          </div>

          <p className="mt-3.5 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {SITE_CONFIG.schedule}
          </p>
        </div>
      </div>
    </div>
  );
}
