import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Difficulty } from '../types/math';

interface SplashScreenProps {
  onComplete: (selectedDifficulty?: Difficulty) => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(18);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 1500;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - ratio, 3);
      const nextProgress = Math.round(18 + eased * 82);
      setProgress(nextProgress);

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setReady(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [ready, onComplete]);

  return (
    <main className="min-h-app-viewport w-full bg-[#090909] text-white app-page-container flex flex-col items-center justify-between">
      <div className="w-full max-w-5xl flex justify-end">
        <button
          type="button"
          onClick={() => onComplete()}
          className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#A1A1A1] hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928] rounded-lg"
        >
          <span>Skip</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col items-center text-center gap-6 my-auto animate-surface-enter">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[34px] leading-[38px] min-[360px]:text-[36px] min-[360px]:leading-[40px] md:text-[48px] md:leading-[52px] font-bold text-white tracking-[-0.75px] md:tracking-[-1px]">
            FATAFAT <span className="text-[#F6D928]">MATH</span>
          </h1>
          <p className="text-[12px] leading-[16px] font-semibold text-[#A1A1A1] tracking-widest uppercase">
            THINK FAST. THINK CLEAR.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onComplete('easy')}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#222222] text-white hover:bg-[#2C2C2E] transition-colors text-[12px] leading-[16px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928]"
          >
            Easy 10s
          </button>
          <button
            type="button"
            onClick={() => onComplete('normal')}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#222222] text-[#F6D928] hover:bg-[#2C2C2E] transition-colors text-[12px] leading-[16px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928]"
          >
            Normal 15s
          </button>
          <button
            type="button"
            onClick={() => onComplete('hard')}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#222222] text-[#F6D928] hover:bg-[#2C2C2E] transition-colors text-[12px] leading-[16px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928]"
          >
            Hard 5s
          </button>
        </div>
      </div>

      <div className="w-full flex flex-col items-center gap-4 pb-2">
        <div className="w-full max-w-[240px] flex flex-col gap-2">
          <div
            className="h-2 w-full rounded-full bg-[#222222] overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Loading 6,000 math challenges"
          >
            <div
              className="h-full bg-[#F6D928] rounded-full transition-[width] duration-75 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[12px] leading-[16px] font-semibold text-[#A1A1A1] text-center tabular-nums">
            {ready ? '6,000 challenges ready' : 'Loading 6,000 challenges...'}
          </p>
        </div>
      </div>
    </main>
  );
}
