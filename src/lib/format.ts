/**
 * Format a numeric PKR value as "Rs 86,100"
 */
export function formatPkr(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'Rs —';
  }
  const rounded = Math.round(Number(value));
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `-Rs ${absFormatted}` : `Rs ${absFormatted}`;
}

/**
 * Format signed PKR delta, e.g. "+Rs 4,500" or "-Rs 2,100"
 */
export function formatPkrDelta(value: number): string {
  if (Number.isNaN(value)) return 'Rs —';
  const rounded = Math.round(value);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  if (rounded > 0) return `+Rs ${absFormatted}`;
  if (rounded < 0) return `-Rs ${absFormatted}`;
  return 'Rs 0';
}

/**
 * Strip trailing slashes and surrounding whitespace from an API base URL.
 */
export function normalizeApiUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

/**
 * Format age in months cleanly, e.g. "6 mo" or "1 yr 4 mo"
 */
export function formatAge(months: number): string {
  const m = Math.round(months);
  if (m <= 0) return 'New (0 mo)';
  if (m < 12) return `${m} mo`;
  const years = Math.floor(m / 12);
  const rem = m % 12;
  if (rem === 0) return `${years} yr`;
  return `${years} yr ${rem} mo`;
}

/**
 * Format compact chart tick values for PKR (e.g. 85k, 120k)
 */
export function formatPkrCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return String(Math.round(value));
}

/**
 * Humanize snake_case or terse factor labels from /value-factors
 */
export function formatFactorLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\bpta\b/gi, 'PTA')
    .replace(/\bram\b/gi, 'RAM')
    .replace(/\bgb\b/gi, 'GB')
    .replace(/\bpkr\b/gi, 'PKR')
    .replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Generate a safe random session ID for the n8n chat backend.
 */
export function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pw-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
