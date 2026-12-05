import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Difficulty,
  QuestionResult,
  SpecificOperation,
} from '../../types/math';
import {
  ALL_OPERATIONS,
  COINS_PER_COMPLETED_SET,
  DIFFICULTY_CONFIGS,
  MIN_CORRECT_TO_PASS,
  PASS_PERCENTAGE_THRESHOLD,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
  TOTAL_QUESTION_SLOTS,
  TOTAL_SETS_ALL_DIFFICULTIES,
  calculateQuestionScore,
  createSeededRng,
  evaluateExpressionIndependently,
  evaluateNumericAnswer,
  generateChallenge,
  generateSetChallenges,
  verifyChallengeMath,
} from '../challengeEngine';
import {
  ACTIVE_SESSION_KEY_V1,
  PausedGameSession,
  clearActiveSession,
  loadActiveSession,
  saveActiveSession,
} from '../activeSessionStorage';
import {
  OFFLINE_TOAST_DURATION_MS,
  OfflineToastController,
} from '../offlineToastController';
import { MonotonicQuestionTimer } from '../questionTimer';
import {
  LEGACY_SETTINGS_KEY_V1,
  LEGACY_STATS_KEY_V1,
  SETTINGS_KEY_V2,
  STATS_CORRUPT_BACKUP_KEY,
  STATS_KEY_V2,
  StorageLike,
  applySetResultToStats,
  createEmptyStats,
  getCompletedSetCount,
  getTotalCompletedSets,
  isMathHeroUnlocked,
  loadSettings,
  loadStats,
  recordCompletedSet,
  resetStats,
  saveSettings,
  saveStats,
} from '../storage';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

function buildMockResults(
  difficulty: Difficulty,
  setNumber: number,
  correctCount: number,
  timeoutCount = 0,
): QuestionResult[] {
  const challenges = generateSetChallenges(difficulty, setNumber, 'mixed', 1);
  return challenges.map((ch, idx) => {
    const isCorrect = idx < correctCount;
    const isTimeout = !isCorrect && idx < correctCount + timeoutCount;
    const wrongChoice = ch.choices.find((c) => c !== ch.answer) ?? ch.answer + 1;
    return {
      challenge: ch,
      userAnswer: isCorrect ? ch.answer : isTimeout ? null : wrongChoice,
      isCorrect,
      isTimeout,
      timeTakenMs: isCorrect
        ? 2200
        : isTimeout
          ? DIFFICULTY_CONFIGS[difficulty].timeLimitSec * 1000
          : 3100,
      pointsEarned: isCorrect
        ? calculateQuestionScore({
            difficulty,
            isCorrect: true,
            timeTakenMs: 2200,
            currentStreak: idx + 1,
          })
        : 0,
    };
  });
}

// ============================================================================
// A. MATHEMATICAL ENGINE AUDITS
// ============================================================================

test('A1: Difficulty and set structure constants match product specification', () => {
  assert.equal(SETS_PER_DIFFICULTY, 100);
  assert.equal(QUESTIONS_PER_SET, 20);
  assert.equal(TOTAL_SETS_ALL_DIFFICULTIES, 300);
  assert.equal(TOTAL_QUESTION_SLOTS, 6000);
  assert.equal(PASS_PERCENTAGE_THRESHOLD, 70);
  assert.equal(MIN_CORRECT_TO_PASS, 14);
  assert.equal(COINS_PER_COMPLETED_SET, 5);

  assert.equal(DIFFICULTY_CONFIGS.easy.timeLimitSec, 10);
  assert.equal(DIFFICULTY_CONFIGS.normal.timeLimitSec, 15);
  assert.equal(DIFFICULTY_CONFIGS.hard.timeLimitSec, 5);
});

test('A2: Independent expression evaluation & 6,000-slot correctness, option distinctness, and intra-set uniqueness', () => {
  const difficulties: Difficulty[] = ['easy', 'normal', 'hard'];
  let totalGenerated = 0;
  const avgAnswerByDifficulty: Record<Difficulty, number> = {
    easy: 0,
    normal: 0,
    hard: 0,
  };

  for (const diff of difficulties) {
    let answerSum = 0;

    for (let setNum = 1; setNum <= SETS_PER_DIFFICULTY; setNum++) {
      const setQuestions = generateSetChallenges(diff, setNum, 'mixed', 0);
      assert.equal(
        setQuestions.length,
        QUESTIONS_PER_SET,
        `${diff} set #${setNum} must have exactly 20 questions`,
      );

      const seenExpressionsInSet = new Set<string>();

      for (const q of setQuestions) {
        totalGenerated += 1;
        answerSum += Math.abs(q.answer);

        // 1. Independent string expression evaluation
        const independentVal = evaluateExpressionIndependently(q.expression);
        assert.notEqual(
          independentVal,
          null,
          `Expression failed independent parse: ${q.expression}`,
        );
        assert.equal(
          independentVal,
          q.answer,
          `Expression "${q.expression}" independently evaluated to ${independentVal}, got ${q.answer}`,
        );

        // 2. Full generator verification & numeric finiteness
        assert.equal(verifyChallengeMath(q), true);
        assert.equal(Number.isFinite(q.answer), true);
        assert.equal(Number.isInteger(q.answer), true);

        // 3. Exactly 4 distinct integer choices with exactly 1 correct answer
        assert.equal(q.choices.length, 4);
        assert.equal(new Set(q.choices).size, 4, 'All 4 choices must be distinct');
        assert.equal(
          q.choices.filter((c) => c === q.answer).length,
          1,
          'Exactly one choice must match the correct answer',
        );

        // 4. Zero duplicate expressions within the same 20-question set
        assert.equal(
          seenExpressionsInSet.has(q.expression),
          false,
          `Duplicate expression "${q.expression}" inside ${diff} set #${setNum}`,
        );
        seenExpressionsInSet.add(q.expression);

        // 5. Challenge ID must not leak the answer directly via label/token
        assert.equal(q.id.includes(`=${q.answer}`), false);
      }
    }

    avgAnswerByDifficulty[diff] = answerSum / (SETS_PER_DIFFICULTY * QUESTIONS_PER_SET);
  }

  assert.equal(totalGenerated, TOTAL_QUESTION_SLOTS);
  // Difficulty appropriateness: Hard complexity > Normal complexity > Easy complexity
  assert.ok(
    avgAnswerByDifficulty.easy < avgAnswerByDifficulty.normal,
    `Expected Easy avg magnitude (${avgAnswerByDifficulty.easy.toFixed(1)}) < Normal (${avgAnswerByDifficulty.normal.toFixed(1)})`,
  );
  assert.ok(
    avgAnswerByDifficulty.normal < avgAnswerByDifficulty.hard,
    `Expected Normal avg magnitude (${avgAnswerByDifficulty.normal.toFixed(1)}) < Hard (${avgAnswerByDifficulty.hard.toFixed(1)})`,
  );
});

test('A3: Edge-case arithmetic parser tests (negatives, square roots, percentages, powers, division by zero)', () => {
  // Negatives
  assert.equal(evaluateExpressionIndependently('-12 + 5'), -7);
  assert.equal(evaluateExpressionIndependently('10 − 25'), -15);
  assert.equal(evaluateExpressionIndependently('-6 × 7'), -42);

  // Powers & Square roots
  assert.equal(evaluateExpressionIndependently('15²'), 225);
  assert.equal(evaluateExpressionIndependently('95²'), 9025);
  assert.equal(evaluateExpressionIndependently('√144'), 12);
  assert.equal(evaluateExpressionIndependently('√0'), 0);
  assert.equal(evaluateExpressionIndependently('√10'), null, 'Non-perfect square root must be rejected');

  // Percentages
  assert.equal(evaluateExpressionIndependently('25% of 80'), 20);
  assert.equal(evaluateExpressionIndependently('85% of 200'), 170);
  assert.equal(evaluateExpressionIndependently('13% of 10'), null, 'Non-integer percentage must be rejected');

  // Division & Division by Zero
  assert.equal(evaluateExpressionIndependently('144 ÷ 12'), 12);
  assert.equal(evaluateExpressionIndependently('10 ÷ 0'), null, 'Division by zero must be rejected');
  assert.equal(evaluateExpressionIndependently('10 ÷ 3'), null, 'Non-exact division must be rejected');
});

test('A4: All individual operation generators across seeded trials produce valid math', () => {
  const rng = createSeededRng(20261202);
  const difficulties: Difficulty[] = ['easy', 'normal', 'hard'];

  for (const diff of difficulties) {
    for (const op of ALL_OPERATIONS as SpecificOperation[]) {
      for (let i = 1; i <= 60; i++) {
        const ch = generateChallenge(diff, op, undefined, {
          setNumber: (i % 100) + 1,
          questionNumber: (i % 20) + 1,
          rng,
        });
        assert.equal(ch.operation, op);
        assert.equal(verifyChallengeMath(ch), true);
      }
    }
  }
});

test('A5: Answer evaluation consistency across keyboard choices, keypad strings, and negative/invalid values', () => {
  assert.equal(evaluateNumericAnswer(42, 42), true);
  assert.equal(evaluateNumericAnswer('42', 42), true);
  assert.equal(evaluateNumericAnswer(' 42 ', 42), true);
  assert.equal(evaluateNumericAnswer(0, 0), true);
  assert.equal(evaluateNumericAnswer('0', 0), true);
  assert.equal(evaluateNumericAnswer(-18, -18), true);
  assert.equal(evaluateNumericAnswer('-18', -18), true);

  // Rejects incorrect numbers, partial strings, floats, NaN, Infinity, null, empty
  assert.equal(evaluateNumericAnswer(41, 42), false);
  assert.equal(evaluateNumericAnswer('42.5', 42), false);
  assert.equal(evaluateNumericAnswer('42abc', 42), false);
  assert.equal(evaluateNumericAnswer('1e2', 100), false);
  assert.equal(evaluateNumericAnswer('', 0), false);
  assert.equal(evaluateNumericAnswer('   ', 0), false);
  assert.equal(evaluateNumericAnswer(null, 42), false);
  assert.equal(evaluateNumericAnswer(undefined, 42), false);
  assert.equal(evaluateNumericAnswer(Number.NaN, 42), false);
  assert.equal(evaluateNumericAnswer(Number.POSITIVE_INFINITY, 42), false);

  // Keyboard choice selection (1-4) vs Keypad string entry consistency on generated question
  const q = generateSetChallenges('normal', 12, 'mixed', 0)[0];
  const choiceIdx = q.choices.indexOf(q.answer);
  assert.ok(choiceIdx >= 0 && choiceIdx <= 3);
  const keyboardValue = q.choices[choiceIdx];
  const keypadString = String(q.answer);
  assert.equal(evaluateNumericAnswer(keyboardValue, q.answer), true);
  assert.equal(evaluateNumericAnswer(keypadString, q.answer), true);
});

test('A6: calculateQuestionScore computes speed bonus and streak multipliers accurately', () => {
  assert.equal(
    calculateQuestionScore({
      difficulty: 'easy',
      isCorrect: false,
      timeTakenMs: 1000,
      currentStreak: 5,
    }),
    0,
  );
  assert.equal(
    calculateQuestionScore({
      difficulty: 'easy',
      isCorrect: true,
      timeTakenMs: 0,
      currentStreak: 1,
    }),
    150,
  );
  assert.equal(
    calculateQuestionScore({
      difficulty: 'easy',
      isCorrect: true,
      timeTakenMs: 10000,
      currentStreak: 1,
    }),
    100,
  );
  assert.equal(
    calculateQuestionScore({
      difficulty: 'easy',
      isCorrect: true,
      timeTakenMs: 10000,
      currentStreak: 4,
    }),
    125,
  );
});

// ============================================================================
// B. PROGRESSION & REWARD INTEGRITY AUDITS
// ============================================================================

test('B1: Failing a set (<70%) awards 0 coins, locks next set, and allows replay to later unlock', () => {
  const store = createMemoryStorage();
  const failedResults = buildMockResults('easy', 1, 13, 2); // 13/20 = 65%
  const failRun = recordCompletedSet(
    {
      attemptId: 'attempt-fail-1',
      difficulty: 'easy',
      setNumber: 1,
      operation: 'mixed',
      inputMode: 'choices',
      results: failedResults,
      score: 1500,
      bestStreak: 6,
    },
    store,
  );

  assert.equal(failRun.persisted, true);
  assert.equal(failRun.outcome.passed, false);
  assert.equal(failRun.outcome.accuracy, 65);
  assert.equal(failRun.outcome.coinsAwarded, 0);
  assert.equal(failRun.outcome.nextSetUnlocked, 1);
  assert.equal(failRun.stats.coins, 0);
  assert.equal(failRun.stats.unlockedSetByDifficulty.easy, 1);
  assert.equal(getCompletedSetCount(failRun.stats, 'easy'), 0);

  // Replay Set #1 and pass with exact 70% threshold (14/20)
  const passResults = buildMockResults('easy', 1, 14, 1);
  const passRun = recordCompletedSet(
    {
      attemptId: 'attempt-pass-1',
      difficulty: 'easy',
      setNumber: 1,
      operation: 'mixed',
      inputMode: 'choices',
      results: passResults,
      score: 1950,
      bestStreak: 8,
    },
    store,
  );

  assert.equal(passRun.outcome.passed, true);
  assert.equal(passRun.outcome.accuracy, 70);
  assert.equal(passRun.outcome.coinsAwarded, 5);
  assert.equal(passRun.outcome.nextSetUnlocked, 2);
  assert.equal(passRun.stats.coins, 5);
  assert.equal(passRun.stats.unlockedSetByDifficulty.easy, 2);
  assert.equal(passRun.stats.completedSets.easy[1].attempts, 2);
});

test('B2: Duplicate commit idempotency (refresh during Q20 submit) & replay duplicate-coin prevention', () => {
  const store = createMemoryStorage();
  const passResults = buildMockResults('normal', 1, 18, 0);

  // Simulate Q20 immediate commit
  const commit1 = recordCompletedSet(
    {
      attemptId: 'attempt-normal-s1-unique',
      difficulty: 'normal',
      setNumber: 1,
      operation: 'mixed',
      inputMode: 'keypad',
      results: passResults,
      score: 3100,
      bestStreak: 12,
    },
    store,
  );
  assert.equal(commit1.stats.coins, 5);
  assert.equal(commit1.stats.totalGames, 1);
  assert.equal(commit1.stats.totalQuestions, 20);

  // Simulate post-delay finish callback firing with same attemptId (or retry after refresh)
  const commit2 = recordCompletedSet(
    {
      attemptId: 'attempt-normal-s1-unique',
      difficulty: 'normal',
      setNumber: 1,
      operation: 'mixed',
      inputMode: 'keypad',
      results: passResults,
      score: 3100,
      bestStreak: 12,
    },
    store,
  );
  assert.equal(commit2.stats.coins, 5, 'Idempotent commit must not double-award coins');
  assert.equal(commit2.stats.totalGames, 1, 'Idempotent commit must not double-count session');
  assert.equal(commit2.stats.totalQuestions, 20, 'Idempotent commit must not double-count questions');

  // Fresh reload from storage verifies persisted state survived refresh
  const reloaded = loadStats(store);
  assert.equal(reloaded.coins, 5);
  assert.equal(reloaded.unlockedSetByDifficulty.normal, 2);
  assert.equal(reloaded.completedSets.normal[1].completed, true);

  // Replaying Set #1 with a NEW attemptId and perfect 20/20 updates best score but awards 0 coins
  const replay = recordCompletedSet(
    {
      attemptId: 'attempt-normal-s1-replay',
      difficulty: 'normal',
      setNumber: 1,
      operation: 'mixed',
      inputMode: 'keypad',
      results: buildMockResults('normal', 1, 20, 0),
      score: 4200,
      bestStreak: 20,
    },
    store,
  );
  assert.equal(replay.outcome.passed, true);
  assert.equal(replay.outcome.alreadyCompletedBefore, true);
  assert.equal(replay.outcome.coinsAwarded, 0);
  assert.equal(replay.stats.coins, 5);
  assert.equal(replay.stats.completedSets.normal[1].bestScore, 4200);
  assert.equal(replay.stats.completedSets.normal[1].bestAccuracy, 100);
});

test('B3: MATH HERO unlocks if and only if all 300 sets across Easy, Normal, and Hard are completed', () => {
  let stats = createEmptyStats(1000);
  const passMock = buildMockResults('easy', 1, 16, 0);

  for (let s = 1; s <= 100; s++) {
    stats = applySetResultToStats(stats, {
      attemptId: `e-${s}`,
      difficulty: 'easy',
      setNumber: s,
      operation: 'mixed',
      inputMode: 'choices',
      results: passMock,
      score: 2000,
      bestStreak: 16,
      timestamp: 1000 + s,
    }).nextStats;
  }

  for (let s = 1; s <= 100; s++) {
    stats = applySetResultToStats(stats, {
      attemptId: `n-${s}`,
      difficulty: 'normal',
      setNumber: s,
      operation: 'mixed',
      inputMode: 'choices',
      results: passMock,
      score: 2400,
      bestStreak: 16,
      timestamp: 2000 + s,
    }).nextStats;
  }

  for (let s = 1; s <= 99; s++) {
    stats = applySetResultToStats(stats, {
      attemptId: `h-${s}`,
      difficulty: 'hard',
      setNumber: s,
      operation: 'mixed',
      inputMode: 'choices',
      results: passMock,
      score: 3000,
      bestStreak: 16,
      timestamp: 3000 + s,
    }).nextStats;
  }

  assert.equal(getTotalCompletedSets(stats), 299);
  assert.equal(isMathHeroUnlocked(stats), false);
  assert.equal(stats.coins, 299 * 5);

  const finalStep = applySetResultToStats(stats, {
    attemptId: 'h-100',
    difficulty: 'hard',
    setNumber: 100,
    operation: 'mixed',
    inputMode: 'choices',
    results: passMock,
    score: 3500,
    bestStreak: 16,
    timestamp: 5000,
  });

  assert.equal(getTotalCompletedSets(finalStep.nextStats), 300);
  assert.equal(isMathHeroUnlocked(finalStep.nextStats), true);
  assert.equal(finalStep.outcome.mathHeroUnlockedNow, true);
  assert.equal(finalStep.nextStats.coins, 1500);
  assert.equal(Boolean(finalStep.nextStats.unlockedAchievements['math_hero']), true);
});

// ============================================================================
// C. PERSISTENCE, MIGRATION & CORRUPTION RECOVERY AUDITS
// ============================================================================

test('C1: Legacy v1 -> v2 migration preserves history and normalizes legacy sessions without undefined fields', () => {
  const legacyV1Stats = {
    totalGames: 4,
    totalQuestions: 40,
    totalCorrect: 34,
    bestScoreByDifficulty: { easy: 1800, normal: 2600, hard: 0 },
    bestStreakOverall: 12,
    operationStats: {
      addition: { attempted: 20, correct: 18, totalTimeMs: 32000 },
    },
    recentSessions: [
      {
        id: 'legacy-sess-1',
        timestamp: 1700000000000,
        difficulty: 'normal',
        operation: 'mixed',
        format: 'sprint10',
        inputMode: 'choices',
        score: 2600,
        correctCount: 9,
        totalQuestions: 10,
        accuracy: 90,
        avgTimeMs: 2400,
        bestStreak: 7,
      },
    ],
  };

  const legacyV1Settings = {
    difficulty: 'hard',
    operation: 'multiplication',
    inputMode: 'keypad',
    soundEnabled: false,
  };

  const store = createMemoryStorage({
    [LEGACY_STATS_KEY_V1]: JSON.stringify(legacyV1Stats),
    [LEGACY_SETTINGS_KEY_V1]: JSON.stringify(legacyV1Settings),
  });

  const migratedStats = loadStats(store);
  assert.equal(migratedStats.version, 2);
  assert.equal(migratedStats.totalGames, 4);
  assert.equal(migratedStats.bestScoreByDifficulty.normal, 2600);
  assert.equal(migratedStats.operationStats.addition.correct, 18);
  assert.equal(migratedStats.recentSessions.length, 1);
  assert.equal(migratedStats.recentSessions[0].setNumber, 1);
  assert.equal(migratedStats.recentSessions[0].passed, true);
  assert.equal(migratedStats.recentSessions[0].coinsEarned, 0);

  const migratedSettings = loadSettings(store);
  assert.equal(migratedSettings.selectedDifficulty, 'hard');
  assert.equal(migratedSettings.operation, 'multiplication');
  assert.equal(migratedSettings.inputMode, 'keypad');
  assert.equal(migratedSettings.soundEnabled, false);

  // Confirm v2 keys were written
  assert.ok(store.getItem(STATS_KEY_V2));
  assert.ok(store.getItem(SETTINGS_KEY_V2));
});

test('C2: Corrupted v2 JSON backs up raw payload, recovers from v1 if present, and never crashes', () => {
  const store = createMemoryStorage({
    [STATS_KEY_V2]: '{corrupted_json_!!!',
    [LEGACY_STATS_KEY_V1]: JSON.stringify({
      totalGames: 2,
      bestScoreByDifficulty: { easy: 999, normal: 0, hard: 0 },
    }),
    [SETTINGS_KEY_V2]: 'not-valid-json',
    [LEGACY_SETTINGS_KEY_V1]: JSON.stringify({ difficulty: 'normal', soundEnabled: false }),
  });

  const stats = loadStats(store);
  assert.equal(store.getItem(STATS_CORRUPT_BACKUP_KEY), '{corrupted_json_!!!');
  assert.equal(stats.totalGames, 2);
  assert.equal(stats.bestScoreByDifficulty.easy, 999);

  const settings = loadSettings(store);
  assert.equal(settings.selectedDifficulty, 'normal');
  assert.equal(settings.soundEnabled, false);
});

test('C3: Partially corrupted fields (negative coins, out-of-sync unlocked sets, non-object JSON) self-heal cleanly', () => {
  // Non-object JSON in v2 without v1
  const storeNull = createMemoryStorage({ [STATS_KEY_V2]: 'null' });
  const recoveredNull = loadStats(storeNull);
  assert.equal(recoveredNull.coins, 0);
  assert.equal(recoveredNull.unlockedSetByDifficulty.easy, 1);

  // Partially malformed fields: coins=-99, unlockedSet=1 while set #4 is completed+coinRewarded
  const malformed = {
    version: 2,
    coins: -99,
    unlockedSetByDifficulty: { easy: 1, normal: 'bad', hard: 999 },
    completedSets: {
      easy: {
        1: { completed: true, coinRewarded: true, bestScore: 1500, bestAccuracy: 80, bestCorrectCount: 16, attempts: 1 },
        4: { completed: true, coinRewarded: true, bestScore: 2200, bestAccuracy: 95, bestCorrectCount: 19, attempts: 2 },
        999: { completed: true, coinRewarded: true }, // out of range -> dropped
      },
      normal: 'corrupted-string',
      hard: null,
    },
  };

  const storeMalformed = createMemoryStorage({
    [STATS_KEY_V2]: JSON.stringify(malformed),
  });
  const healed = loadStats(storeMalformed);

  // Reconciled unlocked set must advance past highest completed set (4 -> 5) and clamp hard 999 -> 100
  assert.equal(healed.unlockedSetByDifficulty.easy, 5);
  assert.equal(healed.unlockedSetByDifficulty.normal, 1);
  assert.equal(healed.unlockedSetByDifficulty.hard, 100);
  // Reconciled coins must be at least 2 rewarded sets * 5 = 10
  assert.equal(healed.coins, 10);
  assert.equal(Object.keys(healed.completedSets.easy).length, 2);
});

test('C4: Storage write failure (QuotaExceededError) returns false gracefully without throwing or corrupting prior data', () => {
  const existing = createEmptyStats(1000);
  existing.coins = 25;
  const serializedInitial = JSON.stringify(existing);

  const failingStorage: StorageLike = {
    getItem: (k) => (k === STATS_KEY_V2 ? serializedInitial : null),
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
    removeItem: () => {},
  };

  const saved = saveStats(existing, failingStorage);
  assert.equal(saved, false);

  const settingsSaved = saveSettings(loadSettings(failingStorage), failingStorage);
  assert.equal(settingsSaved, false);

  // Recording a set still returns computed stats in memory with persisted: false and no uncaught exception
  const res = recordCompletedSet(
    {
      attemptId: 'quota-test',
      difficulty: 'easy',
      setNumber: 1,
      operation: 'mixed',
      inputMode: 'choices',
      results: buildMockResults('easy', 1, 15, 0),
      score: 2100,
      bestStreak: 10,
    },
    failingStorage,
  );
  assert.equal(res.persisted, false);
  assert.equal(res.stats.coins, 30);

  // Explicit reset clears storage cleanly on healthy storage
  const healthyStore = createMemoryStorage({ [STATS_KEY_V2]: serializedInitial });
  const cleared = resetStats(healthyStore);
  assert.equal(cleared.coins, 0);
  assert.equal(loadStats(healthyStore).coins, 0);
});

// ============================================================================
// D. TIMER LIFECYCLE, 8-SECOND OFFLINE TOAST & INTERRUPTED SESSION REGRESSIONS
// ============================================================================

test('D1: MonotonicQuestionTimer pauses accurately, ignores background time, prevents duplicate loops and stale callbacks', () => {
  let fakeNow = 1000;
  let nextFrameId = 1;
  const scheduled = new Map<number, () => void>();
  const canceled = new Set<number>();

  let lastRemaining = -1;
  let expireCount = 0;

  const timer = new MonotonicQuestionTimer({
    durationMs: 10000,
    now: () => fakeNow,
    scheduleFrame: (cb) => {
      const id = nextFrameId++;
      scheduled.set(id, cb);
      return id;
    },
    cancelFrame: (id) => {
      canceled.add(id);
      scheduled.delete(id);
    },
    onTick: (rem) => {
      lastRemaining = rem;
    },
    onExpire: () => {
      expireCount += 1;
    },
  });

  // Start a 10-second question and advance 3.5 seconds
  timer.start();
  assert.equal(timer.getStatus(), 'running');
  assert.equal(scheduled.size, 1, 'Exactly one frame loop must be scheduled');

  fakeNow += 3500;
  const firstFrameCb = Array.from(scheduled.values())[0];
  scheduled.clear();
  firstFrameCb();
  assert.equal(lastRemaining, 6500);
  assert.equal(expireCount, 0);

  // Save a reference to the currently scheduled frame callback to simulate a stale RAF callback
  const staleCallbackBeforePause = Array.from(scheduled.values())[0];

  // Pause (e.g., tab hidden / app backgrounded / navigated away)
  const preservedMs = timer.pause();
  assert.equal(preservedMs, 6500);
  assert.equal(timer.getStatus(), 'paused');
  assert.equal(scheduled.size, 0, 'Pending frame must be cancelled on pause');

  // Simulate 45 seconds passing while app is in background
  fakeNow += 45000;
  assert.equal(timer.getRemainingMs(), 6500, 'Background time must NOT consume remaining countdown');

  // Even if a stale frame callback fires while paused, it must be ignored
  staleCallbackBeforePause();
  assert.equal(timer.getRemainingMs(), 6500);
  assert.equal(expireCount, 0);

  // Resume (multiple calls must be idempotent and never create duplicate loops)
  timer.resume();
  timer.resume();
  assert.equal(timer.getStatus(), 'running');
  assert.equal(scheduled.size, 1, 'Repeated resume() calls must never schedule duplicate loops');
  assert.equal(timer.getRemainingMs(), 6500);

  // Advance 2.0 seconds while resumed -> 4.5s remaining
  fakeNow += 2000;
  const resumedCb = Array.from(scheduled.values())[0];
  scheduled.clear();
  resumedCb();
  assert.equal(lastRemaining, 4500);
  assert.equal(expireCount, 0);

  // Stop immediately (e.g., user submits answer or game ends)
  const staleCallbackBeforeStop = Array.from(scheduled.values())[0];
  const stoppedRemaining = timer.stop();
  assert.equal(stoppedRemaining, 4500);
  assert.equal(timer.getStatus(), 'stopped');
  assert.equal(scheduled.size, 0);

  // Even if clock advances past deadline and stale callback runs, onExpire must NEVER fire
  fakeNow += 30000;
  staleCallbackBeforeStop();
  assert.equal(expireCount, 0, 'Stopped timer must never invoke stale expiration callback');

  // Start fresh 5-second Hard question and confirm exact single expiration
  timer.start(5000);
  fakeNow += 5000;
  const expireCb = Array.from(scheduled.values())[0];
  scheduled.clear();
  expireCb();
  assert.equal(expireCount, 1);
  assert.equal(timer.getStatus(), 'stopped');
  assert.equal(timer.getRemainingMs(), 0);
});

test('D2: OfflineToastController auto-dismisses after exactly 8,000ms and only re-shows on meaningful offline transitions', () => {
  assert.equal(OFFLINE_TOAST_DURATION_MS, 8000);

  let nextTimerId = 1;
  const timers = new Map<number, { fn: () => void; ms: number }>();
  const visibilityHistory: boolean[] = [];

  const controller = new OfflineToastController({
    initialOnline: true,
    onChange: (v) => visibilityHistory.push(v),
    setTimer: (fn, ms) => {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimer: (h) => {
      timers.delete(h as unknown as number);
    },
  });

  // Online initially -> toast hidden, no timers scheduled
  assert.equal(controller.isVisible(), false);
  assert.equal(timers.size, 0);

  // Disconnect internet (online -> offline transition)
  controller.handleConnectivityChange(false);
  assert.equal(controller.isVisible(), true);
  assert.deepEqual(visibilityHistory, [true]);
  assert.equal(timers.size, 1);
  const firstTimer = Array.from(timers.values())[0];
  assert.equal(firstTimer.ms, 8000, 'Offline toast must auto-dismiss after exactly 8,000ms');

  // Duplicate offline event while still offline must NOT re-trigger or reset
  controller.handleConnectivityChange(false);
  assert.deepEqual(visibilityHistory, [true]);

  // Trigger 8-second expiration -> automatically dismissed
  timers.clear();
  firstTimer.fn();
  assert.equal(controller.isVisible(), false);
  assert.deepEqual(visibilityHistory, [true, false]);

  // Staying offline across navigation or repeated offline checks must NOT re-show
  controller.handleConnectivityChange(false);
  assert.equal(controller.isVisible(), false);
  assert.equal(timers.size, 0);

  // Reconnect online, then disconnect again -> meaningful new transition shows toast again for 8s
  controller.handleConnectivityChange(true);
  assert.equal(controller.isVisible(), false);
  controller.handleConnectivityChange(false);
  assert.equal(controller.isVisible(), true);
  assert.equal(timers.size, 1);

  // Reconnecting before 8s immediately dismisses toast and cancels timer
  controller.handleConnectivityChange(true);
  assert.equal(controller.isVisible(), false);
  assert.equal(timers.size, 0);

  controller.dispose();
});

test('D3: Interrupted offline game session persists, restores exact remaining time and question, and self-cleans corrupted payloads', () => {
  const store = createMemoryStorage();
  const challenges = generateSetChallenges('hard', 14, 'mixed', 42);
  const firstTwoResults = challenges.slice(0, 2).map((ch) => ({
    challenge: ch,
    userAnswer: ch.answer,
    isCorrect: true,
    isTimeout: false,
    timeTakenMs: 1450,
    pointsEarned: 240,
  }));

  const snapshot: PausedGameSession = {
    attemptId: 'offline-attempt-hard-14',
    difficulty: 'hard',
    setNumber: 14,
    operation: 'mixed',
    inputMode: 'choices',
    challenges,
    questionIndex: 2,
    score: 480,
    streak: 2,
    bestStreak: 2,
    results: firstTwoResults,
    remainingMs: 3240,
    savedAt: 1700000000000,
  };

  assert.equal(saveActiveSession(snapshot, store), true);

  // Reloading from localStorage restores exact question, 20 challenges, score, and remaining time
  const restored = loadActiveSession(store);
  assert.ok(restored);
  assert.equal(restored.attemptId, 'offline-attempt-hard-14');
  assert.equal(restored.difficulty, 'hard');
  assert.equal(restored.setNumber, 14);
  assert.equal(restored.questionIndex, 2);
  assert.equal(restored.challenges[2].expression, challenges[2].expression);
  assert.equal(restored.remainingMs, 3240);
  assert.equal(restored.score, 480);

  // Clearing removes active session
  clearActiveSession(store);
  assert.equal(loadActiveSession(store), null);

  // Corrupted or mismatched session (results.length !== questionIndex) is rejected & cleaned safely
  store.setItem(
    ACTIVE_SESSION_KEY_V1,
    JSON.stringify({ ...snapshot, questionIndex: 5, results: firstTwoResults }),
  );
  assert.equal(loadActiveSession(store), null);
  assert.equal(store.getItem(ACTIVE_SESSION_KEY_V1), null);
});
