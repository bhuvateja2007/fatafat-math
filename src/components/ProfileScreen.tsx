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
    if (trimmed.length > 0) {
      onUpdateProfile({ displayName: trimmed.slice(0, 28) });
    } else {
      setNameInput(stats.profile.displayName);
    }
    setEditingName(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-8 animate-surface-enter">
      {/* Player Identity Card */}
      <section className="bg-[#171717] border border-[#333333] rounded-[20px] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-[18px] bg-[#222222] border-2 border-[#F6D928] flex items-center justify-center shrink-0">
            <ActiveAvatarIcon
              className="w-8 h-8 text-[#F6D928]"
              aria-hidden="true"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-[#F6D928] tracking-widest uppercase">
              {rankTitle}
            </span>

            {!editingName ? (
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                  {stats.profile.displayName}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(stats.profile.displayName);
                    setEditingName(true);
                  }}
                  aria-label="Edit player display name"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-[#222222] hover:bg-[#2C2C2E] text-[#A1A1A1] hover:text-white flex items-center justify-center transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveName();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={28}
                  aria-label="Player display name"
                  className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-[#090909] border border-[#F6D928] text-sm font-bold text-white focus:outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] bg-[#F6D928] text-[#090909] text-xs font-bold inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </form>
            )}

            <span className="text-xs text-[#A1A1A1]">
              {totalSets} / 300 Sets Completed · {stats.totalGames} Total Sessions
            </span>
          </div>
        </div>

        {/* Emblem Selector */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Choose Emblem
          </span>
          <div className="flex items-center gap-2">
            {AVATAR_OPTIONS.map(({ id, label, Icon }) => {
              const selected = stats.profile.avatarId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateProfile({ avatarId: id })}
                  aria-label={`Select ${label} emblem`}
                  aria-pressed={selected}
                  className={`w-10 h-10 rounded-[10px] border flex items-center justify-center transition-colors ${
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
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Total Coins
          </span>
          <span className="font-mono text-2xl font-bold text-[#F6D928] tabular-nums inline-flex items-center gap-1.5">
            <Coins className="w-5 h-5" aria-hidden="true" />
            <span>{stats.coins.toLocaleString()}</span>
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Lifetime Accuracy
          </span>
          <span className="font-mono text-2xl font-bold text-[#30D158] tabular-nums">
            {stats.totalGames > 0 ? `${overallAccuracy}%` : '—'}
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Best Answer Streak
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums">
            {stats.bestStreakOverall}
          </span>
        </div>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] p-5 flex flex-col gap-1">
          <span className="text-xs font-semibold text-[#A1A1A1]">
            Fastest Solve
          </span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums">
            {stats.fastestQuestionMs !== null
              ? `${(stats.fastestQuestionMs / 1000).toFixed(2)}s`
              : '—'}
          </span>
        </div>
      </section>

      {/* Journey Records & Operation Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-[#171717] border border-[#333333] rounded-[16px] p-6 flex flex-col gap-4">
          <h2 className="text-base font-bold text-white">
            Difficulty Journey Records
          </h2>
          <div className="flex flex-col gap-4">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => {
              const cfg = DIFFICULTY_CONFIGS[diff];
              const done = getCompletedSetCount(stats, diff);
              const bestScore = stats.bestScoreByDifficulty[diff] || 0;
              return (
                <div
                  key={diff}
                  className="p-4 rounded-[12px] bg-[#222222] border border-[#333333] flex items-center justify-between"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-white">
                      {cfg.label} ({cfg.timeLimitSec}s)
                    </span>
                    <span className="text-xs text-[#A1A1A1] font-mono tabular-nums">
                      {done} / {SETS_PER_DIFFICULTY} Sets Completed
                    </span>
                  </div>
                  <div className="text-right">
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

        <section className="lg:col-span-7 bg-[#171717] border border-[#333333] rounded-[16px] p-6 flex flex-col gap-4">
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
                  <div className="flex items-center justify-between text-xs">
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
        <section className="bg-[#171717] border border-[#333333] rounded-[16px] p-6 flex flex-col gap-4">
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
