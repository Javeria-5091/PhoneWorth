import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X, Trash2 } from 'lucide-react';
import { fetchOptions } from '../lib/api';
import { normalizeApiUrl } from '../lib/format';
import type { OptionsMap } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  currentApiUrl: string;
  onClose: () => void;
  onSaveUrl: (cleanUrl: string, loadedOptions?: OptionsMap) => void;
}

export function SettingsModal({
  isOpen,
  currentApiUrl,
  onClose,
  onSaveUrl,
}: SettingsModalProps) {
  const [draftUrl, setDraftUrl] = useState(currentApiUrl);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftUrl(currentApiUrl);
      setFeedback(null);
    }
  }, [isOpen, currentApiUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanedPreview = normalizeApiUrl(draftUrl);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const clean = normalizeApiUrl(draftUrl);
    if (!clean) {
      onSaveUrl('');
      onClose();
      return;
    }

    if (!/^https?:\/\//i.test(clean)) {
      setFeedback({
        type: 'error',
        message: 'Please enter a full URL starting with https:// or http://',
      });
      return;
    }

    setIsTesting(true);
    setFeedback(null);
    try {
      const options = await fetchOptions(clean);
      const brandCount = Object.keys(options).length;
      const modelCount = Object.values(options).reduce((sum, list) => sum + list.length, 0);
      onSaveUrl(clean, options);
      setFeedback({
        type: 'success',
        message: `Connected and saved. Loaded ${brandCount} brands and ${modelCount} models.`,
      });
      window.setTimeout(() => {
        onClose();
      }, 650);
    } catch (err) {
      // Save the normalized URL anyway so the user can retry after fixing CORS/tunnel
      onSaveUrl(clean);
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? `URL saved, but checking /options failed: ${err.message}`
            : 'URL saved, but could not verify /options.',
      });
    } finally {
      setIsTesting(false);
    }
  }

  function handleClear() {
    setDraftUrl('');
    onSaveUrl('');
    setFeedback(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white border border-line rounded-xl shadow-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="settings-modal-title"
              className="text-lg font-semibold text-ink tracking-tight"
            >
              API Settings
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Point PhoneWorth to your running FastAPI server. Trailing slashes are removed automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 text-ink-muted hover:text-ink rounded-lg hover:bg-canvas transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="api-url-input"
              className="block text-sm font-medium text-ink mb-1.5"
            >
              API URL
            </label>
            <input
              id="api-url-input"
              type="url"
              inputMode="url"
              value={draftUrl}
              onChange={(e) => {
                setDraftUrl(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="https://your-api-host.example"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-line-strong rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent"
            />
            {draftUrl && cleanedPreview !== draftUrl.trim() && (
              <p className="mt-1.5 text-xs text-ink-muted font-mono break-all">
                Saved as: {cleanedPreview}
              </p>
            )}
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2.5 p-3 rounded-lg border text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-red-50/70 border-red-200 text-red-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <p className="text-xs text-ink-muted">
            Saved locally in your browser. Chat uses the built-in n8n assistant automatically.
          </p>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
            <button
              type="button"
              onClick={handleClear}
              disabled={!draftUrl && !currentApiUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-ink-secondary hover:text-red-700 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-ink-secondary hover:text-ink hover:bg-canvas rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isTesting}
                className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isTesting ? 'Checking…' : 'Save API URL'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
