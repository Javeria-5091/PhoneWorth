import type { ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  fontSize: '12px',
  fontFamily: 'JetBrains Mono, monospace',
  color: '#111827',
};

interface ChartCardProps {
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  headerRight,
  isLoading = false,
  error = null,
  onRetry,
  isEmpty = false,
  emptyMessage = 'No data available to chart.',
  children,
}: ChartCardProps) {
  return (
    <section className="bg-white border border-line rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {subtitle && (
            <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      {isLoading ? (
        <div
          className="h-64 w-full rounded-lg bg-canvas border border-line animate-pulse flex items-center justify-center"
          role="status"
          aria-label={`Loading ${title}`}
        >
          <span className="text-xs text-ink-muted">Loading chart…</span>
        </div>
      ) : error ? (
        <div className="h-64 w-full rounded-lg bg-red-50/60 border border-red-200 px-5 flex flex-col items-center justify-center text-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-red-700" aria-hidden="true" />
          <p className="text-sm font-medium text-red-900">Unable to load chart</p>
          <p className="text-xs text-red-800 max-w-sm break-words">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      ) : isEmpty ? (
        <div className="h-64 w-full rounded-lg bg-canvas border border-line flex items-center justify-center text-sm text-ink-muted px-4 text-center">
          {emptyMessage}
        </div>
      ) : (
        children
      )}
    </section>
  );
}
