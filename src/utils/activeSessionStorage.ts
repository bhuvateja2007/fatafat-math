import {
  Challenge,
  Difficulty,
  InputMode,
  Operation,
  QuestionResult,
} from '../types/math';
import {
  DIFFICULTY_CONFIGS,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
  verifyChallengeMath,
} from './challengeEngine';
import { StorageLike } from './storage';

export const ACTIVE_SESSION_KEY_V1 = 'fatafat_math_active_session_v1';

export interface PausedGameSession {
  attemptId: string;
  difficulty: Difficulty;
  setNumber: number;
  operation: Operation;
  inputMode: InputMode;
  challenges: Challenge[];
  questionIndex: number;
  score: number;
  streak: number;
  bestStreak: number;
  results: QuestionResult[];
  remainingMs: number;
  savedAt: number;
}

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

function getSafeStorage(override?: StorageLike): StorageLike | null {
  if (override) return override;
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    return null;
  }
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates and sanitizes a persisted interrupted gameplay session.
 * Returns null if the session is invalid, corrupted, or already finished.
 */
export function sanitizePausedGameSession(raw: unknown): PausedGameSession | null {
  if (!isPlainObject(raw)) return null;

  if (typeof raw.attemptId !== 'string' || raw.attemptId.trim().length === 0) {
    return null;
  }

  const difficulty = raw.difficulty as Difficulty;
  if (!(VALID_DIFFICULTIES as readonly string[]).includes(difficulty)) {
    return null;
  }

  const operation = raw.operation as Operation;
  if (!(VALID_OPERATIONS as readonly string[]).includes(operation)) {
    return null;
  }

  const inputMode = raw.inputMode as InputMode;
  if (!(VALID_INPUT_MODES as readonly string[]).includes(inputMode)) {
    return null;
  }

  const setNumber = raw.setNumber;
  if (
    typeof setNumber !== 'number' ||
    !Number.isInteger(setNumber) ||
    setNumber < 1 ||
    setNumber > SETS_PER_DIFFICULTY
  ) {
    return null;
  }

  if (!Array.isArray(raw.challenges) || raw.challenges.length !== QUESTIONS_PER_SET) {
    return null;
  }

  // Verify every stored challenge has valid math and 4 distinct choices
  const challenges: Challenge[] = [];
  for (const item of raw.challenges) {
    if (!isPlainObject(item)) return null;
    const ch = item as unknown as Challenge;
    if (!verifyChallengeMath(ch)) return null;
    challenges.push(ch);
  }

  const questionIndex = raw.questionIndex;
  if (
    typeof questionIndex !== 'number' ||
    !Number.isInteger(questionIndex) ||
    questionIndex < 0 ||
    questionIndex >= QUESTIONS_PER_SET
  ) {
    return null;
  }

  if (!Array.isArray(raw.results) || raw.results.length !== questionIndex) {
    return null;
  }

  const timeLimitMs = DIFFICULTY_CONFIGS[difficulty].timeLimitSec * 1000;
  const rawRemaining =
    typeof raw.remainingMs === 'number' && Number.isFinite(raw.remainingMs)
      ? raw.remainingMs
      : timeLimitMs;

  // Never restore an already-expired 0ms timer if the question hadn't been evaluated;
  // preserve exact positive remaining time clamped to [100ms, timeLimitMs].
  const remainingMs = Math.max(100, Math.min(timeLimitMs, Math.round(rawRemaining)));

  const score =
    typeof raw.score === 'number' && Number.isFinite(raw.score) && raw.score >= 0
      ? Math.floor(raw.score)
      : 0;
  const streak =
    typeof raw.streak === 'number' && Number.isFinite(raw.streak) && raw.streak >= 0
      ? Math.floor(raw.streak)
      : 0;
  const bestStreak =
    typeof raw.bestStreak === 'number' &&
    Number.isFinite(raw.bestStreak) &&
    raw.bestStreak >= 0
      ? Math.max(streak, Math.floor(raw.bestStreak))
      : streak;
  const savedAt =
    typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) && raw.savedAt > 0
      ? Math.floor(raw.savedAt)
      : Date.now();

  return {
    attemptId: raw.attemptId,
    difficulty,
    setNumber,
    operation,
    inputMode,
    challenges,
    questionIndex,
    score,
    streak,
    bestStreak,
    results: raw.results as QuestionResult[],
    remainingMs,
    savedAt,
  };
}

export function saveActiveSession(
  session: PausedGameSession,
  storageOverride?: StorageLike,
): boolean {
  const store = getSafeStorage(storageOverride);
  if (!store) return false;
  try {
    const clean = sanitizePausedGameSession(session);
    if (!clean) return false;
    store.setItem(ACTIVE_SESSION_KEY_V1, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveSession(
  storageOverride?: StorageLike,
): PausedGameSession | null {
  const store = getSafeStorage(storageOverride);
  if (!store) return null;
  try {
    const raw = store.getItem(ACTIVE_SESSION_KEY_V1);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const clean = sanitizePausedGameSession(parsed);
    if (!clean) {
      store.removeItem(ACTIVE_SESSION_KEY_V1);
      return null;
    }
    return clean;
  } catch {
    try {
      store.removeItem(ACTIVE_SESSION_KEY_V1);
    } catch {
      // Ignore cleanup error
    }
    return null;
  }
}

export function clearActiveSession(storageOverride?: StorageLike): void {
  const store = getSafeStorage(storageOverride);
  if (!store) return;
  try {
    store.removeItem(ACTIVE_SESSION_KEY_V1);
  } catch {
    // Ignore storage error
  }
}
