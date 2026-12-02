import { useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { LifetimeStats } from '../types/math';
import { ACHIEVEMENTS_CATALOG } from '../utils/challengeEngine';
import { getAchievementProgress } from '../utils/storage';

interface AchievementsScreenProps {
  stats: LifetimeStats;
}

type FilterType = 'all' | 'unlocked' | 'locked';

export function AchievementsScreen({ stats }: AchievementsScreenProps) {
  const [filter, setFilter] = useState<FilterType>('all');

  const items = ACHIEVEMENTS_CATALOG.map((def) => {
    const prog = getAchievementProgress(stats, def.id);
    return { def, prog };
  });

  const unlockedCount = items.filter((i) => i.prog.unlocked).length;
  const visibleItems = items.filter((i) => {
    if (filter === 'unlocked') return i.prog.unlocked;
    if (filter === 'locked') return !i.prog.unlocked;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-8 animate-surface-enter">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
            MILESTONES & HONORS
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Achievements ({unlockedCount} / {ACHIEVEMENTS_CATALOG.length})
          </h1>
          <p className="text-sm text-[#A1A1A1] max-w-xl">
            Unlock badges by completing sets across Easy, Normal, and Hard, maintaining unbroken streaks, and accumulating coins.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#171717] border border-[#333333] self-start sm:self-auto"
          role="group"
          aria-label="Filter achievements"
        >
          {(
            [
              { id: 'all', label: `All (${ACHIEVEMENTS_CATALOG.length})` },
              { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
              {
                id: 'locked',
                label: `Locked (${ACHIEVEMENTS_CATALOG.length - unlockedCount})`,
              },
            ] as { id: FilterType; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={active}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-[8px] text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F6D928] text-[#090909]'
                    : 'text-[#A1A1A1] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleItems.map(({ def, prog }) => {
          const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
          return (
            <article
              key={def.id}
              className={`bg-[#171717] border rounded-[16px] p-5 flex flex-col justify-between gap-4 transition-colors ${
                prog.unlocked ? 'border-[#F6D928]' : 'border-[#333333]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-[12px] border flex items-center justify-center shrink-0 ${
                      prog.unlocked
                        ? 'bg-[#222222] border-[#F6D928] text-[#F6D928]'
                        : 'bg-[#090909] border-[#333333] text-[#A1A1A1]'
                    }`}
                  >
                    {prog.unlocked ? (
                      <Award className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Lock className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <h2 className="text-base font-bold text-white">
                      {def.title}
                    </h2>
                    <p className="text-xs text-[#A1A1A1] leading-relaxed">
                      {def.description}
                    </p>
                  </div>
                </div>

                {prog.unlocked && (
                  <CheckCircle2
                    className="w-5 h-5 text-[#30D158] shrink-0"
                    aria-label="Unlocked"
                  />
                )}
              </div>

              <div className="flex flex-col gap-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className={prog.unlocked ? 'text-[#30D158] font-bold' : 'text-[#A1A1A1]'}>
                    {prog.unlocked ? 'Unlocked' : 'In Progress'}
                  </span>
                  <span className="text-white font-semibold">
                    {prog.current} / {prog.target} {def.unitLabel} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#222222] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      prog.unlocked ? 'bg-[#30D158]' : 'bg-[#F6D928]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
