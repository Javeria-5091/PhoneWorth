import { AlertTriangle, CheckCircle2, Scale } from 'lucide-react';
import type { DealVerdict } from '../types';

interface VerdictBadgeProps {
  verdict: DealVerdict;
  differencePercent?: number;
}

export function VerdictBadge({ verdict, differencePercent }: VerdictBadgeProps) {
  const styles: Record<
    DealVerdict,
    { wrapper: string; icon: typeof CheckCircle2; label: string }
  > = {
    'Good deal': {
      wrapper: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      icon: CheckCircle2,
      label: 'Good deal',
    },
    Fair: {
      wrapper: 'bg-amber-50 border-amber-200 text-amber-800',
      icon: Scale,
      label: 'Fair price',
    },
    Overpriced: {
      wrapper: 'bg-red-50 border-red-200 text-red-800',
      icon: AlertTriangle,
      label: 'Overpriced',
    },
  };

  const config = styles[verdict] || styles.Fair;
  const Icon = config.icon;
  const formattedPct =
    typeof differencePercent === 'number' && !Number.isNaN(differencePercent)
      ? `${differencePercent > 0 ? '+' : ''}${differencePercent.toFixed(1)}%`
      : null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md whitespace-nowrap shrink-0 ${config.wrapper}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
      {formattedPct && (
        <span className="font-mono tabular-nums opacity-90">({formattedPct})</span>
      )}
    </span>
  );
}
