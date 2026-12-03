import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Edit3,
  Flame,
  Shield,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  Difficulty,
  LifetimeStats,
  PlayerProfile,
  SpecificOperation,
} from '../types/math';
import {
  DIFFICULTY_CONFIGS,
  OPERATION_LABELS,
  SETS_PER_DIFFICULTY,
} from '../utils/challengeEngine';
import {
  getCompletedSetCount,
  getPlayerRankTitle,
  getTotalCompletedSets,
} from '../utils/storage';

interface ProfileScreenProps {
  stats: LifetimeStats;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
}

const AVATAR_OPTIONS = [
  { id: 'lightning', label: 'Lightning', Icon: Zap },
  { id: 'crown', label: 'Crown', Icon: Crown },
  { id: 'flame', label: 'Flame', Icon: Flame },
  { id: 'target', label: 'Target', Icon: Target },
  { id: 'shield', label: 'Shield', Icon: Shield },
  { id: 'award', label: 'Award', Icon: Award },
];

const OPERATIONS_LIST: SpecificOperation[] = [
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'squares',
  'percentages',
];

export function ProfileScreen({ stats, onUpdateProfile }: ProfileScreenProps) {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(stats.profile.displayName);
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null,
  );

  const rankTitle = getPlayerRankTitle(stats);
  const totalSets = getTotalCompletedSets(stats);
  const overallAccuracy =
    stats.totalQuestions > 0
      ? Math.round((stats.totalCorrect / stats.totalQuestions) * 100)
      : 0;

  const ActiveAvatarIcon =
    AVATAR_OPTIONS.find((a) => a.id === stats.profile.avatarId)?.Icon ?? Zap;

  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (trimmed.length === 0) {
      setValidationMessage('Enter a valid name (1–28 characters).');
      return;
    }
    onUpdateProfile({ displayName: trimmed.slice(0, 28) });
    setValidationMessage(null);
    setEditingName(false);
  };

  const handleCancelEdit = () => {
    setNameInput(stats.profile.displayName);
    setValidationMessage(null);
    setEditingName(false);
  };

  return (
    <div className="max-w-5xl mx-auto app-page-container flex flex-col gap-6 sm:gap-8 animate-surface-enter">
      {/* Player Identity Card */}
      <section className="bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 flex-1 min-w-0">
          <div className="w-16 h-16 rounded-[18px] bg-[#222222] border-2 border-[#F6D928] flex items-center justify-center shrink-0">
            <ActiveAvatarIcon
              className="w-8 h-8 text-[#F6D928]"
              aria-hidden="true"
            />
          </div>

          <div className="flex flex-col gap-1.5 flex-1 min-w-0">
            <span className="text-xs font-bold text-[#F6D928] tracking-widest uppercase">
              {rankTitle}
            </span>

            {!editingName ? (
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight break-words">
                  {stats.profile.displayName}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(stats.profile.displayName);
                    setValidationMessage(null);
                    setEditingName(true);
                  }}
                  aria-label="Edit player display name"
                  className="min-h-[44px] px-3.5 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-xs font-semibold text-[#A1A1A1] hover:text-white inline-flex items-center gap-1.5 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928]"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#F6D928]" aria-hidden="true" />
                  <span>Edit Name</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveName();
                }}
                className="w-full max-w-md flex flex-col gap-2.5 pt-1"
                noValidate
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="profile-display-name-input"
                    className="text-xs font-semibold text-white"
                  >
                    Challenger Display Name
                  </label>
                  <span className="font-mono text-[11px] text-[#A1A1A1] tabular-nums">
                    {nameInput.trim().length}/28
                  </span>
                </div>

                <input
                  id="profile-display-name-input"
                  type="text"
                  inputMode="text"
                  autoComplete="nickname"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (validationMessage) setValidationMessage(null);
                  }}
                  onFocus={(e) => {
                    try {
                      e.currentTarget.scrollIntoView({
                        block: 'center',
                        behavior: 'smooth',
                      });
                    } catch {
                      // Ignore older WebView scrollIntoView options
                    }
                  }}
                  maxLength={28}
                  placeholder="Enter your challenger name..."
                  aria-label="Player display name"
                  aria-invalid={Boolean(validationMessage)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-[12px] bg-[#090909] border border-[#F6D928] text-base font-bold text-white placeholder:text-[#A1A1A1]/60 focus:outline-2 focus:outline-[#F6D928]/40"
                  autoFocus
                />

                {/* Fixed-height validation / helper text prevents layout shift */}
                <div
                  className="min-h-[20px] flex items-center text-xs leading-tight"
                  role={validationMessage ? 'alert' : undefined}
                >
                  {validationMessage ? (
                    <span className="text-[#FF6961] font-semibold">
                      {validationMessage}
                    </span>
                  ) : (
                    <span className="text-[#A1A1A1]">
                      1–28 characters · Saved on this device
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    className="min-h-[46px] px-4 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition-all"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Save Name</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="min-h-[46px] px-4 py-2.5 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>
              </form>
            )}

            <span className="text-xs text-[#A1A1A1]">
              {totalSets} / 300 Sets Completed · {stats.totalGames} Total Sessions
            </span>
          </div>
        </div>

        {/* Emblem Selector (46x46px touch targets with wrap for 320px screens) */}
        <div className="flex flex-col gap-2.5 shrink-0">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Choose Emblem
          </span>
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Choose profile emblem"
          >
            {AVATAR_OPTIONS.map(({ id, label, Icon }) => {
              const selected = stats.profile.avatarId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateProfile({ avatarId: id })}
                  aria-label={`Select ${label} emblem`}
                  aria-pressed={selected}
                  className={`min-h-[46px] min-w-[46px] rounded-[12px] border flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
                    selected
                      ? 'bg-[#222222] border-[#F6D928] text-[#F6D928]'
                      : 'bg-[#090909] border-[#333333] text-[#A1A1A1] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4 Career KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-4 sm:p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Total Coins
          </span>
          <span className="font-mono text-xl sm:text-2xl font-bold text-[#F6D928] tabular-nums inline-flex items-center gap-1.5">
            <Coins className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{stats.coins.toLocaleString()}</span>
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-4 sm:p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Lifetime Accuracy
          </span>
          <span className="font-mono text-xl sm:text-2xl font-bold text-[#30D158] tabular-nums">
            {stats.totalGames > 0 ? `${overallAccuracy}%` : '—'}
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-4 sm:p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Best Answer Streak
          </span>
          <span className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
            {stats.bestStreakOverall}
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-4 sm:p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Fastest Solve
          </span>
          <span className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
            {stats.fastestQuestionMs !== null
              ? `${(stats.fastestQuestionMs / 1000).toFixed(2)}s`
              : '—'}
          </span>
        </div>
      </section>

      {/* Journey Records & Operation Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-[#171717] border border-[#333333] rounded-[16px] p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-base font-bold text-white">
            Difficulty Journey Records
          </h2>
          <div className="flex flex-col gap-3.5">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
              const cfg = DIFFICULTY_CONFIGS[diff];
              const done = getCompletedSetCount(stats, diff);
              const bestScore = stats.bestScoreByDifficulty[diff] || 0;
              return (
                <div
                  key={diff}
                  className="p-4 rounded-[12px] bg-[#222222] border border-[#333333] flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-white">
                      {cfg.label} ({cfg.timeLimitSec}s)
                    </span>
                    <span className="text-xs text-[#A1A1A1] font-mono tabular-nums">
                      {done} / {SETS_PER_DIFFICULTY} Sets Completed
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-[#A1A1A1] block">
                      Best Score
                    </span>
                    <span className="font-mono text-base font-bold text-[#F6D928] tabular-nums">
                      {bestScore.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 bg-[#171717] border border-[#333333] rounded-[16px] p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-base font-bold text-white">
            Accuracy & Speed by Operation
          </h2>
          <div className="flex flex-col gap-3.5">
            {OPERATIONS_LIST.map((op) => {
              const s = stats.operationStats[op] || {
                attempted: 0,
                correct: 0,
                totalTimeMs: 0,
              };
              const pct =
                s.attempted > 0 ? Math.round((s.correct / s.attempted) * 100) : 0;
              const avgSec =
                s.attempted > 0
                  ? (s.totalTimeMs / s.attempted / 1000).toFixed(2)
                  : '—';

              return (
                <div key={op} className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">
                      {OPERATION_LABELS[op]}
                    </span>
                    <span className="font-mono text-[#A1A1A1] tabular-nums">
                      {s.attempted > 0
                        ? `${pct}% (${s.correct}/${s.attempted}) · ${avgSec}s avg`
                        : 'No questions answered yet'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#222222] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F6D928]"
                      style={{ width: `${s.attempted > 0 ? pct : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Set History */}
      {stats.recentSessions.length > 0 && (
        <section className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-base font-bold text-white">Recent Set Runs</h2>
          <div className="divide-y divide-[#262626]">
            {stats.recentSessions.slice(0, 8).map((sess) => {
              const dateStr = new Date(sess.timestamp).toLocaleDateString(
                undefined,
                { month: 'short', day: 'numeric' },
              );
              return (
                <div
                  key={sess.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-sm font-semibold text-white truncate">
                      {DIFFICULTY_CONFIGS[sess.difficulty].label} Set #{sess.setNumber}{' '}
                      ·{' '}
                      <span
                        className={
                          sess.passed ? 'text-[#30D158]' : 'text-[#FF6961]'
                        }
                      >
                        {sess.passed ? 'Passed' : 'Failed'} ({sess.accuracy}%)
                      </span>
                    </span>
                    <span className="text-xs text-[#A1A1A1] tabular-nums">
                      {dateStr} · {sess.correctCount}/{sess.totalQuestions} correct ·{' '}
                      {(sess.avgTimeMs / 1000).toFixed(2)}s avg
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-bold text-[#F6D928] tabular-nums">
                      {sess.score.toLocaleString()} pts
                    </div>
                    {sess.coinsEarned > 0 && (
                      <div className="font-mono text-[11px] font-bold text-[#30D158] tabular-nums">
                        +{sess.coinsEarned} Coins
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
