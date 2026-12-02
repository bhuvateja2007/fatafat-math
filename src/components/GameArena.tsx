import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Delete,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Challenge,
  Difficulty,
  FeedbackStatus,
  InputMode,
  Operation,
  QuestionResult,
} from '../types/math';
import {
  DIFFICULTY_CONFIGS,
  MIN_CORRECT_TO_PASS,
  OPERATION_LABELS,
  QUESTIONS_PER_SET,
  calculateQuestionScore,
  evaluateNumericAnswer,
  generateSetChallenges,
} from '../utils/challengeEngine';
import { soundEngine } from '../utils/sound';

interface GameArenaProps {
  difficulty: Difficulty;
  setNumber: number;
  operation: Operation;
  inputMode: InputMode;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onToggleSound: () => void;
  onExitToMap: () => void;
  onCommitSetResult: (
    attemptId: string,
    results: QuestionResult[],
    score: number,
    bestStreak: number,
  ) => void;
  onFinishSet: (
    attemptId: string,
    results: QuestionResult[],
    score: number,
    bestStreak: number,
  ) => void;
}

interface ActiveFeedback {
  status: FeedbackStatus;
  pointsEarned: number;
  timeTakenMs: number;
  submittedAnswer: number | null;
  evaluatedCorrectAnswer: number | null; // Strictly null while status === 'idle'
  hint: string | null;
}

const INITIAL_FEEDBACK: ActiveFeedback = {
  status: 'idle',
  pointsEarned: 0,
  timeTakenMs: 0,
  submittedAnswer: null,
  evaluatedCorrectAnswer: null,
  hint: null,
};

export function GameArena({
  difficulty,
  setNumber,
  operation,
  inputMode,
  soundEnabled,
  hapticsEnabled,
  onToggleSound,
  onExitToMap,
  onCommitSetResult,
  onFinishSet,
}: GameArenaProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const timeLimitMs = config.timeLimitSec * 1000;

  // Unique idempotent attempt identifier for this 20-question run
  const attemptIdRef = useRef<string>(
    `attempt-${difficulty}-s${setNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );

  // Generate the 20-question set once on mount
  const attemptSeedRef = useRef<number>(Math.floor(Math.random() * 10000));
  const setChallenges = useMemo<Challenge[]>(
    () =>
      generateSetChallenges(
        difficulty,
        setNumber,
        operation,
        attemptSeedRef.current,
      ),
    [difficulty, setNumber, operation],
  );

  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [keypadValue, setKeypadValue] = useState('');
  const [feedback, setFeedback] = useState<ActiveFeedback>(INITIAL_FEEDBACK);
  const [showExitModal, setShowExitModal] = useState(false);

  const [timeLeftMs, setTimeLeftMs] = useState(timeLimitMs);
  const questionStartRef = useRef<number>(performance.now());
  const pausedAtRef = useRef<number | null>(null);
  const lockedRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const lastUrgentTickSecRef = useRef<number | null>(null);

  const challenge = setChallenges[questionIndex] ?? setChallenges[0];

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const triggerHaptic = useCallback(
    (pattern: number | number[]) => {
      if (!hapticsEnabled) return;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(pattern);
        } catch {
          // Ignore unsupported vibration
        }
      }
    },
    [hapticsEnabled],
  );

  const pendingAdvanceRef = useRef<{
    nextResults: QuestionResult[];
    nextScore: number;
    nextBestStreak: number;
  } | null>(null);

  const advanceToNextQuestion = useCallback(
    (
      nextResults: QuestionResult[],
      nextScore: number,
      nextBestStreak: number,
    ) => {
      pendingAdvanceRef.current = null;
      if (nextResults.length >= QUESTIONS_PER_SET) {
        soundEngine.complete();
        onFinishSet(
          attemptIdRef.current,
          nextResults,
          nextScore,
          nextBestStreak,
        );
        return;
      }

      setQuestionIndex(nextResults.length);
      setKeypadValue('');
      setFeedback(INITIAL_FEEDBACK);
      setTimeLeftMs(timeLimitMs);
      questionStartRef.current = performance.now();
      lastUrgentTickSecRef.current = null;
      lockedRef.current = false;
    },
    [onFinishSet, timeLimitMs],
  );

  const handleAnswerSubmit = useCallback(
    (rawSubmitted: number | string | null, isTimeout = false) => {
      // Prevent duplicate submission from rapid taps, keyboard repeats, or race with timer expiration
      if (lockedRef.current) return;
      lockedRef.current = true;

      const now = performance.now();
      const elapsed = isTimeout
        ? timeLimitMs
        : Math.min(
            timeLimitMs,
            Math.max(80, Math.round(now - questionStartRef.current)),
          );

      const numericSubmitted =
        typeof rawSubmitted === 'number' && Number.isFinite(rawSubmitted)
          ? rawSubmitted
          : typeof rawSubmitted === 'string' && /^-?\d+$/.test(rawSubmitted.trim())
            ? Number(rawSubmitted.trim())
            : null;

      const isCorrect =
        !isTimeout && evaluateNumericAnswer(numericSubmitted, challenge.answer);

      let pointsEarned = 0;
      let nextStreak = streak;
      let nextBestStreak = bestStreak;

      if (isCorrect) {
        nextStreak = streak + 1;
        nextBestStreak = Math.max(bestStreak, nextStreak);
        pointsEarned = calculateQuestionScore({
          difficulty,
          isCorrect: true,
          timeTakenMs: elapsed,
          currentStreak: nextStreak,
        });
        soundEngine.correct(nextStreak);
        triggerHaptic(25);
        setFeedback({
          status: 'correct',
          pointsEarned,
          timeTakenMs: elapsed,
          submittedAnswer: numericSubmitted,
          evaluatedCorrectAnswer: challenge.answer,
          hint: null,
        });
      } else {
        nextStreak = 0;
        soundEngine.wrong();
        triggerHaptic([40, 40, 40]);
        setFeedback({
          status: isTimeout ? 'timeout' : 'wrong',
          pointsEarned: 0,
          timeTakenMs: elapsed,
          submittedAnswer: numericSubmitted,
          evaluatedCorrectAnswer: challenge.answer,
          hint: challenge.hint,
        });
      }

      const nextScore = score + pointsEarned;
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);

      const entry: QuestionResult = {
        challenge,
        userAnswer: numericSubmitted,
        isCorrect,
        isTimeout,
        timeTakenMs: elapsed,
        pointsEarned,
      };
      const nextResults = [...results, entry];
      setResults(nextResults);

      // Immediately persist on the final question so a browser refresh during the
      // feedback transition never loses completion, unlocking, or the +5 coin reward.
      if (nextResults.length >= QUESTIONS_PER_SET) {
        onCommitSetResult(
          attemptIdRef.current,
          nextResults,
          nextScore,
          nextBestStreak,
        );
      }

      pendingAdvanceRef.current = { nextResults, nextScore, nextBestStreak };
      const delayMs = isCorrect ? 600 : 1350;
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        advanceToNextQuestion(nextResults, nextScore, nextBestStreak);
      }, delayMs);
    },
    [
      advanceToNextQuestion,
      bestStreak,
      challenge,
      difficulty,
      onCommitSetResult,
      results,
      score,
      streak,
      timeLimitMs,
      triggerHaptic,
    ],
  );

  // Pause both countdown timer and pending transition timeout while exit confirmation dialog is open
  const handleOpenExitModal = useCallback(() => {
    if (showExitModal) return;
    pausedAtRef.current = performance.now();
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setShowExitModal(true);
  }, [showExitModal]);

  const handleCancelExitModal = useCallback(() => {
    if (pausedAtRef.current !== null) {
      const pausedDuration = performance.now() - pausedAtRef.current;
      questionStartRef.current += pausedDuration;
      pausedAtRef.current = null;
    }
    setShowExitModal(false);
    if (pendingAdvanceRef.current) {
      const { nextResults, nextScore, nextBestStreak } = pendingAdvanceRef.current;
      advanceToNextQuestion(nextResults, nextScore, nextBestStreak);
    }
  }, [advanceToNextQuestion]);

  // Synchronized RAF timer loop
  useEffect(() => {
    if (feedback.status !== 'idle' || showExitModal) return;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - questionStartRef.current;
      const remaining = Math.max(0, timeLimitMs - elapsed);
      setTimeLeftMs(remaining);

      const wholeSecLeft = Math.ceil(remaining / 1000);
      if (
        remaining > 0 &&
        remaining <= 2500 &&
        lastUrgentTickSecRef.current !== wholeSecLeft
      ) {
        lastUrgentTickSecRef.current = wholeSecLeft;
        soundEngine.tickUrgent();
      }

      if (remaining <= 0) {
        handleAnswerSubmit(null, true);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [feedback.status, handleAnswerSubmit, showExitModal, timeLimitMs]);

  // Keyboard bindings for 4-Choice (1-4) and Keypad (0-9, Backspace, Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitModal) {
          handleCancelExitModal();
        } else {
          handleOpenExitModal();
        }
        return;
      }

      if (lockedRef.current || showExitModal) return;
      // Guard against key-hold auto-repeat submitting across adjacent questions
      if (e.repeat) return;

      if (inputMode === 'choices') {
        if (e.key >= '1' && e.key <= '4') {
          const idx = Number(e.key) - 1;
          const choice = challenge.choices[idx];
          if (choice !== undefined) {
            e.preventDefault();
            handleAnswerSubmit(choice, false);
          }
        }
      } else {
        if (e.key >= '0' && e.key <= '9') {
          e.preventDefault();
          soundEngine.tap();
          setKeypadValue((prev) => (prev.length < 6 ? prev + e.key : prev));
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          soundEngine.tap();
          setKeypadValue((prev) => prev.slice(0, -1));
        } else if (e.key === 'Enter' && keypadValue.length > 0) {
          e.preventDefault();
          handleAnswerSubmit(keypadValue, false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    challenge.choices,
    handleAnswerSubmit,
    handleCancelExitModal,
    handleOpenExitModal,
    inputMode,
    keypadValue,
    showExitModal,
  ]);

  const progressRatio = Math.max(0, Math.min(1, timeLeftMs / timeLimitMs));
  const secondsDisplay = (timeLeftMs / 1000).toFixed(1);
  const isUrgent = timeLeftMs <= 2500;
  const correctSoFar = results.filter((r) => r.isCorrect).length;
  const streakMultiplier =
    1 + Math.min(4, Math.floor(Math.max(0, streak - 1) / 3)) * 0.25;

  const cardBorderClass =
    feedback.status === 'correct'
      ? 'border-[#30D158]'
      : feedback.status === 'wrong' || feedback.status === 'timeout'
        ? 'border-[#FF453A] animate-shake'
        : 'border-[#333333]';

  // Strictly never reveal the answer while feedback.status === 'idle'
  const rhsDisplay =
    feedback.status === 'idle'
      ? inputMode === 'keypad'
        ? keypadValue || '?'
        : '?'
      : String(feedback.evaluatedCorrectAnswer ?? '?');

  return (
    <div className="min-h-screen w-full bg-[#090909] text-white flex flex-col justify-between px-5 py-4 md:py-7">
      {/* Top Gameplay HUD */}
      <header className="max-w-3xl w-full mx-auto flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleOpenExitModal}
            className="min-h-[44px] px-3 py-2 -ml-2 rounded-[10px] text-xs sm:text-sm font-semibold text-[#A1A1A1] hover:text-white hover:bg-[#171717] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Exit Set</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-semibold text-[#A1A1A1] tabular-nums whitespace-nowrap">
            <span className="text-[#F6D928]">
              {config.label} Set #{setNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-white">
              Q {questionIndex + 1} / {QUESTIONS_PER_SET}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-[#30D158]">
              {correctSoFar}/{MIN_CORRECT_TO_PASS} to pass
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="font-mono text-base font-bold text-white tabular-nums leading-tight">
                {score.toLocaleString()}
              </div>
              <div className="text-[11px] font-semibold text-[#F6D928] tabular-nums">
                {streak > 0
                  ? `${streak} streak · ${streakMultiplier.toFixed(2).replace(/\.00$/, '')}x`
                  : `${correctSoFar} correct`}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="min-h-[42px] min-w-[42px] rounded-[10px] bg-[#171717] border border-[#333333] flex items-center justify-center text-[#A1A1A1] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#F6D928]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* 20-Segment Set Progress Bar */}
        <div
          className="grid grid-cols-20 gap-1"
          aria-label={`Set progress: ${results.length} of ${QUESTIONS_PER_SET} answered`}
        >
          {Array.from({ length: QUESTIONS_PER_SET }).map((_, i) => {
            const res = results[i];
            const isCurrent = i === questionIndex && !res;
            let barColor = 'bg-[#222222]';
            if (res) {
              barColor = res.isCorrect ? 'bg-[#30D158]' : 'bg-[#FF453A]';
            } else if (isCurrent) {
              barColor = 'bg-[#F6D928]';
            }
            return (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-colors ${barColor}`}
              />
            );
          })}
        </div>

        {/* Synchronized Question Timer Bar */}
        <div className="flex items-center gap-3">
          <div className="h-2.5 flex-1 rounded-full bg-[#222222] overflow-hidden">
            <div
              className={`h-full rounded-full transition-colors duration-100 ${
                isUrgent ? 'bg-[#FF453A]' : 'bg-[#F6D928]'
              }`}
              style={{ width: `${progressRatio * 100}%` }}
            />
          </div>
          <span
            className={`font-mono text-sm font-bold tabular-nums w-12 text-right ${
              isUrgent ? 'text-[#FF453A]' : 'text-white'
            }`}
          >
            {secondsDisplay}s
          </span>
        </div>
      </header>

      {/* Responsive Equation + Answer Controls Container (stacks on portrait/desktop, side-by-side on compact mobile landscape) */}
      <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col justify-between [@media(max-height:500px)_and_(orientation:landscape)]:grid [@media(max-height:500px)_and_(orientation:landscape)]:grid-cols-12 [@media(max-height:500px)_and_(orientation:landscape)]:items-center [@media(max-height:500px)_and_(orientation:landscape)]:gap-4">
        {/* Main Equation & Feedback Surface */}
        <main className="w-full my-auto py-3 [@media(max-height:500px)_and_(orientation:landscape)]:col-span-7 [@media(max-height:500px)_and_(orientation:landscape)]:py-1">
          <div
            className={`bg-[#171717] border ${cardBorderClass} rounded-[20px] px-5 py-6 sm:py-8 md:py-11 [@media(max-height:500px)_and_(orientation:landscape)]:py-4 flex flex-col items-center justify-center text-center gap-4 [@media(max-height:500px)_and_(orientation:landscape)]:gap-2 transition-colors duration-150`}
          >
            <span className="text-xs font-semibold text-[#A1A1A1] tracking-wide uppercase">
              {OPERATION_LABELS[challenge.operation]} · Question #{questionIndex + 1}
            </span>

            <div
              className="font-mono text-[36px] leading-[42px] sm:text-[48px] sm:leading-[54px] md:text-[56px] md:leading-[62px] [@media(max-height:500px)_and_(orientation:landscape)]:text-[32px] [@media(max-height:500px)_and_(orientation:landscape)]:leading-[36px] font-bold tracking-tight text-white tabular-nums select-none"
              aria-live="polite"
            >
              {challenge.expression}{' '}
              <span className="text-[#A1A1A1]">=</span>{' '}
              <span
                className={
                  feedback.status === 'correct'
                    ? 'text-[#30D158]'
                    : feedback.status === 'wrong' || feedback.status === 'timeout'
                      ? 'text-[#FF453A]'
                      : 'text-[#F6D928]'
                }
              >
                {rhsDisplay}
              </span>
            </div>

            {/* Dedicated Feedback Banner Area (Screens 10, 11, 12) */}
            <div className="min-h-[44px] w-full max-w-lg flex items-center justify-center">
              {feedback.status === 'correct' && (
                <div
                  role="status"
                  className="w-full px-4 py-2.5 rounded-[12px] bg-[#122B1A] border border-[#30D158] text-[#30D158] text-xs sm:text-sm font-bold flex items-center justify-between gap-3 animate-surface-enter"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Correct Answer</span>
                  </span>
                  <span className="font-mono tabular-nums">
                    +{feedback.pointsEarned} pts · {(feedback.timeTakenMs / 1000).toFixed(2)}s
                  </span>
                </div>
              )}

              {feedback.status === 'wrong' && (
                <div
                  role="status"
                  className="w-full px-4 py-2.5 rounded-[12px] bg-[#2C1312] border border-[#FF453A] text-[#FF6961] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 animate-surface-enter text-left"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Incorrect (You answered {feedback.submittedAnswer}) · Answer:{' '}
                      {feedback.evaluatedCorrectAnswer}
                    </span>
                  </span>
                  {feedback.hint && (
                    <span className="text-xs text-white/80"> {feedback.hint}</span>
                  )}
                </div>
              )}

              {feedback.status === 'timeout' && (
                <div
                  role="status"
                  className="w-full px-4 py-2.5 rounded-[12px] bg-[#2C1312] border border-[#FF453A] text-[#FF6961] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 animate-surface-enter text-left"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Time Expired ({config.timeLimitSec}s) · Answer:{' '}
                      {feedback.evaluatedCorrectAnswer}
                    </span>
                  </span>
                  {feedback.hint && (
                    <span className="text-xs text-white/80"> {feedback.hint}</span>
                  )}
                </div>
              )}

              {feedback.status === 'idle' && (
                <span className="text-xs text-[#A1A1A1]">
                  {inputMode === 'choices'
                    ? 'Select the correct value below or press keys 1–4'
                    : 'Enter your answer on the keypad and press Submit'}
                </span>
              )}
            </div>
          </div>
        </main>

        {/* Bottom Thumb-Zone Answer Controls */}
        <section
          aria-label="Answer controls"
          className="w-full pb-2 [@media(max-height:500px)_and_(orientation:landscape)]:col-span-5 [@media(max-height:500px)_and_(orientation:landscape)]:pb-0"
        >
          {inputMode === 'choices' ? (
            <div className="grid grid-cols-2 gap-3 md:gap-4 [@media(max-height:500px)_and_(orientation:landscape)]:gap-2">
              {challenge.choices.map((choice, idx) => {
                const isPostSubmit = feedback.status !== 'idle';
                const isChosen =
                  isPostSubmit && feedback.submittedAnswer === choice;
                const isCorrectChoice =
                  isPostSubmit && choice === feedback.evaluatedCorrectAnswer;

                let btnStyle =
                  'bg-[#171717] border-[#333333] text-white hover:bg-[#222222] hover:border-[#8E8E93]';
                if (isPostSubmit) {
                  if (isCorrectChoice) {
                    btnStyle = 'bg-[#122B1A] border-[#30D158] text-[#30D158]';
                  } else if (isChosen) {
                    btnStyle = 'bg-[#2C1312] border-[#FF453A] text-[#FF6961]';
                  } else {
                    btnStyle =
                      'bg-[#171717] border-[#262626] text-[#A1A1A1] opacity-50';
                  }
                }

                return (
                  <button
                    key={`${challenge.id}-opt-${idx}`}
                    type="button"
                    disabled={isPostSubmit}
                    onClick={() => handleAnswerSubmit(choice, false)}
                    className={`relative min-h-[70px] md:min-h-[80px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[56px] px-4 py-3 rounded-[16px] border font-mono text-2xl md:text-[28px] [@media(max-height:500px)_and_(orientation:landscape)]:text-xl font-bold tabular-nums flex items-center justify-center transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#F6D928] ${btnStyle}`}
                  >
                    <span className="hidden sm:inline-block absolute left-3.5 top-2.5 text-[11px] font-sans font-semibold text-[#8E8E93]">
                      {idx + 1}
                    </span>
                    <span>{choice}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-w-sm mx-auto grid grid-cols-3 gap-2.5 [@media(max-height:500px)_and_(orientation:landscape)]:gap-1.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={feedback.status !== 'idle'}
                  onClick={() => {
                    soundEngine.tap();
                    setKeypadValue((prev) =>
                      prev.length < 6 ? prev + digit : prev,
                    );
                  }}
                  className="min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] font-mono text-xl [@media(max-height:500px)_and_(orientation:landscape)]:text-base font-bold text-white active:scale-[0.97] transition-all focus-visible:outline-2 focus-visible:outline-[#F6D928]"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                disabled={feedback.status !== 'idle'}
                onClick={() => {
                  soundEngine.tap();
                  setKeypadValue((prev) => prev.slice(0, -1));
                }}
                aria-label="Backspace"
                className="min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white flex items-center justify-center active:scale-[0.97] transition-all focus-visible:outline-2 focus-visible:outline-[#F6D928]"
              >
                <Delete className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={feedback.status !== 'idle'}
                onClick={() => {
                  soundEngine.tap();
                  setKeypadValue((prev) => (prev.length < 6 ? prev + '0' : prev));
                }}
                className="min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] font-mono text-xl [@media(max-height:500px)_and_(orientation:landscape)]:text-base font-bold text-white active:scale-[0.97] transition-all focus-visible:outline-2 focus-visible:outline-[#F6D928]"
              >
                0
              </button>

              <button
                type="button"
                disabled={feedback.status !== 'idle' || keypadValue.length === 0}
                onClick={() => handleAnswerSubmit(keypadValue, false)}
                className="min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#F6D928] disabled:opacity-40 text-[#090909] font-bold text-base [@media(max-height:500px)_and_(orientation:landscape)]:text-xs flex items-center justify-center active:scale-[0.97] transition-all focus-visible:outline-2 focus-visible:outline-white"
              >
                Submit
              </button>
            </div>
          )}
        </section>
      </div>

      {/* In-App Exit Confirmation Dialog (Replaces browser confirm) */}
      {showExitModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-set-title"
        >
          <div className="w-full max-w-sm rounded-[20px] bg-[#171717] border border-[#333333] p-6 flex flex-col gap-5 animate-surface-enter">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#222222] border border-[#333333] flex items-center justify-center shrink-0">
                <AlertTriangle
                  className="w-5 h-5 text-[#F6D928]"
                  aria-hidden="true"
                />
              </div>
              <div className="flex flex-col gap-1">
                <h2 id="exit-set-title" className="text-lg font-bold text-white">
                  Leave Set #{setNumber}?
                </h2>
                <p className="text-xs text-[#A1A1A1] leading-relaxed">
                  You are on question {questionIndex + 1} of {QUESTIONS_PER_SET}. Leaving now will discard this attempt without saving progress.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCancelExitModal}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-xs"
              >
                Resume Set
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-xs"
              >
                Exit to Map
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
