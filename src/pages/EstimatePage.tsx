import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AlertCircle, Calculator, TrendingDown } from 'lucide-react';
import {
  compareAskingPrice,
  fetchForecast,
  fetchValueFactors,
  predictPrice,
} from '../lib/api';
import {
  formatFactorLabel,
  formatPkr,
  formatPkrCompact,
  formatPkrDelta,
} from '../lib/format';
import { ApiBanner } from '../components/ApiBanner';
import { ChartCard, CHART_TOOLTIP_STYLE } from '../components/ChartCard';
import { createDefaultPhone, PhoneForm } from '../components/PhoneForm';
import { VerdictBadge } from '../components/VerdictBadge';
import type {
  CompareAskingResponse,
  ForecastResponse,
  OptionsMap,
  Phone,
  PredictResponse,
  ValueFactorsResponse,
} from '../types';

interface EstimatePageProps {
  apiUrl: string;
  options: OptionsMap;
  optionsError: string | null;
  isLoadingOptions: boolean;
  onRetryOptions: () => void;
  onOpenSettings: () => void;
  prefillPhone?: { phone: Phone; key: number } | null;
}

export function EstimatePage({
  apiUrl,
  options,
  optionsError,
  isLoadingOptions,
  onRetryOptions,
  onOpenSettings,
  prefillPhone,
}: EstimatePageProps) {
  const [phone, setPhone] = useState<Phone>(() => createDefaultPhone(options, 0));
  const [askingPriceInput, setAskingPriceInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const [prediction, setPrediction] = useState<PredictResponse | null>(null);
  const [askingResult, setAskingResult] = useState<CompareAskingResponse | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [submittedAskingPrice, setSubmittedAskingPrice] = useState<number | null>(null);

  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [forecastError, setForecastError] = useState<string | null>(null);

  const [valueFactors, setValueFactors] = useState<ValueFactorsResponse | null>(null);
  const [factorsError, setFactorsError] = useState<string | null>(null);

  const [submittedPhone, setSubmittedPhone] = useState<Phone | null>(null);

  // Populate initial brand/model once options arrive
  useEffect(() => {
    const brands = Object.keys(options);
    if (brands.length === 0) return;
    setPhone((prev) => {
      if (prev.brand && options[prev.brand]?.includes(prev.model)) {
        return prev;
      }
      const nextBrand = options[prev.brand] ? prev.brand : brands[0];
      const nextModels = options[nextBrand] || [];
      return {
        ...prev,
        brand: nextBrand,
        model: nextModels.includes(prev.model) ? prev.model : nextModels[0] || '',
      };
    });
  }, [options]);

  // Apply prefill from Recommend page
  useEffect(() => {
    if (prefillPhone) {
      setPhone(prefillPhone.phone);
      setAskingPriceInput('');
      setPrediction(null);
      setAskingResult(null);
      setSubmittedAskingPrice(null);
      setForecast(null);
      setValueFactors(null);
      setSubmitError(null);
      setCompareError(null);
      setForecastError(null);
      setFactorsError(null);
      setHasSubmitted(false);
    }
  }, [prefillPhone]);

  const parsedAskingPrice = (() => {
    const cleaned = askingPriceInput.replace(/[^\d.]/g, '');
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
  })();

  const canSubmit =
    Boolean(apiUrl) && Boolean(phone.brand) && Boolean(phone.model) && !isSubmitting;

  async function runEstimate() {
    if (!apiUrl) {
      onOpenSettings();
      return;
    }
    if (!phone.brand || !phone.model) {
      setSubmitError('Select a brand and model to get an estimate.');
      return;
    }

    const askingToCompare = parsedAskingPrice;

    setHasSubmitted(true);
    setIsSubmitting(true);
    setSubmitError(null);
    setCompareError(null);
    setForecastError(null);
    setFactorsError(null);
    setSubmittedAskingPrice(askingToCompare);
    setAskingResult(null);

    const tasks = await Promise.allSettled([
      predictPrice(apiUrl, phone),
      fetchForecast(apiUrl, phone),
      fetchValueFactors(apiUrl, phone),
      askingToCompare !== null
        ? compareAskingPrice(apiUrl, phone, askingToCompare)
        : Promise.resolve(null),
    ]);

    const [predRes, forecastRes, factorsRes, compareRes] = tasks;

    if (predRes.status === 'fulfilled') {
      setPrediction(predRes.value);
      setSubmittedPhone(phone);
    } else {
      setPrediction(null);
      setSubmitError(
        predRes.reason instanceof Error
          ? predRes.reason.message
          : 'Failed to fetch price estimate.'
      );
    }

    if (forecastRes.status === 'fulfilled') {
      setForecast(forecastRes.value);
    } else {
      setForecast(null);
      setForecastError(
        forecastRes.reason instanceof Error
          ? forecastRes.reason.message
          : 'Could not load resale forecast.'
      );
    }

    if (factorsRes.status === 'fulfilled') {
      setValueFactors(factorsRes.value);
    } else {
      setValueFactors(null);
      setFactorsError(
        factorsRes.reason instanceof Error
          ? factorsRes.reason.message
          : 'Could not load value factors.'
      );
    }

    if (askingToCompare !== null) {
      if (compareRes.status === 'fulfilled' && compareRes.value) {
        setAskingResult(compareRes.value);
      } else {
        setAskingResult(null);
        setCompareError(
          compareRes.status === 'rejected' && compareRes.reason instanceof Error
            ? compareRes.reason.message
            : 'Could not compare asking price.'
        );
      }
    }

    setIsSubmitting(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runEstimate();
  }

  const forecastPoints = forecast?.forecast
    ? [...forecast.forecast]
        .sort((a, b) => a.months_later - b.months_later)
        .map((pt) => ({
          ...pt,
          label: pt.months_later === 0 ? 'Now' : `${pt.months_later} mo`,
        }))
    : [];

  const factorChartData = valueFactors?.gain
    ? Object.entries(valueFactors.gain)
        .map(([label, amount]) => ({
          key: label,
          label: formatFactorLabel(label),
          gain: Number(amount),
        }))
        .filter((item) => Number.isFinite(item.gain))
        .sort((a, b) => b.gain - a.gain)
    : [];

  const askingComparisonData =
    askingResult && submittedAskingPrice !== null
      ? [
          {
            name: 'Estimated price',
            price: askingResult.estimated_price,
            fill: '#0d6b4f',
          },
          {
            name: 'Asking price',
            price: submittedAskingPrice,
            fill:
              askingResult.verdict === 'Good deal'
                ? '#15803d'
                : askingResult.verdict === 'Overpriced'
                ? '#b91c1c'
                : '#b45309',
          },
        ]
      : [];

  const rangeMarkerPercent = (() => {
    if (!prediction) return 50;
    const [low, high] = prediction.range;
    if (high <= low) return 50;
    const pct = ((prediction.estimated_price - low) / (high - low)) * 100;
    return Math.min(96, Math.max(4, pct));
  })();

  const factorChartHeight = Math.max(240, factorChartData.length * 42 + 64);

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Estimate phone value
        </h1>
        <p className="text-sm sm:text-base text-ink-secondary mt-1.5">
          Check the fair market price in Pakistan, evaluate a seller’s asking price, and see how value shifts over the next 24 months.
        </p>
      </div>

      <ApiBanner
        apiUrl={apiUrl}
        error={optionsError}
        onOpenSettings={onOpenSettings}
        onRetry={onRetryOptions}
        isRetrying={isLoadingOptions}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form panel */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-line rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="pb-3 border-b border-line">
            <h2 className="text-base font-semibold text-ink">Phone details</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Fields match typical listings across Islamabad, Lahore, Karachi, and Rawalpindi.
            </p>
          </div>

          <PhoneForm
            idPrefix="est"
            value={phone}
            options={options}
            onChange={setPhone}
            isLoadingOptions={isLoadingOptions}
            disabled={isSubmitting}
          />

          <div className="pt-4 border-t border-line">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="est-asking-price"
                className="text-sm font-medium text-ink"
              >
                Asking price (PKR)
              </label>
              <span className="text-xs text-ink-muted">Optional</span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-muted font-medium pointer-events-none">
                Rs
              </span>
              <input
                id="est-asking-price"
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                value={askingPriceInput}
                onChange={(e) => setAskingPriceInput(e.target.value)}
                placeholder="e.g. 92000"
                disabled={isSubmitting}
                className="w-full h-11 pl-10 pr-3.5 text-sm font-mono tabular-nums bg-white border border-line-strong rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas"
              />
            </div>
            <p className="text-xs text-ink-muted mt-1.5">
              Add a seller’s asking price to get a deal verdict and comparison chart.
            </p>
          </div>

          {submitError && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50/70 border border-red-200 text-sm text-red-900">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
            {isSubmitting ? 'Calculating estimate…' : 'Estimate price'}
          </button>
        </form>

        {/* Results panel */}
        <div className="lg:col-span-7 space-y-6">
          {!hasSubmitted ? (
            <div className="bg-white border border-line rounded-xl p-8 sm:p-10 text-center">
              <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent mx-auto flex items-center justify-center">
                <Calculator className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-ink mt-4">
                Ready to price your phone
              </h2>
              <p className="text-sm text-ink-secondary max-w-md mx-auto mt-1.5">
                {apiUrl
                  ? 'Fill in the phone specs on the left and press Estimate price to view the market value, 24-month resale forecast, and value-boosting factors.'
                  : 'Add your FastAPI server URL in Settings first, then select any phone to generate its full estimate.'}
              </p>
              {!apiUrl && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="mt-5 px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
                >
                  Open Settings
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Primary Estimate Card */}
              {isSubmitting ? (
                <div className="bg-white border border-line rounded-xl p-6 space-y-4 animate-pulse">
                  <div className="h-4 w-36 bg-line rounded" />
                  <div className="h-12 w-56 bg-line rounded" />
                  <div className="h-2.5 w-full bg-canvas rounded-full" />
                </div>
              ) : (
                prediction && (
                  <section className="bg-white border border-line rounded-xl p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-ink-muted">
                          Estimated market value
                        </p>
                        {submittedPhone && (
                          <p className="text-sm text-ink-secondary mt-0.5">
                            {submittedPhone.brand} {submittedPhone.model} · {submittedPhone.ram_gb} GB /{' '}
                            {submittedPhone.storage_gb >= 1024
                              ? '1 TB'
                              : `${submittedPhone.storage_gb} GB`}{' '}
                            · {submittedPhone.condition} · PTA {submittedPhone.pta_approved}
                          </p>
                        )}
                      </div>
                      {askingResult && (
                        <VerdictBadge
                          verdict={askingResult.verdict}
                          differencePercent={askingResult.difference_percent}
                        />
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <p className="text-4xl sm:text-5xl font-semibold tracking-tight text-ink font-mono tabular-nums">
                        {formatPkr(prediction.estimated_price)}
                      </p>
                      <p className="text-sm text-ink-secondary font-mono tabular-nums">
                        Range {formatPkr(prediction.range[0])} – {formatPkr(prediction.range[1])}
                      </p>
                    </div>

                    {/* Range bar */}
                    <div className="mt-5">
                      <div className="relative h-2 rounded-full bg-canvas border border-line">
                        <div
                          className="absolute inset-y-0 left-0 right-0 rounded-full bg-accent/15"
                          aria-hidden="true"
                        />
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-accent border-2 border-white shadow-xs"
                          style={{ left: `${rangeMarkerPercent}%` }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-ink-muted font-mono tabular-nums mt-1.5">
                        <span>Low: {formatPkr(prediction.range[0])}</span>
                        <span>High: {formatPkr(prediction.range[1])}</span>
                      </div>
                    </div>

                    {askingResult && submittedAskingPrice !== null && (
                      <div className="mt-5 pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-xs text-ink-muted">Seller asking</p>
                          <p className="font-mono tabular-nums font-medium text-ink mt-0.5">
                            {formatPkr(submittedAskingPrice)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-ink-muted">Difference vs estimate</p>
                          <p className="font-mono tabular-nums font-medium text-ink mt-0.5">
                            {formatPkrDelta(submittedAskingPrice - askingResult.estimated_price)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-ink-muted">Percent difference</p>
                          <p className="font-mono tabular-nums font-medium text-ink mt-0.5">
                            {askingResult.difference_percent > 0 ? '+' : ''}
                            {askingResult.difference_percent.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    )}
                  </section>
                )
              )}

              {/* Asking Price vs Estimated Price Bar Chart (shown when asking price given) */}
              {submittedAskingPrice !== null && (
                <ChartCard
                  title="Asking price vs estimated price"
                  subtitle="Direct comparison against fair market value"
                  headerRight={
                    askingResult ? (
                      <VerdictBadge
                        verdict={askingResult.verdict}
                        differencePercent={askingResult.difference_percent}
                      />
                    ) : undefined
                  }
                  isLoading={isSubmitting}
                  error={compareError}
                  onRetry={() => void runEstimate()}
                  isEmpty={askingComparisonData.length === 0}
                  emptyMessage="No comparison data returned for the asking price."
                >
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={askingComparisonData}
                        margin={{ top: 10, right: 16, left: 10, bottom: 24 }}
                      >
                        <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: '#111827', fontSize: 12 }}
                          axisLine={{ stroke: '#e5e7eb' }}
                          tickLine={false}
                          label={{
                            value: 'Price type',
                            position: 'insideBottom',
                            offset: -16,
                            fill: '#6b7280',
                            fontSize: 11,
                          }}
                        />
                        <YAxis
                          tickFormatter={(val: number) => formatPkrCompact(val)}
                          tick={{ fill: '#6b7280', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={60}
                          label={{
                            value: 'Price (PKR)',
                            angle: -90,
                            position: 'insideLeft',
                            offset: 0,
                            fill: '#6b7280',
                            fontSize: 11,
                            style: { textAnchor: 'middle' },
                          }}
                        />
                        <Tooltip
                          formatter={(value) => [formatPkr(Number(value)), 'Amount']}
                          contentStyle={CHART_TOOLTIP_STYLE}
                        />
                        <Bar dataKey="price" radius={[4, 4, 0, 0]} maxBarSize={72}>
                          {askingComparisonData.map((entry) => (
                            <Cell key={entry.name} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              )}

              {/* Forecast Line Chart */}
              <ChartCard
                title="Resale value forecast"
                subtitle="Projected price now and after 6, 12, and 24 months"
                headerRight={
                  <TrendingDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                }
                isLoading={isSubmitting}
                error={forecastError}
                onRetry={() => void runEstimate()}
                isEmpty={forecastPoints.length === 0}
                emptyMessage="No forecast data returned for this phone."
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={forecastPoints}
                      margin={{ top: 10, right: 16, left: 10, bottom: 26 }}
                    >
                      <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#4b5563', fontSize: 12 }}
                        axisLine={{ stroke: '#e5e7eb' }}
                        tickLine={false}
                        label={{
                          value: 'Months from now',
                          position: 'insideBottom',
                          offset: -18,
                          fill: '#6b7280',
                          fontSize: 11,
                        }}
                      />
                      <YAxis
                        tickFormatter={(val: number) => formatPkrCompact(val)}
                        tick={{ fill: '#6b7280', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={60}
                        domain={['auto', 'auto']}
                        label={{
                          value: 'Price (PKR)',
                          angle: -90,
                          position: 'insideLeft',
                          offset: 0,
                          fill: '#6b7280',
                          fontSize: 11,
                          style: { textAnchor: 'middle' },
                        }}
                      />
                      <Tooltip
                        formatter={(value) => [formatPkr(Number(value)), 'Projected price']}
                        labelFormatter={(label) =>
                          label === 'Now' ? 'Timeline: Now' : `Timeline: After ${label}`
                        }
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <Line
                        type="monotone"
                        dataKey="price"
                        stroke="#0d6b4f"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#0d6b4f', stroke: '#ffffff', strokeWidth: 2 }}
                        activeDot={{ r: 6, fill: '#0d6b4f' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs text-ink-muted text-left">
                        <th className="pb-2 font-medium">Horizon</th>
                        <th className="pb-2 font-medium text-right">Projected price</th>
                        <th className="pb-2 font-medium text-right">Expected loss</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {forecastPoints.map((pt) => (
                        <tr key={pt.months_later}>
                          <td className="py-2.5 text-ink">
                            {pt.months_later === 0
                              ? 'Now'
                              : `After ${pt.months_later} months`}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-ink font-medium">
                            {formatPkr(pt.price)}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-ink-secondary">
                            {pt.loss === 0 ? '—' : formatPkrDelta(-Math.abs(pt.loss))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ChartCard>

              {/* Value Factors Horizontal Bar Chart */}
              <ChartCard
                title="Value factors"
                subtitle="Estimated price gain or impact for each factor"
                headerRight={
                  valueFactors ? (
                    <span className="text-xs text-ink-muted font-mono tabular-nums">
                      Current: {formatPkr(valueFactors.current)}
                    </span>
                  ) : undefined
                }
                isLoading={isSubmitting}
                error={factorsError}
                onRetry={() => void runEstimate()}
                isEmpty={factorChartData.length === 0}
                emptyMessage="No value factor items returned for this configuration."
              >
                <div className="w-full" style={{ height: `${factorChartHeight}px` }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={factorChartData}
                      layout="vertical"
                      margin={{ top: 8, right: 20, left: 10, bottom: 26 }}
                    >
                      <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" horizontal={false} />
                      <XAxis
                        type="number"
                        tickFormatter={(val: number) => formatPkrCompact(val)}
                        tick={{ fill: '#6b7280', fontSize: 11 }}
                        axisLine={{ stroke: '#e5e7eb' }}
                        tickLine={false}
                        label={{
                          value: 'Price gain (PKR)',
                          position: 'insideBottom',
                          offset: -18,
                          fill: '#6b7280',
                          fontSize: 11,
                        }}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        tick={{ fill: '#111827', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        width={130}
                      />
                      <ReferenceLine x={0} stroke="#9ca3af" />
                      <Tooltip
                        formatter={(value) => [
                          formatPkrDelta(Number(value)),
                          'Price impact',
                        ]}
                        contentStyle={CHART_TOOLTIP_STYLE}
                      />
                      <Bar dataKey="gain" radius={[0, 4, 4, 0]} maxBarSize={28}>
                        {factorChartData.map((item) => (
                          <Cell
                            key={item.key}
                            fill={item.gain >= 0 ? '#0d6b4f' : '#b91c1c'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
