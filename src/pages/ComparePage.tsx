import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { AlertCircle, ArrowLeftRight, GitCompare } from 'lucide-react';
import { compareTwoPhones } from '../lib/api';
import { formatPkr, formatPkrCompact } from '../lib/format';
import { ApiBanner } from '../components/ApiBanner';
import { ChartCard, CHART_TOOLTIP_STYLE } from '../components/ChartCard';
import { createDefaultPhone, PhoneForm } from '../components/PhoneForm';
import type { ComparePhonesResponse, OptionsMap, Phone } from '../types';

interface ComparePageProps {
  apiUrl: string;
  options: OptionsMap;
  optionsError: string | null;
  isLoadingOptions: boolean;
  onRetryOptions: () => void;
  onOpenSettings: () => void;
}

export function ComparePage({
  apiUrl,
  options,
  optionsError,
  isLoadingOptions,
  onRetryOptions,
  onOpenSettings,
}: ComparePageProps) {
  const [phoneA, setPhoneA] = useState<Phone>(() => createDefaultPhone(options, 0));
  const [phoneB, setPhoneB] = useState<Phone>(() => createDefaultPhone(options, 1));
  const [isComparing, setIsComparing] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ComparePhonesResponse | null>(null);

  useEffect(() => {
    const brands = Object.keys(options);
    if (brands.length === 0) return;

    setPhoneA((prev) => {
      if (prev.brand && options[prev.brand]?.includes(prev.model)) return prev;
      const b = brands[0];
      return { ...prev, brand: b, model: options[b]?.[0] || '' };
    });

    setPhoneB((prev) => {
      if (prev.brand && options[prev.brand]?.includes(prev.model)) return prev;
      const b = brands[1] || brands[0];
      const models = options[b] || [];
      return {
        ...prev,
        brand: b,
        model: models[1] || models[0] || '',
      };
    });
  }, [options]);

  const canSubmit =
    Boolean(apiUrl) &&
    Boolean(phoneA.brand && phoneA.model) &&
    Boolean(phoneB.brand && phoneB.model) &&
    !isComparing;

  function handleSwap() {
    setPhoneA(phoneB);
    setPhoneB(phoneA);
    setResult(null);
    setHasSubmitted(false);
    setError(null);
  }

  async function runCompare() {
    if (!apiUrl) {
      onOpenSettings();
      return;
    }
    setHasSubmitted(true);
    setIsComparing(true);
    setError(null);
    try {
      const data = await compareTwoPhones(apiUrl, phoneA, phoneB);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error ? err.message : 'Failed to compare the two phones.'
      );
    } finally {
      setIsComparing(false);
    }
  }

  function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    void runCompare();
  }

  const labelA = result?.first.model || `${phoneA.brand} ${phoneA.model}`.trim();
  const labelB = result?.second.model || `${phoneB.brand} ${phoneB.model}`.trim();

  const chartData = result
    ? [
        {
          slot: labelA === labelB ? `${labelA} (A)` : labelA,
          phoneLabel: 'Phone A',
          price: result.first.price,
          fill: '#0d6b4f',
        },
        {
          slot: labelA === labelB ? `${labelB} (B)` : labelB,
          phoneLabel: 'Phone B',
          price: result.second.price,
          fill: '#334155',
        },
      ]
    : [];

  const priceDiffAbs = result ? Math.abs(result.difference) : 0;
  const higherLabel = result
    ? result.first.price > result.second.price
      ? result.first.model
      : result.second.price > result.first.price
      ? result.second.model
      : null
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Compare two phones
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary mt-1.5">
            Place any two used configurations side by side to measure the exact price difference.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSwap}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-ink bg-white border border-line-strong hover:bg-canvas rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
          Swap phones
        </button>
      </div>

      <ApiBanner
        apiUrl={apiUrl}
        error={optionsError}
        onOpenSettings={onOpenSettings}
        onRetry={onRetryOptions}
        isRetrying={isLoadingOptions}
      />

      <form onSubmit={handleCompare} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section className="bg-white border border-line rounded-xl p-5 sm:p-6">
            <div className="pb-3 mb-4 border-b border-line flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-ink">Phone A</h2>
              {phoneA.brand && phoneA.model && (
                <span className="text-xs text-ink-muted truncate max-w-[180px]">
                  {phoneA.brand} {phoneA.model}
                </span>
              )}
            </div>
            <PhoneForm
              idPrefix="cmp-a"
              value={phoneA}
              options={options}
              onChange={setPhoneA}
              isLoadingOptions={isLoadingOptions}
              disabled={isComparing}
              compact
            />
          </section>

          <section className="bg-white border border-line rounded-xl p-5 sm:p-6">
            <div className="pb-3 mb-4 border-b border-line flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-ink">Phone B</h2>
              {phoneB.brand && phoneB.model && (
                <span className="text-xs text-ink-muted truncate max-w-[180px]">
                  {phoneB.brand} {phoneB.model}
                </span>
              )}
            </div>
            <PhoneForm
              idPrefix="cmp-b"
              value={phoneB}
              options={options}
              onChange={setPhoneB}
              isLoadingOptions={isLoadingOptions}
              disabled={isComparing}
              compact
            />
          </section>
        </div>

        {error && !hasSubmitted && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50/70 border border-red-200 text-sm text-red-900">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-start sm:justify-end">
          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 h-11 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <GitCompare className="w-4 h-4" aria-hidden="true" />
            {isComparing ? 'Comparing…' : 'Compare phones'}
          </button>
        </div>
      </form>

      {/* Results & Side-by-Side Bar Chart */}
      {hasSubmitted && (
        <div className="space-y-6">
          {!isComparing && result && (
            <section className="bg-white border border-line rounded-xl p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-xs text-ink-muted">Phone A · {result.first.model}</p>
                  <p className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-ink mt-1">
                    {formatPkr(result.first.price)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Phone B · {result.second.model}</p>
                  <p className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-ink mt-1">
                    {formatPkr(result.second.price)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Price difference</p>
                  <p className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-accent mt-1">
                    {formatPkr(priceDiffAbs)}
                  </p>
                  <p className="text-xs text-ink-secondary mt-1">
                    {higherLabel
                      ? `${higherLabel} is estimated higher`
                      : 'Both phones are priced evenly'}
                  </p>
                </div>
              </div>
            </section>
          )}

          <ChartCard
            title="Estimated price comparison"
            subtitle="Side-by-side comparison of Phone A and Phone B (PKR)"
            isLoading={isComparing}
            error={error}
            onRetry={() => void runCompare()}
            isEmpty={chartData.length === 0}
            emptyMessage="No comparison results returned."
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 16, left: 10, bottom: 26 }}
                >
                  <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="slot"
                    tick={{ fill: '#111827', fontSize: 12 }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                    label={{
                      value: 'Phone',
                      position: 'insideBottom',
                      offset: -18,
                      fill: '#6b7280',
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    tickFormatter={(v: number) => formatPkrCompact(v)}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                    label={{
                      value: 'Estimated price (PKR)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 0,
                      fill: '#6b7280',
                      fontSize: 11,
                      style: { textAnchor: 'middle' },
                    }}
                  />
                  <Tooltip
                    formatter={(value) => [formatPkr(Number(value)), 'Estimated price']}
                    labelFormatter={(_, payload) => {
                      const item = payload?.[0]?.payload as { phoneLabel?: string; slot?: string } | undefined;
                      return item ? `${item.phoneLabel}: ${item.slot}` : '';
                    }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                  />
                  <Bar dataKey="price" radius={[4, 4, 0, 0]} maxBarSize={88}>
                    {chartData.map((entry, idx) => (
                      <Cell key={`${entry.slot}-${idx}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
