import { useState } from 'react';
import { ArrowRight, Award, Coins, ShieldCheck, Timer, User } from 'lucide-react';
import { Difficulty } from '../types/math';

interface OnboardingScreenProps {
  initialDifficulty: Difficulty;
  initialDisplayName?: string;
  onComplete: (chosenDifficulty: Difficulty, displayName?: string) => void;
}

const STEPS = [
  {
    stepNumber: '01',
    kicker: 'THE 6,000-CHALLENGE ARENA',
    title: 'Three Independent Difficulty Journeys',
    description:
      'Train across 300 structured sets and 6,000 calibrated mental math questions. Each difficulty runs on its own precision clock.',
    highlights: [
      { label: 'Easy Journey', detail: '100 Sets · 20 Questions/Set · 10s Clock' },
      { label: 'Normal Journey', detail: '100 Sets · 20 Questions/Set · 15s Clock' },
      { label: 'Hard Journey', detail: '100 Sets · 20 Questions/Set · 5s Blitz Clock' },
    ],
  },
  {
    stepNumber: '02',
    kicker: 'PRECISION & REWARDS',
    title: '70% Pass Standard & 5-Coin Set Rewards',
    description:
      'Every set contains exactly 20 questions. Answer at least 14 of 20 correctly (70%) to pass, unlock the next set, and claim 5 coins.',
    highlights: [
      { label: 'Pass Requirement', detail: 'At least 70% accuracy (14 / 20 correct)' },
      { label: 'New Set Reward', detail: '+5 Coins awarded once per completed set' },
      { label: 'Replay Protection', detail: 'Failed sets can be replayed anytime' },
    ],
  },
  {
    stepNumber: '03',
    kicker: 'THE ULTIMATE CROWN',
    title: 'Complete All 300 Sets to Unlock MATH HERO',
    description:
      'Conquer all 100 Easy sets, 100 Normal sets, and 100 Hard sets (1,500 total coins) to unlock the coveted MATH HERO status.',
    highlights: [
      { label: 'Easy 100/100', detail: '2,000 foundational speed drills' },
      { label: 'Normal 100/100', detail: '2,000 multi-step tactical drills' },
      { label: 'Hard 100/100', detail: '2,000 5-second grandmaster drills' },
    ],
  },
];

export function OnboardingScreen({
  initialDifficulty,
  initialDisplayName = 'Math Challenger',
  onComplete,
}: OnboardingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<Difficulty>(initialDifficulty);
  const [playerName, setPlayerName] = useState<string>(
    initialDisplayName === 'Math Challenger' ? '' : initialDisplayName,
  );

  const currentStep = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;
  const trimmedName = playerName.trim();
  const effectiveName =
    trimmedName.length > 0 ? trimmedName.slice(0, 28) : initialDisplayName || 'Math Challenger';

  const handleFinish = () => {
    onComplete(selectedDifficulty, effectiveName);
  };

  return (
    <main className="min-h-app-viewport w-full bg-[#090909] text-white app-page-container flex flex-col justify-between gap-6">
      <div className="w-full max-w-2xl mx-auto flex items-center justify-between gap-3">
        <span className="text-sm sm:text-base font-bold tracking-tight text-white">
          FATAFAT <span className="text-[#F6D928]">MATH</span>
        </span>
        <button
          type="button"
          onClick={handleFinish}
          className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-[#A1A1A1] hover:text-white bg-[#171717] hover:bg-[#222222] border border-[#333333] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928] rounded-[10px]"
        >
          Skip Onboarding
        </button>
      </div>

      <div className="w-full max-w-2xl mx-auto my-auto flex flex-col gap-6 animate-surface-enter">
        {/* Step Progress Indicator (44px tall accessible tap targets) */}
        <div className="flex items-center gap-2">
          {STEPS.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to onboarding step ${idx + 1}`}
              aria-current={idx === stepIndex ? 'step' : undefined}
              className="min-h-[44px] px-1 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#F6D928] rounded-md"
            >
              <span
                className={`block h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-10 bg-[#F6D928]'
                    : idx < stepIndex
                      ? 'w-6 bg-white/60'
                      : 'w-6 bg-[#222222]'
                }`}
              />
            </button>
          ))}
          <span className="ml-auto font-mono text-xs font-semibold text-[#A1A1A1] tabular-nums">
            Step {stepIndex + 1} of {STEPS.length}
          </span>
        </div>

        {/* Main Onboarding Surface */}
        <section className="bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col gap-5 sm:gap-6">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
              {currentStep.kicker}
            </span>
            {stepIndex === 0 && (
              <Timer className="w-5 h-5 text-[#F6D928] shrink-0" aria-hidden="true" />
            )}
            {stepIndex === 1 && (
              <Coins className="w-5 h-5 text-[#F6D928] shrink-0" aria-hidden="true" />
            )}
            {stepIndex === 2 && (
              <Award className="w-5 h-5 text-[#F6D928] shrink-0" aria-hidden="true" />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight [text-wrap:balance]">
              {currentStep.title}
            </h1>
            <p className="text-sm md:text-base text-[#A1A1A1] leading-relaxed">
              {currentStep.description}
            </p>
          </div>

          <div className="divide-y divide-[#333333] border-y border-[#333333]">
            {currentStep.highlights.map((item) => (
              <div
                key={item.label}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              >
                <span className="text-sm font-semibold text-white">
                  {item.label}
                </span>
                <span className="font-mono text-xs text-[#A1A1A1] tabular-nums">
                  {item.detail}
                </span>
              </div>
            ))}
          </div>

          {/* Player Name Entry & Starting Difficulty Selector on Final Step */}
          {isLastStep && (
            <div className="flex flex-col gap-5 pt-1">
              {/* Balanced, mobile-keyboard-safe Challenger Name Entry */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="onboarding-player-name"
                    className="text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <User className="w-3.5 h-3.5 text-[#F6D928]" aria-hidden="true" />
                    <span>Your Challenger Name</span>
                  </label>
                  <span className="font-mono text-[11px] text-[#A1A1A1] tabular-nums">
                    {trimmedName.length}/28
                  </span>
                </div>

                <input
                  id="onboarding-player-name"
                  type="text"
                  inputMode="text"
                  autoComplete="nickname"
                  maxLength={28}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onFocus={(e) => {
                    try {
                      e.currentTarget.scrollIntoView({
                        block: 'center',
                        behavior: 'smooth',
                      });
                    } catch {
                      // Ignore older WebView scrollIntoView options
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleFinish();
                    }
                  }}
                  placeholder="Enter your name (defaults to Math Challenger)"
                  className="w-full min-h-[48px] px-4 py-3 rounded-[12px] bg-[#090909] border border-[#333333] focus:border-[#F6D928] text-base font-semibold text-white placeholder:text-[#A1A1A1]/60 focus:outline-2 focus:outline-[#F6D928]/40 transition-colors"
                />

                <span className="min-h-[18px] text-[11px] text-[#A1A1A1] leading-snug">
                  {trimmedName.length > 0
                    ? `Playing as "${trimmedName.slice(0, 28)}" — editable anytime in Profile.`
                    : 'Leave blank to start as "Math Challenger" — editable anytime in Profile.'}
                </span>
              </div>

              {/* Starting Difficulty Selection Controls */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold text-white">
                  Choose your starting journey:
                </span>
                <div
                  className="grid grid-cols-3 gap-2 sm:gap-3"
                  role="group"
                  aria-label="Choose starting difficulty journey"
                >
                  {(
                    [
                      { id: 'easy', name: 'Easy', time: '10s' },
                      { id: 'normal', name: 'Normal', time: '15s' },
                      { id: 'hard', name: 'Hard', time: '5s' },
                    ] as { id: Difficulty; name: string; time: string }[]
                  ).map((tier) => {
                    const active = selectedDifficulty === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedDifficulty(tier.id)}
                        aria-pressed={active}
                        className={`min-h-[54px] px-2.5 sm:px-3.5 py-2.5 rounded-[12px] border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors ${
                          active
                            ? 'bg-[#222222] border-[#F6D928] text-[#F6D928]'
                            : 'bg-[#090909] border-[#333333] text-white hover:bg-[#222222]'
                        }`}
                      >
                        <span className="text-xs sm:text-sm font-bold leading-tight">
                          {tier.name}
                        </span>
                        <span className="font-mono text-[11px] sm:text-xs font-bold opacity-90 tabular-nums">
                          {tier.time}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => i - 1)}
              className="min-h-[48px] px-5 py-3 rounded-[12px] bg-[#171717] hover:bg-[#222222] border border-[#333333] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Previous
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs text-[#A1A1A1]">
              <ShieldCheck className="w-4 h-4 text-[#F6D928] shrink-0" aria-hidden="true" />
              <span>Progress saved locally on your device</span>
            </div>
          )}

          {!isLastStep ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => i + 1)}
              className="min-h-[48px] px-6 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap shrink-0 ml-auto"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="min-h-[48px] px-6 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition-all whitespace-nowrap shrink-0 ml-auto"
            >
              <span>Enter Dashboard</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="w-full max-w-2xl mx-auto text-center text-xs text-[#A1A1A1]">
        THINK FAST. THINK CLEAR.
      </div>
    </main>
  );
}
