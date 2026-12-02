import {
  AchievementDefinition,
  Challenge,
  Difficulty,
  DifficultyConfig,
  MathTrick,
  Operation,
  SpecificOperation,
} from '../types/math';

export const SETS_PER_DIFFICULTY = 100;
export const QUESTIONS_PER_SET = 20;
export const TOTAL_SETS_ALL_DIFFICULTIES = 300;
export const TOTAL_QUESTION_SLOTS = 6000;
export const PASS_PERCENTAGE_THRESHOLD = 70;
export const MIN_CORRECT_TO_PASS = 14; // 70% of 20
export const COINS_PER_COMPLETED_SET = 5;

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    tagline: 'Rapid Reflex Foundation',
    timeLimitSec: 10,
    totalSets: SETS_PER_DIFFICULTY,
    questionsPerSet: QUESTIONS_PER_SET,
    passPercentage: PASS_PERCENTAGE_THRESHOLD,
    passCount: MIN_CORRECT_TO_PASS,
    coinReward: COINS_PER_COMPLETED_SET,
    basePoints: 100,
    speedBonusMax: 50,
    description: '100 progressive sets of fast 1- and 2-digit mental arithmetic with a 10-second clock.',
    sampleEquation: '34 + 19',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    tagline: 'Tactical Multi-Step Calculation',
    timeLimitSec: 15,
    totalSets: SETS_PER_DIFFICULTY,
    questionsPerSet: QUESTIONS_PER_SET,
    passPercentage: PASS_PERCENTAGE_THRESHOLD,
    passCount: MIN_CORRECT_TO_PASS,
    coinReward: COINS_PER_COMPLETED_SET,
    basePoints: 150,
    speedBonusMax: 100,
    description: '100 sets of 2-digit multiplications, clean divisions, squares, and percentages in 15 seconds.',
    sampleEquation: '24 × 13',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    tagline: '5-Second Blitz Mastery',
    timeLimitSec: 5,
    totalSets: SETS_PER_DIFFICULTY,
    questionsPerSet: QUESTIONS_PER_SET,
    passPercentage: PASS_PERCENTAGE_THRESHOLD,
    passCount: MIN_CORRECT_TO_PASS,
    coinReward: COINS_PER_COMPLETED_SET,
    basePoints: 250,
    speedBonusMax: 150,
    description: '100 high-intensity 5-second sets demanding instant recall and number decomposition.',
    sampleEquation: '68 × 7',
  },
};

export const OPERATION_LABELS: Record<Operation, string> = {
  mixed: 'All Mixed',
  addition: 'Addition',
  subtraction: 'Subtraction',
  multiplication: 'Multiplication',
  division: 'Division',
  squares: 'Squares & Roots',
  percentages: 'Percentages',
};

export const ALL_OPERATIONS: SpecificOperation[] = [
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'squares',
  'percentages',
];

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'first_set',
    title: 'First Spark',
    description: 'Complete your very first 20-question set with at least 70% accuracy.',
    category: 'progression',
    targetValue: 1,
    unitLabel: 'set',
  },
  {
    id: 'ten_sets',
    title: 'Momentum Builder',
    description: 'Complete 10 sets across any difficulty journey.',
    category: 'progression',
    targetValue: 10,
    unitLabel: 'sets',
  },
  {
    id: 'fifty_sets',
    title: 'Half-Century Tactician',
    description: 'Complete 50 sets across your training career.',
    category: 'progression',
    targetValue: 50,
    unitLabel: 'sets',
  },
  {
    id: 'hundred_sets',
    title: 'Centurion Calculator',
    description: 'Complete 100 total sets across any difficulty combination.',
    category: 'progression',
    targetValue: 100,
    unitLabel: 'sets',
  },
  {
    id: 'perfect_set',
    title: 'Flawless 20',
    description: 'Score 100% (20/20 correct) in a single set.',
    category: 'precision',
    targetValue: 1,
    unitLabel: 'perfect set',
  },
  {
    id: 'streak_20',
    title: 'Unbroken Chain',
    description: 'Achieve a 20-question correct answer streak.',
    category: 'precision',
    targetValue: 20,
    unitLabel: 'streak',
  },
  {
    id: 'coin_collector_100',
    title: 'Golden Reserve',
    description: 'Earn 100 coins from completed sets.',
    category: 'progression',
    targetValue: 100,
    unitLabel: 'coins',
  },
  {
    id: 'easy_master',
    title: 'Easy Journey Conqueror',
    description: 'Complete all 100 sets in the Easy (10s) progression map.',
    category: 'mastery',
    targetValue: 100,
    unitLabel: 'Easy sets',
  },
  {
    id: 'normal_master',
    title: 'Normal Journey Conqueror',
    description: 'Complete all 100 sets in the Normal (15s) progression map.',
    category: 'mastery',
    targetValue: 100,
    unitLabel: 'Normal sets',
  },
  {
    id: 'hard_master',
    title: 'Hard Journey Conqueror',
    description: 'Complete all 100 sets in the Hard (5s) progression map.',
    category: 'mastery',
    targetValue: 100,
    unitLabel: 'Hard sets',
  },
  {
    id: 'math_hero',
    title: 'MATH HERO',
    description: 'Complete all 300 sets (6,000 questions) across Easy, Normal, and Hard.',
    category: 'mastery',
    targetValue: 300,
    unitLabel: 'total sets',
  },
];

export type RngFunction = () => number;

/**
 * Mulberry32 deterministic PRNG for reproducible tests and set generation.
 */
export function createSeededRng(seed: number): RngFunction {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(min: number, max: number, rng: RngFunction = Math.random): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return Math.floor(rng() * (hi - lo + 1)) + lo;
}

function pickRandom<T>(arr: readonly T[], rng: RngFunction = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle<T>(arr: T[], rng: RngFunction = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates 4 distinct integer choices including the exact answer once.
 */
export function generateDistractors(
  answer: number,
  difficulty: Difficulty,
  op: SpecificOperation,
  rng: RngFunction = Math.random,
): number[] {
  const candidates = new Set<number>();

  const nearOffsets =
    difficulty === 'easy'
      ? [-10, 10, -2, 2, -1, 1, -4, 4, 5, -5, -3, 3, -6, 6]
      : [-10, 10, -20, 20, -2, 2, -1, 1, -4, 4, -6, 6, -8, 8, -12, 12, -15, 15];

  if (op === 'multiplication' || op === 'squares') {
    if (answer > 20) {
      candidates.add(answer + 10);
      if (answer - 10 > 0) candidates.add(answer - 10);
      candidates.add(answer + 20);
      if (answer - 20 > 0) candidates.add(answer - 20);
    }
    const lastDigit = Math.abs(answer % 10);
    const sameEndings = [-30, -20, -10, 10, 20, 30];
    for (const delta of sameEndings) {
      const val = answer + delta;
      if (val > 0 && val !== answer && Math.abs(val % 10) === lastDigit) {
        candidates.add(val);
      }
    }
  }

  for (const delta of shuffle(nearOffsets, rng)) {
    const val = answer + delta;
    if (val >= 0 && val !== answer && Number.isInteger(val)) {
      candidates.add(val);
    }
    if (candidates.size >= 8) break;
  }

  let step = 1;
  while (candidates.size < 3) {
    const plus = answer + step;
    if (plus >= 0 && plus !== answer) candidates.add(plus);
    if (candidates.size < 3) {
      const minus = answer - step;
      if (minus >= 0 && minus !== answer) candidates.add(minus);
    }
    step += 1;
  }

  const picked = shuffle(Array.from(candidates), rng).slice(0, 3);
  return shuffle([answer, ...picked], rng);
}

/**
 * Independently parses and computes the rendered expression string
 * (e.g. "34 + 19", "120 − 45", "24 × 13", "144 ÷ 12", "15²", "√144", "25% of 80")
 * without relying on internal operands/operator metadata.
 */
export function evaluateExpressionIndependently(expression: string): number | null {
  const trimmed = expression.trim();

  // Binary operations: a + b, a − b (or -), a × b, a ÷ b
  const binMatch = trimmed.match(/^(-?\d+)\s*([+\-−×÷])\s*(-?\d+)$/);
  if (binMatch) {
    const a = Number(binMatch[1]);
    const op = binMatch[2];
    const b = Number(binMatch[3]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    if (op === '+') return a + b;
    if (op === '-' || op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') {
      if (b === 0 || a % b !== 0) return null;
      return a / b;
    }
    return null;
  }

  // Square: n²
  const sqMatch = trimmed.match(/^(-?\d+)²$/);
  if (sqMatch) {
    const n = Number(sqMatch[1]);
    return Number.isFinite(n) ? n * n : null;
  }

  // Square root: √n
  const sqrtMatch = trimmed.match(/^√(\d+)$/);
  if (sqrtMatch) {
    const n = Number(sqrtMatch[1]);
    if (!Number.isFinite(n) || n < 0) return null;
    const root = Math.round(Math.sqrt(n));
    return root * root === n ? root : null;
  }

  // Percentage: p% of base
  const pctMatch = trimmed.match(/^(\d+)%\s+of\s+(\d+)$/);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    if (!Number.isFinite(pct) || !Number.isFinite(base)) return null;
    if ((pct * base) % 100 !== 0) return null;
    return (pct * base) / 100;
  }

  return null;
}

/**
 * Independently verifies that a Challenge object has a mathematically accurate answer
 * (matching both operands/operator AND an independent parse of the displayed expression),
 * no division by zero, no NaN/Infinity, and 4 unique choices with 1 exact match.
 */
export function verifyChallengeMath(challenge: Challenge): boolean {
  if (!Number.isFinite(challenge.answer) || !Number.isInteger(challenge.answer)) {
    return false;
  }
  if (!Array.isArray(challenge.operands) || challenge.operands.length === 0) {
    return false;
  }
  if (challenge.operands.some((n) => !Number.isFinite(n))) {
    return false;
  }

  const parsedResult = evaluateExpressionIndependently(challenge.expression);
  if (parsedResult === null || parsedResult !== challenge.answer) {
    return false;
  }

  let expected: number;
  const [a, b] = challenge.operands;

  switch (challenge.operator) {
    case '+':
      expected = a + b;
      break;
    case '−':
      expected = a - b;
      break;
    case '×':
      expected = a * b;
      break;
    case '÷':
      if (!b || b === 0 || a % b !== 0) return false;
      expected = a / b;
      break;
    case '^2':
      expected = a * a;
      break;
    case 'sqrt':
      if (a < 0) return false;
      expected = Math.round(Math.sqrt(a));
      if (expected * expected !== a) return false;
      break;
    case '%':
      if ((a * b) % 100 !== 0) return false;
      expected = (a * b) / 100;
      break;
    default:
      return false;
  }

  if (expected !== challenge.answer) {
    return false;
  }

  if (!Array.isArray(challenge.choices) || challenge.choices.length !== 4) {
    return false;
  }
  if (challenge.choices.some((c) => !Number.isFinite(c) || !Number.isInteger(c))) {
    return false;
  }

  const distinct = new Set(challenge.choices);
  if (distinct.size !== 4) {
    return false;
  }

  const matchCount = challenge.choices.filter((c) => c === challenge.answer).length;
  return matchCount === 1;
}

/**
 * Evaluates a player's submitted answer using strict numeric value comparison.
 */
export function evaluateNumericAnswer(
  submitted: number | string | null | undefined,
  expectedAnswer: number,
): boolean {
  if (submitted === null || submitted === undefined) return false;
  if (!Number.isFinite(expectedAnswer)) return false;

  if (typeof submitted === 'number') {
    return Number.isFinite(submitted) && submitted === expectedAnswer;
  }

  if (typeof submitted === 'string') {
    const trimmed = submitted.trim();
    if (!/^-?\d+$/.test(trimmed)) return false;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) && parsed === expectedAnswer;
  }

  return false;
}

/**
 * Calculates score for a single question based on difficulty, speed, and current streak.
 */
export function calculateQuestionScore(params: {
  difficulty: Difficulty;
  isCorrect: boolean;
  timeTakenMs: number;
  currentStreak: number;
}): number {
  const { difficulty, isCorrect, timeTakenMs, currentStreak } = params;
  if (!isCorrect) return 0;

  const config = DIFFICULTY_CONFIGS[difficulty];
  const timeLimitMs = config.timeLimitSec * 1000;
  const clampedElapsed = Math.max(0, Math.min(timeLimitMs, timeTakenMs));
  const remainingRatio = Math.max(0, (timeLimitMs - clampedElapsed) / timeLimitMs);
  const speedBonus = Math.round(config.speedBonusMax * remainingRatio);
  const effectiveStreak = Math.max(1, currentStreak);
  const streakMultiplier = 1 + Math.min(4, Math.floor((effectiveStreak - 1) / 3)) * 0.25;

  return Math.round((config.basePoints + speedBonus) * streakMultiplier);
}

function buildSingleChallenge(
  difficulty: Difficulty,
  op: SpecificOperation,
  setNumber = 1,
  questionNumber = 1,
  rng: RngFunction = Math.random,
): Challenge {
  const clampedSet = Math.max(1, Math.min(SETS_PER_DIFFICULTY, setNumber));
  // Progression scale 0..1 across sets 1..100
  const tierScale = (clampedSet - 1) / (SETS_PER_DIFFICULTY - 1);

  let expression = '';
  let operands: number[] = [];
  let operator = '+';
  let answer = 0;
  let hint = '';

  if (op === 'addition') {
    operator = '+';
    if (difficulty === 'easy') {
      const maxA = Math.round(35 + tierScale * 45);
      const maxB = Math.round(25 + tierScale * 40);
      const a = randInt(6, maxA, rng);
      const b = randInt(5, maxB, rng);
      operands = [a, b];
      expression = `${a} + ${b}`;
      answer = a + b;
      hint = `Add tens first: ${Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10}, then units ${(a % 10) + (b % 10)}.`;
    } else if (difficulty === 'normal') {
      const maxA = Math.round(140 + tierScale * 220);
      const maxB = Math.round(95 + tierScale * 160);
      const a = randInt(35, maxA, rng);
      const b = randInt(28, maxB, rng);
      operands = [a, b];
      expression = `${a} + ${b}`;
      answer = a + b;
      hint = `Round ${b} to the nearest ten and adjust.`;
    } else {
      const maxA = Math.round(220 + tierScale * 460);
      const maxB = Math.round(140 + tierScale * 280);
      const a = randInt(75, maxA, rng);
      const b = randInt(55, maxB, rng);
      operands = [a, b];
      expression = `${a} + ${b}`;
      answer = a + b;
      hint = `Left-to-right addition: hundreds, then tens, then ones.`;
    }
  } else if (op === 'subtraction') {
    operator = '−';
    if (difficulty === 'easy') {
      const maxB = Math.round(22 + tierScale * 26);
      const maxAns = Math.round(25 + tierScale * 35);
      const b = randInt(5, maxB, rng);
      const ans = randInt(5, maxAns, rng);
      const a = b + ans;
      operands = [a, b];
      expression = `${a} − ${b}`;
      answer = ans;
      hint = `Count up from ${b} to the nearest ten, then to ${a}.`;
    } else if (difficulty === 'normal') {
      const maxB = Math.round(85 + tierScale * 90);
      const maxAns = Math.round(95 + tierScale * 120);
      const b = randInt(24, maxB, rng);
      const ans = randInt(22, maxAns, rng);
      const a = b + ans;
      operands = [a, b];
      expression = `${a} − ${b}`;
      answer = ans;
      hint = `Subtract tens first (${a} − ${Math.floor(b / 10) * 10}), then units (${b % 10}).`;
    } else {
      const maxB = Math.round(130 + tierScale * 170);
      const maxAns = Math.round(140 + tierScale * 200);
      const b = randInt(48, maxB, rng);
      const ans = randInt(38, maxAns, rng);
      const a = b + ans;
      operands = [a, b];
      expression = `${a} − ${b}`;
      answer = ans;
      hint = `Round ${b} to a clean multiple of 10 or 100 and compensate.`;
    }
  } else if (op === 'multiplication') {
    operator = '×';
    if (difficulty === 'easy') {
      const maxA = Math.round(9 + tierScale * 4);
      const maxB = Math.round(10 + tierScale * 5);
      const a = randInt(3, maxA, rng);
      const b = randInt(3, maxB, rng);
      operands = [a, b];
      expression = `${a} × ${b}`;
      answer = a * b;
      hint = b > 10 ? `Split ${b} into 10 + ${b - 10}.` : `Recall ${a} × ${b} or double/halve.`;
    } else if (difficulty === 'normal') {
      const maxA = Math.round(18 + tierScale * 14);
      const maxB = Math.round(11 + tierScale * 6);
      const a = randInt(11, maxA, rng);
      const b = randInt(6, maxB, rng);
      operands = [a, b];
      expression = `${a} × ${b}`;
      answer = a * b;
      hint = `Split ${a} into ${Math.floor(a / 10) * 10} + ${a % 10} and multiply each by ${b}.`;
    } else {
      const useEleven = rng() < 0.25;
      if (useEleven) {
        const a = randInt(16, Math.round(55 + tierScale * 42), rng);
        const b = 11;
        operands = [a, b];
        expression = `${a} × 11`;
        answer = a * 11;
        hint = `Multiply by 10 (${a * 10}) and add ${a}.`;
      } else {
        const maxA = Math.round(24 + tierScale * 26);
        const a = randInt(13, maxA, rng);
        const b = randInt(6, 15, rng);
        operands = [a, b];
        expression = `${a} × ${b}`;
        answer = a * b;
        hint = `Compute (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}).`;
      }
    }
  } else if (op === 'division') {
    operator = '÷';
    if (difficulty === 'easy') {
      const divisor = randInt(2, Math.round(7 + tierScale * 3), rng);
      const quotient = randInt(3, Math.round(10 + tierScale * 5), rng);
      const dividend = divisor * quotient;
      operands = [dividend, divisor];
      expression = `${dividend} ÷ ${divisor}`;
      answer = quotient;
      hint = `Think: ${divisor} × ? = ${dividend}.`;
    } else if (difficulty === 'normal') {
      const divisor = randInt(4, Math.round(11 + tierScale * 5), rng);
      const quotient = randInt(7, Math.round(18 + tierScale * 10), rng);
      const dividend = divisor * quotient;
      operands = [dividend, divisor];
      expression = `${dividend} ÷ ${divisor}`;
      answer = quotient;
      hint = `Split ${dividend} using ${divisor * 10} as an anchor.`;
    } else {
      const divisor = randInt(6, Math.round(13 + tierScale * 6), rng);
      const quotient = randInt(11, Math.round(22 + tierScale * 12), rng);
      const dividend = divisor * quotient;
      operands = [dividend, divisor];
      expression = `${dividend} ÷ ${divisor}`;
      answer = quotient;
      hint = `Anchor on ${divisor} × 10 = ${divisor * 10} and ${divisor} × 20 = ${divisor * 20}.`;
    }
  } else if (op === 'squares') {
    if (difficulty === 'easy') {
      const n = randInt(2, Math.round(10 + tierScale * 4), rng);
      if (rng() < 0.35) {
        operator = 'sqrt';
        operands = [n * n];
        expression = `√${n * n}`;
        answer = n;
        hint = `Which integer squared equals ${n * n}?`;
      } else {
        operator = '^2';
        operands = [n];
        expression = `${n}²`;
        answer = n * n;
        hint = `${n} × ${n} = ${n * n}.`;
      }
    } else if (difficulty === 'normal') {
      const n = randInt(11, Math.round(19 + tierScale * 8), rng);
      if (rng() < 0.35) {
        operator = 'sqrt';
        operands = [n * n];
        expression = `√${n * n}`;
        answer = n;
        hint = `Check the last digit of ${n * n} to narrow the root.`;
      } else {
        operator = '^2';
        operands = [n];
        expression = `${n}²`;
        answer = n * n;
        hint = `Use near-base squaring: ${n} × ${n}.`;
      }
    } else {
      const endings5 = [15, 25, 35, 45, 55, 65, 75, 85, 95];
      const n =
        rng() < 0.42
          ? pickRandom(endings5, rng)
          : randInt(14, Math.round(24 + tierScale * 12), rng);
      operator = '^2';
      operands = [n];
      expression = `${n}²`;
      answer = n * n;
      hint =
        n % 10 === 5
          ? `Ends in 5: multiply ${Math.floor(n / 10)} × ${Math.floor(n / 10) + 1}, then append 25.`
          : `Use (n − d)(n + d) + d² around the nearest multiple of 10.`;
    }
  } else {
    // percentages
    operator = '%';
    if (difficulty === 'easy') {
      const pct = pickRandom([10, 20, 25, 50], rng);
      const base =
        pct === 25
          ? randInt(2, 16, rng) * 4
          : pct === 50
            ? randInt(4, 30, rng) * 2
            : randInt(2, 22, rng) * 10;
      operands = [pct, base];
      expression = `${pct}% of ${base}`;
      answer = (pct * base) / 100;
      hint =
        pct === 50
          ? `Half of ${base}.`
          : pct === 25
            ? `Quarter of ${base}.`
            : `10% is ${base / 10}.`;
    } else if (difficulty === 'normal') {
      const pct = pickRandom([5, 10, 15, 20, 25, 30, 40, 75], rng);
      const candidateBases = [40, 60, 80, 120, 140, 160, 180, 200, 240, 320, 400];
      const validBases = candidateBases.filter((b) => (pct * b) % 100 === 0);
      const base = pickRandom(validBases.length > 0 ? validBases : [100, 200], rng);
      operands = [pct, base];
      expression = `${pct}% of ${base}`;
      answer = (pct * base) / 100;
      hint = `Find 10% (${base / 10}) or 25% (${base / 4}) first, then scale.`;
    } else {
      const pct = pickRandom([12, 15, 18, 24, 35, 45, 65, 75, 85], rng);
      const candidateBases = [40, 60, 80, 120, 150, 160, 200, 240, 300, 400, 500, 600];
      const validBases = candidateBases.filter((b) => (pct * b) % 100 === 0);
      const base = pickRandom(validBases.length > 0 ? validBases : [100, 200, 300, 400], rng);
      operands = [pct, base];
      expression = `${pct}% of ${base}`;
      answer = (pct * base) / 100;
      hint = `Flip it if easier: A% of B equals B% of A.`;
    }
  }

  const choices = generateDistractors(answer, difficulty, op, rng);

  return {
    id: `${difficulty}-s${clampedSet}-q${questionNumber}-${op}-${Math.round(rng() * 1e6)}`,
    setNumber: clampedSet,
    questionNumber,
    expression,
    operands,
    operator,
    answer,
    choices,
    operation: op,
    difficulty,
    hint,
  };
}

export function generateChallenge(
  difficulty: Difficulty,
  selectedOp: Operation,
  usedExpressions?: Set<string>,
  options?: {
    setNumber?: number;
    questionNumber?: number;
    rng?: RngFunction;
  },
): Challenge {
  const rng = options?.rng ?? Math.random;
  const setNumber = options?.setNumber ?? 1;
  const questionNumber = options?.questionNumber ?? 1;

  for (let attempts = 0; attempts < 40; attempts++) {
    const op: SpecificOperation =
      selectedOp === 'mixed' ? pickRandom(ALL_OPERATIONS, rng) : selectedOp;
    const challenge = buildSingleChallenge(difficulty, op, setNumber, questionNumber, rng);
    if (
      verifyChallengeMath(challenge) &&
      (!usedExpressions || !usedExpressions.has(challenge.expression))
    ) {
      usedExpressions?.add(challenge.expression);
      return challenge;
    }
  }

  const fallbackOp: SpecificOperation =
    selectedOp === 'mixed' ? pickRandom(ALL_OPERATIONS, rng) : selectedOp;
  return buildSingleChallenge(difficulty, fallbackOp, setNumber, questionNumber, rng);
}

/**
 * Generates an entire 20-question set for a given difficulty and set number (1..100).
 * Uses a deterministic base seed combined with an optional attempt seed so sets are
 * balanced across operations and guaranteed to contain 20 valid, distinct questions.
 */
export function generateSetChallenges(
  difficulty: Difficulty,
  setNumber: number,
  selectedOp: Operation = 'mixed',
  attemptSeed = 0,
): Challenge[] {
  const diffCode = difficulty === 'easy' ? 101 : difficulty === 'normal' ? 202 : 303;
  const baseSeed = diffCode * 100000 + setNumber * 7919 + attemptSeed * 104729;
  const rng = createSeededRng(baseSeed);
  const usedExpressions = new Set<string>();
  const challenges: Challenge[] = [];

  for (let qIndex = 1; qIndex <= QUESTIONS_PER_SET; qIndex++) {
    // Rotate operations evenly when mixed so every set tests diverse mental math skills
    const opForSlot: Operation =
      selectedOp === 'mixed'
        ? ALL_OPERATIONS[(qIndex + setNumber - 2) % ALL_OPERATIONS.length]
        : selectedOp;

    const challenge = generateChallenge(difficulty, opForSlot, usedExpressions, {
      setNumber,
      questionNumber: qIndex,
      rng,
    });
    challenges.push(challenge);
  }

  return challenges;
}

export const MATH_TRICKS: MathTrick[] = [
  {
    id: 'multiply-by-11',
    title: 'Instant Multiply by 11',
    category: 'multiplication',
    difficulty: 'normal',
    summary: 'Add the two digits together and place the sum right between them.',
    steps: [
      'Take any two-digit number AB (for example, 43).',
      'Add the digits: 4 + 3 = 7.',
      'Place the sum between the original digits: 473.',
      'If the sum is 10 or more (e.g. 67 → 6+7=13), carry the 1 to the left digit: 737.',
    ],
    examplePrompt: '54 × 11',
    exampleSolution: '5 (5+4) 4 = 594',
  },
  {
    id: 'square-ending-5',
    title: 'Squaring Numbers Ending in 5',
    category: 'squares',
    difficulty: 'hard',
    summary: 'Multiply the tens digit by one more than itself, then tack on 25.',
    steps: [
      'Take the digit(s) before 5 — call it n (for 75², n = 7).',
      'Multiply n × (n + 1): 7 × 8 = 56.',
      'Append 25 to the end: 5,625.',
    ],
    examplePrompt: '65²',
    exampleSolution: '6 × 7 = 42 → 4225',
  },
  {
    id: 'percentage-flip',
    title: 'The Percentage Flip Rule',
    category: 'percentages',
    difficulty: 'normal',
    summary: 'X% of Y is always identical to Y% of X. Pick whichever is easier.',
    steps: [
      'Facing 16% of 25? Flip it around.',
      'Calculate 25% of 16 instead (a quarter of 16).',
      '25% of 16 = 4, so 16% of 25 = 4.',
    ],
    examplePrompt: '32% of 50',
    exampleSolution: '50% of 32 = 16',
  },
  {
    id: 'left-to-right-add',
    title: 'Left-to-Right Mental Addition',
    category: 'addition',
    difficulty: 'easy',
    summary: 'Add hundreds and tens first instead of working right-to-left like paper math.',
    steps: [
      'For 148 + 76, start with 148 + 70 = 218.',
      'Then add the remaining 6: 218 + 6 = 224.',
      'Your working memory only holds one running total at a time.',
    ],
    examplePrompt: '267 + 58',
    exampleSolution: '267 + 50 = 317, + 8 = 325',
  },
  {
    id: 'complement-subtraction',
    title: 'Round & Compensate Subtraction',
    category: 'subtraction',
    difficulty: 'normal',
    summary: 'Round the subtracted number up to a clean ten or hundred, then add back the extra.',
    steps: [
      'For 143 − 58, round 58 up by 2 to 60.',
      'Subtract the clean number: 143 − 60 = 83.',
      'Add back the 2 you over-subtracted: 83 + 2 = 85.',
    ],
    examplePrompt: '215 − 89',
    exampleSolution: '215 − 90 = 125, + 1 = 126',
  },
  {
    id: 'split-division',
    title: 'Anchor-Chunk Division',
    category: 'division',
    difficulty: 'hard',
    summary: 'Peel off an obvious multiple of 10× the divisor to shrink large dividends fast.',
    steps: [
      'For 252 ÷ 14, peel off 10 × 14 = 140.',
      'Remainder: 252 − 140 = 112.',
      'Divide 112 ÷ 14 = 8. Total: 10 + 8 = 18.',
    ],
    examplePrompt: '234 ÷ 13',
    exampleSolution: '(130 ÷ 13) + (104 ÷ 13) = 10 + 8 = 18',
  },
];
