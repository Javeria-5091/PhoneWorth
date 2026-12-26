import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AlertCircle, ArrowUpRight, Search } from 'lucide-react';
import { fetchRecommendations } from '../lib/api';
import { formatAge, formatPkr, formatPkrCompact } from '../lib/format';
import { ApiBanner } from '../components/ApiBanner';
import { ChartCard, CHART_TOOLTIP_STYLE } from '../components/ChartCard';
import type { Phone, RecommendOption } from '../types';

const MIN_RAM_CHOICES = [2, 3, 4, 6, 8, 12, 16];
const MIN_STORAGE_CHOICES = [32, 64, 128, 256, 512];

interface RecommendPageProps {
  apiUrl: string;
  onOpenSettings: () => void;
  onEstimateOption: (phone: Phone) => void;
}

export function RecommendPage({
  apiUrl,
  onOpenSettings,
  onEstimateOption,
}: RecommendPageProps) {
  const [budgetPkr, setBudgetPkr] = useState('80000');
  const [minRam, setMinRam] = useState(6);
  const [minStorage, setMinStorage] = useState(128);
  const [submittedBudget, setSubmittedBudget] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<RecommendOption[] | null>(null);

  async function runSearch() {
    if (!apiUrl) {
      onOpenSettings();
      return;
    }

    const numericBudget = Number(budgetPkr.replace(/[^\d.]/g, ''));
    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
      setError('Enter a valid budget in PKR.');
      return;
    }

    const roundedBudget = Math.round(numericBudget);
    setHasSubmitted(true);
    setSubmittedBudget(roundedBudget);
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchRecommendations(apiUrl, {
        budget_pkr: roundedBudget,
        min_ram_gb: minRam,
        min_storage_gb: minStorage,
      });
      setOptions(Array.isArray(res.options) ? res.options : []);
    } catch (err) {
      setOptions(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load recommendations from the API.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runSearch();
  }

  function handleSelectOption(opt: RecommendOption) {
    onEstimateOption({
      brand: opt.brand,
      model: opt.model,
      ram_gb: opt.ram_gb,
      storage_gb: opt.storage_gb,
      age_months: Math.min(120, Math.max(0, Math.round(opt.typical_age || 12))),
      battery_health: 88,
      condition: 'Good',
      pta_approved: 'Yes',
      has_box: 'Yes',
      city: 'Islamabad',
    });
  }

  const chartData = (options || []).map((opt) => ({
    label: opt.model,
    fullName: `${opt.brand} ${opt.model}`,
    specs: `${opt.ram_gb} GB / ${opt.storage_gb >= 1024 ? '1 TB' : `${opt.storage_gb} GB`}`,
    typical_price: opt.typical_price,
    typical_age: opt.typical_age,
    listings: opt.listings,
  }));

  const maxBarPrice = chartData.reduce((m, d) => Math.max(m, d.typical_price), 0);
  const yDomainMax = Math.ceil(Math.max(maxBarPrice, submittedBudget || 0) * 1.12);

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Recommend by budget
        </h1>
        <p className="text-sm sm:text-base text-ink-secondary mt-1.5">
          Set your maximum budget and minimum specs to find matching used phones in Pakistan.
        </p>
      </div>

      <ApiBanner apiUrl={apiUrl} error={null} onOpenSettings={onOpenSettings} />

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-line rounded-xl p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label
              htmlFor="rec-budget"
              className="block text-sm font-medium text-ink mb-1.5"
            >
              Budget (PKR)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-muted font-medium pointer-events-none">
                Rs
              </span>
              <input
                id="rec-budget"
                type="number"
                inputMode="numeric"
                min={1000}
                step={1000}
                value={budgetPkr}
                onChange={(e) => setBudgetPkr(e.target.value)}
                disabled={isLoading}
                className="w-full h-11 pl-10 pr-3.5 text-sm font-mono tabular-nums bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rec-ram"
              className="block text-sm font-medium text-ink mb-1.5"
            >
              Minimum RAM
            </label>
            <select
              id="rec-ram"
              value={minRam}
              onChange={(e) => setMinRam(Number(e.target.value))}
              disabled={isLoading}
              className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas"
            >
              {MIN_RAM_CHOICES.map((gb) => (
                <option key={gb} value={gb}>
                  {gb} GB+
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rec-storage"
              className="block text-sm font-medium text-ink mb-1.5"
            >
              Minimum Storage
            </label>
            <select
              id="rec-storage"
              value={minStorage}
              onChange={(e) => setMinStorage(Number(e.target.value))}
              disabled={isLoading}
              className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas"
            >
              {MIN_STORAGE_CHOICES.map((gb) => (
                <option key={gb} value={gb}>
                  {gb} GB+
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading || !apiUrl}
            className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {isLoading ? 'Searching…' : 'Find phones'}
          </button>
        </div>

        {error && !hasSubmitted && (
          <div className="mt-4 flex items-start gap-2.5 p-3 rounded-lg bg-red-50/70 border border-red-200 text-sm text-red-900">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Initial empty state */}
      {!hasSubmitted ? (
        <div className="bg-white border border-line rounded-xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent mx-auto flex items-center justify-center">
            <Search className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-ink mt-4">
            Find phones within your budget
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto mt-1.5">
            Enter a budget in PKR along with minimum RAM and storage to view typical models, prices, and a budget comparison chart.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Bar Chart: Typical Price vs Budget Line */}
          <ChartCard
            title="Typical price vs your budget"
            subtitle="Suggested models compared against your maximum budget (PKR)"
            headerRight={
              submittedBudget !== null ? (
                <span className="text-xs font-mono tabular-nums text-ink-secondary">
                  Budget: {formatPkr(submittedBudget)}
                </span>
              ) : undefined
            }
            isLoading={isLoading}
            error={error}
            onRetry={() => void runSearch()}
            isEmpty={chartData.length === 0}
            emptyMessage="No matching phones found to chart for this budget."
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 18, right: 16, left: 10, bottom: 42 }}
                >
                  <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#4b5563', fontSize: 11 }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                    interval={0}
                    angle={chartData.length > 4 ? -25 : 0}
                    textAnchor={chartData.length > 4 ? 'end' : 'middle'}
                    height={chartData.length > 4 ? 58 : 34}
                    label={{
                      value: 'Suggested phone',
                      position: 'insideBottom',
                      offset: -28,
                      fill: '#6b7280',
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    domain={[0, yDomainMax > 0 ? yDomainMax : 'auto']}
                    tickFormatter={(val: number) => formatPkrCompact(val)}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                    label={{
                      value: 'Typical price (PKR)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 0,
                      fill: '#6b7280',
                      fontSize: 11,
                      style: { textAnchor: 'middle' },
                    }}
                  />
                  <Tooltip
                    formatter={(value) => [formatPkr(Number(value)), 'Typical price']}
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as
                        | { fullName?: string; specs?: string; typical_age?: number; listings?: number }
                        | undefined;
                      if (!row) return '';
                      return `${row.fullName} · ${row.specs} · ${formatAge(row.typical_age || 0)}`;
                    }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                  />
                  {submittedBudget !== null && (
                    <ReferenceLine
                      y={submittedBudget}
                      stroke="#b91c1c"
                      strokeDasharray="5 4"
                      strokeWidth={2}
                      label={{
                        value: `Budget ${formatPkr(submittedBudget)}`,
                        position: 'insideTopRight',
                        fill: '#b91c1c',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  )}
                  <Bar
                    dataKey="typical_price"
                    name="Typical price"
                    fill="#0d6b4f"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Cards Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-line rounded-xl p-5 h-44" />
              ))}
            </div>
          ) : options && options.length === 0 ? (
            <div className="bg-white border border-line rounded-xl p-8 text-center">
              <h2 className="text-base font-semibold text-ink">No matching phones found</h2>
              <p className="text-sm text-ink-secondary mt-1">
                Try raising your budget slightly or lowering the minimum RAM or storage requirements.
              </p>
            </div>
          ) : options && options.length > 0 ? (
            <div className="space-y-3">
              <p className="text-xs text-ink-muted">
                Showing {options.length} {options.length === 1 ? 'option' : 'options'} matching your criteria
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {options.map((opt, idx) => (
                  <article
                    key={`${opt.brand}-${opt.model}-${opt.ram_gb}-${opt.storage_gb}-${idx}`}
                    className="bg-white border border-line rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors"
                  >
                    <div>
                      <p className="text-xs text-ink-muted">{opt.brand}</p>
                      <h3 className="text-base font-semibold text-ink mt-0.5">
                        {opt.model}
                      </h3>
                      <p className="text-2xl font-semibold font-mono tabular-nums text-accent mt-3">
                        {formatPkr(opt.typical_price)}
                      </p>
                      <p className="text-xs text-ink-secondary mt-2 font-mono tabular-nums">
                        {opt.ram_gb} GB RAM · {opt.storage_gb >= 1024 ? '1 TB' : `${opt.storage_gb} GB`} · {formatAge(opt.typical_age)} · {opt.listings.toLocaleString('en-US')} listings
                      </p>
                    </div>

                    <div className="pt-3 border-t border-line">
                      <button
                        type="button"
                        onClick={() => handleSelectOption(opt)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-ink bg-canvas hover:bg-accent-soft hover:text-accent rounded-lg transition-colors cursor-pointer"
                      >
                        Estimate this phone
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
