import { useState } from 'react';
import { ArrowRight, Award, Coins, ShieldCheck, Timer } from 'lucide-react';
import { Difficulty } from '../types/math';

interface OnboardingScreenProps {
  initialDifficulty: Difficulty;
  onComplete: (chosenDifficulty: Difficulty) => void;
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
  onComplete,
}: OnboardingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<Difficulty>(initialDifficulty);

  const currentStep = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;

  return (
    <main className="min-h-screen w-full bg-[#090909] text-white px-5 py-8 flex flex-col justify-between">
      <div className="w-full max-w-2xl mx-auto flex items-center justify-between">
        <span className="text-sm font-bold tracking-tight text-white">
          FATAFAT <span className="text-[#F6D928]">MATH</span>
        </span>
        <button
          type="button"
          onClick={() => onComplete(selectedDifficulty)}
          className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#A1A1A1] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928] rounded-lg"
        >
          Skip Onboarding
        </button>
      </div>

      <div className="w-full max-w-2xl mx-auto my-auto py-8 flex flex-col gap-8 animate-surface-enter">
        {/* Step Progress Indicator */}
        <div className="flex items-center gap-2">
          {STEPS.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to onboarding step ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-10 bg-[#F6D928]'
                  : idx < stepIndex
                    ? 'w-6 bg-white/60'
                    : 'w-6 bg-[#222222]'
              }`}
            />
          ))}
          <span className="ml-auto font-mono text-xs font-semibold text-[#A1A1A1] tabular-nums">
            Step {stepIndex + 1} of {STEPS.length}
          </span>
        </div>

        {/* Main Onboarding Surface */}
        <section className="bg-[#171717] border border-[#333333] rounded-[20px] p-6 md:p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
              {currentStep.kicker}
            </span>
            {stepIndex === 0 && (
              <Timer className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
            )}
            {stepIndex === 1 && (
              <Coins className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
            )}
            {stepIndex === 2 && (
              <Award className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight [text-wrap:balance]">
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

          {/* Starting Difficulty Selector on Final Step */}
          {isLastStep && (
            <div className="flex flex-col gap-3 pt-1">
              <span className="text-xs font-semibold text-[#A1A1A1]">
                Choose your starting journey:
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'easy', label: 'Easy · 10s' },
                    { id: 'normal', label: 'Normal · 15s' },
                    { id: 'hard', label: 'Hard · 5s' },
                  ] as { id: Difficulty; label: string }[]
                ).map((tier) => {
                  const active = selectedDifficulty === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedDifficulty(tier.id)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3 py-2 rounded-[12px] text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#222222] border-[#F6D928] text-[#F6D928]'
                          : 'bg-[#090909] border-[#333333] text-white hover:bg-[#222222]'
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Action Controls */}
        <div className="flex items-center justify-between gap-4">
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
              <ShieldCheck className="w-4 h-4 text-[#F6D928]" aria-hidden="true" />
              <span>Progress saved locally on your device</span>
            </div>
          )}

          {!isLastStep ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => i + 1)}
              className="min-h-[48px] px-6 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 transition-all whitespace-nowrap shrink-0"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onComplete(selectedDifficulty)}
              className="min-h-[48px] px-6 py-3 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 transition-all whitespace-nowrap shrink-0"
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
