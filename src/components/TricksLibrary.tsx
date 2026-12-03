import { useState } from 'react';
import { Play } from 'lucide-react';
import { Difficulty, Operation } from '../types/math';
import {
  DIFFICULTY_CONFIGS,
  MATH_TRICKS,
  OPERATION_LABELS,
} from '../utils/challengeEngine';

interface TricksLibraryProps {
  onPracticeTopic: (operation: Operation, difficulty: Difficulty) => void;
}

const FILTER_OPTIONS: Operation[] = [
  'mixed',
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'squares',
  'percentages',
];

export function TricksLibrary({ onPracticeTopic }: TricksLibraryProps) {
  const [filter, setFilter] = useState<Operation>('mixed');

  const visibleTricks =
    filter === 'mixed'
      ? MATH_TRICKS
      : MATH_TRICKS.filter((t) => t.category === filter);

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 md:py-10 flex flex-col gap-8 animate-surface-enter">
      <section className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-[34px] md:text-[36px] md:leading-[40px] font-bold tracking-tight text-white">
          Mental Math Techniques
        </h1>
        <p className="text-[15px] leading-[22px] text-[#A1A1A1] max-w-2xl">
          Master high-speed shortcuts for multiplication, squaring, and percentages to beat the 5-second Hard clock.
        </p>
      </section>

      {/* Interactive Filter Bar */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter techniques by operation">
        {FILTER_OPTIONS.map((op) => {
          const isSelected = filter === op;
          return (
            <button
              key={op}
              type="button"
              onClick={() => setFilter(op)}
              aria-pressed={isSelected}
              className={`min-h-[44px] px-4 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
                isSelected
                  ? 'bg-[#F6D928] text-[#090909] border-[#F6D928]'
                  : 'bg-[#171717] text-[#A1A1A1] border-[#333333] hover:text-white hover:bg-[#222222]'
              }`}
            >
              {op === 'mixed' ? 'All Techniques' : OPERATION_LABELS[op]}
            </button>
          );
        })}
      </div>

      {/* Techniques Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleTricks.map((trick) => (
          <article
            key={trick.id}
            className="bg-[#171717] border border-[#333333] rounded-[16px] p-6 flex flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A1A1A1]">
                <span className="text-[#F6D928]">{OPERATION_LABELS[trick.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{DIFFICULTY_CONFIGS[trick.difficulty].label} tier</span>
              </div>

              <h2 className="text-xl font-bold text-white tracking-tight">
                {trick.title}
              </h2>

              <p className="text-sm text-[#A1A1A1] leading-relaxed">
                {trick.summary}
              </p>

              <ol className="flex flex-col gap-2 pt-1 text-sm text-white/90">
                {trick.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#F6D928] pt-0.5 tabular-nums shrink-0">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    <span className="leading-snug">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-[#262626] flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-[#A1A1A1]">
                  Example
                </span>
                <span className="font-mono text-sm font-bold text-white tabular-nums">
                  {trick.examplePrompt} → {trick.exampleSolution}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onPracticeTopic(trick.category, trick.difficulty)}
                className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#222222] hover:bg-[#F6D928] text-white hover:text-[#090909] border border-[#333333] hover:border-[#F6D928] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Practice</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
