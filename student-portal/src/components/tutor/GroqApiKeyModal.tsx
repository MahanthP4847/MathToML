'use client';

import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2, X } from 'lucide-react';
import { validateGroqApiKeyFormat } from '@/lib/groqPrompt';

interface GroqApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  currentKey: string;
  hasServerKey: boolean;
  onSaveKey: (key: string) => void;
}

export function GroqApiKeyModal({
  open,
  onClose,
  currentKey,
  hasServerKey,
  onSaveKey,
}: GroqApiKeyModalProps) {
  if (!open) return null;

  return (
    <GroqApiKeyModalContent
      key={currentKey}
      onClose={onClose}
      currentKey={currentKey}
      hasServerKey={hasServerKey}
      onSaveKey={onSaveKey}
    />
  );
}

function GroqApiKeyModalContent({
  onClose,
  currentKey,
  hasServerKey,
  onSaveKey,
}: Omit<GroqApiKeyModalProps, 'open'>) {
  const [draftKey, setDraftKey] = useState(currentKey);
  const [showKey, setShowKey] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const trimmedDraft = draftKey.trim();
  const isBlank = trimmedDraft.length === 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBlank) {
      setValidationError('Enter a valid Groq API key or use Clear Saved Key to remove it.');
      return;
    }
    const formatError = validateGroqApiKeyFormat(trimmedDraft);
    if (formatError) {
      setValidationError(formatError);
      return;
    }
    setValidationError(null);
    onSaveKey(trimmedDraft);
    onClose();
  };

  const handleClear = () => {
    setDraftKey('');
    setValidationError(null);
    onSaveKey('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="groq-key-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#2563EB]">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="groq-key-modal-title"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Configure Live Groq API Key
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Required for live AI lessons, Q&amp;A, and Explain-It-Back evaluation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Groq API key modal"
            className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasServerKey && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>
              A server-side <code className="font-mono font-semibold">GROQ_API_KEY</code> is
              active. Providing a key here overrides it for this browser tab only.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="groq-api-key-input"
              className="block text-xs font-medium text-[#0F172A]"
            >
              Groq API Key (<span className="font-mono text-[#64748B]">gsk_...</span>)
            </label>
            <div className="relative">
              <input
                id="groq-api-key-input"
                data-testid="api-key-input"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => {
                  setDraftKey(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="gsk_..."
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(validationError)}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 pr-10 text-xs font-mono text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {validationError && (
              <p
                role="alert"
                data-testid="api-key-validation-error"
                className="text-[11px] font-medium text-rose-700"
              >
                {validationError}
              </p>
            )}
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Stored strictly in <code className="font-mono">sessionStorage</code> for this
              tab and sent directly to <code className="font-mono">api.groq.com</code> via the
              local <code className="font-mono">/api/groq</code> proxy. Never saved to{' '}
              <code className="font-mono">localStorage</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {currentKey ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Saved Key
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="api-key-save-btn"
                disabled={isBlank}
                className="rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save Key for Session
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
