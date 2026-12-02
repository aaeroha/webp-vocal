import { ArrowRight } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';
import {
  AnimAnatomy3DIcon,
  AnimInteractiveIcon,
  AnimPianoKeysIcon,
  AnimVoiceMicTestIcon,
} from './AnimatedIcons';

export type InteractiveTab = 'anatomy' | 'piano' | 'test';

interface InteractiveTeaserSectionProps {
  onOpenTab: (tab: InteractiveTab, autoLaunchModal?: boolean) => void;
}

/**
 * Lightweight landing teaser section replacing heavy inline 3D & Piano embeds:
 * directs visitors to the dedicated Interactive Lab (`#/interactive/...`) with zero
 * WebGL/GLB/audio downloads on the homepage.
 */
export function InteractiveTeaserSection({ onOpenTab }: InteractiveTeaserSectionProps) {
  const { ref, isVisible } = useReveal({ threshold: 0.08 });

  const cards = [
    {
      id: 'anatomy' as InteractiveTab,
      badge: '3D-атлас гортани',
      title: 'Как рождается голос в 3D',
      description:
        'Исследуйте 22 анатомические структуры, сагиттальный разрез, движение диафрагмы, смыкание связок и спектр тракта в реальном времени.',
      hint: 'Подсказки по каждому органу и зонам нагрузки',
      cta: 'Открыть 3D-модель',
      accentClass:
        'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/14 dark:text-sky-300',
      icon: <AnimAnatomy3DIcon className="h-6 w-6" />,
      onClick: () => onOpenTab('anatomy'),
    },
    {
      id: 'piano' as InteractiveTab,
      badge: 'Тренажёр слуха',
      title: 'Вокальное пианино и распевки',
      description:
        'Выберите свой тип голоса, отметьте рабочий диапазон на клавишах, подберите тембр и пойте готовые распевки с транспозицией.',
      hint: 'Авторазворот на весь экран на смартфонах',
      cta: 'Открыть пианино',
      accentClass:
        'border-[#B45309]/40 bg-[#B45309]/12 text-[#B45309] dark:border-[#E2A856]/40 dark:bg-[#E2A856]/15 dark:text-[#E2A856]',
      icon: <AnimPianoKeysIcon className="h-6 w-6" />,
      onClick: () => onOpenTab('piano'),
    },
    {
      id: 'test' as InteractiveTab,
      badge: 'Экспресс-диагностика',
      title: 'Тест голоса и диапазона',
      description:
        'Спойте короткую мелодию или распевку в микрофон — алгоритм измерит нижнюю и верхнюю ноту, опору тона в Гц и подскажет ваш тембр.',
      hint: 'С расшифровкой цифр и подбором репертуара',
      cta: 'Пройти тест голоса',
      accentClass:
        'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/14 dark:text-emerald-300',
      icon: <AnimVoiceMicTestIcon className="h-6 w-6" />,
      onClick: () => onOpenTab('test', true),
    },
  ];

  return (
    <section id="interactive" className="relative z-10 py-14 sm:py-20 lg:py-24">
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`reveal-scale rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/95 p-5 shadow-sm dark:border-white/10 dark:bg-[#16151C]/95 sm:p-8 lg:p-10 ${
            isVisible ? 'is-visible' : ''
          }`}
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
                <AnimInteractiveIcon className="h-4 w-4 shrink-0" />
                <span>Интерактивная лаборатория</span>
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.75rem]">
                Узнайте, как рождается звук, и проверьте себя
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
                Все тренажёры вынесены в отдельный интерактивный раздел, чтобы не мешать чтению главной страницы: изучите анатомию вокала в 3D, попойте под пианино или измерьте свой диапазон.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenTab('anatomy')}
              className="btn-sheen inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-[#B45309] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] cursor-pointer"
            >
              <span>Открыть раздел «Интерактив»</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
            {cards.map((card, idx) => (
              <article
                key={card.id}
                style={{ transitionDelay: `${idx * 80}ms` }}
                className={`group reveal-scale flex h-full flex-col justify-between rounded-2xl border border-zinc-900/10 bg-[#FAF8F5]/95 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#B45309]/45 hover:shadow-md dark:border-white/10 dark:bg-[#0D0C10]/90 dark:hover:border-[#E2A856]/45 dark:gold-glow-hover sm:p-6 ${
                  isVisible ? 'is-visible' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-transform duration-300 group-hover:scale-110 ${card.accentClass}`}
                    >
                      {card.icon}
                    </div>
                    <span className="rounded-full border border-zinc-900/10 bg-[#F2EDE6] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 dark:border-white/10 dark:bg-[#16151C] dark:text-zinc-300">
                      {card.badge}
                    </span>
                  </div>

                  <h3 className="mt-4 font-serif text-xl font-semibold text-zinc-900 dark:text-[#F5F3EF] sm:text-2xl">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-zinc-900/8 pt-4 dark:border-white/8">
                  <p className="mb-3 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {card.hint}
                  </p>
                  <button
                    type="button"
                    onClick={card.onClick}
                    className="inline-flex w-full items-center justify-between rounded-xl border border-[#B45309]/30 bg-[#B45309]/8 px-4 py-2.5 text-sm font-semibold text-[#B45309] transition-all group-hover:bg-[#B45309] group-hover:text-white dark:border-[#E2A856]/30 dark:bg-[#E2A856]/10 dark:text-[#E2A856] dark:group-hover:bg-[#E2A856] dark:group-hover:text-[#0D0C10] cursor-pointer"
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
