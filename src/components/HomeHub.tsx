import {
  ArrowRight,
  Award,
  BookOpen,
  Coins,
  Crown,
  Play,
  RotateCcw,
  Timer,
  User,
} from 'lucide-react';
import { AppScreen, Difficulty, LifetimeStats } from '../types/math';
import {
  COINS_PER_COMPLETED_SET,
  DIFFICULTY_CONFIGS,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
  TOTAL_SETS_ALL_DIFFICULTIES,
} from '../utils/challengeEngine';
import {
  getCompletedSetCount,
  getPlayerRankTitle,
  getTotalCompletedSets,
  isMathHeroUnlocked,
} from '../utils/storage';
import { PWAInstallButton } from './PWAInstallWidgets';

interface HomeHubProps {
  selectedDifficulty: Difficulty;
  stats: LifetimeStats;
  onSelectDifficulty: (d: Difficulty) => void;
  onOpenProgressionMap: (d: Difficulty) => void;
  onLaunchSetIntro: (d: Difficulty, setNumber: number) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function HomeHub({
  selectedDifficulty,
  stats,
  onSelectDifficulty,
  onOpenProgressionMap,
  onLaunchSetIntro,
  onNavigate,
}: HomeHubProps) {
  const activeConfig = DIFFICULTY_CONFIGS[selectedDifficulty];
  const frontierSet = stats.unlockedSetByDifficulty[selectedDifficulty] || 1;
  const totalCompleted = getTotalCompletedSets(stats);
  const mathHeroReady = isMathHeroUnlocked(stats);
  const rankTitle = getPlayerRankTitle(stats);
  const lifetimeAccuracy =
    stats.totalQuestions > 0
      ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
      : 0;

  return (
    <div className="max-w-6xl mx-auto app-page-container flex flex-col gap-6 sm:gap-8 animate-surface-enter">
      {/* Top Hero Section with Mandatory Headline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
                FATAFAT MATH · {rankTitle.toUpperCase()}
              </span>
              <PWAInstallButton compact />
            </div>

            <h1 className="text-[26px] leading-[32px] min-[360px]:text-[28px] min-[360px]:leading-[34px] md:text-[40px] md:leading-[44px] font-bold tracking-tight text-white [text-wrap:balance]">
              Beat the Clock. Master Mental Math.
            </h1>

            <p className="text-sm md:text-base text-[#A1A1A1] max-w-xl leading-relaxed">
              Conquer 300 timed sets and 6,000 mental arithmetic challenges across Easy (10s), Normal (15s), and Hard (5s). Score at least 70% to pass each set and earn 5 coins.
            </p>
          </div>

          {/* Active Journey Selector + Primary Launch CTA */}
          <div className="flex flex-col gap-4 pt-1">
            <div
              className="grid grid-cols-3 gap-2 sm:gap-2.5"
              role="group"
              aria-label="Select active difficulty journey"
            >
              {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
                const cfg = DIFFICULTY_CONFIGS[diff];
                const isSelected = selectedDifficulty === diff;
                const done = getCompletedSetCount(stats, diff);
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => onSelectDifficulty(diff)}
                    aria-pressed={isSelected}
                    className={`min-h-[64px] p-2.5 sm:p-3 rounded-[12px] border text-left flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
                      isSelected
                        ? 'bg-[#222222] border-[#F6D928] text-white'
                        : 'bg-[#090909] border-[#333333] text-[#A1A1A1] hover:text-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 w-full">
                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          isSelected ? 'text-[#F6D928]' : 'text-white'
                        }`}
                      >
                        {cfg.label}
                      </span>
                      <span className="font-mono text-[11px] font-bold tabular-nums whitespace-nowrap">
                        {cfg.timeLimitSec}s
                      </span>
                    </div>
                    <span className="font-mono text-[10px] sm:text-[11px] text-[#A1A1A1] tabular-nums whitespace-nowrap">
                      {done}/100 sets
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchSetIntro(selectedDifficulty, frontierSet)}
                className="flex-1 min-h-[52px] px-4 sm:px-6 py-3.5 rounded-[14px] bg-[#F6D928] text-[#090909] font-bold text-sm md:text-base inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-white"
              >
                <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>
                  Play {activeConfig.label} Set #{frontierSet} ({QUESTIONS_PER_SET} Qs · {activeConfig.timeLimitSec}s)
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenProgressionMap(selectedDifficulty)}
                className="min-h-[52px] px-5 py-3 rounded-[14px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
              >
                <span>{activeConfig.label} Map</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Hero Column: Coins, MATH HERO Progress & Career Snapshot */}
        <aside className="lg:col-span-5 bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#333333]">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#A1A1A1]">
                Player Profile
              </span>
              <span className="text-base sm:text-lg font-bold text-white truncate">
                {stats.profile.displayName}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('coin_rewards')}
              className="min-h-[46px] px-3.5 py-2 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#F6D928]/60 text-left flex items-center gap-2 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
            >
              <Coins className="w-4 h-4 text-[#F6D928] shrink-0" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="font-mono text-sm font-bold text-[#F6D928] tabular-nums leading-none">
                  {stats.coins.toLocaleString()} Coins
                </span>
                <span className="text-[10px] text-[#A1A1A1]">
                  +{COINS_PER_COMPLETED_SET} per set
                </span>
              </div>
            </button>
          </div>

          {/* MATH HERO Mastery Progress */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-[#F6D928] shrink-0" aria-hidden="true" />
                <span>MATH HERO Campaign</span>
              </span>
              <span className="font-mono text-xs font-bold text-[#F6D928] tabular-nums">
                {totalCompleted} / {TOTAL_SETS_ALL_DIFFICULTIES} Sets
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#222222] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F6D928] transition-all duration-200"
                style={{
                  width: `${Math.round(
                    (totalCompleted / TOTAL_SETS_ALL_DIFFICULTIES) * 100,
                  )}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1A1]">
              <span>
                {mathHeroReady
                  ? 'All 300 Sets Conquered — MATH HERO Unlocked'
                  : `${TOTAL_SETS_ALL_DIFFICULTIES - totalCompleted} sets left to unlock MATH HERO`}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('math_hero')}
                className="min-h-[44px] px-2 -mr-2 inline-flex items-center font-semibold text-[#F6D928] hover:underline whitespace-nowrap"
              >
                {mathHeroReady ? 'Open Trophy' : 'View Vault'}
              </button>
            </div>
          </div>

          {/* 3-Column Metrics */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 py-3.5 border-y border-[#333333]">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#A1A1A1]">Questions Solved</span>
              <span className="font-mono text-base font-bold text-white tabular-nums">
                {stats.totalCorrect.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#A1A1A1]">Best Streak</span>
              <span className="font-mono text-base font-bold text-white tabular-nums">
                {stats.bestStreakOverall}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-[#A1A1A1]">Accuracy</span>
              <span className="font-mono text-base font-bold text-[#30D158] tabular-nums">
                {stats.totalGames > 0 ? `${lifetimeAccuracy}%` : '—'}
              </span>
            </div>
          </div>

          {/* Quick Hub Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="min-h-[44px] px-2.5 sm:px-3 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-[#F6D928] shrink-0" aria-hidden="true" />
              <span>Badges</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tricks')}
              className="min-h-[44px] px-2.5 sm:px-3 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#F6D928] shrink-0" aria-hidden="true" />
              <span>Tricks</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[44px] px-2.5 sm:px-3 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#F6D928] shrink-0" aria-hidden="true" />
              <span>Profile</span>
            </button>
          </div>
        </aside>
      </section>

      {/* Three Difficulty Progression Maps Overview */}
      <section aria-labelledby="journeys-overview-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="journeys-overview-heading" className="text-base sm:text-lg font-bold text-white">
            Progression Journeys (300 Sets · 6,000 Questions)
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('difficulty_select')}
            className="min-h-[44px] px-2 -mr-2 inline-flex items-center text-xs font-semibold text-[#F6D928] hover:underline"
          >
            Compare All Journeys
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
            const cfg = DIFFICULTY_CONFIGS[diff];
            const completed = getCompletedSetCount(stats, diff);
            const frontier = stats.unlockedSetByDifficulty[diff] || 1;
            const pct = Math.round((completed / SETS_PER_DIFFICULTY) * 100);

            return (
              <div
                key={diff}
                className="bg-[#171717] border border-[#333333] rounded-[16px] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold text-white">
                      {cfg.label} Journey
                    </span>
                    <span className="font-mono text-xs font-bold text-[#F6D928] inline-flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{cfg.timeLimitSec}s / Q</span>
                    </span>
                  </div>

                  <div className="text-xs text-[#A1A1A1]">
                    100 Sets · 20 Questions/Set · +5 Coins/Set
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-[#A1A1A1]">Completed</span>
                      <span className="text-white font-bold">
                        {completed} / 100 Sets ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#222222] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F6D928]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#333333] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProgressionMap(diff)}
                    className="min-h-[44px] px-3.5 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] text-xs font-semibold text-white transition-colors"
                  >
                    Open Map
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchSetIntro(diff, frontier)}
                    className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#F6D928] text-[#090909] text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-105 transition-all"
                  >
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Set #{frontier}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer Quick Links */}
      <footer className="pt-4 border-t border-[#222222] flex flex-wrap items-center justify-between gap-4 text-xs text-[#A1A1A1]">
        <span>Fatafat Math · 300 Sets · 6,000 Calibrated Mental Arithmetic Challenges</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="min-h-[44px] px-2 inline-flex items-center hover:text-white transition-colors"
          >
            How It Works
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('splash')}
            className="min-h-[44px] px-2 inline-flex items-center gap-1 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Splash Screen</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
