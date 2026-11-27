import Decimal from 'decimal.js';

export function formatNumber(
  value: number | string | Decimal,
  precision = 6,
  useThousands = true,
  scientificThreshold = 1e12
): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      if (Number.isNaN(value)) return 'NaN';
      return value > 0 ? '∞' : '-∞';
    }
    if (Object.is(value, -0)) value = 0;
  }

  try {
    const d = value instanceof Decimal ? value : new Decimal(value);
    if (d.isZero()) return '0';
    const abs = d.abs();
    if (abs.gte(scientificThreshold) || (abs.gt(0) && abs.lt(1e-6))) {
      return d.toExponential(Math.min(precision, 6));
    }
    const rounded = d.toDecimalPlaces(precision, Decimal.ROUND_HALF_UP);
    const str = rounded.toFixed();
    const cleaned = str.includes('.') ? str.replace(/\.?0+$/, '') : str;
    if (!useThousands) return cleaned;
    const [intPart, decPart] = cleaned.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  } catch {
    return String(value);
  }
}

export function formatCurrency(value: number, symbol = '$', decimals = 2): string {
  if (!Number.isFinite(value)) return `${symbol}0.00`;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${symbol}${formatted}`;
}

export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0%';
  return `${formatNumber(value, decimals, false)}%`;
}

export function num(v: string | number | boolean | undefined, fallback = 0): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const parsed = parseFloat(v.replace(/,/g, '').trim());
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function str(v: string | number | boolean | undefined, fallback = ''): string {
  if (v === undefined || v === null) return fallback;
  return String(v);
}

export function parseNumberList(raw: string): number[] {
  return raw
    .split(/[\s,;\n]+/)
    .map((s) => parseFloat(s.trim()))
    .filter((n) => Number.isFinite(n));
}

export function exportAsFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
