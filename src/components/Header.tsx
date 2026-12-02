import { Settings } from 'lucide-react';
import { AppScreen } from '../types/math';

interface HeaderProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
}

export function Header({ currentScreen, onNavigate }: HeaderProps) {
  const navItems: { id: AppScreen; label: string; matches?: AppScreen[] }[] = [
    {
      id: 'home',
      label: 'Dashboard',
      matches: ['home', 'tricks'],
    },
    {
      id: 'difficulty_select',
      label: 'Journeys',
      matches: [
        'difficulty_select',
        'progression_easy',
        'progression_normal',
        'progression_hard',
        'set_intro',
        'set_complete',
        'set_failed',
      ],
    },
    {
      id: 'coin_rewards',
      label: 'Coins',
      matches: ['coin_rewards'],
    },
    {
      id: 'achievements',
      label: 'Achievements',
      matches: ['achievements'],
    },
    {
      id: 'math_hero',
      label: 'Math Hero',
      matches: ['math_hero'],
    },
  ];

  return (
    <header className="sticky top-0 z-30 w-full bg-[#090909]/95 backdrop-blur-md border-b border-[#333333]">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="min-h-[40px] inline-flex items-center text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F6D928] rounded-md"
        >
          FATAFAT <span className="text-[#F6D928]">MATH</span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-semibold"
        >
          {navItems.map((item) => {
            const isActive =
              currentScreen === item.id ||
              (item.matches ? item.matches.includes(currentScreen) : false);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
                  isActive
                    ? 'text-[#F6D928] border-[#F6D928]'
                    : 'text-[#A1A1A1] border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() =>
              onNavigate(currentScreen === 'settings' ? 'profile' : 'settings')
            }
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#171717] hover:bg-[#222222] border border-[#333333] text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
          >
            <Settings className="w-3.5 h-3.5 text-[#F6D928]" aria-hidden="true" />
            <span>{currentScreen === 'settings' ? 'Profile' : 'Settings'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-[#222222] bg-[#090909] px-2"
      >
        <div className="grid grid-cols-6 items-center">
          {[
            { id: 'home' as AppScreen, label: 'Home', matches: ['home', 'tricks'] as AppScreen[] },
            {
              id: 'difficulty_select' as AppScreen,
              label: 'Journeys',
              matches: [
                'difficulty_select',
                'progression_easy',
                'progression_normal',
                'progression_hard',
                'set_intro',
                'set_complete',
                'set_failed',
              ] as AppScreen[],
            },
            { id: 'coin_rewards' as AppScreen, label: 'Coins', matches: ['coin_rewards'] as AppScreen[] },
            { id: 'achievements' as AppScreen, label: 'Badges', matches: ['achievements'] as AppScreen[] },
            { id: 'math_hero' as AppScreen, label: 'Hero', matches: ['math_hero'] as AppScreen[] },
            { id: 'profile' as AppScreen, label: 'Profile', matches: ['profile'] as AppScreen[] },
          ].map((item) => {
            const isActive =
              currentScreen === item.id ||
              (item.matches ? item.matches.includes(currentScreen) : false);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[44px] px-1 text-[11px] font-semibold whitespace-nowrap text-center border-b-2 transition-colors ${
                  isActive
                    ? 'text-[#F6D928] border-[#F6D928]'
                    : 'text-[#A1A1A1] border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
