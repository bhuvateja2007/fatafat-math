import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Keyboard,
  LayoutGrid,
  RotateCcw,
  Smartphone,
  Trash2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { InputMode, UserSettings } from '../types/math';
import { PerformanceTier } from '../utils/devicePerformance';
import { usePWAInstall } from '../utils/usePWAInstall';
import { PWAInstallButton } from './PWAInstallWidgets';

interface SettingsScreenProps {
  settings: UserSettings;
  performanceTier?: PerformanceTier;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onReplayOnboarding: () => void;
  onReplaySplash: () => void;
  onResetAllProgress: () => void;
}

export function SettingsScreen({
  settings,
  performanceTier = 'mid',
  onUpdateSettings,
  onReplayOnboarding,
  onReplaySplash,
  onResetAllProgress,
}: SettingsScreenProps) {
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmedNotice, setResetConfirmedNotice] = useState(false);
  const { isInstalled } = usePWAInstall();

  const tierDescription =
    performanceTier === 'low'
      ? 'Low-Power Mobile Optimization Active (GPU blur suppression & streamlined transitions)'
      : performanceTier === 'high'
        ? 'High-Performance Desktop/Flagship Profile Active'
        : 'Balanced Standard Mobile/Tablet Profile Active';

  return (
    <div className="max-w-3xl mx-auto app-page-container flex flex-col gap-6 sm:gap-8 animate-surface-enter">
      <section className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-[#F6D928] tracking-widest uppercase">
          PREFERENCES & SYSTEM
        </span>
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-[#A1A1A1]">
          Customize audio, tactile feedback, answer input controls, and standalone app installation.
        </p>
      </section>

      {resetConfirmedNotice && (
        <div
          role="status"
          className="px-4 py-3 rounded-[12px] bg-[#122B1A] border border-[#30D158] text-xs font-semibold text-[#30D158] flex flex-wrap items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>All set progress, coins, and statistics have been reset to default.</span>
          </span>
          <button
            type="button"
            onClick={() => setResetConfirmedNotice(false)}
            className="min-h-[44px] px-2 text-white underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Audio, Haptics & Motion */}
      <section className="bg-[#171717] border border-[#333333] rounded-[18px] divide-y divide-[#262626]">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-[#F6D928] mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-5 h-5 text-[#A1A1A1] mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-white">Sound Effects</span>
              <span className="text-xs text-[#A1A1A1]">
                Synthesized chimes for correct answers, urgent timer ticks, and set completion.
              </span>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            onClick={() =>
              onUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
            className={`min-h-[44px] min-w-[84px] px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              settings.soundEnabled
                ? 'bg-[#F6D928] text-[#090909]'
                : 'bg-[#222222] text-[#A1A1A1] border border-[#333333]'
            }`}
          >
            {settings.soundEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <Vibrate className="w-5 h-5 text-[#F6D928] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-white">Haptic Vibration</span>
              <span className="text-xs text-[#A1A1A1]">
                Subtle tactile feedback on supported mobile devices when submitting answers.
              </span>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.hapticsEnabled}
            onClick={() =>
              onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })
            }
            className={`min-h-[44px] min-w-[84px] px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              settings.hapticsEnabled
                ? 'bg-[#F6D928] text-[#090909]'
                : 'bg-[#222222] text-[#A1A1A1] border border-[#333333]'
            }`}
          >
            {settings.hapticsEnabled ? 'Enabled' : 'Off'}
          </button>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <Cpu className="w-5 h-5 text-[#F6D928] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-white">Reduced Motion</span>
              <span className="text-xs text-[#A1A1A1]">
                Minimize shake and entrance animations for distraction-free focus and maximum battery/GPU efficiency.
              </span>
              <span className="text-[11px] font-mono text-[#F6D928] pt-0.5">
                {tierDescription}
              </span>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.reducedMotion}
            onClick={() =>
              onUpdateSettings({ reducedMotion: !settings.reducedMotion })
            }
            className={`min-h-[44px] min-w-[84px] px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              settings.reducedMotion
                ? 'bg-[#F6D928] text-[#090909]'
                : 'bg-[#222222] text-[#A1A1A1] border border-[#333333]'
            }`}
          >
            {settings.reducedMotion ? 'On' : 'Off'}
          </button>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-bold text-white">
              Default Answer Input Mode
            </span>
            <span className="text-xs text-[#A1A1A1]">
              Choose between 4 multiple-choice buttons or direct numeric keypad entry.
            </span>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#090909] border border-[#333333] self-start sm:self-auto"
            role="group"
            aria-label="Default answer input mode"
          >
            {(
              [
                { id: 'choices', label: '4 Choices', Icon: LayoutGrid },
                { id: 'keypad', label: 'Keypad', Icon: Keyboard },
              ] as { id: InputMode; label: string; Icon: typeof LayoutGrid }[]
            ).map(({ id, label, Icon }) => {
              const active = settings.inputMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ inputMode: id })}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#F6D928] text-[#090909]'
                      : 'text-[#A1A1A1] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* PWA Standalone Application Experience */}
      <section className="bg-[#171717] border border-[#333333] rounded-[18px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <Smartphone className="w-5 h-5 text-[#F6D928] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-bold text-white">
              Standalone App Mode (PWA)
            </span>
            <span className="text-xs text-[#A1A1A1]">
              {isInstalled
                ? 'Running in installed standalone mode with offline caching active.'
                : 'Install Fatafat Math to your home screen or desktop for a dedicated standalone window and full offline play.'}
            </span>
          </div>
        </div>

        <div className="shrink-0">
          {isInstalled ? (
            <span className="px-3 py-1.5 rounded-[10px] bg-[#122B1A] border border-[#30D158]/40 text-xs font-bold text-[#30D158]">
              Installed
            </span>
          ) : (
            <PWAInstallButton />
          )}
        </div>
      </section>

      {/* Tours & Data Management */}
      <section className="bg-[#171717] border border-[#333333] rounded-[18px] divide-y divide-[#262626]">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-bold text-white">
              Onboarding & Splash Tours
            </span>
            <span className="text-xs text-[#A1A1A1]">
              Revisit the animated splash screen or 3-step product walkthrough anytime.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReplayOnboarding}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-xs font-semibold text-white transition-colors"
            >
              Onboarding
            </button>
            <button
              type="button"
              onClick={onReplaySplash}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Splash</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-bold text-[#FF6961]">
              Reset All Stored Progress
            </span>
            <span className="text-xs text-[#A1A1A1]">
              Clears completed sets, coins, achievements, and session history from this device.
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="min-h-[44px] self-start sm:self-auto px-4 py-2 rounded-[10px] bg-[#2C1312] hover:brightness-110 border border-[#FF453A] text-xs font-bold text-[#FF6961] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Data</span>
          </button>
        </div>
      </section>

      {/* In-App Reset Confirmation Dialog (No browser window.confirm) */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
        >
          <div className="w-full max-w-sm rounded-[20px] bg-[#171717] border border-[#333333] p-6 flex flex-col gap-5 animate-surface-enter">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-[12px] bg-[#2C1312] border border-[#FF453A] flex items-center justify-center shrink-0">
                <AlertTriangle
                  className="w-5 h-5 text-[#FF6961]"
                  aria-hidden="true"
                />
              </div>
              <div className="flex flex-col gap-1">
                <h2 id="reset-confirm-title" className="text-lg font-bold text-white">
                  Reset All Progress?
                </h2>
                <p className="text-xs text-[#A1A1A1] leading-relaxed">
                  This will permanently reset your completed sets across Easy, Normal, and Hard, your coin balance, and all unlocked achievements.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-[12px] bg-[#222222] hover:bg-[#2C2C2E] border border-[#333333] text-white font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllProgress();
                  setShowResetModal(false);
                  setResetConfirmedNotice(true);
                }}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-[12px] bg-[#FF453A] text-[#090909] font-bold text-xs"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
