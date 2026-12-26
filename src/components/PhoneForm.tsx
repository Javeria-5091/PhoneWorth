import type { OptionsMap, PakistanCity, Phone, PhoneCondition, YesNo } from '../types';
import { formatAge } from '../lib/format';

const RAM_OPTIONS = [2, 3, 4, 6, 8, 12, 16];
const STORAGE_OPTIONS = [32, 64, 128, 256, 512, 1024];
const CONDITIONS: PhoneCondition[] = ['Excellent', 'Good', 'Fair'];
const YES_NO: YesNo[] = ['Yes', 'No'];
const CITIES: PakistanCity[] = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'];

interface PhoneFormProps {
  idPrefix: string;
  value: Phone;
  options: OptionsMap;
  onChange: (next: Phone) => void;
  disabled?: boolean;
  isLoadingOptions?: boolean;
  compact?: boolean;
}

export function createDefaultPhone(options: OptionsMap, preferredIndex = 0): Phone {
  const brands = Object.keys(options);
  const brand = brands[Math.min(preferredIndex, Math.max(0, brands.length - 1))] || '';
  const models = brand ? options[brand] || [] : [];
  const model = models[0] || '';
  return {
    brand,
    model,
    ram_gb: 8,
    storage_gb: 128,
    age_months: 12,
    battery_health: 88,
    condition: 'Good',
    pta_approved: 'Yes',
    has_box: 'Yes',
    city: 'Islamabad',
  };
}

export function PhoneForm({
  idPrefix,
  value,
  options,
  onChange,
  disabled = false,
  isLoadingOptions = false,
  compact = false,
}: PhoneFormProps) {
  const brands = Object.keys(options);
  const models = value.brand && options[value.brand] ? options[value.brand] : [];
  const hasOptions = brands.length > 0;

  function update<K extends keyof Phone>(field: K, val: Phone[K]) {
    onChange({ ...value, [field]: val });
  }

  function handleBrandChange(nextBrand: string) {
    const nextModels = options[nextBrand] || [];
    onChange({
      ...value,
      brand: nextBrand,
      model: nextModels[0] || '',
    });
  }

  const batteryEnabled = value.battery_health !== null;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Brand & Model */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${idPrefix}-brand`}
            className="block text-sm font-medium text-ink mb-1.5"
          >
            Brand
          </label>
          <select
            id={`${idPrefix}-brand`}
            value={value.brand}
            onChange={(e) => handleBrandChange(e.target.value)}
            disabled={disabled || isLoadingOptions || !hasOptions}
            className="w-full h-11 px-3 text-sm bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
          >
            {!hasOptions ? (
              <option value="">{isLoadingOptions ? 'Loading brands…' : 'Set API URL first'}</option>
            ) : (
              <>
                {!value.brand && <option value="">Select brand</option>}
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-model`}
            className="block text-sm font-medium text-ink mb-1.5"
          >
            Model
          </label>
          <select
            id={`${idPrefix}-model`}
            value={value.model}
            onChange={(e) => update('model', e.target.value)}
            disabled={disabled || isLoadingOptions || !hasOptions || models.length === 0}
            className="w-full h-11 px-3 text-sm bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
          >
            {models.length === 0 ? (
              <option value="">
                {isLoadingOptions ? 'Loading models…' : 'Select brand first'}
              </option>
            ) : (
              models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* RAM, Storage, City */}
      <div className={`grid grid-cols-2 ${compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3'} gap-4`}>
        <div>
          <label
            htmlFor={`${idPrefix}-ram`}
            className="block text-sm font-medium text-ink mb-1.5"
          >
            RAM
          </label>
          <select
            id={`${idPrefix}-ram`}
            value={value.ram_gb}
            onChange={(e) => update('ram_gb', Number(e.target.value))}
            disabled={disabled}
            className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
          >
            {RAM_OPTIONS.map((gb) => (
              <option key={gb} value={gb}>
                {gb} GB
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-storage`}
            className="block text-sm font-medium text-ink mb-1.5"
          >
            Storage
          </label>
          <select
            id={`${idPrefix}-storage`}
            value={value.storage_gb}
            onChange={(e) => update('storage_gb', Number(e.target.value))}
            disabled={disabled}
            className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
          >
            {STORAGE_OPTIONS.map((gb) => (
              <option key={gb} value={gb}>
                {gb >= 1024 ? '1 TB' : `${gb} GB`}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label
            htmlFor={`${idPrefix}-city`}
            className="block text-sm font-medium text-ink mb-1.5"
          >
            City
          </label>
          <select
            id={`${idPrefix}-city`}
            value={value.city}
            onChange={(e) => update('city', e.target.value as PakistanCity)}
            disabled={disabled}
            className="w-full h-11 px-3 text-sm bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
          >
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Age in months */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor={`${idPrefix}-age`}
            className="text-sm font-medium text-ink"
          >
            Age (months)
          </label>
          <span className="text-xs text-ink-muted font-mono tabular-nums">
            {formatAge(value.age_months)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={120}
            step={1}
            value={value.age_months}
            onChange={(e) => update('age_months', Number(e.target.value))}
            disabled={disabled}
            aria-label="Phone age slider in months"
            className="flex-1 accent-[#0D6B4F] cursor-pointer disabled:opacity-50"
          />
          <input
            id={`${idPrefix}-age`}
            type="number"
            min={0}
            max={120}
            step={1}
            value={value.age_months}
            onChange={(e) => {
              const raw = parseInt(e.target.value, 10);
              if (Number.isNaN(raw)) {
                update('age_months', 0);
              } else {
                update('age_months', Math.min(120, Math.max(0, raw)));
              }
            }}
            disabled={disabled}
            className="w-20 h-10 px-2.5 text-sm font-mono tabular-nums text-right bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
          />
        </div>
      </div>

      {/* Battery Health (optional / nullable) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor={`${idPrefix}-battery`}
            className="text-sm font-medium text-ink"
          >
            Battery health
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={!batteryEnabled}
              onChange={(e) => update('battery_health', e.target.checked ? null : 88)}
              disabled={disabled}
              className="rounded border-line-strong accent-[#0D6B4F] cursor-pointer"
            />
            Unknown
          </label>
        </div>
        {batteryEnabled ? (
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={value.battery_health ?? 88}
              onChange={(e) => update('battery_health', Number(e.target.value))}
              disabled={disabled}
              aria-label="Battery health percentage slider"
              className="flex-1 accent-[#0D6B4F] cursor-pointer disabled:opacity-50"
            />
            <div className="relative w-20 shrink-0">
              <input
                id={`${idPrefix}-battery`}
                type="number"
                min={0}
                max={100}
                step={1}
                value={value.battery_health ?? 88}
                onChange={(e) => {
                  const raw = parseInt(e.target.value, 10);
                  if (Number.isNaN(raw)) {
                    update('battery_health', 0);
                  } else {
                    update('battery_health', Math.min(100, Math.max(0, raw)));
                  }
                }}
                disabled={disabled}
                className="w-full h-10 pl-2.5 pr-6 text-sm font-mono tabular-nums text-right bg-white border border-line-strong rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent disabled:bg-canvas disabled:text-ink-muted"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-ink-muted pointer-events-none">
                %
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-ink-muted py-2">
            Sent as unknown (null) — useful when battery percentage isn’t reported.
          </p>
        )}
      </div>

      {/* Condition */}
      <div>
        <span className="block text-sm font-medium text-ink mb-1.5">Condition</span>
        <div
          className="grid grid-cols-3 gap-1 p-1 bg-canvas border border-line rounded-lg"
          role="group"
          aria-label="Phone condition"
        >
          {CONDITIONS.map((cond) => {
            const active = value.condition === cond;
            return (
              <button
                key={cond}
                type="button"
                disabled={disabled}
                onClick={() => update('condition', cond)}
                className={`h-9 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                  active
                    ? 'bg-white text-ink shadow-xs border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                }`}
              >
                {cond}
              </button>
            );
          })}
        </div>
      </div>

      {/* PTA Approved & Box Included */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="block text-sm font-medium text-ink mb-1.5">PTA Approved</span>
          <div
            className="grid grid-cols-2 gap-1 p-1 bg-canvas border border-line rounded-lg"
            role="group"
            aria-label="PTA approved"
          >
            {YES_NO.map((choice) => {
              const active = value.pta_approved === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={disabled}
                  onClick={() => update('pta_approved', choice)}
                  className={`h-9 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'bg-white text-ink shadow-xs border border-line'
                      : 'text-ink-secondary hover:text-ink border border-transparent'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-ink mb-1.5">Box Included</span>
          <div
            className="grid grid-cols-2 gap-1 p-1 bg-canvas border border-line rounded-lg"
            role="group"
            aria-label="Has original box"
          >
            {YES_NO.map((choice) => {
              const active = value.has_box === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={disabled}
                  onClick={() => update('has_box', choice)}
                  className={`h-9 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'bg-white text-ink shadow-xs border border-line'
                      : 'text-ink-secondary hover:text-ink border border-transparent'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
