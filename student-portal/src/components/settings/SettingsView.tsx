'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { usePortal } from '@/context/PortalContext';
import { LearningFormatPreference, TimingMode } from '@/types/portal';

const FORMAT_OPTIONS: Array<{ id: LearningFormatPreference; label: string }> = [
  { id: 'text', label: 'Text & worked examples' },
  { id: 'visual', label: 'Visual diagrams & cheat sheets' },
  { id: 'flashcards', label: 'Viva / recall cards' },
  { id: 'video', label: 'Curated video segments' },
  { id: 'audio', label: 'Reviewed audio / transcripts (when available)' },
  { id: 'no-preference', label: 'No preference' },
];

export function SettingsView() {
  const { state, updateAcademicProfile, resetProgress, logout } = usePortal();
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const profile = state.academicProfile;

  const notifySaved = () => {
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  };

  const toggleFormat = (id: LearningFormatPreference) => {
    let next: LearningFormatPreference[];
    if (id === 'no-preference') {
      next = ['no-preference'];
    } else {
      const withoutNone = profile.formatPreferences.filter((f) => f !== 'no-preference');
      next = withoutNone.includes(id)
        ? withoutNone.filter((f) => f !== id)
        : [...withoutNone, id];
      if (next.length === 0) next = ['no-preference'];
    }
    updateAcademicProfile({ formatPreferences: next });
    notifySaved();
  };

  const handleTimingChange = (mode: TimingMode) => {
    updateAcademicProfile({ timingPreference: mode });
    notifySaved();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            Settings &amp; Accessibility
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Academic context, format preferences &amp; privacy
          </h1>
        </div>

        {savedFlash && (
          <span
            role="status"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Saved
          </span>
        )}
      </div>

      {/* Format Preferences (F1) */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#0B132B]">Preferred Content Formats</h2>
        </div>
        <p className="text-xs text-[#475569]">
          Changing preferences highlights matching resources without hiding or locking any other learning material.
        </p>
        <div className="flex flex-wrap gap-2">
          {FORMAT_OPTIONS.map((opt) => {
            const active = profile.formatPreferences.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFormat(opt.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-blue-50 border-[#2563EB] text-[#1D4ED8] font-semibold'
                    : 'bg-white border-[#CBD5E1] text-[#334155]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Timing & Accessibility */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#0B132B]">Default Timing Mode</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Default timing mode">
          {(
            [
              { id: 'standard', label: 'Standard (5 min)' },
              { id: 'extended', label: 'Extended (10 min)' },
              { id: 'untimed', label: 'Untimed' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={profile.timingPreference === mode.id}
              onClick={() => handleTimingChange(mode.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                profile.timingPreference === mode.id
                  ? 'bg-blue-50 border-[#2563EB] text-[#1D4ED8]'
                  : 'bg-white border-[#CBD5E1] text-[#334155]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </section>

      {/* Privacy, Session & Data Reset */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#0B132B]">Account, Privacy &amp; Session</h2>
        </div>

        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs text-[#334155] space-y-1">
          <div>
            <strong>Signed in as:</strong> {state.session?.name} ({state.session?.email})
          </div>
          <div>
            <strong>Session ID:</strong> <code>{state.session?.studentId}</code> ·{' '}
            <strong>Mode:</strong> {state.session?.mode === 'supervised-pilot' ? 'Isolated Supervised Pilot' : 'Local Demo'}
          </div>
          <div>
            <strong>AI Privacy:</strong> Only the current topic, authored curriculum context, and your concept tags are sent when you explicitly ask the optional Groq Tutor. No personal names, emails, or IDs are sent.
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9]">
          {!confirmReset ? (
            <button
              type="button"
              data-testid="settings-reset-btn"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset My Learning Progress</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-rose-800 font-medium">
                Clear all checks and plans for {state.session?.studentId} only?
              </span>
              <button
                type="button"
                data-testid="settings-confirm-reset"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
              >
                Yes, Reset Progress
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs text-[#334155] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => logout(false)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              data-testid="settings-wipe-signout"
              onClick={() => logout(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
            >
              <span>Shared Device: Wipe &amp; Sign Out</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
