import { useCallback, useEffect, useState } from 'react';
import { AchievementsScreen } from './components/AchievementsScreen';
import { CoinRewardsScreen } from './components/CoinRewardsScreen';
import { DifficultySelectScreen } from './components/DifficultySelectScreen';
import { FailedSetScreen } from './components/FailedSetScreen';
import { GameArena } from './components/GameArena';
import { Header } from './components/Header';
import { HomeHub } from './components/HomeHub';
import { MathHeroScreen } from './components/MathHeroScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { OfflineBanner } from './components/PWAInstallWidgets';
import { ProfileScreen } from './components/ProfileScreen';
import { ProgressionMapScreen } from './components/ProgressionMapScreen';
import { SetCompletionScreen } from './components/SetCompletionScreen';
import { SetIntroScreen } from './components/SetIntroScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { SplashScreen } from './components/SplashScreen';
import { TricksLibrary } from './components/TricksLibrary';
import {
  AppScreen,
  Difficulty,
  InputMode,
  LifetimeStats,
  Operation,
  PlayerProfile,
  QuestionResult,
  SetEvaluationOutcome,
  UserSettings,
} from './types/math';
import { SETS_PER_DIFFICULTY } from './utils/challengeEngine';
import { soundEngine } from './utils/sound';
import {
  loadSettings,
  loadStats,
  recordCompletedSet,
  resetStats,
  saveSettings,
  updatePlayerProfile,
} from './utils/storage';

function difficultyToMapScreen(difficulty: Difficulty): AppScreen {
  if (difficulty === 'easy') return 'progression_easy';
  if (difficulty === 'normal') return 'progression_normal';
  return 'progression_hard';
}

export function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return 'home';
    }
    return 'splash';
  });
  const [stats, setStats] = useState<LifetimeStats>(() => loadStats());
  const [activeSetNumber, setActiveSetNumber] = useState<number>(1);
  const [gameKey, setGameKey] = useState(0);

  const [lastSetRun, setLastSetRun] = useState<{
    attemptId: string;
    results: QuestionResult[];
    outcome: SetEvaluationOutcome;
  } | null>(null);

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    saveSettings(settings);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle(
        'reduce-motion',
        settings.reducedMotion,
      );
    }
  }, [settings]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0 });
    }
  }, [screen]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSplashComplete = useCallback(
    (chosenDifficulty?: Difficulty) => {
      if (chosenDifficulty) {
        setSettings((prev) => ({
          ...prev,
          selectedDifficulty: chosenDifficulty,
        }));
      }
      if (!settings.onboardingCompleted) {
        setScreen('onboarding');
      } else {
        setScreen('home');
      }
    },
    [settings.onboardingCompleted],
  );

  const handleOnboardingComplete = useCallback(
    (chosenDifficulty: Difficulty) => {
      setSettings((prev) => ({
        ...prev,
        selectedDifficulty: chosenDifficulty,
        onboardingCompleted: true,
      }));
      setScreen('home');
    },
    [],
  );

  const handleOpenProgressionMap = useCallback((difficulty: Difficulty) => {
    setSettings((prev) => ({ ...prev, selectedDifficulty: difficulty }));
    setScreen(difficultyToMapScreen(difficulty));
  }, []);

  const handleLaunchSetIntro = useCallback(
    (difficulty: Difficulty, setNumber: number) => {
      const clampedSet = Math.max(1, Math.min(SETS_PER_DIFFICULTY, setNumber));
      setSettings((prev) => ({ ...prev, selectedDifficulty: difficulty }));
      setActiveSetNumber(clampedSet);
      setScreen('set_intro');
    },
    [],
  );

  const handleStartActiveSet = useCallback(() => {
    setGameKey((k) => k + 1);
    setScreen('playing');
  }, []);

  const handleCommitSetResult = useCallback(
    (
      attemptId: string,
      results: QuestionResult[],
      score: number,
      bestStreak: number,
    ) => {
      const { stats: updatedStats, outcome } = recordCompletedSet({
        attemptId,
        difficulty: settings.selectedDifficulty,
        setNumber: activeSetNumber,
        operation: settings.operation,
        inputMode: settings.inputMode,
        results,
        score,
        bestStreak,
      });

      setStats(updatedStats);
      setLastSetRun((prev) =>
        prev && prev.attemptId === attemptId
          ? prev
          : { attemptId, results, outcome },
      );
      return outcome;
    },
    [
      activeSetNumber,
      settings.inputMode,
      settings.operation,
      settings.selectedDifficulty,
    ],
  );

  const handleFinishSet = useCallback(
    (
      attemptId: string,
      results: QuestionResult[],
      score: number,
      bestStreak: number,
    ) => {
      // Idempotent call: if already committed at Q20 submit, returns the exact stored outcome without double-counting
      const outcome = handleCommitSetResult(attemptId, results, score, bestStreak);
      setScreen(outcome.passed ? 'set_complete' : 'set_failed');
    },
    [handleCommitSetResult],
  );

  const handlePracticeTopicFromTricks = useCallback(
    (operation: Operation, difficulty: Difficulty) => {
      const unlocked = stats.unlockedSetByDifficulty[difficulty] || 1;
      setSettings((prev) => ({
        ...prev,
        selectedDifficulty: difficulty,
        operation,
      }));
      setActiveSetNumber(unlocked);
      setScreen('set_intro');
    },
    [stats.unlockedSetByDifficulty],
  );

  const handleUpdateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    const updated = updatePlayerProfile(patch);
    setStats(updated);
  }, []);

  const handleResetAllProgress = useCallback(() => {
    const fresh = resetStats();
    setStats(fresh);
    setActiveSetNumber(1);
    setLastSetRun(null);
  }, []);

  if (screen === 'splash') {
    return (
      <>
        <SplashScreen onComplete={handleSplashComplete} />
        <OfflineBanner />
      </>
    );
  }

  if (screen === 'onboarding') {
    return (
      <>
        <OnboardingScreen
          initialDifficulty={settings.selectedDifficulty}
          onComplete={handleOnboardingComplete}
        />
        <OfflineBanner />
      </>
    );
  }

  if (screen === 'playing') {
    return (
      <>
        <GameArena
          key={gameKey}
          difficulty={settings.selectedDifficulty}
          setNumber={activeSetNumber}
          operation={settings.operation}
          inputMode={settings.inputMode}
          soundEnabled={settings.soundEnabled}
          hapticsEnabled={settings.hapticsEnabled}
          onToggleSound={() =>
            handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
          }
          onExitToMap={() =>
            setScreen(difficultyToMapScreen(settings.selectedDifficulty))
          }
          onCommitSetResult={handleCommitSetResult}
          onFinishSet={handleFinishSet}
        />
        <OfflineBanner />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#090909] text-white flex flex-col">
      <Header currentScreen={screen} onNavigate={(next) => setScreen(next)} />

      <main className="flex-1">
        {screen === 'home' && (
          <HomeHub
            selectedDifficulty={settings.selectedDifficulty}
            stats={stats}
            onSelectDifficulty={(d: Difficulty) =>
              handleUpdateSettings({ selectedDifficulty: d })
            }
            onOpenProgressionMap={handleOpenProgressionMap}
            onLaunchSetIntro={handleLaunchSetIntro}
            onNavigate={(next) => setScreen(next)}
          />
        )}

        {screen === 'difficulty_select' && (
          <DifficultySelectScreen
            selectedDifficulty={settings.selectedDifficulty}
            stats={stats}
            onSelectDifficultyMap={handleOpenProgressionMap}
            onQuickLaunchNextSet={handleLaunchSetIntro}
          />
        )}

        {(screen === 'progression_easy' ||
          screen === 'progression_normal' ||
          screen === 'progression_hard') && (
          <ProgressionMapScreen
            difficulty={
              screen === 'progression_easy'
                ? 'easy'
                : screen === 'progression_normal'
                  ? 'normal'
                  : 'hard'
            }
            stats={stats}
            onSwitchDifficulty={handleOpenProgressionMap}
            onSelectSet={handleLaunchSetIntro}
            onBackToJourneys={() => setScreen('difficulty_select')}
          />
        )}

        {screen === 'set_intro' && (
          <SetIntroScreen
            difficulty={settings.selectedDifficulty}
            setNumber={activeSetNumber}
            operation={settings.operation}
            inputMode={settings.inputMode}
            existingRecord={
              stats.completedSets[settings.selectedDifficulty]?.[activeSetNumber]
            }
            onChangeOperation={(op: Operation) =>
              handleUpdateSettings({ operation: op })
            }
            onChangeInputMode={(mode: InputMode) =>
              handleUpdateSettings({ inputMode: mode })
            }
            onStartSet={handleStartActiveSet}
            onBackToMap={() =>
              setScreen(difficultyToMapScreen(settings.selectedDifficulty))
            }
          />
        )}

        {screen === 'set_complete' && lastSetRun && (
          <SetCompletionScreen
            outcome={lastSetRun.outcome}
            operation={settings.operation}
            results={lastSetRun.results}
            totalCoins={stats.coins}
            onNextSet={() => {
              const nextSet = Math.min(
                SETS_PER_DIFFICULTY,
                lastSetRun.outcome.setNumber + 1,
              );
              handleLaunchSetIntro(lastSetRun.outcome.difficulty, nextSet);
            }}
            onReplaySet={() =>
              handleLaunchSetIntro(
                lastSetRun.outcome.difficulty,
                lastSetRun.outcome.setNumber,
              )
            }
            onOpenProgressionMap={() =>
              handleOpenProgressionMap(lastSetRun.outcome.difficulty)
            }
            onOpenCoinRewards={() => setScreen('coin_rewards')}
            onOpenMathHero={() => setScreen('math_hero')}
          />
        )}

        {screen === 'set_failed' && lastSetRun && (
          <FailedSetScreen
            outcome={lastSetRun.outcome}
            operation={settings.operation}
            results={lastSetRun.results}
            onReplaySet={() =>
              handleLaunchSetIntro(
                lastSetRun.outcome.difficulty,
                lastSetRun.outcome.setNumber,
              )
            }
            onOpenProgressionMap={() =>
              handleOpenProgressionMap(lastSetRun.outcome.difficulty)
            }
            onOpenTricks={() => setScreen('tricks')}
          />
        )}

        {screen === 'coin_rewards' && (
          <CoinRewardsScreen
            stats={stats}
            onLaunchNextSet={handleLaunchSetIntro}
            onOpenProgressionMap={handleOpenProgressionMap}
          />
        )}

        {screen === 'achievements' && <AchievementsScreen stats={stats} />}

        {screen === 'math_hero' && (
          <MathHeroScreen
            stats={stats}
            onLaunchNextSet={handleLaunchSetIntro}
            onOpenProgressionMap={handleOpenProgressionMap}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            stats={stats}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onReplayOnboarding={() => setScreen('onboarding')}
            onReplaySplash={() => setScreen('splash')}
            onResetAllProgress={handleResetAllProgress}
          />
        )}

        {screen === 'tricks' && (
          <TricksLibrary onPracticeTopic={handlePracticeTopicFromTricks} />
        )}
      </main>

      <OfflineBanner />
    </div>
  );
}

export default App;
