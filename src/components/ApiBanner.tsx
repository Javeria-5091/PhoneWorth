import { AlertCircle, RefreshCw, Settings2 } from 'lucide-react';

interface ApiBannerProps {
  apiUrl: string;
  error: string | null;
  onOpenSettings: () => void;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function ApiBanner({
  apiUrl,
  error,
  onOpenSettings,
  onRetry,
  isRetrying = false,
}: ApiBannerProps) {
  if (!apiUrl) {
    return (
      <div className="bg-white border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Settings2 className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-ink">Connect your pricing API</h2>
            <p className="text-sm text-ink-secondary mt-0.5">
              Enter your FastAPI server URL in Settings to load phone brands, estimates, forecasts, and market analytics.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Open Settings
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50/70 border border-red-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-red-900">Could not reach the API</h2>
            <p className="text-sm text-red-800 mt-0.5 break-words">{error}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-900 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3.5 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Update URL
          </button>
        </div>
      </div>
    );
  }

  return null;
}
