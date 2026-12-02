import {
  CoinTransaction,
  Difficulty,
  InputMode,
  LifetimeStats,
  Operation,
  PlayerProfile,
  QuestionResult,
  SessionRecord,
  SetEvaluationOutcome,
  SetProgressRecord,
  SpecificOperation,
  UserSettings,
} from '../types/math';
import {
  ACHIEVEMENTS_CATALOG,
  ALL_OPERATIONS,
  COINS_PER_COMPLETED_SET,
  PASS_PERCENTAGE_THRESHOLD,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
  TOTAL_SETS_ALL_DIFFICULTIES,
} from './challengeEngine';

export const STATS_KEY_V2 = 'fatafat_math_stats_v2';
export const LEGACY_STATS_KEY_V1 = 'fatafat_math_stats_v1';
export const STATS_CORRUPT_BACKUP_KEY = 'fatafat_math_stats_corrupt_backup';
export const SETTINGS_KEY_V2 = 'fatafat_math_settings_v2';
export const LEGACY_SETTINGS_KEY_V1 = 'fatafat_math_settings_v1';
export const CURRENT_SCHEMA_VERSION = 2;

const VALID_DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];
const VALID_OPERATIONS: readonly Operation[] = [
  'mixed',
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'squares',
  'percentages',
];
const VALID_INPUT_MODES: readonly InputMode[] = ['choices', 'keypad'];

export const DEFAULT_SETTINGS: UserSettings = {
  selectedDifficulty: 'easy',
  operation: 'mixed',
  inputMode: 'choices',
  soundEnabled: true,
  hapticsEnabled: true,
  reducedMotion: false,
  onboardingCompleted: false,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toSafeNonNegInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return Math.floor(value);
}

function toSafeDifficulty(value: unknown, fallback: Difficulty = 'easy'): Difficulty {
  return typeof value === 'string' &&
    (VALID_DIFFICULTIES as readonly string[]).includes(value)
    ? (value as Difficulty)
    : fallback;
}

function toSafeOperation(value: unknown, fallback: Operation = 'mixed'): Operation {
  return typeof value === 'string' &&
    (VALID_OPERATIONS as readonly string[]).includes(value)
    ? (value as Operation)
    : fallback;
}

function toSafeInputMode(value: unknown, fallback: InputMode = 'choices'): InputMode {
  return typeof value === 'string' &&
    (VALID_INPUT_MODES as readonly string[]).includes(value)
    ? (value as InputMode)
    : fallback;
}

export function createEmptyStats(now = Date.now()): LifetimeStats {
  const emptyOp = () => ({ attempted: 0, correct: 0, totalTimeMs: 0 });
  return {
    version: CURRENT_SCHEMA_VERSION,
    profile: {
      displayName: 'Math Challenger',
      avatarId: 'lightning',
      joinedAt: now,
    },
    coins: 0,
    coinLedger: [],
    unlockedSetByDifficulty: {
      easy: 1,
      normal: 1,
      hard: 1,
    },
    completedSets: {
      easy: {},
      normal: {},
      hard: {},
    },
    unlockedAchievements: {},
    totalGames: 0,
    totalQuestions: 0,
    totalCorrect: 0,
    bestScoreByDifficulty: {
      easy: 0,
      normal: 0,
      hard: 0,
    },
    bestStreakOverall: 0,
    perfectSetsCount: 0,
    fastestQuestionMs: null,
    operationStats: {
      addition: emptyOp(),
      subtraction: emptyOp(),
      multiplication: emptyOp(),
      division: emptyOp(),
      squares: emptyOp(),
      percentages: emptyOp(),
    },
    recentSessions: [],
  };
}

export function getCompletedSetCount(
  stats: LifetimeStats,
  difficulty: Difficulty,
): number {
  const map = stats.completedSets?.[difficulty] || {};
  let count = 0;
  for (let s = 1; s <= SETS_PER_DIFFICULTY; s++) {
    if (map[s]?.completed) {
      count += 1;
    }
  }
  return count;
}

export function getTotalCompletedSets(stats: LifetimeStats): number {
  return (
    getCompletedSetCount(stats, 'easy') +
    getCompletedSetCount(stats, 'normal') +
    getCompletedSetCount(stats, 'hard')
  );
}

export function isMathHeroUnlocked(stats: LifetimeStats): boolean {
  return (
    getCompletedSetCount(stats, 'easy') === SETS_PER_DIFFICULTY &&
    getCompletedSetCount(stats, 'normal') === SETS_PER_DIFFICULTY &&
    getCompletedSetCount(stats, 'hard') === SETS_PER_DIFFICULTY
  );
}

export function getPlayerRankTitle(stats: LifetimeStats): string {
  if (isMathHeroUnlocked(stats)) return 'MATH HERO';
  const total = getTotalCompletedSets(stats);
  if (total >= 200) return 'Apex Grandmaster';
  if (total >= 100) return 'Centurion Calculator';
  if (total >= 50) return 'Tactical Prodigy';
  if (total >= 20) return 'Rapid Solver';
  if (total >= 5) return 'Number Sprinter';
  return 'Rookie Challenger';
}

export function getAchievementProgress(
  stats: LifetimeStats,
  achievementId: string,
): { current: number; target: number; unlocked: boolean; unlockedAt?: number } {
  const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
  const target = def?.targetValue ?? 1;
  const totalSets = getTotalCompletedSets(stats);
  const easySets = getCompletedSetCount(stats, 'easy');
  const normalSets = getCompletedSetCount(stats, 'normal');
  const hardSets = getCompletedSetCount(stats, 'hard');

  let current = 0;
  switch (achievementId) {
    case 'first_set':
    case 'ten_sets':
    case 'fifty_sets':
    case 'hundred_sets':
      current = totalSets;
      break;
    case 'perfect_set':
      current = stats.perfectSetsCount;
      break;
    case 'streak_20':
      current = stats.bestStreakOverall;
      break;
    case 'coin_collector_100':
      current = stats.coins;
      break;
    case 'easy_master':
      current = easySets;
      break;
    case 'normal_master':
      current = normalSets;
      break;
    case 'hard_master':
      current = hardSets;
      break;
    case 'math_hero':
      current = isMathHeroUnlocked(stats) ? TOTAL_SETS_ALL_DIFFICULTIES : totalSets;
      break;
    default:
      current = 0;
  }

  const unlockedAt = stats.unlockedAchievements[achievementId];
  const unlocked = Boolean(unlockedAt) || current >= target;

  return {
    current: Math.min(target, current),
    target,
    unlocked,
    unlockedAt,
  };
}

/**
 * Pure function that applies a completed or failed 20-question set to a LifetimeStats object.
 * Enforces:
 * - Idempotency via optional attemptId (re-applying same attemptId never duplicates coins/stats)
 * - 70% pass requirement (>= 14/20)
 * - +5 coins on first completion of a set only (never duplicates coins on replay)
 * - Unlocks next set only on pass (never unlocks next set on failure)
 * - Unlocks MATH HERO only when all 300 sets across Easy, Normal, and Hard are completed
 */
export function applySetResultToStats(
  prevStats: LifetimeStats,
  params: {
    attemptId?: string;
    difficulty: Difficulty;
    setNumber: number;
    operation: Operation;
    inputMode: InputMode;
    results: QuestionResult[];
    score: number;
    bestStreak: number;
    timestamp?: number;
  },
): { nextStats: LifetimeStats; outcome: SetEvaluationOutcome } {
  const now = params.timestamp ?? Date.now();
  const { difficulty, operation, inputMode, results, score, bestStreak } = params;
  const setNumber = Math.max(1, Math.min(SETS_PER_DIFFICULTY, params.setNumber));
  const sessionId = params.attemptId || `sess-${difficulty}-s${setNumber}-${now}`;

  const totalQuestions = results.length > 0 ? results.length : QUESTIONS_PER_SET;
  const correctCount = results.filter((r) => r.isCorrect).length;
  const timeoutCount = results.filter((r) => r.isTimeout).length;
  const incorrectCount = totalQuestions - correctCount - timeoutCount;
  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const minRequiredCorrect = Math.ceil(
    (totalQuestions * PASS_PERCENTAGE_THRESHOLD) / 100,
  );
  const passed =
    correctCount >= minRequiredCorrect && accuracy >= PASS_PERCENTAGE_THRESHOLD;

  const avgTimeMs =
    results.length > 0
      ? Math.round(
          results.reduce((acc, r) => acc + r.timeTakenMs, 0) / results.length,
        )
      : 0;

  // Idempotency guard: if this exact attemptId was already recorded, return existing stats without double-counting
  const existingSession = params.attemptId
    ? prevStats.recentSessions.find((s) => s.id === params.attemptId)
    : undefined;
  if (existingSession) {
    const currentUnlocked = prevStats.unlockedSetByDifficulty[difficulty] || 1;
    const outcome: SetEvaluationOutcome = {
      difficulty,
      setNumber,
      totalQuestions,
      correctCount,
      incorrectCount,
      timeoutCount,
      accuracy,
      passed: existingSession.passed,
      score: existingSession.score,
      avgTimeMs: existingSession.avgTimeMs,
      bestStreak: existingSession.bestStreak,
      coinsAwarded: existingSession.coinsEarned,
      alreadyCompletedBefore: existingSession.coinsEarned === 0 && existingSession.passed,
      nextSetUnlocked: currentUnlocked,
      newlyUnlockedAchievements: [],
      mathHeroUnlockedNow: false,
      isNewSetBestScore: false,
    };
    return { nextStats: prevStats, outcome };
  }

  const prevSetRecord: SetProgressRecord | undefined =
    prevStats.completedSets[difficulty]?.[setNumber];
  const alreadyCompletedBefore = Boolean(prevSetRecord?.completed);
  const alreadyCoinRewarded = Boolean(prevSetRecord?.coinRewarded);
  const isNewSetBestScore = score > (prevSetRecord?.bestScore ?? 0);

  // Award 5 coins ONLY when passing a set that has never awarded coins before
  const coinsAwarded =
    passed && !alreadyCompletedBefore && !alreadyCoinRewarded
      ? COINS_PER_COMPLETED_SET
      : 0;

  const currentUnlocked = prevStats.unlockedSetByDifficulty[difficulty] || 1;
  const nextSetUnlocked = passed
    ? Math.min(SETS_PER_DIFFICULTY, Math.max(currentUnlocked, setNumber + 1))
    : currentUnlocked;

  const updatedSetRecord: SetProgressRecord = {
    setNumber,
    difficulty,
    completed: alreadyCompletedBefore || passed,
    attempts: (prevSetRecord?.attempts ?? 0) + 1,
    bestScore: Math.max(prevSetRecord?.bestScore ?? 0, score),
    bestAccuracy: Math.max(prevSetRecord?.bestAccuracy ?? 0, accuracy),
    bestCorrectCount: Math.max(prevSetRecord?.bestCorrectCount ?? 0, correctCount),
    fastestAvgTimeMs:
      prevSetRecord?.fastestAvgTimeMs && prevSetRecord.fastestAvgTimeMs > 0
        ? Math.min(
            prevSetRecord.fastestAvgTimeMs,
            avgTimeMs || prevSetRecord.fastestAvgTimeMs,
          )
        : avgTimeMs,
    coinRewarded: alreadyCoinRewarded || coinsAwarded > 0,
    lastPlayedAt: now,
  };

  const nextCompletedSets: LifetimeStats['completedSets'] = {
    easy: { ...prevStats.completedSets.easy },
    normal: { ...prevStats.completedSets.normal },
    hard: { ...prevStats.completedSets.hard },
  };
  nextCompletedSets[difficulty][setNumber] = updatedSetRecord;

  const nextOperationStats: LifetimeStats['operationStats'] = {
    addition: { ...prevStats.operationStats.addition },
    subtraction: { ...prevStats.operationStats.subtraction },
    multiplication: { ...prevStats.operationStats.multiplication },
    division: { ...prevStats.operationStats.division },
    squares: { ...prevStats.operationStats.squares },
    percentages: { ...prevStats.operationStats.percentages },
  };

  let fastestQuestionMs = prevStats.fastestQuestionMs;
  for (const r of results) {
    const op: SpecificOperation = r.challenge.operation;
    if (!nextOperationStats[op]) {
      nextOperationStats[op] = { attempted: 0, correct: 0, totalTimeMs: 0 };
    }
    nextOperationStats[op].attempted += 1;
    if (r.isCorrect) {
      nextOperationStats[op].correct += 1;
      if (fastestQuestionMs === null || r.timeTakenMs < fastestQuestionMs) {
        fastestQuestionMs = r.timeTakenMs;
      }
    }
    nextOperationStats[op].totalTimeMs += r.timeTakenMs;
  }

  const nextCoinLedger: CoinTransaction[] =
    coinsAwarded > 0
      ? [
          {
            id: `coin-${difficulty}-s${setNumber}-${now}`,
            timestamp: now,
            difficulty,
            setNumber,
            amount: coinsAwarded,
            reason: `Completed ${difficulty.toUpperCase()} Set #${setNumber}`,
          },
          ...prevStats.coinLedger,
        ].slice(0, 100)
      : prevStats.coinLedger;

  const sessionRecord: SessionRecord = {
    id: sessionId,
    timestamp: now,
    difficulty,
    setNumber,
    operation,
    inputMode,
    passed,
    coinsEarned: coinsAwarded,
    score,
    correctCount,
    totalQuestions,
    accuracy,
    avgTimeMs,
    bestStreak,
  };

  const isPerfect =
    passed && correctCount === totalQuestions && totalQuestions >= QUESTIONS_PER_SET;

  const nextStats: LifetimeStats = {
    ...prevStats,
    coins: prevStats.coins + coinsAwarded,
    coinLedger: nextCoinLedger,
    unlockedSetByDifficulty: {
      ...prevStats.unlockedSetByDifficulty,
      [difficulty]: nextSetUnlocked,
    },
    completedSets: nextCompletedSets,
    unlockedAchievements: { ...prevStats.unlockedAchievements },
    totalGames: prevStats.totalGames + 1,
    totalQuestions: prevStats.totalQuestions + totalQuestions,
    totalCorrect: prevStats.totalCorrect + correctCount,
    bestScoreByDifficulty: {
      ...prevStats.bestScoreByDifficulty,
      [difficulty]: Math.max(prevStats.bestScoreByDifficulty[difficulty] || 0, score),
    },
    bestStreakOverall: Math.max(prevStats.bestStreakOverall, bestStreak),
    perfectSetsCount: prevStats.perfectSetsCount + (isPerfect ? 1 : 0),
    fastestQuestionMs,
    operationStats: nextOperationStats,
    recentSessions: [sessionRecord, ...prevStats.recentSessions].slice(0, 30),
  };

  const wasMathHeroBefore = isMathHeroUnlocked(prevStats);
  const isMathHeroAfter = isMathHeroUnlocked(nextStats);
  const mathHeroUnlockedNow = !wasMathHeroBefore && isMathHeroAfter;

  const newlyUnlockedAchievements: string[] = [];
  for (const def of ACHIEVEMENTS_CATALOG) {
    const alreadyHad = Boolean(prevStats.unlockedAchievements[def.id]);
    const prog = getAchievementProgress(nextStats, def.id);
    if (!alreadyHad && prog.current >= prog.target) {
      nextStats.unlockedAchievements[def.id] = now;
      newlyUnlockedAchievements.push(def.id);
    }
  }

  const outcome: SetEvaluationOutcome = {
    difficulty,
    setNumber,
    totalQuestions,
    correctCount,
    incorrectCount,
    timeoutCount,
    accuracy,
    passed,
    score,
    avgTimeMs,
    bestStreak,
    coinsAwarded,
    alreadyCompletedBefore,
    nextSetUnlocked,
    newlyUnlockedAchievements,
    mathHeroUnlockedNow,
    isNewSetBestScore,
  };

  return { nextStats, outcome };
}

function sanitizeCompletedSetMap(
  raw: unknown,
  difficulty: Difficulty,
): Record<number, SetProgressRecord> {
  const clean: Record<number, SetProgressRecord> = {};
  if (!isPlainObject(raw)) return clean;

  for (const [key, entry] of Object.entries(raw)) {
    const setNum = Number(key);
    if (
      !Number.isInteger(setNum) ||
      setNum < 1 ||
      setNum > SETS_PER_DIFFICULTY ||
      !isPlainObject(entry)
    ) {
      continue;
    }

    const completed = Boolean(entry.completed);
    const coinRewarded = Boolean(entry.coinRewarded);
    clean[setNum] = {
      setNumber: setNum,
      difficulty,
      completed,
      attempts: Math.max(completed ? 1 : 0, toSafeNonNegInt(entry.attempts, 0)),
      bestScore: toSafeNonNegInt(entry.bestScore, 0),
      bestAccuracy: Math.min(100, toSafeNonNegInt(entry.bestAccuracy, 0)),
      bestCorrectCount: Math.min(
        QUESTIONS_PER_SET,
        toSafeNonNegInt(entry.bestCorrectCount, 0),
      ),
      fastestAvgTimeMs: toSafeNonNegInt(entry.fastestAvgTimeMs, 0),
      coinRewarded,
      lastPlayedAt: toSafeNonNegInt(entry.lastPlayedAt, Date.now()),
    };
  }
  return clean;
}

function sanitizeRecentSessions(raw: unknown): SessionRecord[] {
  if (!Array.isArray(raw)) return [];
  const clean: SessionRecord[] = [];

  for (const item of raw.slice(0, 30)) {
    if (!isPlainObject(item)) continue;
    const accuracy = Math.min(100, toSafeNonNegInt(item.accuracy, 0));
    const totalQuestions = Math.max(1, toSafeNonNegInt(item.totalQuestions, QUESTIONS_PER_SET));
    const correctCount = Math.min(totalQuestions, toSafeNonNegInt(item.correctCount, 0));
    const setNumber = Math.max(
      1,
      Math.min(SETS_PER_DIFFICULTY, toSafeNonNegInt(item.setNumber, 1)),
    );
    clean.push({
      id: typeof item.id === 'string' && item.id.length > 0 ? item.id : `migrated-${clean.length}`,
      timestamp: toSafeNonNegInt(item.timestamp, Date.now()),
      difficulty: toSafeDifficulty(item.difficulty, 'easy'),
      setNumber,
      operation: toSafeOperation(item.operation, 'mixed'),
      inputMode: toSafeInputMode(item.inputMode, 'choices'),
      passed:
        typeof item.passed === 'boolean'
          ? item.passed
          : accuracy >= PASS_PERCENTAGE_THRESHOLD,
      coinsEarned: toSafeNonNegInt(item.coinsEarned, 0),
      score: toSafeNonNegInt(item.score, 0),
      correctCount,
      totalQuestions,
      accuracy,
      avgTimeMs: toSafeNonNegInt(item.avgTimeMs, 0),
      bestStreak: toSafeNonNegInt(item.bestStreak, 0),
    });
  }

  return clean;
}

function sanitizeCoinLedger(raw: unknown): CoinTransaction[] {
  if (!Array.isArray(raw)) return [];
  const clean: CoinTransaction[] = [];
  for (const tx of raw.slice(0, 100)) {
    if (!isPlainObject(tx)) continue;
    clean.push({
      id: typeof tx.id === 'string' && tx.id.length > 0 ? tx.id : `tx-${clean.length}`,
      timestamp: toSafeNonNegInt(tx.timestamp, Date.now()),
      difficulty: toSafeDifficulty(tx.difficulty, 'easy'),
      setNumber: Math.max(1, Math.min(SETS_PER_DIFFICULTY, toSafeNonNegInt(tx.setNumber, 1))),
      amount: toSafeNonNegInt(tx.amount, COINS_PER_COMPLETED_SET),
      reason:
        typeof tx.reason === 'string' && tx.reason.length > 0
          ? tx.reason
          : 'Completed Set Reward',
    });
  }
  return clean;
}

export function sanitizeAndMigrateStats(
  parsed: unknown,
  now = Date.now(),
): LifetimeStats {
  const base = createEmptyStats(now);
  if (!isPlainObject(parsed)) return base;

  const rawProfile = isPlainObject(parsed.profile) ? parsed.profile : {};
  const displayName =
    typeof rawProfile.displayName === 'string' && rawProfile.displayName.trim().length > 0
      ? rawProfile.displayName.trim().slice(0, 28)
      : base.profile.displayName;
  const avatarId =
    typeof rawProfile.avatarId === 'string' && rawProfile.avatarId.trim().length > 0
      ? rawProfile.avatarId.trim()
      : base.profile.avatarId;
  const joinedAt = toSafeNonNegInt(rawProfile.joinedAt, base.profile.joinedAt);

  const rawCompleted = isPlainObject(parsed.completedSets) ? parsed.completedSets : {};
  const completedSets: LifetimeStats['completedSets'] = {
    easy: sanitizeCompletedSetMap(rawCompleted.easy, 'easy'),
    normal: sanitizeCompletedSetMap(rawCompleted.normal, 'normal'),
    hard: sanitizeCompletedSetMap(rawCompleted.hard, 'hard'),
  };

  const rawUnlocked = isPlainObject(parsed.unlockedSetByDifficulty)
    ? parsed.unlockedSetByDifficulty
    : {};

  const reconcileUnlocked = (diff: Difficulty): number => {
    const rawVal = Math.max(
      1,
      Math.min(SETS_PER_DIFFICULTY, toSafeNonNegInt(rawUnlocked[diff], 1)),
    );
    let highestCompleted = 0;
    for (const rec of Object.values(completedSets[diff])) {
      if (rec.completed && rec.setNumber > highestCompleted) {
        highestCompleted = rec.setNumber;
      }
    }
    return Math.min(SETS_PER_DIFFICULTY, Math.max(rawVal, highestCompleted + 1));
  };

  const unlockedSetByDifficulty: Record<Difficulty, number> = {
    easy: reconcileUnlocked('easy'),
    normal: reconcileUnlocked('normal'),
    hard: reconcileUnlocked('hard'),
  };

  // Reconcile rewarded coins count so corrupted negative/NaN coins recover cleanly
  let minEarnedCoins = 0;
  for (const diff of VALID_DIFFICULTIES) {
    for (const rec of Object.values(completedSets[diff])) {
      if (rec.coinRewarded) {
        minEarnedCoins += COINS_PER_COMPLETED_SET;
      }
    }
  }
  const parsedCoins =
    typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
      ? Math.floor(parsed.coins)
      : minEarnedCoins;
  const coins = Math.max(parsedCoins, minEarnedCoins);

  const rawOpStats = isPlainObject(parsed.operationStats) ? parsed.operationStats : {};
  const operationStats = { ...base.operationStats };
  for (const op of ALL_OPERATIONS) {
    const entry = rawOpStats[op];
    if (isPlainObject(entry)) {
      const attempted = toSafeNonNegInt(entry.attempted, 0);
      const correct = Math.min(attempted, toSafeNonNegInt(entry.correct, 0));
      const totalTimeMs = toSafeNonNegInt(entry.totalTimeMs, 0);
      operationStats[op] = { attempted, correct, totalTimeMs };
    }
  }

  const rawBest = isPlainObject(parsed.bestScoreByDifficulty)
    ? parsed.bestScoreByDifficulty
    : {};
  const bestScoreByDifficulty: Record<Difficulty, number> = {
    easy: toSafeNonNegInt(rawBest.easy, 0),
    normal: toSafeNonNegInt(rawBest.normal, 0),
    hard: toSafeNonNegInt(rawBest.hard, 0),
  };

  const rawAchievements = isPlainObject(parsed.unlockedAchievements)
    ? parsed.unlockedAchievements
    : {};
  const unlockedAchievements: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawAchievements)) {
    const ts = toSafeNonNegInt(v, 0);
    if (ts > 0) unlockedAchievements[k] = ts;
  }

  const fastestRaw = parsed.fastestQuestionMs;
  const fastestQuestionMs =
    typeof fastestRaw === 'number' && Number.isFinite(fastestRaw) && fastestRaw > 0
      ? Math.floor(fastestRaw)
      : null;

  const totalQuestions = toSafeNonNegInt(parsed.totalQuestions, 0);
  const totalCorrect = Math.min(
    totalQuestions,
    toSafeNonNegInt(parsed.totalCorrect, 0),
  );

  return {
    version: CURRENT_SCHEMA_VERSION,
    profile: { displayName, avatarId, joinedAt },
    coins,
    coinLedger: sanitizeCoinLedger(parsed.coinLedger),
    unlockedSetByDifficulty,
    completedSets,
    unlockedAchievements,
    totalGames: toSafeNonNegInt(parsed.totalGames, 0),
    totalQuestions,
    totalCorrect,
    bestScoreByDifficulty,
    bestStreakOverall: toSafeNonNegInt(parsed.bestStreakOverall, 0),
    perfectSetsCount: toSafeNonNegInt(parsed.perfectSetsCount, 0),
    fastestQuestionMs,
    operationStats,
    recentSessions: sanitizeRecentSessions(parsed.recentSessions),
  };
}

export function sanitizeSettings(raw: unknown): UserSettings {
  if (!isPlainObject(raw)) return { ...DEFAULT_SETTINGS };
  return {
    selectedDifficulty: toSafeDifficulty(
      raw.selectedDifficulty ?? raw.difficulty,
      DEFAULT_SETTINGS.selectedDifficulty,
    ),
    operation: toSafeOperation(raw.operation, DEFAULT_SETTINGS.operation),
    inputMode: toSafeInputMode(raw.inputMode, DEFAULT_SETTINGS.inputMode),
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    hapticsEnabled:
      typeof raw.hapticsEnabled === 'boolean'
        ? raw.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    reducedMotion:
      typeof raw.reducedMotion === 'boolean'
        ? raw.reducedMotion
        : DEFAULT_SETTINGS.reducedMotion,
    onboardingCompleted:
      typeof raw.onboardingCompleted === 'boolean'
        ? raw.onboardingCompleted
        : DEFAULT_SETTINGS.onboardingCompleted,
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSafeStorage(override?: StorageLike): StorageLike | null {
  if (override) return override;
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    return null;
  }
  return null;
}

export function loadSettings(storageOverride?: StorageLike): UserSettings {
  const store = getSafeStorage(storageOverride);
  if (!store) return { ...DEFAULT_SETTINGS };

  try {
    const rawV2 = store.getItem(SETTINGS_KEY_V2);
    if (rawV2) {
      try {
        const parsed = JSON.parse(rawV2);
        if (isPlainObject(parsed)) {
          return sanitizeSettings(parsed);
        }
      } catch {
        // Fall through to v1 recovery if v2 JSON is corrupted
      }
    }

    const rawV1 = store.getItem(LEGACY_SETTINGS_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (isPlainObject(parsedV1)) {
        const migrated = sanitizeSettings(parsedV1);
        saveSettings(migrated, store);
        return migrated;
      }
    }
  } catch {
    // Fallback to defaults safely
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(
  settings: UserSettings,
  storageOverride?: StorageLike,
): boolean {
  const store = getSafeStorage(storageOverride);
  if (!store) return false;
  try {
    const serialized = JSON.stringify(sanitizeSettings(settings));
    store.setItem(SETTINGS_KEY_V2, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadStats(storageOverride?: StorageLike): LifetimeStats {
  const store = getSafeStorage(storageOverride);
  if (!store) return createEmptyStats();

  try {
    const rawV2 = store.getItem(STATS_KEY_V2);
    if (rawV2 !== null) {
      try {
        const parsed = JSON.parse(rawV2);
        if (isPlainObject(parsed)) {
          return sanitizeAndMigrateStats(parsed);
        }
        // Preserve corrupt payload before falling back
        try {
          store.setItem(STATS_CORRUPT_BACKUP_KEY, rawV2);
        } catch {
          // Ignore backup failure
        }
      } catch {
        try {
          store.setItem(STATS_CORRUPT_BACKUP_KEY, rawV2);
        } catch {
          // Ignore backup failure
        }
      }
    }

    // Attempt recovery / migration from legacy v1 storage without losing progress
    const rawV1 = store.getItem(LEGACY_STATS_KEY_V1);
    if (rawV1 !== null) {
      try {
        const parsedV1 = JSON.parse(rawV1);
        if (isPlainObject(parsedV1)) {
          const migrated = sanitizeAndMigrateStats(parsedV1);
          saveStats(migrated, store);
          return migrated;
        }
      } catch {
        // Corrupted v1 as well -> return safe empty stats
      }
    }
  } catch {
    // Storage access blocked (e.g. restricted iframe/private mode)
  }

  return createEmptyStats();
}

export function saveStats(
  stats: LifetimeStats,
  storageOverride?: StorageLike,
): boolean {
  const store = getSafeStorage(storageOverride);
  if (!store) return false;
  try {
    const serialized = JSON.stringify(stats);
    store.setItem(STATS_KEY_V2, serialized);
    return true;
  } catch {
    // Do not throw or corrupt previous stored value on QuotaExceededError
    return false;
  }
}

export function recordCompletedSet(
  params: {
    attemptId?: string;
    difficulty: Difficulty;
    setNumber: number;
    operation: Operation;
    inputMode: InputMode;
    results: QuestionResult[];
    score: number;
    bestStreak: number;
  },
  storageOverride?: StorageLike,
): { stats: LifetimeStats; outcome: SetEvaluationOutcome; persisted: boolean } {
  const current = loadStats(storageOverride);
  const { nextStats, outcome } = applySetResultToStats(current, params);
  const persisted = saveStats(nextStats, storageOverride);
  return { stats: nextStats, outcome, persisted };
}

export function updatePlayerProfile(
  patch: Partial<PlayerProfile>,
  storageOverride?: StorageLike,
): LifetimeStats {
  const current = loadStats(storageOverride);
  const next: LifetimeStats = {
    ...current,
    profile: {
      ...current.profile,
      ...patch,
    },
  };
  saveStats(next, storageOverride);
  return next;
}

export function resetStats(storageOverride?: StorageLike): LifetimeStats {
  const empty = createEmptyStats();
  const store = getSafeStorage(storageOverride);
  if (store) {
    try {
      store.setItem(STATS_KEY_V2, JSON.stringify(empty));
      store.removeItem(LEGACY_STATS_KEY_V1);
    } catch {
      // Ignore storage errors
    }
  }
  return empty;
}
