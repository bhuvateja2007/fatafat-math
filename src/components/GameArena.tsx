import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Delete,
  Pause,
  Timer,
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
  PausedGameSession,
  clearActiveSession,
  saveActiveSession,
} from '../utils/activeSessionStorage';
import {
  DIFFICULTY_CONFIGS,
  MIN_CORRECT_TO_PASS,
  OPERATION_LABELS,
  QUESTIONS_PER_SET,
  calculateQuestionScore,
  evaluateNumericAnswer,
  generateSetChallenges,
} from '../utils/challengeEngine';
import { MonotonicQuestionTimer } from '../utils/questionTimer';
import { soundEngine } from '../utils/sound';

interface GameArenaProps {
  difficulty: Difficulty;
  setNumber: number;
  operation: Operation;
  inputMode: InputMode;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  resumedSession?: PausedGameSession | null;
  onToggleSound: () => void;
  onPauseAndLeave: (snapshot: PausedGameSession) => void;
  onDiscardAndExit: () => void;
  onRegisterPauseCapture?: (
    captureFn: (() => PausedGameSession | null) | null,
  ) => void;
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
  resumedSession,
  onToggleSound,
  onPauseAndLeave,
  onDiscardAndExit,
  onRegisterPauseCapture,
  onCommitSetResult,
  onFinishSet,
}: GameArenaProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const timeLimitMs = config.timeLimitSec * 1000;

  const hasValidResume = Boolean(
    resumedSession &&
      resumedSession.difficulty === difficulty &&
      resumedSession.setNumber === setNumber &&
      resumedSession.challenges.length === QUESTIONS_PER_SET &&
      resumedSession.questionIndex < QUESTIONS_PER_SET,
  );

  const initialRemainingMs = hasValidResume
    ? Math.max(100, Math.min(timeLimitMs, resumedSession!.remainingMs))
    : timeLimitMs;
  const initialSecondsText = `${(initialRemainingMs / 1000).toFixed(1)}s`;

  // Unique idempotent attempt identifier for this 20-question run
  const attemptIdRef = useRef<string>(
    hasValidResume
      ? resumedSession!.attemptId
      : `attempt-${difficulty}-s${setNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );

  // Preserve exact 20-question set when resuming, or generate once on fresh mount
  const attemptSeedRef = useRef<number>(Math.floor(Math.random() * 10000));
  const setChallenges = useMemo<Challenge[]>(
    () =>
      hasValidResume
        ? resumedSession!.challenges
        : generateSetChallenges(
            difficulty,
            setNumber,
            operation,
            attemptSeedRef.current,
          ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, setNumber, operation],
  );

  const [questionIndex, setQuestionIndex] = useState(
    hasValidResume ? resumedSession!.questionIndex : 0,
  );
  const [score, setScore] = useState(hasValidResume ? resumedSession!.score : 0);
  const [streak, setStreak] = useState(hasValidResume ? resumedSession!.streak : 0);
  const [bestStreak, setBestStreak] = useState(
    hasValidResume ? resumedSession!.bestStreak : 0,
  );
  const [results, setResults] = useState<QuestionResult[]>(
    hasValidResume ? resumedSession!.results : [],
  );
  const [keypadValue, setKeypadValue] = useState('');
  const [feedback, setFeedback] = useState<ActiveFeedback>(INITIAL_FEEDBACK);
  const [showExitModal, setShowExitModal] = useState(false);

  // Urgent state only transitions once per question (when remaining <= 2.5s)
  // avoiding 60fps full-tree React re-renders on low-end mobile devices (e.g. OPPO A55).
  const [isUrgent, setIsUrgent] = useState(initialRemainingMs <= 2500);
  const isUrgentRef = useRef(initialRemainingMs <= 2500);

  // Direct DOM refs for GPU-composited timer bar and 10Hz tabular text updates
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);
  const lastRenderedTenthsRef = useRef<string>(initialSecondsText);

  // Lifecycle & single-timer guards
  const isMountedRef = useRef(true);
  const lockedRef = useRef(false);
  const showExitModalRef = useRef(false);
  const feedbackStatusRef = useRef<FeedbackStatus>('idle');
  const advanceTimerRef = useRef<number | null>(null);
  const lastUrgentTickSecRef = useRef<number | null>(null);
  const timerRef = useRef<MonotonicQuestionTimer | null>(null);
  const remainingMsRef = useRef<number>(initialRemainingMs);
  const isFirstQuestionMountRef = useRef(true);

  // Latest state mirror ref for synchronous pause snapshot capture (visibilitychange/pagehide/popstate)
  const latestStateRef = useRef({
    questionIndex,
    score,
    streak,
    bestStreak,
    results,
  });
  latestStateRef.current = {
    questionIndex,
    score,
    streak,
    bestStreak,
    results,
  };
  showExitModalRef.current = showExitModal;
  feedbackStatusRef.current = feedback.status;

  const challenge = setChallenges[questionIndex] ?? setChallenges[0];

  const pendingAdvanceRef = useRef<{
    nextResults: QuestionResult[];
    nextScore: number;
    nextBestStreak: number;
    nextStreak: number;
  } | null>(null);

  const syncTimerDom = useCallback(
    (remainingMs: number) => {
      const clamped = Math.max(0, Math.min(timeLimitMs, remainingMs));
      remainingMsRef.current = clamped;
      const ratio = timeLimitMs > 0 ? clamped / timeLimitMs : 0;

      if (timerBarRef.current) {
        timerBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      const nextText = `${(clamped / 1000).toFixed(1)}s`;
      if (
        timerTextRef.current &&
        lastRenderedTenthsRef.current !== nextText
      ) {
        lastRenderedTenthsRef.current = nextText;
        timerTextRef.current.textContent = nextText;
      }
    },
    [timeLimitMs],
  );

  const buildPausedSnapshot = useCallback((): PausedGameSession | null => {
    // Pause active timer first so remainingMs is frozen and exact
    const frozenRemaining = timerRef.current
      ? timerRef.current.pause()
      : remainingMsRef.current;

    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    // If paused during post-answer feedback delay, preserve the next unanswered question with full time
    if (pendingAdvanceRef.current) {
      const { nextResults, nextScore, nextBestStreak, nextStreak } =
        pendingAdvanceRef.current;
      if (nextResults.length >= QUESTIONS_PER_SET) {
        clearActiveSession();
        return null;
      }
      return {
        attemptId: attemptIdRef.current,
        difficulty,
        setNumber,
        operation,
        inputMode,
        challenges: setChallenges,
        questionIndex: nextResults.length,
        score: nextScore,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        results: nextResults,
        remainingMs: timeLimitMs,
        savedAt: Date.now(),
      };
    }

    const snap = latestStateRef.current;
    if (snap.results.length >= QUESTIONS_PER_SET || snap.questionIndex >= QUESTIONS_PER_SET) {
      clearActiveSession();
      return null;
    }

    return {
      attemptId: attemptIdRef.current,
      difficulty,
      setNumber,
      operation,
      inputMode,
      challenges: setChallenges,
      questionIndex: snap.questionIndex,
      score: snap.score,
      streak: snap.streak,
      bestStreak: snap.bestStreak,
      results: snap.results,
      remainingMs: Math.max(100, Math.round(frozenRemaining)),
      savedAt: Date.now(),
    };
  }, [difficulty, inputMode, operation, setChallenges, setNumber, timeLimitMs]);

  // Register synchronous pause-capture callback for parent route/popstate navigation
  useEffect(() => {
    onRegisterPauseCapture?.(buildPausedSnapshot);
    return () => {
      onRegisterPauseCapture?.(null);
    };
  }, [buildPausedSnapshot, onRegisterPauseCapture]);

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

  const advanceToNextQuestion = useCallback(
    (
      nextResults: QuestionResult[],
      nextScore: number,
      nextBestStreak: number,
    ) => {
      if (!isMountedRef.current) return;
      pendingAdvanceRef.current = null;
      if (nextResults.length >= QUESTIONS_PER_SET) {
        timerRef.current?.stop();
        clearActiveSession();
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
      isUrgentRef.current = false;
      setIsUrgent(false);
      lastUrgentTickSecRef.current = null;
      remainingMsRef.current = timeLimitMs;
      syncTimerDom(timeLimitMs);
      lockedRef.current = false;
    },
    [onFinishSet, syncTimerDom, timeLimitMs],
  );

  const handleAnswerSubmit = useCallback(
    (rawSubmitted: number | string | null, isTimeout = false) => {
      // Prevent duplicate submission or stale submission after unmount/navigation
      if (!isMountedRef.current || lockedRef.current) return;
      lockedRef.current = true;

      // Stop countdown immediately on answer submission or timeout
      const remainingAtStop = timerRef.current
        ? timerRef.current.stop()
        : remainingMsRef.current;

      const elapsed = isTimeout
        ? timeLimitMs
        : Math.min(
            timeLimitMs,
            Math.max(80, Math.round(timeLimitMs - remainingAtStop)),
          );

      if (isTimeout) {
        syncTimerDom(0);
      } else {
        syncTimerDom(remainingAtStop);
      }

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
        clearActiveSession();
        onCommitSetResult(
          attemptIdRef.current,
          nextResults,
          nextScore,
          nextBestStreak,
        );
      } else {
        // Persist in-progress checkpoint for the next question in case the app reloads offline
        saveActiveSession({
          attemptId: attemptIdRef.current,
          difficulty,
          setNumber,
          operation,
          inputMode,
          challenges: setChallenges,
          questionIndex: nextResults.length,
          score: nextScore,
          streak: nextStreak,
          bestStreak: nextBestStreak,
          results: nextResults,
          remainingMs: timeLimitMs,
          savedAt: Date.now(),
        });
      }

      pendingAdvanceRef.current = {
        nextResults,
        nextScore,
        nextBestStreak,
        nextStreak,
      };
      const delayMs = isCorrect ? 600 : 1350;
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        if (!isMountedRef.current) return;
        advanceToNextQuestion(nextResults, nextScore, nextBestStreak);
      }, delayMs);
    },
    [
      advanceToNextQuestion,
      bestStreak,
      challenge,
      difficulty,
      inputMode,
      onCommitSetResult,
      operation,
      results,
      score,
      setChallenges,
      setNumber,
      streak,
      syncTimerDom,
      timeLimitMs,
      triggerHaptic,
    ],
  );

  // Ref mirror of latest submit handler so the single monotonic timer never recreates loops mid-question
  const handleAnswerSubmitRef = useRef(handleAnswerSubmit);
  handleAnswerSubmitRef.current = handleAnswerSubmit;

  // Create and manage the single MonotonicQuestionTimer for each questionIndex
  useEffect(() => {
    const startRemaining = isFirstQuestionMountRef.current
      ? initialRemainingMs
      : timeLimitMs;
    isFirstQuestionMountRef.current = false;

    const timer = new MonotonicQuestionTimer({
      durationMs: timeLimitMs,
      initialRemainingMs: startRemaining,
      onTick: (remaining) => {
        if (!isMountedRef.current) return;
        syncTimerDom(remaining);

        if (remaining <= 2500 && !isUrgentRef.current) {
          isUrgentRef.current = true;
          setIsUrgent(true);
        }

        const wholeSecLeft = Math.ceil(remaining / 1000);
        if (
          remaining > 0 &&
          remaining <= 2500 &&
          lastUrgentTickSecRef.current !== wholeSecLeft
        ) {
          lastUrgentTickSecRef.current = wholeSecLeft;
          soundEngine.tickUrgent();
        }
      },
      onExpire: () => {
        if (!isMountedRef.current || lockedRef.current) return;
        handleAnswerSubmitRef.current(null, true);
      },
    });

    timerRef.current = timer;
    syncTimerDom(startRemaining);

    // Only start ticking if the tab is currently visible and exit modal is closed
    if (
      typeof document === 'undefined' ||
      document.visibilityState === 'visible'
    ) {
      if (!showExitModalRef.current && feedbackStatusRef.current === 'idle') {
        timer.start(startRemaining);
      }
    } else {
      // Tab started hidden: hold in paused state with exact startRemaining preserved
      timer.start(startRemaining);
      timer.pause();
    }

    return () => {
      timer.stop();
      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
    // Intentionally scoped to questionIndex + timeLimitMs so one timer runs per question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIndex, timeLimitMs, syncTimerDom]);

  // Browser visibilitychange, pagehide/pageshow, and mobile Page Lifecycle freeze/resume handling
  useEffect(() => {
    const pauseForBackground = () => {
      if (!isMountedRef.current) return;
      const snapshot = buildPausedSnapshot();
      if (snapshot) {
        saveActiveSession(snapshot);
      }
    };

    const resumeFromForeground = () => {
      if (!isMountedRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      if (showExitModalRef.current) return;

      if (pendingAdvanceRef.current && advanceTimerRef.current === null) {
        const { nextResults, nextScore, nextBestStreak } = pendingAdvanceRef.current;
        advanceToNextQuestion(nextResults, nextScore, nextBestStreak);
        return;
      }

      if (feedbackStatusRef.current === 'idle' && !lockedRef.current) {
        timerRef.current?.resume();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        pauseForBackground();
      } else {
        resumeFromForeground();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', pauseForBackground);
    window.addEventListener('pageshow', resumeFromForeground);
    document.addEventListener('freeze', pauseForBackground);
    document.addEventListener('resume', resumeFromForeground);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', pauseForBackground);
      window.removeEventListener('pageshow', resumeFromForeground);
      document.removeEventListener('freeze', pauseForBackground);
      document.removeEventListener('resume', resumeFromForeground);
    };
  }, [advanceToNextQuestion, buildPausedSnapshot]);

  // Guaranteed cleanup on unmount so zero stale callbacks or background timers can survive
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      timerRef.current?.stop();
      timerRef.current = null;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
    };
  }, []);

  // Pause both countdown timer and pending transition timeout while exit confirmation dialog is open
  const handleOpenExitModal = useCallback(() => {
    if (showExitModal) return;
    timerRef.current?.pause();
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setShowExitModal(true);
  }, [showExitModal]);

  const handleCancelExitModal = useCallback(() => {
    setShowExitModal(false);
    if (pendingAdvanceRef.current) {
      const { nextResults, nextScore, nextBestStreak } = pendingAdvanceRef.current;
      advanceToNextQuestion(nextResults, nextScore, nextBestStreak);
      return;
    }
    if (feedbackStatusRef.current === 'idle' && !lockedRef.current) {
      timerRef.current?.resume();
    }
  }, [advanceToNextQuestion]);

  const handlePauseAndExitClick = useCallback(() => {
    const snapshot = buildPausedSnapshot();
    timerRef.current?.stop();
    if (snapshot) {
      saveActiveSession(snapshot);
      onPauseAndLeave(snapshot);
    } else {
      clearActiveSession();
      onDiscardAndExit();
    }
  }, [buildPausedSnapshot, onDiscardAndExit, onPauseAndLeave]);

  const handleDiscardExitClick = useCallback(() => {
    timerRef.current?.stop();
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    clearActiveSession();
    onDiscardAndExit();
  }, [onDiscardAndExit]);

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
    <div className="flex-1 min-h-0 w-full bg-[#090909] text-white flex flex-col justify-between px-3.5 min-[360px]:px-5 py-3.5 sm:py-5 md:py-7">
      {/* Top Gameplay HUD */}
      <header className="max-w-3xl w-full mx-auto flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleOpenExitModal}
            className="min-h-[44px] px-2.5 sm:px-3 py-2 -ml-1.5 sm:-ml-2 rounded-[10px] text-xs sm:text-sm font-semibold text-[#A1A1A1] hover:text-white hover:bg-[#171717] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Exit Set</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-semibold text-[#A1A1A1] tabular-nums whitespace-nowrap">
            <span className="text-[#F6D928]">
              {config.label} #{setNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-white">
              Q{questionIndex + 1}/{QUESTIONS_PER_SET}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-[#30D158]">
              {correctSoFar}/{MIN_CORRECT_TO_PASS} to pass
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="text-right">
              <div className="font-mono text-sm sm:text-base font-bold text-white tabular-nums leading-tight">
                {score.toLocaleString()}
              </div>
              <div className="text-[10.5px] sm:text-[11px] font-semibold text-[#F6D928] tabular-nums">
                {streak > 0
                  ? `${streak} streak · ${streakMultiplier.toFixed(2).replace(/\.00$/, '')}x`
                  : `${correctSoFar} correct`}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="min-h-[44px] min-w-[44px] rounded-[10px] bg-[#171717] border border-[#333333] flex items-center justify-center text-[#A1A1A1] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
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

        {/* GPU-Composited Question Timer Bar + Zero-Shift Tabular Readout Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="h-3 flex-1 rounded-full bg-[#222222] overflow-hidden p-0.5 border border-[#333333]/60">
            <div
              ref={timerBarRef}
              className={`h-full w-full rounded-full origin-left will-change-transform transition-colors duration-150 ${
                isUrgent ? 'bg-[#FF453A]' : 'bg-[#F6D928]'
              }`}
              style={{ transform: 'scaleX(1)' }}
            />
          </div>

          <div
            className={`min-w-[74px] px-2.5 py-1 rounded-[8px] border inline-flex items-center justify-end gap-1 font-mono text-xs sm:text-sm font-bold tabular-nums shrink-0 transition-colors ${
              isUrgent
                ? 'bg-[#2C1312] border-[#FF453A] text-[#FF6961]'
                : 'bg-[#171717] border-[#333333] text-white'
            }`}
            aria-label="Question countdown timer"
          >
            <Timer
              className={`w-3.5 h-3.5 shrink-0 ${
                isUrgent ? 'text-[#FF6961]' : 'text-[#F6D928]'
              }`}
              aria-hidden="true"
            />
            <span ref={timerTextRef} className="inline-block w-[42px] text-right">
              {initialSecondsText}
            </span>
          </div>
        </div>
      </header>

      {/* Responsive Equation + Answer Controls Container (stacks on portrait/desktop, side-by-side on compact mobile landscape) */}
      <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col justify-between [@media(max-height:500px)_and_(orientation:landscape)]:grid [@media(max-height:500px)_and_(orientation:landscape)]:grid-cols-12 [@media(max-height:500px)_and_(orientation:landscape)]:items-center [@media(max-height:500px)_and_(orientation:landscape)]:gap-4">
        {/* Main Equation & Feedback Surface */}
        <main className="w-full my-auto py-2.5 sm:py-3 [@media(max-height:500px)_and_(orientation:landscape)]:col-span-7 [@media(max-height:500px)_and_(orientation:landscape)]:py-1">
          <div
            className={`bg-[#171717] border ${cardBorderClass} rounded-[20px] px-4 sm:px-6 py-5 sm:py-8 md:py-11 [@media(max-height:500px)_and_(orientation:landscape)]:py-3.5 flex flex-col items-center justify-center text-center gap-3.5 sm:gap-4 [@media(max-height:500px)_and_(orientation:landscape)]:gap-2 transition-colors duration-150`}
          >
            <span className="text-xs font-semibold text-[#A1A1A1] tracking-wide uppercase">
              {OPERATION_LABELS[challenge.operation]} · Question #{questionIndex + 1}
            </span>

            <div
              className="font-mono text-[clamp(1.85rem,6.8vw,3.5rem)] leading-[1.15] [@media(max-height:500px)_and_(orientation:landscape)]:text-[30px] [@media(max-height:500px)_and_(orientation:landscape)]:leading-[34px] font-bold tracking-tight text-white tabular-nums select-none break-words max-w-full"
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
                  className="w-full px-3.5 sm:px-4 py-2.5 rounded-[12px] bg-[#122B1A] border border-[#30D158] text-[#30D158] text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 animate-surface-enter"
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
                  className="w-full px-3.5 sm:px-4 py-2.5 rounded-[12px] bg-[#2C1312] border border-[#FF453A] text-[#FF6961] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 animate-surface-enter text-left"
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
                  className="w-full px-3.5 sm:px-4 py-2.5 rounded-[12px] bg-[#2C1312] border border-[#FF453A] text-[#FF6961] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 animate-surface-enter text-left"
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
          className="w-full pb-1 sm:pb-2 [@media(max-height:500px)_and_(orientation:landscape)]:col-span-5 [@media(max-height:500px)_and_(orientation:landscape)]:pb-0"
        >
          {inputMode === 'choices' ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:gap-4 [@media(max-height:500px)_and_(orientation:landscape)]:gap-2">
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
                    className={`relative min-h-[66px] sm:min-h-[72px] md:min-h-[80px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[54px] px-3.5 sm:px-4 py-3 rounded-[16px] border font-mono text-xl sm:text-2xl md:text-[28px] [@media(max-height:500px)_and_(orientation:landscape)]:text-xl font-bold tabular-nums flex items-center justify-center transition-colors duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#F6D928] ${btnStyle}`}
                  >
                    <span className="hidden sm:inline-block absolute left-3.5 top-2.5 text-[11px] font-sans font-semibold text-[#8E8E93]">
                      {idx + 1}
                    </span>
                    <span>{choice}</span>
                    {isPostSubmit && isCorrectChoice && (
                      <Check
                        className="w-4 h-4 text-[#30D158] absolute right-3.5 top-3"
                        aria-label="Correct option"
                      />
                    )}
                    {isPostSubmit && isChosen && !isCorrectChoice && (
                      <X
                        className="w-4 h-4 text-[#FF6961] absolute right-3.5 top-3"
                        aria-label="Incorrect selection"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-w-sm mx-auto grid grid-cols-3 gap-2 sm:gap-2.5 [@media(max-height:500px)_and_(orientation:landscape)]:gap-1.5">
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
                  className="min-h-[52px] sm:min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] font-mono text-xl [@media(max-height:500px)_and_(orientation:landscape)]:text-base font-bold text-white active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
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
                className="min-h-[52px] sm:min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white flex items-center justify-center active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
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
                className="min-h-[52px] sm:min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] font-mono text-xl [@media(max-height:500px)_and_(orientation:landscape)]:text-base font-bold text-white active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
              >
                0
              </button>

              <button
                type="button"
                disabled={feedback.status !== 'idle' || keypadValue.length === 0}
                onClick={() => handleAnswerSubmit(keypadValue, false)}
                className="min-h-[52px] sm:min-h-[54px] [@media(max-height:500px)_and_(orientation:landscape)]:min-h-[44px] rounded-[12px] bg-[#F6D928] disabled:opacity-40 text-[#090909] font-bold text-sm sm:text-base [@media(max-height:500px)_and_(orientation:landscape)]:text-xs flex items-center justify-center active:scale-[0.97] transition-colors focus-visible:outline-2 focus-visible:outline-white"
              >
                Submit
              </button>
            </div>
          )}
        </section>
      </div>

      {/* In-App Pause & Exit Dialog (Replaces browser confirm) */}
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
                <Pause
                  className="w-5 h-5 text-[#F6D928]"
                  aria-hidden="true"
                />
              </div>
              <div className="flex flex-col gap-1">
                <h2 id="exit-set-title" className="text-lg font-bold text-white">
                  Set #{setNumber} Paused
                </h2>
                <p className="text-xs text-[#A1A1A1] leading-relaxed">
                  Question {questionIndex + 1} of {QUESTIONS_PER_SET} ·{' '}
                  <span className="font-mono text-[#F6D928] font-semibold tabular-nums">
                    {(remainingMsRef.current / 1000).toFixed(1)}s
                  </span>{' '}
                  preserved. Pause and leave to resume from this exact timer later, or discard this attempt.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCancelExitModal}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-xs"
              >
                Resume Set
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePauseAndExitClick}
                  className="flex-1 min-h-[46px] px-3.5 py-2.5 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#F6D928]/60 text-white font-semibold text-xs"
                >
                  Pause & Leave
                </button>
                <button
                  type="button"
                  onClick={handleDiscardExitClick}
                  className="flex-1 min-h-[46px] px-3.5 py-2.5 rounded-[12px] bg-[#171717] hover:bg-[#2C1312] border border-[#333333] hover:border-[#FF453A]/60 text-[#A1A1A1] hover:text-[#FF6961] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Discard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
