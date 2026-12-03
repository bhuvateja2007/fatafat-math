import { ArrowRight, CheckCircle2, Coins, Play, ShieldCheck } from 'lucide-react';
import { Difficulty, LifetimeStats } from '../types/math';
import {
  COINS_PER_COMPLETED_SET,
  DIFFICULTY_CONFIGS,
  SETS_PER_DIFFICULTY,
  TOTAL_SETS_ALL_DIFFICULTIES,
} from '../utils/challengeEngine';
import { getCompletedSetCount } from '../utils/storage';

interface CoinRewardsScreenProps {
  stats: LifetimeStats;
  onLaunchNextSet: (difficulty: Difficulty, setNumber: number) => void;
  onOpenProgressionMap: (difficulty: Difficulty) => void;
}

export function CoinRewardsScreen({
  stats,
  onLaunchNextSet,
  onOpenProgressionMap,
}: CoinRewardsScreenProps) {
  const maxTotalCoins = TOTAL_SETS_ALL_DIFFICULTIES * COINS_PER_COMPLETED_SET; // 1,500
  const maxDifficultyCoins = SETS_PER_DIFFICULTY * COINS_PER_COMPLETED_SET; // 500
  const progressPct = Math.round((stats.coins / maxTotalCoins) * 100);

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-8 animate-surface-enter">
      {/* Top Coin Treasury Card */}
      <section className="bg-[#171717] border border-[#333333] rounded-[20px] p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col gap-3 max-w-xl">
          <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
            COIN REWARDS TREASURY
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Earn +{COINS_PER_COMPLETED_SET} Coins for Every Completed Set
          </h1>
          <p className="text-sm text-[#A1A1A1] leading-relaxed">
            Every set passed with at least 70% accuracy (14/20 correct) awards +{COINS_PER_COMPLETED_SET} coins on its first completion. Replaying an already completed set updates your high score without duplicating coins.
          </p>
          <div className="inline-flex items-center gap-2 text-xs text-[#30D158] pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Duplicate-reward protection active across all 300 sets
            </span>
          </div>
        </div>

        <div className="bg-[#222222] border border-[#F6D928]/60 rounded-[16px] p-6 flex flex-col gap-3 lg:min-w-[260px] shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#A1A1A1]">
              Total Coin Balance
            </span>
            <Coins className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
          </div>
          <div className="font-mono text-4xl font-bold text-[#F6D928] tabular-nums leading-none">
            {stats.coins.toLocaleString()}
          </div>
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="h-2 w-full rounded-full bg-[#171717] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F6D928] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-xs text-[#A1A1A1] tabular-nums">
              {stats.coins} / {maxTotalCoins.toLocaleString()} Max Career Coins ({progressPct}%)
            </span>
          </div>
        </div>
      </section>

      {/* Coins Earned by Difficulty Journey */}
      <section aria-labelledby="difficulty-coins-heading" className="flex flex-col gap-4">
        <h2 id="difficulty-coins-heading" className="text-base font-bold text-white">
          Coins by Difficulty Journey
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
            const cfg = DIFFICULTY_CONFIGS[diff];
            const completed = getCompletedSetCount(stats, diff);
            const earned = completed * COINS_PER_COMPLETED_SET;
            const remainingCoins = maxDifficultyCoins - earned;
            const frontier = stats.unlockedSetByDifficulty[diff] || 1;
            const pct = Math.round((earned / maxDifficultyCoins) * 100);

            return (
              <div
                key={diff}
                className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-white">
                      {cfg.label} ({cfg.timeLimitSec}s)
                    </span>
                    <span className="font-mono text-sm font-bold text-[#F6D928] tabular-nums">
                      {earned} / {maxDifficultyCoins} Coins
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-[#222222] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F6D928]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="text-xs text-[#A1A1A1] tabular-nums">
                    {completed} sets rewarded · {remainingCoins} coins remaining
                  </div>
                </div>

                <div className="pt-3 border-t border-[#333333] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProgressionMap(diff)}
                    className="min-h-[44px] px-2 -ml-2 text-xs font-semibold text-[#A1A1A1] hover:text-white inline-flex items-center gap-1"
                  >
                    <span>View Map</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onLaunchNextSet(diff, frontier)}
                    className="min-h-[44px] px-3.5 py-2 rounded-[10px] bg-[#222222] hover:bg-[#F6D928] text-white hover:text-[#090909] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Earn on Set #{frontier}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Verified Coin Ledger */}
      <section aria-labelledby="coin-ledger-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 id="coin-ledger-heading" className="text-base font-bold text-white">
            Verified Coin Reward Ledger
          </h2>
          <span className="text-xs text-[#A1A1A1] tabular-nums">
            {stats.coinLedger.length} reward transactions recorded
          </span>
        </div>

        {stats.coinLedger.length === 0 ? (
          <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-8 text-center flex flex-col items-center gap-3">
            <Coins className="w-8 h-8 text-[#F6D928]" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-white">
                No Coins Claimed Yet
              </h3>
              <p className="text-xs text-[#A1A1A1] max-w-md">
                Pass your first 20-question set with at least 70% accuracy (14/20) to earn your first +5 coin reward.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchNextSet('easy', stats.unlockedSetByDifficulty.easy || 1)}
              className="mt-1 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-xs inline-flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Start Easy Set #{stats.unlockedSetByDifficulty.easy || 1}</span>
            </button>
          </div>
        ) : (
          <div className="bg-[#171717] border border-[#333333] rounded-[16px] divide-y divide-[#262626] overflow-hidden">
            {stats.coinLedger.map((tx) => {
              const dateStr = new Date(tx.timestamp).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={tx.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckCircle2
                      className="w-4 h-4 text-[#30D158] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-semibold text-white truncate">
                        {tx.reason}
                      </span>
                      <span className="text-xs text-[#A1A1A1] tabular-nums">
                        {dateStr} · First completion reward
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#F6D928] tabular-nums shrink-0">
                    +{tx.amount} Coins
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
