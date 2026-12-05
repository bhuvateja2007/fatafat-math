import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Keyboard,
  LayoutGrid,
  Play,
  RotateCcw,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  Difficulty,
  InputMode,
  Operation,
  SetProgressRecord,
} from '../types/math';
import { PausedGameSession } from '../utils/activeSessionStorage';
import {
  COINS_PER_COMPLETED_SET,
  DIFFICULTY_CONFIGS,
  MIN_CORRECT_TO_PASS,
  OPERATION_LABELS,
  PASS_PERCENTAGE_THRESHOLD,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
} from '../utils/challengeEngine';

interface SetIntroScreenProps {
  difficulty: Difficulty;
  setNumber: number;
  operation: Operation;
  inputMode: InputMode;
  existingRecord?: SetProgressRecord;
  pausedSession?: PausedGameSession | null;
  onChangeOperation: (op: Operation) => void;
  onChangeInputMode: (mode: InputMode) => void;
  onStartSet: () => void;
  onResumePausedSet?: () => void;
  onBackToMap: () => void;
}

const OPERATIONS: Operation[] = [
  'mixed',
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'squares',
  'percentages',
];

export function SetIntroScreen({
  difficulty,
  setNumber,
  operation,
  inputMode,
  existingRecord,
  pausedSession,
  onChangeOperation,
  onChangeInputMode,
  onStartSet,
  onResumePausedSet,
  onBackToMap,
}: SetIntroScreenProps) {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const isReplay = Boolean(existingRecord?.completed);
  const canResumeThisSet = Boolean(
    pausedSession &&
      onResumePausedSet &&
      pausedSession.difficulty === difficulty &&
      pausedSession.setNumber === setNumber,
  );

  return (
    <div className="max-w-3xl mx-auto app-page-container flex flex-col gap-6 animate-surface-enter">
      <button
        type="button"
        onClick={onBackToMap}
        className="min-h-[44px] self-start px-3 py-2 -ml-2 rounded-[10px] text-xs font-semibold text-[#A1A1A1] hover:text-white hover:bg-[#171717] inline-flex items-center gap-1.5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to {config.label} Progression Map</span>
      </button>

      <section className="bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col gap-6">
        {/* Header Lockup */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#333333]">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
              {config.label} JOURNEY · SET BRIEFING
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight font-mono tabular-nums">
              Set #{setNumber} of {SETS_PER_DIFFICULTY}
            </h1>
          </div>

          {isReplay ? (
            <div className="px-3.5 py-2 rounded-[12px] bg-[#122B1A] border border-[#30D158]/40 text-xs font-semibold text-[#30D158] inline-flex items-center gap-2 self-start sm:self-auto">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Completed · Replay Mode (5 Coins Already Claimed)</span>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-[12px] bg-[#222222] border border-[#F6D928] text-xs font-bold text-[#F6D928] inline-flex items-center gap-2 self-start sm:self-auto">
              <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>+{COINS_PER_COMPLETED_SET} Coins on First Completion</span>
            </div>
          )}
        </div>

        {/* 4 Key Set Parameters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
          <div className="bg-[#222222] rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-1">
            <span className="text-xs text-[#A1A1A1]">Question Count</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
              {QUESTIONS_PER_SET} Qs
            </span>
          </div>

          <div className="bg-[#222222] rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-1">
            <span className="text-xs text-[#A1A1A1]">Time per Question</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-[#F6D928] tabular-nums inline-flex items-center gap-1">
              <Timer className="w-4 h-4" aria-hidden="true" />
              <span>{config.timeLimitSec}s</span>
            </span>
          </div>

          <div className="bg-[#222222] rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-1">
            <span className="text-xs text-[#A1A1A1]">Pass Standard</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
              {PASS_PERCENTAGE_THRESHOLD}%{' '}
              <span className="text-xs font-normal text-[#A1A1A1]">
                ({MIN_CORRECT_TO_PASS}/{QUESTIONS_PER_SET})
              </span>
            </span>
          </div>

          <div className="bg-[#222222] rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-1">
            <span className="text-xs text-[#A1A1A1]">Set Reward</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-[#F6D928] tabular-nums">
              {isReplay ? '0 New' : `+${COINS_PER_COMPLETED_SET} Coins`}
            </span>
          </div>
        </div>

        {/* Previous Record if Attempted */}
        {existingRecord && existingRecord.attempts > 0 && (
          <div className="py-3 px-4 rounded-[12px] bg-[#090909] border border-[#333333] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#A1A1A1]">
              Previous Attempts:{' '}
              <strong className="text-white font-mono tabular-nums">
                {existingRecord.attempts}
              </strong>
            </span>
            <span className="text-[#A1A1A1]">
              Best Accuracy:{' '}
              <strong className="text-white font-mono tabular-nums">
                {existingRecord.bestAccuracy}% ({existingRecord.bestCorrectCount}/20)
              </strong>
            </span>
            <span className="text-[#A1A1A1]">
              Best Score:{' '}
              <strong className="text-[#F6D928] font-mono tabular-nums">
                {existingRecord.bestScore.toLocaleString()}
              </strong>
            </span>
          </div>
        )}

        {/* Operation Focus & Input Mode */}
        <div className="flex flex-col gap-5 pt-1">
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-semibold text-white">
              Arithmetic Focus
            </span>
            <div className="flex flex-wrap gap-2">
              {OPERATIONS.map((op) => {
                const selected = operation === op;
                return (
                  <button
                    key={op}
                    type="button"
                    onClick={() => onChangeOperation(op)}
                    aria-pressed={selected}
                    className={`min-h-[44px] px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[#F6D928] text-[#090909] border-[#F6D928]'
                        : 'bg-[#090909] text-[#A1A1A1] border-[#333333] hover:text-white'
                    }`}
                  >
                    {OPERATION_LABELS[op]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-semibold text-white">
              Answer Input Mode
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangeInputMode('choices')}
                aria-pressed={inputMode === 'choices'}
                className={`min-h-[54px] px-4 py-3 rounded-[12px] border text-left flex items-center gap-3 transition-colors ${
                  inputMode === 'choices'
                    ? 'bg-[#222222] border-[#F6D928] text-white'
                    : 'bg-[#090909] border-[#333333] text-[#A1A1A1] hover:text-white'
                }`}
              >
                <LayoutGrid
                  className={`w-4 h-4 shrink-0 ${
                    inputMode === 'choices' ? 'text-[#F6D928]' : 'text-[#A1A1A1]'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-bold">4 Multiple Choices</span>
                  <span className="text-[11px] text-[#A1A1A1]">
                    Tap option or press keys 1–4
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangeInputMode('keypad')}
                aria-pressed={inputMode === 'keypad'}
                className={`min-h-[54px] px-4 py-3 rounded-[12px] border text-left flex items-center gap-3 transition-colors ${
                  inputMode === 'keypad'
                    ? 'bg-[#222222] border-[#F6D928] text-white'
                    : 'bg-[#090909] border-[#333333] text-[#A1A1A1] hover:text-white'
                }`}
              >
                <Keyboard
                  className={`w-4 h-4 shrink-0 ${
                    inputMode === 'keypad' ? 'text-[#F6D928]' : 'text-[#A1A1A1]'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-bold">Direct Keypad Entry</span>
                  <span className="text-[11px] text-[#A1A1A1]">
                    Type exact integer and press Enter
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Rules Reminder */}
        <div className="flex items-start gap-2.5 text-xs text-[#A1A1A1] pt-1">
          <ShieldAlert
            className="w-4 h-4 text-[#F6D928] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            Answers are never shown until you submit or the timer expires. Score at least 14/20 (70%) to pass Set #{setNumber}.
          </span>
        </div>

        {/* Primary Launch / Resume Controls */}
        {canResumeThisSet && pausedSession && onResumePausedSet ? (
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <button
              type="button"
              onClick={onResumePausedSet}
              className="flex-1 min-h-[54px] px-6 py-3.5 rounded-[14px] bg-[#F6D928] text-[#090909] font-bold text-base inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>
                Resume Set #{setNumber} (Q{pausedSession.questionIndex + 1}/
                {QUESTIONS_PER_SET} · {(pausedSession.remainingMs / 1000).toFixed(1)}s left)
              </span>
            </button>
            <button
              type="button"
              onClick={onStartSet}
              className="min-h-[54px] px-5 py-3.5 rounded-[14px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Restart Set</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStartSet}
            className="min-h-[54px] w-full px-6 py-3.5 rounded-[14px] bg-[#F6D928] text-[#090909] font-bold text-base inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-white"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>
              Begin {config.label} Set #{setNumber} ({QUESTIONS_PER_SET} Questions)
            </span>
          </button>
        )}
      </section>
    </div>
  );
}
