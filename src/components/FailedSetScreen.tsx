import {
  AlertCircle,
  BookOpen,
  Check,
  Clock,
  Lock,
  Map,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  Operation,
  QuestionResult,
  SetEvaluationOutcome,
} from '../types/math';
import {
  DIFFICULTY_CONFIGS,
  MIN_CORRECT_TO_PASS,
  OPERATION_LABELS,
  PASS_PERCENTAGE_THRESHOLD,
} from '../utils/challengeEngine';

interface FailedSetScreenProps {
  outcome: SetEvaluationOutcome;
  operation: Operation;
  results: QuestionResult[];
  onReplaySet: () => void;
  onOpenProgressionMap: () => void;
  onOpenTricks: () => void;
}

export function FailedSetScreen({
  outcome,
  operation,
  results,
  onReplaySet,
  onOpenProgressionMap,
  onOpenTricks,
}: FailedSetScreenProps) {
  const config = DIFFICULTY_CONFIGS[outcome.difficulty];
  const neededMore = Math.max(0, MIN_CORRECT_TO_PASS - outcome.correctCount);
  const avgTimeSec = (outcome.avgTimeMs / 1000).toFixed(2);

  return (
    <div className="max-w-4xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-7 animate-surface-enter">
      <section className="bg-[#171717] border border-[#FF453A]/60 rounded-[20px] p-6 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FF6961]">
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
              <span>
                BELOW {PASS_PERCENTAGE_THRESHOLD}% PASS THRESHOLD · TRY AGAIN
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              {config.label} Set #{outcome.setNumber} Not Passed
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1A1]">
              You answered {outcome.correctCount} of {outcome.totalQuestions} correctly ({outcome.accuracy}%). You need at least {MIN_CORRECT_TO_PASS} correct answers ({PASS_PERCENTAGE_THRESHOLD}%) to unlock the next set and earn 5 coins.
            </p>
          </div>

          <div className="flex flex-col md:items-end shrink-0">
            <span className="text-xs font-semibold text-[#A1A1A1]">
              Accuracy Achieved
            </span>
            <span className="font-mono text-4xl font-bold text-[#FF6961] tabular-nums">
              {outcome.accuracy}%
            </span>
          </div>
        </div>

        {/* Locked Next Set Status Box */}
        <div className="p-4 rounded-[14px] bg-[#222222] border border-[#333333] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Lock className="w-4 h-4 text-[#A1A1A1] shrink-0" aria-hidden="true" />
            <span className="text-xs text-[#A1A1A1]">
              <strong className="text-white">0 Coins Awarded</strong> · Next set remains locked. Get{' '}
              <strong className="text-[#F6D928]">{neededMore} more correct</strong> on your replay to pass Set #{outcome.setNumber}.
            </span>
          </div>
          <span className="font-mono text-xs text-[#A1A1A1] tabular-nums whitespace-nowrap">
            {OPERATION_LABELS[operation]}
          </span>
        </div>

        {/* Metrics Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#333333]">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Correct</span>
            <span className="font-mono text-xl font-bold text-[#30D158] tabular-nums">
              {outcome.correctCount}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Incorrect</span>
            <span className="font-mono text-xl font-bold text-[#FF6961] tabular-nums">
              {outcome.incorrectCount}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Timeouts</span>
            <span className="font-mono text-xl font-bold text-[#F6D928] tabular-nums">
              {outcome.timeoutCount}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#A1A1A1]">Avg Speed</span>
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {avgTimeSec}s
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onReplaySet}
            className="flex-1 min-h-[50px] px-6 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Replay Set #{outcome.setNumber} Now</span>
          </button>

          <button
            type="button"
            onClick={onOpenTricks}
            className="min-h-[50px] px-5 py-3 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <BookOpen className="w-4 h-4 text-[#F6D928]" aria-hidden="true" />
            <span>Study Math Tricks</span>
          </button>

          <button
            type="button"
            onClick={onOpenProgressionMap}
            className="min-h-[50px] px-5 py-3 rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] text-[#A1A1A1] hover:text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Map className="w-4 h-4" aria-hidden="true" />
            <span>{config.label} Map</span>
          </button>
        </div>
      </section>

      {/* Missed & Answered Questions Review with Hints */}
      <section aria-labelledby="failed-review-heading" className="flex flex-col gap-3">
        <h2 id="failed-review-heading" className="text-base font-bold text-white">
          Set #{outcome.setNumber} Question & Hint Review
        </h2>

        <div className="bg-[#171717] border border-[#333333] rounded-[16px] divide-y divide-[#262626] overflow-hidden">
          {results.map((item, idx) => (
            <div
              key={item.challenge.id}
              className="px-5 py-3.5 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-[#A1A1A1] tabular-nums w-6 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums truncate">
                    {item.challenge.expression} = {item.challenge.answer}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs text-[#A1A1A1] tabular-nums hidden sm:inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {(item.timeTakenMs / 1000).toFixed(2)}s
                  </span>

                  {item.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#30D158]">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Correct</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6961]">
                      <X className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {item.isTimeout ? 'Timeout' : `You: ${item.userAnswer}`}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {!item.isCorrect && (
                <div className="pl-9 text-xs text-[#A1A1A1]">
                  <span className="text-[#F6D928] font-semibold">Tip: </span>
                  {item.challenge.hint}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
