import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { DifficultySelectScreen } from './components/DifficultySelectScreen';
import { FailedSetScreen } from './components/FailedSetScreen';
import { GameArena } from './components/GameArena';
import { Header } from './components/Header';
import { HomeHub } from './components/HomeHub';
import { OfflineChunkErrorBoundary } from './components/OfflineChunkErrorBoundary';
import { OnboardingScreen } from './components/OnboardingScreen';
import { OfflineToast } from './components/PWAInstallWidgets';
import { ProgressionMapScreen } from './components/ProgressionMapScreen';
import { SetCompletionScreen } from './components/SetCompletionScreen';
import { SetIntroScreen } from './components/SetIntroScreen';
import { SplashScreen } from './components/SplashScreen';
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
import {
  PausedGameSession,
  clearActiveSession,
  loadActiveSession,
  saveActiveSession,
} from './utils/activeSessionStorage';
import {
  DIFFICULTY_CONFIGS,
  QUESTIONS_PER_SET,
  SETS_PER_DIFFICULTY,
} from './utils/challengeEngine';
import {
  PerformanceTier,
  detectDeviceCapabilityProfile,
  probeRuntimeFramePacing,
} from './utils/devicePerformance';
import { soundEngine } from './utils/sound';
import {
  loadSettings,
  loadStats,
  recordCompletedSet,
  resetStats,
  saveSettings,
  updatePlayerProfile,
} from './utils/storage';

// Core gameplay screens (ProgressionMapScreen, SetCompletionScreen, FailedSetScreen) are
// statically bundled so the entire 300-set / 6,000-question loop requires ZERO network
// chunk fetches even if the user goes offline before service worker activation.
// Secondary non-gameplay screens remain code-split and are eagerly prefetched while online.
const loadCoinRewardsScreen = () =>
  import('./components/CoinRewardsScreen').then((m) => ({
    default: m.CoinRewardsScreen,
  }));
const loadAchievementsScreen = () =>
  import('./components/AchievementsScreen').then((m) => ({
    default: m.AchievementsScreen,
  }));
const loadMathHeroScreen = () =>
  import('./components/MathHeroScreen').then((m) => ({
    default: m.MathHeroScreen,
  }));
const loadProfileScreen = () =>
  import('./components/ProfileScreen').then((m) => ({
    default: m.ProfileScreen,
  }));
const loadSettingsScreen = () =>
  import('./components/SettingsScreen').then((m) => ({
    default: m.SettingsScreen,
  }));
const loadTricksLibrary = () =>
  import('./components/TricksLibrary').then((m) => ({
    default: m.TricksLibrary,
  }));

const CoinRewardsScreen = lazy(loadCoinRewardsScreen);
const AchievementsScreen = lazy(loadAchievementsScreen);
const MathHeroScreen = lazy(loadMathHeroScreen);
const ProfileScreen = lazy(loadProfileScreen);
const SettingsScreen = lazy(loadSettingsScreen);
const TricksLibrary = lazy(loadTricksLibrary);

function difficultyToMapScreen(difficulty: Difficulty): AppScreen {
  if (difficulty === 'easy') return 'progression_easy';
  if (difficulty === 'normal') return 'progression_normal';
  return 'progression_hard';
}

export function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [performanceTier, setPerformanceTier] = useState<PerformanceTier>(
    () => detectDeviceCapabilityProfile().tier,
  );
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
  const [pausedSession, setPausedSession] = useState<PausedGameSession | null>(
    () => loadActiveSession(),
  );
  const [activeResumeSession, setActiveResumeSession] =
    useState<PausedGameSession | null>(null);

  const [lastSetRun, setLastSetRun] = useState<{
    attemptId: string;
    results: QuestionResult[];
    outcome: SetEvaluationOutcome;
  } | null>(null);

  const pauseCaptureRef = useRef<(() => PausedGameSession | null) | null>(null);
  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;

  const handleRegisterPauseCapture = useCallback(
    (captureFn: (() => PausedGameSession | null) | null) => {
      pauseCaptureRef.current = captureFn;
    },
    [],
  );

  // Sync adaptive device performance tier & probe actual frame pacing on startup
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.perfTier = performanceTier;
    }
    if (performanceTier === 'low') return;
    const cancelProbe = probeRuntimeFramePacing(() => {
      setPerformanceTier('low');
    });
    return cancelProbe;
  }, [performanceTier]);

  // Eagerly warm secondary lazy chunks during idle time while online so all screens work offline
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warmSecondaryChunks = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      void loadCoinRewardsScreen().catch(() => {});
      void loadAchievementsScreen().catch(() => {});
      void loadMathHeroScreen().catch(() => {});
      void loadProfileScreen().catch(() => {});
      void loadSettingsScreen().catch(() => {});
      void loadTricksLibrary().catch(() => {});
    };

    const ric = (
      window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;

    if (typeof ric === 'function') {
      const id = ric(warmSecondaryChunks, { timeout: 2500 });
      return () => {
        (
          window as unknown as { cancelIdleCallback?: (id: number) => void }
        ).cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(warmSecondaryChunks, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Handle browser Back navigation while playing: pause timer & preserve exact remaining time
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (screenRef.current !== 'playing') return;
      const snapshot = pauseCaptureRef.current?.() ?? null;
      if (snapshot) {
        saveActiveSession(snapshot);
        setPausedSession(snapshot);
        setActiveResumeSession(null);
        setScreen(difficultyToMapScreen(snapshot.difficulty));
      } else {
        setActiveResumeSession(null);
        setScreen(difficultyToMapScreen(settings.selectedDifficulty));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [settings.selectedDifficulty]);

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
    (chosenDifficulty: Difficulty, displayName?: string) => {
      if (displayName && displayName.trim().length > 0) {
        const updatedStats = updatePlayerProfile({
          displayName: displayName.trim().slice(0, 28),
        });
        setStats(updatedStats);
      }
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

  const pushPlayingHistoryEntry = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      window.history.pushState({ fatafatScreen: 'playing' }, '');
    } catch {
      // Ignore restricted history API environments
    }
  }, []);

  const handleStartActiveSet = useCallback(() => {
    clearActiveSession();
    setPausedSession(null);
    setActiveResumeSession(null);
    setGameKey((k) => k + 1);
    pushPlayingHistoryEntry();
    setScreen('playing');
  }, [pushPlayingHistoryEntry]);

  const handleResumePausedSet = useCallback(() => {
    const session = pausedSession ?? loadActiveSession();
    if (!session) return;
    setSettings((prev) => ({
      ...prev,
      selectedDifficulty: session.difficulty,
      operation: session.operation,
      inputMode: session.inputMode,
    }));
    setActiveSetNumber(session.setNumber);
    setActiveResumeSession(session);
    setPausedSession(null);
    setGameKey((k) => k + 1);
    pushPlayingHistoryEntry();
    setScreen('playing');
  }, [pausedSession, pushPlayingHistoryEntry]);

  const handlePauseAndLeaveGame = useCallback((snapshot: PausedGameSession) => {
    saveActiveSession(snapshot);
    setPausedSession(snapshot);
    setActiveResumeSession(null);
    setScreen(difficultyToMapScreen(snapshot.difficulty));
  }, []);

  const handleDiscardPausedSession = useCallback(() => {
    clearActiveSession();
    setPausedSession(null);
    setActiveResumeSession(null);
  }, []);

  const handleDiscardAndExitGame = useCallback(() => {
    clearActiveSession();
    setPausedSession(null);
    setActiveResumeSession(null);
    setScreen(difficultyToMapScreen(settings.selectedDifficulty));
  }, [settings.selectedDifficulty]);

  const handleCommitSetResult = useCallback(
    (
      attemptId: string,
      results: QuestionResult[],
      score: number,
      bestStreak: number,
    ) => {
      clearActiveSession();
      setPausedSession(null);
      setActiveResumeSession(null);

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
    clearActiveSession();
    setPausedSession(null);
    setActiveResumeSession(null);
    setStats(fresh);
    setActiveSetNumber(1);
    setLastSetRun(null);
  }, []);

  const showChromeHeader =
    screen !== 'splash' && screen !== 'onboarding' && screen !== 'playing';

  return (
    <div className="min-h-app-viewport bg-[#090909] text-white flex flex-col">
      {/* Mounted ONCE at root so normal navigation never unmounts or re-triggers the 8s offline toast */}
      <OfflineToast />

      {screen === 'splash' && <SplashScreen onComplete={handleSplashComplete} />}

      {screen === 'onboarding' && (
        <OnboardingScreen
          initialDifficulty={settings.selectedDifficulty}
          initialDisplayName={stats.profile.displayName}
          onComplete={handleOnboardingComplete}
        />
      )}

      {screen === 'playing' && (
        <GameArena
          key={gameKey}
          difficulty={settings.selectedDifficulty}
          setNumber={activeSetNumber}
          operation={settings.operation}
          inputMode={settings.inputMode}
          soundEnabled={settings.soundEnabled}
          hapticsEnabled={settings.hapticsEnabled}
          resumedSession={activeResumeSession}
          onToggleSound={() =>
            handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
          }
          onPauseAndLeave={handlePauseAndLeaveGame}
          onDiscardAndExit={handleDiscardAndExitGame}
          onRegisterPauseCapture={handleRegisterPauseCapture}
          onCommitSetResult={handleCommitSetResult}
          onFinishSet={handleFinishSet}
        />
      )}

      {showChromeHeader && (
        <>
          <Header currentScreen={screen} onNavigate={(next) => setScreen(next)} />

          {pausedSession && (
            <div className="w-full bg-[#171717] border-b border-[#F6D928]/40 px-3.5 min-[360px]:px-5 py-2.5">
              <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <Pause
                    className="w-3.5 h-3.5 text-[#F6D928] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-white font-semibold truncate">
                    Paused: {DIFFICULTY_CONFIGS[pausedSession.difficulty].label} Set #
                    {pausedSession.setNumber} · Q{pausedSession.questionIndex + 1}/
                    {QUESTIONS_PER_SET} ·{' '}
                    <span className="font-mono text-[#F6D928] tabular-nums">
                      {(pausedSession.remainingMs / 1000).toFixed(1)}s left
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResumePausedSet}
                    className="min-h-[44px] px-3.5 py-2 rounded-[10px] bg-[#F6D928] text-[#090909] font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition-all focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Resume Game</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDiscardPausedSession}
                    aria-label="Discard paused game"
                    className="min-h-[44px] min-w-[44px] rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-[#A1A1A1] hover:text-white flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}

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

            {screen === 'set_intro' && (
              <SetIntroScreen
                difficulty={settings.selectedDifficulty}
                setNumber={activeSetNumber}
                operation={settings.operation}
                inputMode={settings.inputMode}
                existingRecord={
                  stats.completedSets[settings.selectedDifficulty]?.[activeSetNumber]
                }
                pausedSession={pausedSession}
                onChangeOperation={(op: Operation) =>
                  handleUpdateSettings({ operation: op })
                }
                onChangeInputMode={(mode: InputMode) =>
                  handleUpdateSettings({ inputMode: mode })
                }
                onStartSet={handleStartActiveSet}
                onResumePausedSet={handleResumePausedSet}
                onBackToMap={() =>
                  setScreen(difficultyToMapScreen(settings.selectedDifficulty))
                }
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

            <OfflineChunkErrorBoundary onReturnHome={() => setScreen('home')}>
              <Suspense
                fallback={
                  <div className="max-w-5xl mx-auto app-page-container">
                    <div className="h-48 rounded-[20px] bg-[#171717] border border-[#333333]" />
                  </div>
                }
              >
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
                    performanceTier={performanceTier}
                    onUpdateSettings={handleUpdateSettings}
                    onReplayOnboarding={() => setScreen('onboarding')}
                    onReplaySplash={() => setScreen('splash')}
                    onResetAllProgress={handleResetAllProgress}
                  />
                )}

                {screen === 'tricks' && (
                  <TricksLibrary onPracticeTopic={handlePracticeTopicFromTricks} />
                )}
              </Suspense>
            </OfflineChunkErrorBoundary>
          </main>
        </>
      )}
    </div>
  );
}

export default App;
