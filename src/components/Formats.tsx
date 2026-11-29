import { useState } from 'react';
import { CalendarCheck, Check, ChevronDown, Mic2, Music2, SlidersHorizontal, Wind } from 'lucide-react';
import { LESSON_FLOW_CONTENT, type LessonStepItem } from '../data/content';
import { useReveal } from '../hooks/useReveal';

interface FormatsProps {
  onOpenBooking: () => void;
}

function StepAnimatedIcon({ iconKey }: { iconKey: LessonStepItem['iconKey'] }) {
  if (iconKey === 'breath') {
    return (
      <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#0EA5E9]/35 bg-[#0EA5E9]/10 text-[#0284C7] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#0EA5E9]/20 dark:border-[#38BDF8]/35 dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]">
        <Wind className="h-5 w-5 animate-icon-breathe transition-transform duration-300 group-hover:translate-x-0.5" />
      </div>
    );
  }
  if (iconKey === 'tuning') {
    return (
      <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#7C3AED] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#8B5CF6]/20 dark:border-[#A78BFA]/35 dark:bg-[#A78BFA]/12 dark:text-[#A78BFA]">
        <SlidersHorizontal className="h-5 w-5 animate-icon-sway transition-transform duration-300 group-hover:rotate-12" />
      </div>
    );
  }
  if (iconKey === 'music') {
    return (
      <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#EC4899]/35 bg-[#EC4899]/10 text-[#DB2777] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#EC4899]/20 dark:border-[#F472B6]/35 dark:bg-[#F472B6]/12 dark:text-[#F472B6]">
        <Music2 className="h-5 w-5 animate-icon-bounce transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" />
      </div>
    );
  }
  return (
    <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#D97706] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#F59E0B]/20 dark:border-[#FACC15]/40 dark:bg-[#FACC15]/12 dark:text-[#FACC15]">
      <Mic2 className="h-5 w-5 animate-icon-pulse transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110" />
    </div>
  );
}

export function Formats({ onOpenBooking }: FormatsProps) {
  const { ref: headerRef, isVisible: headerVisible } = useReveal({ threshold: 0.1 });
  const { ref, isVisible } = useReveal({ threshold: 0.08 });
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleStep = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="formats" className="relative z-10 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={`reveal-left max-w-2xl ${headerVisible ? 'is-visible' : ''}`}
        >
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
            {LESSON_FLOW_CONTENT.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.85rem]">
            {LESSON_FLOW_CONTENT.title}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
            {LESSON_FLOW_CONTENT.subtitle}
          </p>
        </div>

        {/* Editorial numbered progression on md+ (top rule instead of repetitive boxy borders), collapsible accordions on mobile */}
        <div
          ref={ref}
          className="mt-8 grid grid-cols-1 gap-3.5 md:mt-10 md:grid-cols-2 md:gap-x-8 md:gap-y-10 lg:grid-cols-4 lg:gap-6"
        >
          {LESSON_FLOW_CONTENT.items.map((item, idx) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const stepNum = `0${idx + 1}`;
            return (
              <article
                key={item.id}
                style={{ transitionDelay: `${idx * 85}ms` }}
                className={`group reveal-item flex flex-col justify-between rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/85 p-4 md:rounded-none md:border-0 md:border-t md:border-zinc-900/15 md:bg-transparent md:px-0 md:pb-0 md:pt-5 transition-all duration-300 dark:border-white/10 dark:bg-[#16151C]/90 dark:md:border-white/15 dark:md:bg-transparent ${
                  isVisible ? 'is-visible' : ''
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => toggleStep(item.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between gap-3 text-left md:block cursor-pointer md:cursor-default"
                  >
                    <div className="flex items-center gap-3 md:block">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="hidden md:inline-block font-serif text-2xl font-semibold leading-none text-[#B45309] dark:text-[#E2A856]">
                            {stepNum}
                          </span>
                          <StepAnimatedIcon iconKey={item.iconKey} />
                        </div>
                        <span className="hidden md:inline-flex whitespace-nowrap rounded-full bg-[#B45309]/10 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#B45309] dark:bg-[#E2A856]/15 dark:text-[#E2A856]">
                          {item.badge}
                        </span>
                      </div>

                      <h3 className="font-serif text-xl sm:text-2xl font-semibold leading-snug text-zinc-900 dark:text-[#F5F3EF] md:mt-4 md:min-h-[3.6rem]">
                        {item.title}
                      </h3>
                    </div>

                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#B45309] transition-transform duration-300 dark:text-[#E2A856] md:hidden ${
                        isExpanded ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out md:grid-rows-[1fr] md:opacity-100 ${
                      isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <span className="mt-3 inline-flex md:hidden rounded-full bg-[#B45309]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#B45309] dark:bg-[#E2A856]/15 dark:text-[#E2A856]">
                        {item.badge}
                      </span>
                      <p className="mt-2.5 md:mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 md:min-h-[4.2rem]">
                        {item.description}
                      </p>

                      <ul className="mt-4 md:mt-4 space-y-2 border-t border-zinc-900/10 pt-3.5 md:pt-4 dark:border-white/10">
                        {item.highlights.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 sm:text-sm"
                          >
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#E2A856]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-zinc-900/10 pt-6 dark:border-white/10 sm:mt-10 sm:flex-row sm:items-center">
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
            Индивидуально 55–60 минут • Очно в Ватутинках или онлайн • Формат и условия подбираются лично
          </p>
          <button
            type="button"
            onClick={onOpenBooking}
            className="btn-sheen inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#B45309] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] dark:gold-glow cursor-pointer"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Обсудить график и записаться</span>
          </button>
        </div>
      </div>
    </section>
  );
}
