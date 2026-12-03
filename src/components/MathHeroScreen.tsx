import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Eye,
  Lock,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { Difficulty, LifetimeStats } from '../types/math';
import {
  DIFFICULTY_CONFIGS,
  SETS_PER_DIFFICULTY,
  TOTAL_QUESTION_SLOTS,
  TOTAL_SETS_ALL_DIFFICULTIES,
} from '../utils/challengeEngine';
import {
  getCompletedSetCount,
  getTotalCompletedSets,
  isMathHeroUnlocked,
} from '../utils/storage';

interface MathHeroScreenProps {
  stats: LifetimeStats;
  onLaunchNextSet: (difficulty: Difficulty, setNumber: number) => void;
  onOpenProgressionMap: (difficulty: Difficulty) => void;
}

export function MathHeroScreen({
  stats,
  onLaunchNextSet,
  onOpenProgressionMap,
}: MathHeroScreenProps) {
  const actuallyUnlocked = isMathHeroUnlocked(stats);
  // Allow toggling between Locked Vault and Unlocked Hall preview so both Screen 17 and Screen 18 are inspectable
  const [viewMode, setViewMode] = useState<'actual' | 'preview_unlocked'>('actual');

  const easyDone = getCompletedSetCount(stats, 'easy');
  const normalDone = getCompletedSetCount(stats, 'normal');
  const hardDone = getCompletedSetCount(stats, 'hard');
  const totalDone = getTotalCompletedSets(stats);
  const remainingSets = Math.max(0, TOTAL_SETS_ALL_DIFFICULTIES - totalDone);
  const overallPct = Math.round((totalDone / TOTAL_SETS_ALL_DIFFICULTIES) * 100);

  // Determine the next incomplete difficulty & set to recommend
  const nextRecommendation: { difficulty: Difficulty; setNumber: number } =
    easyDone < SETS_PER_DIFFICULTY
      ? { difficulty: 'easy', setNumber: stats.unlockedSetByDifficulty.easy || 1 }
      : normalDone < SETS_PER_DIFFICULTY
        ? { difficulty: 'normal', setNumber: stats.unlockedSetByDifficulty.normal || 1 }
        : { difficulty: 'hard', setNumber: stats.unlockedSetByDifficulty.hard || 1 };

  const showUnlockedScreen = actuallyUnlocked || viewMode === 'preview_unlocked';

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-8 animate-surface-enter">
      {/* Top Status & Screen Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#A1A1A1]">
          <Crown className="w-4 h-4 text-[#F6D928]" aria-hidden="true" />
          <span>ULTIMATE MASTERY TIER · 300 SETS · 6,000 QUESTIONS</span>
        </div>

        {!actuallyUnlocked && (
          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-[12px] bg-[#171717] border border-[#333333] self-start sm:self-auto"
            role="group"
            aria-label="MATH HERO screen state view"
          >
            <button
              type="button"
              onClick={() => setViewMode('actual')}
              aria-pressed={viewMode === 'actual'}
              className={`min-h-[44px] px-3 py-2 rounded-[8px] text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'actual'
                  ? 'bg-[#F6D928] text-[#090909]'
                  : 'text-[#A1A1A1] hover:text-white'
              }`}
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Locked Status ({totalDone}/300)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview_unlocked')}
              aria-pressed={viewMode === 'preview_unlocked'}
              className={`min-h-[44px] px-3 py-2 rounded-[8px] text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'preview_unlocked'
                  ? 'bg-[#F6D928] text-[#090909]'
                  : 'text-[#A1A1A1] hover:text-white'
              }`}
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>Preview Unlocked Hall</span>
            </button>
          </div>
        )}
      </div>

      {!showUnlockedScreen ? (
        /* SCREEN 17: MATH HERO LOCKED SCREEN */
        <section className="bg-[#171717] border border-[#333333] rounded-[20px] p-6 md:p-10 flex flex-col gap-8">
          <div className="flex flex-col items-center text-center gap-4 max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-[20px] bg-[#222222] border border-[#333333] flex items-center justify-center">
              <Lock className="w-7 h-7 text-[#F6D928]" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#F6D928] tracking-widest uppercase">
                MATH HERO VAULT · LOCKED
              </span>
              <h1 className="text-2xl md:text-4xl font-bold text-white tracking-tight">
                Complete All 300 Sets to Unlock MATH HERO
              </h1>
              <p className="text-sm text-[#A1A1A1] leading-relaxed">
                MATH HERO is awarded exclusively to players who pass all 100 Easy sets, 100 Normal sets, and 100 Hard sets with at least 70% accuracy. You have completed {totalDone} of 300 sets ({remainingSets} remaining).
              </p>
            </div>
          </div>

          {/* Overall 300-Set Progress Bar */}
          <div className="max-w-2xl w-full mx-auto flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-[#A1A1A1]">Total Campaign Completion</span>
              <span className="text-[#F6D928] font-bold">
                {totalDone} / {TOTAL_SETS_ALL_DIFFICULTIES} Sets ({overallPct}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#222222] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F6D928] transition-all duration-200"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          {/* 3 Difficulty Pillars Required for Unlock */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                { diff: 'easy' as Difficulty, done: easyDone },
                { diff: 'normal' as Difficulty, done: normalDone },
                { diff: 'hard' as Difficulty, done: hardDone },
              ]
            ).map(({ diff, done }) => {
              const cfg = DIFFICULTY_CONFIGS[diff];
              const isComplete = done === SETS_PER_DIFFICULTY;
              const pct = Math.round((done / SETS_PER_DIFFICULTY) * 100);

              return (
                <div
                  key={diff}
                  className="bg-[#222222] border border-[#333333] rounded-[16px] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-white">
                        {cfg.label} ({cfg.timeLimitSec}s)
                      </span>
                      {isComplete ? (
                        <CheckCircle2
                          className="w-4 h-4 text-[#30D158]"
                          aria-label="Completed"
                        />
                      ) : (
                        <Lock
                          className="w-4 h-4 text-[#A1A1A1]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="font-mono text-sm font-bold text-[#F6D928] tabular-nums">
                      {done} / {SETS_PER_DIFFICULTY} Sets
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#171717] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isComplete ? 'bg-[#30D158]' : 'bg-[#F6D928]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProgressionMap(diff)}
                    className="min-h-[44px] w-full px-3 py-2 rounded-[10px] bg-[#171717] hover:bg-[#090909] border border-[#333333] text-xs font-semibold text-white transition-colors"
                  >
                    Open {cfg.label} Map
                  </button>
                </div>
              );
            })}
          </div>

          {/* Primary Action to Continue Toward MATH HERO */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                onLaunchNextSet(
                  nextRecommendation.difficulty,
                  nextRecommendation.setNumber,
                )
              }
              className="min-h-[50px] px-7 py-3 rounded-[14px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>
                Continue {DIFFICULTY_CONFIGS[nextRecommendation.difficulty].label} Set #{nextRecommendation.setNumber}
              </span>
            </button>
          </div>
        </section>
      ) : (
        /* SCREEN 18: MATH HERO UNLOCKED SCREEN */
        <section className="bg-[#171717] border-2 border-[#F6D928] rounded-[20px] p-6 md:p-10 flex flex-col gap-8 animate-surface-enter">
          {!actuallyUnlocked && (
            <div className="px-4 py-2.5 rounded-[12px] bg-[#222222] border border-[#333333] flex items-center justify-between gap-3 text-xs">
              <span className="text-[#A1A1A1]">
                <strong className="text-[#F6D928]">Preview Mode:</strong> Showing the MATH HERO Unlocked Screen ceremony. Complete all 300 sets ({totalDone}/300 done) to permanently unlock this title.
              </span>
              <button
                type="button"
                onClick={() => setViewMode('actual')}
                className="min-h-[44px] px-3 py-1.5 rounded-[8px] bg-[#171717] border border-[#333333] font-bold text-white hover:text-[#F6D928] whitespace-nowrap shrink-0"
              >
                Back to Locked Vault
              </button>
            </div>
          )}

          <div className="flex flex-col items-center text-center gap-4 max-w-2xl mx-auto">
            <div className="w-20 h-20 rounded-[24px] bg-[#F6D928] text-[#090909] flex items-center justify-center shadow-lg">
              <Crown className="w-10 h-10" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#F6D928] tracking-widest uppercase">
                GRANDMASTER CERTIFICATION · 300 / 300 SETS
              </span>
              <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
                FATAFAT <span className="text-[#F6D928]">MATH HERO</span>
              </h1>
              <p className="text-sm md:text-base text-[#A1A1A1] leading-relaxed">
                Awarded to <strong className="text-white">{stats.profile.displayName}</strong> for conquering all 100 Easy (10s), 100 Normal (15s), and 100 Hard (5s) sets across 6,000 timed mental arithmetic challenges.
              </p>
            </div>
          </div>

          {/* Honor Roll Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#222222] border border-[#F6D928]/40 rounded-[16px] p-5 flex flex-col gap-1 text-center">
              <span className="text-xs text-[#A1A1A1]">Sets Mastered</span>
              <span className="font-mono text-2xl font-bold text-[#F6D928] tabular-nums">
                {actuallyUnlocked ? '300 / 300' : `${totalDone} / 300`}
              </span>
            </div>

            <div className="bg-[#222222] border border-[#F6D928]/40 rounded-[16px] p-5 flex flex-col gap-1 text-center">
              <span className="text-xs text-[#A1A1A1]">Question Bank</span>
              <span className="font-mono text-2xl font-bold text-white tabular-nums">
                {TOTAL_QUESTION_SLOTS.toLocaleString()} Qs
              </span>
            </div>

            <div className="bg-[#222222] border border-[#F6D928]/40 rounded-[16px] p-5 flex flex-col gap-1 text-center">
              <span className="text-xs text-[#A1A1A1]">Campaign Coins</span>
              <span className="font-mono text-2xl font-bold text-[#F6D928] tabular-nums inline-flex items-center justify-center gap-1.5">
                <Coins className="w-5 h-5" aria-hidden="true" />
                <span>{actuallyUnlocked ? '1,500' : stats.coins}</span>
              </span>
            </div>

            <div className="bg-[#222222] border border-[#F6D928]/40 rounded-[16px] p-5 flex flex-col gap-1 text-center">
              <span className="text-xs text-[#A1A1A1]">Peak Streak</span>
              <span className="font-mono text-2xl font-bold text-[#30D158] tabular-nums">
                {Math.max(20, stats.bestStreakOverall)}
              </span>
            </div>
          </div>

          {/* 3 Conquered Pillars Seal */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
              const cfg = DIFFICULTY_CONFIGS[diff];
              return (
                <div
                  key={diff}
                  className="bg-[#090909] border border-[#333333] rounded-[14px] p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <Award className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-white">
                        {cfg.label} Mastery
                      </span>
                      <span className="text-xs text-[#A1A1A1]">
                        100 Sets · {cfg.timeLimitSec}s Clock
                      </span>
                    </div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-[#30D158]" aria-hidden="true" />
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                onLaunchNextSet(
                  'hard',
                  stats.unlockedSetByDifficulty.hard || 1,
                )
              }
              className="min-h-[50px] px-7 py-3 rounded-[14px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 transition-all"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Play Hard 5s Grandmaster Set</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
