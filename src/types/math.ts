export type Difficulty = 'easy' | 'normal' | 'hard';

export type Operation =
  | 'mixed'
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'squares'
  | 'percentages';

export type SpecificOperation = Exclude<Operation, 'mixed'>;

export type InputMode = 'choices' | 'keypad';

export type AppScreen =
  | 'splash'
  | 'onboarding'
  | 'home'
  | 'difficulty_select'
  | 'progression_easy'
  | 'progression_normal'
  | 'progression_hard'
  | 'set_intro'
  | 'playing'
  | 'set_complete'
  | 'set_failed'
  | 'coin_rewards'
  | 'achievements'
  | 'math_hero'
  | 'profile'
  | 'settings'
  | 'tricks';

export type FeedbackStatus = 'idle' | 'correct' | 'wrong' | 'timeout';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  tagline: string;
  timeLimitSec: number;
  totalSets: number;
  questionsPerSet: number;
  passPercentage: number;
  passCount: number;
  coinReward: number;
  basePoints: number;
  speedBonusMax: number;
  description: string;
  sampleEquation: string;
}

export interface Challenge {
  id: string;
  setNumber: number;
  questionNumber: number;
  expression: string;
  operands: number[];
  operator: string;
  answer: number;
  choices: number[];
  operation: SpecificOperation;
  difficulty: Difficulty;
  hint: string;
}

export interface QuestionResult {
  challenge: Challenge;
  userAnswer: number | null;
  isCorrect: boolean;
  isTimeout: boolean;
  timeTakenMs: number;
  pointsEarned: number;
}

export interface SetProgressRecord {
  setNumber: number;
  difficulty: Difficulty;
  completed: boolean;
  attempts: number;
  bestScore: number;
  bestAccuracy: number;
  bestCorrectCount: number;
  fastestAvgTimeMs: number;
  coinRewarded: boolean;
  lastPlayedAt: number;
}

export interface CoinTransaction {
  id: string;
  timestamp: number;
  difficulty: Difficulty;
  setNumber: number;
  amount: number;
  reason: string;
}

export interface SessionRecord {
  id: string;
  timestamp: number;
  difficulty: Difficulty;
  setNumber: number;
  operation: Operation;
  inputMode: InputMode;
  passed: boolean;
  coinsEarned: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracy: number;
  avgTimeMs: number;
  bestStreak: number;
}

export interface OperationStat {
  attempted: number;
  correct: number;
  totalTimeMs: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'progression' | 'precision' | 'speed' | 'mastery';
  targetValue: number;
  unitLabel: string;
}

export interface PlayerProfile {
  displayName: string;
  avatarId: string;
  joinedAt: number;
}

export interface UserSettings {
  selectedDifficulty: Difficulty;
  operation: Operation;
  inputMode: InputMode;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  onboardingCompleted: boolean;
}

export interface LifetimeStats {
  version: number;
  profile: PlayerProfile;
  coins: number;
  coinLedger: CoinTransaction[];
  unlockedSetByDifficulty: Record<Difficulty, number>;
  completedSets: Record<Difficulty, Record<number, SetProgressRecord>>;
  unlockedAchievements: Record<string, number>; // achievementId -> timestamp
  totalGames: number;
  totalQuestions: number;
  totalCorrect: number;
  bestScoreByDifficulty: Record<Difficulty, number>;
  bestStreakOverall: number;
  perfectSetsCount: number;
  fastestQuestionMs: number | null;
  operationStats: Record<SpecificOperation, OperationStat>;
  recentSessions: SessionRecord[];
}

export interface SetEvaluationOutcome {
  difficulty: Difficulty;
  setNumber: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  timeoutCount: number;
  accuracy: number;
  passed: boolean;
  score: number;
  avgTimeMs: number;
  bestStreak: number;
  coinsAwarded: number;
  alreadyCompletedBefore: boolean;
  nextSetUnlocked: number;
  newlyUnlockedAchievements: string[];
  mathHeroUnlockedNow: boolean;
  isNewSetBestScore: boolean;
}

export interface MathTrick {
  id: string;
  title: string;
  category: SpecificOperation;
  difficulty: Difficulty;
  summary: string;
  steps: string[];
  examplePrompt: string;
  exampleSolution: string;
}
