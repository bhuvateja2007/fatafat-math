import { ArrowRight, CheckCircle2, Coins, Lock, Play, Timer } from 'lucide-react';
import { Difficulty, LifetimeStats } from '../types/math';
import {
  COINS_PER_COMPLETED_SET,
  DIFFICULTY_CONFIGS,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
} from '../utils/challengeEngine';
import { getCompletedSetCount, getTotalCompletedSets } from '../utils/storage';

interface DifficultySelectScreenProps {
  selectedDifficulty: Difficulty;
  stats: LifetimeStats;
  onSelectDifficultyMap: (difficulty: Difficulty) => void;
  onQuickLaunchNextSet: (difficulty: Difficulty, setNumber: number) => void;
}

export function DifficultySelectScreen({
  selectedDifficulty,
  stats,
  onSelectDifficultyMap,
  onQuickLaunchNextSet,
}: DifficultySelectScreenProps) {
  const totalCompleted = getTotalCompletedSets(stats);

  return (
    <div className="max-w-6xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-8 animate-surface-enter">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
            300 SETS · 6,000 QUESTIONS
          </span>
          <h1 className="text-[28px] leading-[34px] md:text-[36px] md:leading-[40px] font-bold tracking-tight text-white [text-wrap:balance]">
            Choose Your Difficulty Journey
          </h1>
          <p className="text-sm md:text-base text-[#A1A1A1] max-w-2xl">
            Each journey contains 100 progressive sets of 20 questions. Pass with at least 70% accuracy to unlock the next set and earn 5 coins.
          </p>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[14px] px-4 py-3 flex items-center gap-4 shrink-0">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#A1A1A1]">
              Overall Mastery
            </span>
            <span className="font-mono text-base font-bold text-white tabular-nums">
              {totalCompleted} / 300 Sets
            </span>
          </div>
          <div className="h-8 w-[1px] bg-[#333333]" />
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#A1A1A1]">
              Total Coins
            </span>
            <span className="font-mono text-base font-bold text-[#F6D928] tabular-nums">
              {stats.coins.toLocaleString()} / 1,500
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
          const cfg = DIFFICULTY_CONFIGS[diff];
          const completedCount = getCompletedSetCount(stats, diff);
          const unlockedSet = stats.unlockedSetByDifficulty[diff] || 1;
          const pct = Math.round((completedCount / SETS_PER_DIFFICULTY) * 100);
          const coinsEarnedHere = completedCount * COINS_PER_COMPLETED_SET;
          const isCurrentActive = selectedDifficulty === diff;
          const bestScore = stats.bestScoreByDifficulty[diff] || 0;

          return (
            <article
              key={diff}
              className={`bg-[#171717] border rounded-[20px] p-6 flex flex-col justify-between gap-6 transition-colors ${
                isCurrentActive ? 'border-[#F6D928]' : 'border-[#333333]'
              }`}
            >
              <div className="flex flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-[#A1A1A1] uppercase tracking-wider">
                      {cfg.tagline}
                    </span>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                      <span>{cfg.label}</span>
                      {completedCount === SETS_PER_DIFFICULTY && (
                        <CheckCircle2
                          className="w-5 h-5 text-[#30D158]"
                          aria-label="Completed all 100 sets"
                        />
                      )}
                    </h2>
                  </div>

                  <div className="px-3 py-1.5 rounded-[10px] bg-[#222222] border border-[#333333] font-mono text-sm font-bold text-[#F6D928] tabular-nums inline-flex items-center gap-1.5 shrink-0">
                    <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{cfg.timeLimitSec}s</span>
                  </div>
                </div>

                <p className="text-sm text-[#A1A1A1] leading-relaxed">
                  {cfg.description}
                </p>

                {/* Progress Bar */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Journey Progress
                    </span>
                    <span className="font-mono text-[#A1A1A1] tabular-nums">
                      {completedCount} / {SETS_PER_DIFFICULTY} Sets ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#222222] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F6D928] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Unboxed Key Specifications */}
                <div className="py-3.5 border-y border-[#333333] flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#A1A1A1]">Structure</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {SETS_PER_DIFFICULTY} Sets · {QUESTIONS_PER_SET} Qs/Set
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#A1A1A1]">Current Frontier</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      Set #{unlockedSet}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#A1A1A1]">Coins Earned</span>
                    <span className="font-mono font-semibold text-[#F6D928] tabular-nums inline-flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {coinsEarnedHere} / {SETS_PER_DIFFICULTY * COINS_PER_COMPLETED_SET}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#A1A1A1]">Best Set Score</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {bestScore > 0 ? bestScore.toLocaleString() : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectDifficultyMap(diff)}
                  className="min-h-[48px] w-full px-5 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span>Open {cfg.label} Map (100 Sets)</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onQuickLaunchNextSet(diff, unlockedSet)}
                  className="min-h-[44px] w-full px-4 py-2.5 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
                >
                  <Play className="w-3.5 h-3.5 text-[#F6D928] fill-current" aria-hidden="true" />
                  <span>
                    Quick Play {cfg.label} Set #{unlockedSet}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* MATH HERO Callout Strip */}
      <section className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[12px] bg-[#222222] border border-[#333333] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-[#F6D928]" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-bold text-white">
              MATH HERO Unlock Requirement
            </h2>
            <p className="text-xs text-[#A1A1A1]">
              Complete all 100 Easy, 100 Normal, and 100 Hard sets ({300 - totalCompleted} sets remaining).
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-bold text-[#F6D928] tabular-nums whitespace-nowrap">
          {Math.round((totalCompleted / 300) * 100)}% Complete
        </span>
      </section>
    </div>
  );
}
