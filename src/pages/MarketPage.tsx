import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { BarChart3, RefreshCw } from 'lucide-react';
import { fetchAnalytics, fetchModelInfo } from '../lib/api';
import { formatPkr, formatPkrCompact } from '../lib/format';
import { ApiBanner } from '../components/ApiBanner';
import { ChartCard, CHART_TOOLTIP_STYLE } from '../components/ChartCard';
import type { AnalyticsResponse, ModelInfoResponse } from '../types';

interface MarketPageProps {
  apiUrl: string;
  onOpenSettings: () => void;
}

interface ChartPoint {
  name: string;
  value: number;
}

const CONDITION_ORDER = ['Excellent', 'Good', 'Fair'];
const CONDITION_COLORS: Record<string, string> = {
  Excellent: '#0d6b4f',
  Good: '#0f766e',
  Fair: '#b45309',
};

function toBrandSeries(map: Record<string, number> | undefined): ChartPoint[] {
  if (!map) return [];
  return Object.entries(map)
    .map(([name, val]) => ({ name, value: Number(val) }))
    .filter((pt) => Number.isFinite(pt.value))
    .sort((a, b) => b.value - a.value);
}

function toAgeSeries(map: Record<string, number> | undefined): (ChartPoint & { age: number })[] {
  if (!map) return [];
  return Object.entries(map)
    .map(([name, val]) => ({
      name,
      age: Number.parseFloat(name),
      value: Number(val),
    }))
    .filter((pt) => Number.isFinite(pt.value))
    .sort((a, b) => {
      if (Number.isFinite(a.age) && Number.isFinite(b.age)) return a.age - b.age;
      return a.name.localeCompare(b.name);
    });
}

function toConditionSeries(map: Record<string, number> | undefined): ChartPoint[] {
  if (!map) return [];
  const entries = Object.entries(map)
    .map(([name, val]) => ({ name, value: Number(val) }))
    .filter((pt) => Number.isFinite(pt.value));

  return entries.sort((a, b) => {
    const ia = CONDITION_ORDER.findIndex((c) => c.toLowerCase() === a.name.toLowerCase());
    const ib = CONDITION_ORDER.findIndex((c) => c.toLowerCase() === b.name.toLowerCase());
    const rankA = ia === -1 ? CONDITION_ORDER.length : ia;
    const rankB = ib === -1 ? CONDITION_ORDER.length : ib;
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name);
  });
}

function toCitySeries(map: Record<string, number> | undefined): ChartPoint[] {
  if (!map) return [];
  return Object.entries(map)
    .map(([name, val]) => ({ name, value: Number(val) }))
    .filter((pt) => Number.isFinite(pt.value))
    .sort((a, b) => b.value - a.value);
}

function renderDataValue(data: unknown): string {
  if (data === null || data === undefined) return '—';
  if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') {
    return String(data);
  }
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
}

export function MarketPage({ apiUrl, onOpenSettings }: MarketPageProps) {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);

  const loadMarketData = useCallback(async () => {
    if (!apiUrl) {
      setAnalytics(null);
      setModelInfo(null);
      setAnalyticsError(null);
      setModelError(null);
      return;
    }

    setIsLoading(true);
    setAnalyticsError(null);
    setModelError(null);

    const [analyticsRes, modelRes] = await Promise.allSettled([
      fetchAnalytics(apiUrl),
      fetchModelInfo(apiUrl),
    ]);

    if (analyticsRes.status === 'fulfilled') {
      setAnalytics(analyticsRes.value);
    } else {
      setAnalytics(null);
      setAnalyticsError(
        analyticsRes.reason instanceof Error
          ? analyticsRes.reason.message
          : 'Could not load /analytics data.'
      );
    }

    if (modelRes.status === 'fulfilled') {
      setModelInfo(modelRes.value);
    } else {
      setModelInfo(null);
      setModelError(
        modelRes.reason instanceof Error
          ? modelRes.reason.message
          : 'Could not load /model-info data.'
      );
    }

    setIsLoading(false);
  }, [apiUrl]);

  useEffect(() => {
    void loadMarketData();
  }, [loadMarketData]);

  const byBrand = toBrandSeries(analytics?.by_brand);
  const byAge = toAgeSeries(analytics?.by_age_months);
  const byCondition = toConditionSeries(analytics?.by_condition);
  const byCity = toCitySeries(analytics?.by_city);

  const combinedBannerError =
    analyticsError && modelError ? `${analyticsError} ${modelError}` : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Market insights
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary mt-1.5">
            Average used phone prices by brand, age, condition, and city alongside the active model metrics.
          </p>
        </div>

        {apiUrl && (
          <button
            type="button"
            onClick={() => void loadMarketData()}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-ink bg-white border border-line-strong hover:bg-canvas rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
        )}
      </div>

      <ApiBanner
        apiUrl={apiUrl}
        error={apiUrl ? combinedBannerError : null}
        onOpenSettings={onOpenSettings}
        onRetry={() => void loadMarketData()}
        isRetrying={isLoading}
      />

      {!apiUrl ? (
        <div className="bg-white border border-line rounded-xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent mx-auto flex items-center justify-center">
            <BarChart3 className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-ink mt-4">
            Connect the API to view market charts
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto mt-1.5">
            Add your FastAPI URL in Settings to fetch live market analytics and model performance metrics.
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-line rounded-xl p-5">
              <p className="text-xs text-ink-muted">Total listings</p>
              {isLoading ? (
                <div className="h-8 w-24 bg-canvas rounded mt-2 animate-pulse" />
              ) : (
                <p className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1.5">
                  {analytics?.total_listings !== undefined
                    ? analytics.total_listings.toLocaleString('en-US')
                    : '—'}
                </p>
              )}
            </div>

            <div className="bg-white border border-line rounded-xl p-5">
              <p className="text-xs text-ink-muted">Model name</p>
              {isLoading ? (
                <div className="h-7 w-32 bg-canvas rounded mt-2 animate-pulse" />
              ) : (
                <p
                  className="text-lg font-semibold text-ink mt-2 truncate"
                  title={modelInfo?.best_model}
                >
                  {modelInfo?.best_model || '—'}
                </p>
              )}
            </div>

            <div className="bg-white border border-line rounded-xl p-5">
              <p className="text-xs text-ink-muted">Test MAE</p>
              {isLoading ? (
                <div className="h-8 w-28 bg-canvas rounded mt-2 animate-pulse" />
              ) : (
                <p className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1.5">
                  {modelInfo?.test_mae !== undefined
                    ? formatPkr(modelInfo.test_mae)
                    : '—'}
                </p>
              )}
            </div>

            <div className="bg-white border border-line rounded-xl p-5">
              <p className="text-xs text-ink-muted">R²</p>
              {isLoading ? (
                <div className="h-8 w-20 bg-canvas rounded mt-2 animate-pulse" />
              ) : (
                <p className="text-2xl font-semibold font-mono tabular-nums text-accent mt-1.5">
                  {modelInfo?.test_r2 !== undefined
                    ? Number(modelInfo.test_r2).toFixed(3)
                    : '—'}
                </p>
              )}
            </div>
          </div>

          {modelError && !combinedBannerError && (
            <div className="bg-red-50/70 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-900">
              Could not load model summary metrics: {modelError}
            </div>
          )}

          {/* 4 Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Average price by brand (sorted high to low) */}
            <ChartCard
              title="Average price by brand"
              subtitle="Sorted high to low (PKR)"
              isLoading={isLoading}
              error={analyticsError}
              onRetry={() => void loadMarketData()}
              isEmpty={byBrand.length === 0}
              emptyMessage="No brand pricing data returned by /analytics."
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byBrand}
                    margin={{ top: 10, right: 12, left: 10, bottom: 38 }}
                  >
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#4b5563', fontSize: 11 }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      tickLine={false}
                      interval={0}
                      angle={byBrand.length > 5 ? -28 : 0}
                      textAnchor={byBrand.length > 5 ? 'end' : 'middle'}
                      height={byBrand.length > 5 ? 56 : 34}
                      label={{
                        value: 'Brand',
                        position: 'insideBottom',
                        offset: -26,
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
                        value: 'Avg price (PKR)',
                        angle: -90,
                        position: 'insideLeft',
                        offset: 0,
                        fill: '#6b7280',
                        fontSize: 11,
                        style: { textAnchor: 'middle' },
                      }}
                    />
                    <Tooltip
                      formatter={(value) => [formatPkr(Number(value)), 'Average price']}
                      labelFormatter={(label) => `Brand: ${label}`}
                      contentStyle={CHART_TOOLTIP_STYLE}
                    />
                    <Bar
                      dataKey="value"
                      name="Average price"
                      fill="#0d6b4f"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* 2. Average price by age in months (Line chart, sorted numerically) */}
            <ChartCard
              title="Average price by age"
              subtitle="Sorted numerically by age in months (PKR)"
              isLoading={isLoading}
              error={analyticsError}
              onRetry={() => void loadMarketData()}
              isEmpty={byAge.length === 0}
              emptyMessage="No age breakdown data returned by /analytics."
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={byAge}
                    margin={{ top: 10, right: 16, left: 10, bottom: 28 }}
                  >
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#4b5563', fontSize: 11 }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      tickLine={false}
                      label={{
                        value: 'Age (months)',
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
                        value: 'Avg price (PKR)',
                        angle: -90,
                        position: 'insideLeft',
                        offset: 0,
                        fill: '#6b7280',
                        fontSize: 11,
                        style: { textAnchor: 'middle' },
                      }}
                    />
                    <Tooltip
                      formatter={(value) => [formatPkr(Number(value)), 'Average price']}
                      labelFormatter={(label) => `Age: ${label} months`}
                      contentStyle={CHART_TOOLTIP_STYLE}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      name="Average price"
                      stroke="#0d6b4f"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#0d6b4f', stroke: '#ffffff', strokeWidth: 1.5 }}
                      activeDot={{ r: 5.5, fill: '#0d6b4f' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* 3. Average price by condition (ordered Excellent, Good, Fair) */}
            <ChartCard
              title="Average price by condition"
              subtitle="Ordered Excellent, Good, Fair (PKR)"
              isLoading={isLoading}
              error={analyticsError}
              onRetry={() => void loadMarketData()}
              isEmpty={byCondition.length === 0}
              emptyMessage="No condition breakdown data returned by /analytics."
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byCondition}
                    margin={{ top: 10, right: 12, left: 10, bottom: 28 }}
                  >
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#4b5563', fontSize: 12 }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      tickLine={false}
                      label={{
                        value: 'Condition',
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
                      label={{
                        value: 'Avg price (PKR)',
                        angle: -90,
                        position: 'insideLeft',
                        offset: 0,
                        fill: '#6b7280',
                        fontSize: 11,
                        style: { textAnchor: 'middle' },
                      }}
                    />
                    <Tooltip
                      formatter={(value) => [formatPkr(Number(value)), 'Average price']}
                      labelFormatter={(label) => `Condition: ${label}`}
                      contentStyle={CHART_TOOLTIP_STYLE}
                    />
                    <Bar
                      dataKey="value"
                      name="Average price"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={56}
                    >
                      {byCondition.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={CONDITION_COLORS[entry.name] || '#334155'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* 4. Average price by city */}
            <ChartCard
              title="Average price by city"
              subtitle="Comparison across major cities (PKR)"
              isLoading={isLoading}
              error={analyticsError}
              onRetry={() => void loadMarketData()}
              isEmpty={byCity.length === 0}
              emptyMessage="No city breakdown data returned by /analytics."
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byCity}
                    margin={{ top: 10, right: 12, left: 10, bottom: 28 }}
                  >
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#4b5563', fontSize: 12 }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      tickLine={false}
                      label={{
                        value: 'City',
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
                      label={{
                        value: 'Avg price (PKR)',
                        angle: -90,
                        position: 'insideLeft',
                        offset: 0,
                        fill: '#6b7280',
                        fontSize: 11,
                        style: { textAnchor: 'middle' },
                      }}
                    />
                    <Tooltip
                      formatter={(value) => [formatPkr(Number(value)), 'Average price']}
                      labelFormatter={(label) => `City: ${label}`}
                      contentStyle={CHART_TOOLTIP_STYLE}
                    />
                    <Bar
                      dataKey="value"
                      name="Average price"
                      fill="#334155"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={52}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Model Info Details */}
          {modelInfo && (
            <section className="bg-white border border-line rounded-xl p-6">
              <h2 className="text-base font-semibold text-ink">Model details</h2>
              <p className="text-xs text-ink-muted mt-0.5 mb-4">
                Metadata returned by the active pricing model endpoint
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-line">
                    <tr>
                      <th className="py-2.5 pr-4 text-left font-medium text-ink-secondary w-40">
                        Best model
                      </th>
                      <td className="py-2.5 text-ink font-medium">{modelInfo.best_model}</td>
                    </tr>
                    <tr>
                      <th className="py-2.5 pr-4 text-left font-medium text-ink-secondary">
                        Test MAE
                      </th>
                      <td className="py-2.5 font-mono tabular-nums text-ink">
                        {formatPkr(modelInfo.test_mae)}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 pr-4 text-left font-medium text-ink-secondary">
                        Test R²
                      </th>
                      <td className="py-2.5 font-mono tabular-nums text-ink">
                        {Number(modelInfo.test_r2).toFixed(4)}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 pr-4 text-left font-medium text-ink-secondary">
                        Training rows
                      </th>
                      <td className="py-2.5 font-mono tabular-nums text-ink">
                        {Number(modelInfo.rows).toLocaleString('en-US')}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 pr-4 text-left font-medium text-ink-secondary align-top">
                        Data summary
                      </th>
                      <td className="py-2.5 text-ink font-mono text-xs whitespace-pre-wrap break-words">
                        {renderDataValue(modelInfo.data)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
