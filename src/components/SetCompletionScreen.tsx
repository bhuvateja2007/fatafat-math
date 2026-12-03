import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Map,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  Operation,
  QuestionResult,
  SetEvaluationOutcome,
} from '../types/math';
import {
  ACHIEVEMENTS_CATALOG,
  DIFFICULTY_CONFIGS,
  OPERATION_LABELS,
  SETS_PER_DIFFICULTY,
} from '../utils/challengeEngine';

interface SetCompletionScreenProps {
  outcome: SetEvaluationOutcome;
  operation: Operation;
  results: QuestionResult[];
  totalCoins: number;
  onNextSet: () => void;
  onReplaySet: () => void;
  onOpenProgressionMap: () => void;
  onOpenCoinRewards: () => void;
  onOpenMathHero: () => void;
}

export function SetCompletionScreen({
  outcome,
  operation,
  results,
  totalCoins,
  onNextSet,
  onReplaySet,
  onOpenProgressionMap,
  onOpenCoinRewards,
  onOpenMathHero,
}: SetCompletionScreenProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const config = DIFFICULTY_CONFIGS[outcome.difficulty];
  const hasNextSet = outcome.setNumber < SETS_PER_DIFFICULTY;
  const avgTimeSec = (outcome.avgTimeMs / 1000).toFixed(2);

  const newBadgeDefs = outcome.newlyUnlockedAchievements
    .map((id) => ACHIEVEMENTS_CATALOG.find((a) => a.id === id))
    .filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-7 animate-surface-enter">
      {/* MATH HERO Unlocked Banner if 300th set just completed */}
      {outcome.mathHeroUnlockedNow && (
        <section className="bg-[#222222] border-2 border-[#F6D928] rounded-[20px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[14px] bg-[#F6D928] text-[#090909] flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[#F6D928] uppercase tracking-widest">
                ALL 300 SETS COMPLETED
              </span>
              <h2 className="text-xl font-bold text-white">
                You Have Unlocked MATH HERO Status!
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMathHero}
            className="min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-xs whitespace-nowrap shrink-0"
          >
            Enter MATH HERO Hall
          </button>
        </section>
      )}

      {/* Primary Victory Card */}
      <section className="bg-[#171717] border border-[#30D158]/60 rounded-[20px] p-6 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#30D158]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>
                SET PASSED ({outcome.accuracy}% · Required 70%)
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              {config.label} Set #{outcome.setNumber} Complete
            </h1>
            <p className="text-xs text-[#A1A1A1]">
              {OPERATION_LABELS[operation]} ·{' '}
              {hasNextSet
                ? `Set #${outcome.setNumber + 1} is now unlocked on your ${config.label} map.`
                : `You have completed the final set of the ${config.label} Journey!`}
            </p>
          </div>

          <div className="flex flex-col md:items-end">
            <span className="text-xs font-semibold text-[#A1A1A1]">
              Set Score
            </span>
            <span className="font-mono text-4xl md:text-[44px] font-bold text-[#F6D928] tabular-nums leading-tight">
              {outcome.score.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Coin Reward Callout Bar */}
        <div className="p-4 rounded-[16px] bg-[#222222] border border-[#333333] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-[12px] bg-[#171717] border border-[#F6D928] flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              {outcome.coinsAwarded > 0 ? (
                <>
                  <span className="text-sm font-bold text-[#F6D928]">
                    +{outcome.coinsAwarded} Coins Awarded!
                  </span>
                  <span className="text-xs text-[#A1A1A1]">
                    First-time completion reward for {config.label} Set #{outcome.setNumber} · Balance: {totalCoins} Coins
                  </span>
                </>
              ) : (
                <>
                  <span className="text-sm font-bold text-white">
                    Replay Complete · 0 New Coins
                  </span>
                  <span className="text-xs text-[#A1A1A1]">
                    5-coin reward was already claimed on your first completion of Set #{outcome.setNumber} · Balance: {totalCoins} Coins
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCoinRewards}
            className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#171717] hover:bg-[#090909] border border-[#333333] text-xs font-semibold text-[#F6D928] whitespace-nowrap shrink-0 transition-colors"
          >
            View Coin Vault
          </button>
        </div>

        {/* 4 Key Performance Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#333333]">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Accuracy</span>
            <span className="font-mono text-xl font-bold text-[#30D158] tabular-nums">
              {outcome.accuracy}%
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Correct Answers</span>
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {outcome.correctCount} / {outcome.totalQuestions}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Avg Reaction</span>
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {avgTimeSec}s
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Best Streak</span>
            <span className="font-mono text-xl font-bold text-[#F6D928] tabular-nums">
              {outcome.bestStreak}
            </span>
          </div>
        </div>

        {/* Newly Unlocked Achievements */}
        {newBadgeDefs.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#F6D928] uppercase tracking-wider">
              New Achievements Unlocked
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {newBadgeDefs.map((badge) =>
                badge ? (
                  <div
                    key={badge.id}
                    className="p-3 rounded-[12px] bg-[#222222] border border-[#F6D928]/50 flex items-center gap-3"
                  >
                    <Award className="w-5 h-5 text-[#F6D928] shrink-0" aria-hidden="true" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-white">
                        {badge.title}
                      </span>
                      <span className="text-[11px] text-[#A1A1A1]">
                        {badge.description}
                      </span>
                    </div>
                  </div>
                ) : null,
              )}
            </div>
          </div>
        )}

        {/* Primary Next Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {hasNextSet && (
            <button
              type="button"
              onClick={onNextSet}
              className="flex-1 min-h-[50px] px-6 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
            >
              <span>Continue to Set #{outcome.setNumber + 1}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onReplaySet}
            className="min-h-[50px] px-5 py-3 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Replay Set #{outcome.setNumber}</span>
          </button>

          <button
            type="button"
            onClick={onOpenProgressionMap}
            className="min-h-[50px] px-5 py-3 rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] text-[#A1A1A1] hover:text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Map className="w-4 h-4" aria-hidden="true" />
            <span>{config.label} Map</span>
          </button>
        </div>
      </section>

      {/* Question-by-Question Audit */}
      <section aria-labelledby="passed-breakdown-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 id="passed-breakdown-heading" className="text-base font-bold text-white">
            20-Question Review
          </h2>
          <span className="text-xs text-[#A1A1A1]">
            Tap any question to view its mental calculation shortcut
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] divide-y divide-[#262626] overflow-hidden">
          {results.map((item, idx) => {
            const isExpanded = expandedId === item.challenge.id;
            return (
              <div key={item.challenge.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : item.challenge.id)
                  }
                  className="w-full min-h-[54px] px-5 py-3 text-left flex items-center justify-between gap-4 hover:bg-[#1E1E1E] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono text-xs text-[#A1A1A1] tabular-nums w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums truncate">
                      {item.challenge.expression} = {item.challenge.answer}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs text-[#A1A1A1] tabular-nums hidden sm:inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {(item.timeTakenMs / 1000).toFixed(2)}s
                    </span>

                    {item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#30D158] tabular-nums">
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>+{item.pointsEarned}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6961] tabular-nums">
                        <X className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {item.isTimeout ? 'Timeout' : `Answered ${item.userAnswer}`}
                        </span>
                      </span>
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-3.5 pt-1 pl-14 text-xs text-[#A1A1A1] bg-[#121212]">
                    <span className="font-semibold text-white">Shortcut: </span>
                    {item.challenge.hint}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
