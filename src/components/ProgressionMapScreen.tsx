import { memo, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Lock,
  Play,
  Timer,
} from 'lucide-react';
import { Difficulty, LifetimeStats, SetProgressRecord } from '../types/math';
import {
  COINS_PER_COMPLETED_SET,
  DIFFICULTY_CONFIGS,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
} from '../utils/challengeEngine';
import { getCompletedSetCount } from '../utils/storage';

interface ProgressionMapScreenProps {
  difficulty: Difficulty;
  stats: LifetimeStats;
  onSwitchDifficulty: (difficulty: Difficulty) => void;
  onSelectSet: (difficulty: Difficulty, setNumber: number) => void;
  onBackToJourneys: () => void;
}

type TierFilter = 'all' | '1-25' | '26-50' | '51-75' | '76-100';

interface SetNodeCardProps {
  setNum: number;
  difficultyLabel: string;
  difficulty: Difficulty;
  record?: SetProgressRecord;
  unlockedSet: number;
  onSelectSet: (difficulty: Difficulty, setNumber: number) => void;
}

const SetNodeCard = memo(function SetNodeCard({
  setNum,
  difficultyLabel,
  difficulty,
  record,
  unlockedSet,
  onSelectSet,
}: SetNodeCardProps) {
  const isCompleted = Boolean(record?.completed);
  const isUnlocked = setNum <= unlockedSet || isCompleted;
  const isFrontier = setNum === unlockedSet && !isCompleted;

  return (
    <button
      type="button"
      disabled={!isUnlocked}
      onClick={() => isUnlocked && onSelectSet(difficulty, setNum)}
      aria-label={`${difficultyLabel} Set ${setNum}, ${
        isCompleted
          ? `Completed, best accuracy ${record?.bestAccuracy ?? 100}%`
          : isUnlocked
            ? 'Unlocked, ready to play'
            : 'Locked, complete previous set to unlock'
      }`}
      className={`min-h-[88px] p-3 rounded-[14px] border flex flex-col justify-between text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
        isFrontier
          ? 'bg-[#222222] border-[#F6D928] text-white'
          : isCompleted
            ? 'bg-[#171717] border-[#30D158]/60 hover:border-[#F6D928] text-white'
            : isUnlocked
              ? 'bg-[#171717] border-[#333333] hover:bg-[#222222] text-white'
              : 'bg-[#0F0F0F] border-[#222222] text-[#A1A1A1]/50 cursor-not-allowed'
      }`}
    >
      <div className="flex items-center justify-between w-full">
        <span className="font-mono text-xs font-bold tabular-nums">
          #{String(setNum).padStart(2, '0')}
        </span>
        {isCompleted ? (
          <Check className="w-3.5 h-3.5 text-[#30D158]" aria-hidden="true" />
        ) : isUnlocked ? (
          <Play
            className="w-3.5 h-3.5 text-[#F6D928] fill-current"
            aria-hidden="true"
          />
        ) : (
          <Lock className="w-3.5 h-3.5 text-[#8E8E93]/60" aria-hidden="true" />
        )}
      </div>

      <div className="flex flex-col gap-0.5 pt-2">
        {isCompleted ? (
          <>
            <span className="font-mono text-xs font-bold text-[#30D158] tabular-nums">
              {record?.bestAccuracy ?? 100}%
            </span>
            <span className="text-[10px] text-[#A1A1A1] tabular-nums">
              Claimed 5c
            </span>
          </>
        ) : isUnlocked ? (
          <>
            <span className="text-xs font-bold text-[#F6D928]">Play</span>
            <span className="text-[10px] text-[#A1A1A1] inline-flex items-center gap-0.5 tabular-nums">
              <Coins className="w-2.5 h-2.5 text-[#F6D928]" aria-hidden="true" />
              <span>+5 Coins</span>
            </span>
          </>
        ) : (
          <>
            <span className="text-[11px] font-semibold text-[#8E8E93]/70">
              Locked
            </span>
            <span className="text-[10px] text-[#8E8E93]/50 tabular-nums">
              20 Qs
            </span>
          </>
        )}
      </div>
    </button>
  );
});

export function ProgressionMapScreen({
  difficulty,
  stats,
  onSwitchDifficulty,
  onSelectSet,
  onBackToJourneys,
}: ProgressionMapScreenProps) {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const config = DIFFICULTY_CONFIGS[difficulty];
  const unlockedSet = stats.unlockedSetByDifficulty[difficulty] || 1;
  const completedCount = getCompletedSetCount(stats, difficulty);
  const completedMap = stats.completedSets[difficulty] || {};
  const progressPct = Math.round((completedCount / SETS_PER_DIFFICULTY) * 100);

  const filteredSets = useMemo(() => {
    const allSets = Array.from({ length: SETS_PER_DIFFICULTY }, (_, i) => i + 1);
    return allSets.filter((s) => {
      if (tierFilter === '1-25') return s >= 1 && s <= 25;
      if (tierFilter === '26-50') return s >= 26 && s <= 50;
      if (tierFilter === '51-75') return s >= 51 && s <= 75;
      if (tierFilter === '76-100') return s >= 76 && s <= 100;
      return true;
    });
  }, [tierFilter]);

  return (
    <div className="max-w-6xl mx-auto app-page-container flex flex-col gap-6 sm:gap-8 animate-surface-enter">
      {/* Top Navigation & Difficulty Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onBackToJourneys}
          className="min-h-[44px] self-start px-3 py-2 -ml-2 rounded-[10px] text-xs font-semibold text-[#A1A1A1] hover:text-white hover:bg-[#171717] inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>All Difficulty Journeys</span>
        </button>

        {/* Segmented Switcher for Easy / Normal / Hard Progression Maps (44px touch targets) */}
        <div
          className="flex flex-wrap items-center gap-1 p-1 rounded-[12px] bg-[#171717] border border-[#333333] self-start sm:self-auto"
          role="group"
          aria-label="Switch progression map difficulty"
        >
          {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => {
            const cfg = DIFFICULTY_CONFIGS[d];
            const active = d === difficulty;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onSwitchDifficulty(d)}
                aria-pressed={active}
                className={`min-h-[44px] px-3 sm:px-3.5 py-2 rounded-[8px] text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F6D928] text-[#090909]'
                    : 'text-[#A1A1A1] hover:text-white'
                }`}
              >
                {cfg.label} {cfg.timeLimitSec}s
              </button>
            );
          })}
        </div>
      </div>

      {/* Progression Map Hero Header */}
      <section className="bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#A1A1A1]">
            <span className="text-[#F6D928] uppercase tracking-wider">
              {config.label} Progression Map
            </span>
            <span aria-hidden="true">·</span>
            <span>{SETS_PER_DIFFICULTY} Sets</span>
            <span aria-hidden="true">·</span>
            <span>{QUESTIONS_PER_SET} Questions / Set</span>
            <span aria-hidden="true">·</span>
            <span>{config.timeLimitSec}s / Question</span>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight">
            {config.label} Journey — {completedCount} of {SETS_PER_DIFFICULTY} Sets Completed
          </h1>

          <p className="text-sm text-[#A1A1A1]">
            {config.description} Score 70% or higher (14/20) to unlock the next set and earn +{COINS_PER_COMPLETED_SET} coins.
          </p>

          <div className="pt-1 flex flex-col gap-1.5 max-w-md">
            <div className="h-2.5 w-full rounded-full bg-[#222222] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F6D928] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1A1] font-mono tabular-nums">
              <span>{completedCount * QUESTIONS_PER_SET} / 2,000 Questions Mastered</span>
              <span className="text-[#F6D928] font-bold">
                {completedCount * COINS_PER_COMPLETED_SET} / 500 Coins
              </span>
            </div>
          </div>
        </div>

        {/* Frontier Launch Card */}
        <div className="bg-[#222222] border border-[#333333] rounded-[16px] p-4 sm:p-5 flex flex-col gap-3 lg:min-w-[260px] shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#A1A1A1]">
              Active Frontier
            </span>
            <span className="font-mono text-xs font-bold text-[#F6D928] inline-flex items-center gap-1">
              <Timer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{config.timeLimitSec}s Clock</span>
            </span>
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {config.label} Set #{unlockedSet}
          </div>
          <div className="text-xs text-[#A1A1A1]">
            {completedMap[unlockedSet]?.completed
              ? 'Completed · Replay for high score'
              : `First completion reward: +${COINS_PER_COMPLETED_SET} Coins`}
          </div>
          <button
            type="button"
            onClick={() => onSelectSet(difficulty, unlockedSet)}
            className="min-h-[48px] w-full px-5 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Continue Set #{unlockedSet}</span>
          </button>
        </div>
      </section>

      {/* Filter & Legend Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter sets by range"
        >
          {(
            [
              { id: 'all', label: 'All 100 Sets' },
              { id: '1-25', label: 'Sets 1–25' },
              { id: '26-50', label: 'Sets 26–50' },
              { id: '51-75', label: 'Sets 51–75' },
              { id: '76-100', label: 'Sets 76–100' },
            ] as { id: TierFilter; label: string }[]
          ).map((f) => {
            const active = tierFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setTierFilter(f.id)}
                aria-pressed={active}
                className={`min-h-[44px] px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#222222] border-[#F6D928] text-[#F6D928]'
                    : 'bg-[#171717] border-[#333333] text-[#A1A1A1] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A1A1A1]">
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#30D158]" aria-hidden="true" />
            <span>Completed (+5 Coins)</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5 text-[#F6D928]" aria-hidden="true" />
            <span>Unlocked</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#8E8E93]" aria-hidden="true" />
            <span>Locked</span>
          </span>
        </div>
      </div>

      {/* 100-Set Progression Nodes Grid */}
      <section
        aria-label={`${config.label} 100-set progression grid`}
        className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10 gap-2.5 sm:gap-3"
      >
        {filteredSets.map((setNum) => (
          <SetNodeCard
            key={setNum}
            setNum={setNum}
            difficultyLabel={config.label}
            difficulty={difficulty}
            record={completedMap[setNum]}
            unlockedSet={unlockedSet}
            onSelectSet={onSelectSet}
          />
        ))}
      </section>
    </div>
  );
}
