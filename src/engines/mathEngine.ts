import { create, all } from 'mathjs';
import { formatNumber } from '../utils/format';

const math = create(all, {
  number: 'number',
  precision: 14,
});

// Static reference exchange rates relative to 1 USD (offline-capable baseline)
export const CURRENCY_RATES: Record<string, { name: string; symbol: string; rate: number }> = {
  USD: { name: 'US Dollar', symbol: '$', rate: 1 },
  EUR: { name: 'Euro', symbol: '€', rate: 0.92 },
  GBP: { name: 'British Pound', symbol: '£', rate: 0.79 },
  INR: { name: 'Indian Rupee', symbol: '₹', rate: 84.4 },
  JPY: { name: 'Japanese Yen', symbol: '¥', rate: 154.2 },
  CAD: { name: 'Canadian Dollar', symbol: 'C$', rate: 1.39 },
  AUD: { name: 'Australian Dollar', symbol: 'A$', rate: 1.53 },
  CHF: { name: 'Swiss Franc', symbol: 'CHF', rate: 0.88 },
  CNY: { name: 'Chinese Yuan', symbol: '¥', rate: 7.24 },
  SGD: { name: 'Singapore Dollar', symbol: 'S$', rate: 1.34 },
  AED: { name: 'UAE Dirham', symbol: 'AED', rate: 3.67 },
  BRL: { name: 'Brazilian Real', symbol: 'R$', rate: 5.78 },
  MXN: { name: 'Mexican Peso', symbol: 'MX$', rate: 20.15 },
  KRW: { name: 'South Korean Won', symbol: '₩', rate: 1395 },
  SEK: { name: 'Swedish Krona', symbol: 'kr', rate: 10.85 },
  NZD: { name: 'New Zealand Dollar', symbol: 'NZ$', rate: 1.69 },
  ZAR: { name: 'South African Rand', symbol: 'R', rate: 18.1 },
  HKD: { name: 'Hong Kong Dollar', symbol: 'HK$', rate: 7.78 },
  NOK: { name: 'Norwegian Krone', symbol: 'kr', rate: 11.05 },
  TRY: { name: 'Turkish Lira', symbol: '₺', rate: 34.4 },
};

export interface UniversalEvalResult {
  valid: boolean;
  formatted: string;
  rawValue?: number;
  unit?: string;
  explanation?: string;
  error?: string;
  suggestedCalculatorIds: string[];
  kind: 'math' | 'currency' | 'unit' | 'percent' | 'empty' | 'error';
}

const KEYWORD_SUGGESTIONS: Array<{ pattern: RegExp; ids: string[] }> = [
  { pattern: /\b(emi|loan|mortgage|interest|apr|monthly payment)\b/i, ids: ['loan-emi', 'mortgage-calculator', 'compound-interest'] },
  { pattern: /\b(compound|sip|invest|cagr|roi|retire)\b/i, ids: ['compound-interest', 'sip-calculator', 'cagr-calculator'] },
  { pattern: /\b(usd|eur|gbp|inr|jpy|cad|aud|currency|forex)\b/i, ids: ['currency-converter'] },
  { pattern: /\b(km|mi|mile|cm|inch|ft|kg|lb|celsius|fahrenheit|degc|degf|gb|mb|tb)\b/i, ids: ['length-converter', 'weight-converter', 'temperature-converter', 'digital-storage-converter'] },
  { pattern: /\b(sin|cos|tan|asin|acos|atan|log|ln|sqrt|exp|pi)\b/i, ids: ['scientific-calculator', 'graphing-calculator', 'logarithm-calculator'] },
  { pattern: /\b(x\^2|quadratic|solve|root|equation)\b/i, ids: ['quadratic-solver', 'graphing-calculator', 'newton-raphson'] },
  { pattern: /\b(matrix|det|determinant|vector)\b/i, ids: ['matrix-2x2', 'matrix-3x3', 'vector-operations'] },
  { pattern: /\b(bmi|bmr|tdee|calorie|heart rate|pace)\b/i, ids: ['bmi-calculator', 'bmr-tdee', 'running-pace'] },
  { pattern: /\b(hex|bin|oct|binary|cidr|subnet|ip|chmod|base64)\b/i, ids: ['programmer-calculator', 'ipv4-subnet', 'color-converter'] },
  { pattern: /\b(mean|median|std|stdev|variance|z-score|regression)\b/i, ids: ['descriptive-statistics', 'standard-deviation', 'linear-regression'] },
  { pattern: /\b(date|age|days|time|epoch|unix|timezone)\b/i, ids: ['date-difference', 'age-calculator', 'unix-timestamp'] },
  { pattern: /\b(ohm|volt|watt|amp|force|energy|gravity|velocity)\b/i, ids: ['ohms-law', 'kinematics-suvat', 'kinetic-potential-energy'] },
  { pattern: /\b(molar|ph|dilution|mol|chemistry)\b/i, ids: ['molarity-calculator', 'ph-calculator', 'solution-dilution'] },
  { pattern: /%/, ids: ['percentage-calculator', 'percentage-change', 'discount-calculator'] },
];

export function detectSuggestedCalculators(input: string): string[] {
  const found = new Set<string>();
  for (const rule of KEYWORD_SUGGESTIONS) {
    if (rule.pattern.test(input)) {
      rule.ids.forEach((id) => found.add(id));
    }
  }
  return Array.from(found).slice(0, 4);
}

export function evaluateUniversalExpression(
  rawInput: string,
  angleMode: 'DEG' | 'RAD' = 'DEG',
  precision = 6
): UniversalEvalResult {
  const input = rawInput.trim();
  if (!input) {
    return { valid: false, formatted: '', suggestedCalculatorIds: [], kind: 'empty' };
  }

  const suggestedCalculatorIds = detectSuggestedCalculators(input);

  // 1. Check currency conversion: e.g. "100 USD to INR" or "250 eur in usd"
  const currencyMatch = input.match(
    /^([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s*([A-Za-z]{3})\s+(?:to|in)\s+([A-Za-z]{3})$/i
  );
  if (currencyMatch) {
    const amount = parseFloat(currencyMatch[1]);
    const from = currencyMatch[2].toUpperCase();
    const to = currencyMatch[3].toUpperCase();
    if (CURRENCY_RATES[from] && CURRENCY_RATES[to]) {
      const inUsd = amount / CURRENCY_RATES[from].rate;
      const converted = inUsd * CURRENCY_RATES[to].rate;
      const rate = CURRENCY_RATES[to].rate / CURRENCY_RATES[from].rate;
      return {
        valid: true,
        rawValue: converted,
        formatted: `${CURRENCY_RATES[to].symbol}${formatNumber(converted, 2)} ${to}`,
        unit: to,
        explanation: `${formatNumber(amount, 2)} ${from} × ${formatNumber(rate, 4)} (reference rate) = ${formatNumber(converted, 2)} ${to}`,
        suggestedCalculatorIds: ['currency-converter', ...suggestedCalculatorIds.filter((id) => id !== 'currency-converter')].slice(0, 4),
        kind: 'currency',
      };
    }
  }

  // 2. Natural percentage expressions:
  // "15% of 8500"
  const pctOfMatch = input.match(/^([-+]?\d*\.?\d+)\s*%\s+of\s+([-+]?\d*\.?\d+)$/i);
  if (pctOfMatch) {
    const p = parseFloat(pctOfMatch[1]);
    const base = parseFloat(pctOfMatch[2]);
    const val = (p / 100) * base;
    return {
      valid: true,
      rawValue: val,
      formatted: formatNumber(val, precision),
      explanation: `(${p} ÷ 100) × ${formatNumber(base, precision)} = ${formatNumber(val, precision)}`,
      suggestedCalculatorIds: ['percentage-calculator', 'discount-calculator'],
      kind: 'percent',
    };
  }

  // "8500 + 18%" or "8500 - 15%"
  const pctAddSubMatch = input.match(/^([-+]?\d*\.?\d+)\s*([+-])\s*([-+]?\d*\.?\d+)\s*%$/);
  if (pctAddSubMatch) {
    const base = parseFloat(pctAddSubMatch[1]);
    const op = pctAddSubMatch[2];
    const p = parseFloat(pctAddSubMatch[3]);
    const delta = (p / 100) * base;
    const val = op === '+' ? base + delta : base - delta;
    return {
      valid: true,
      rawValue: val,
      formatted: formatNumber(val, precision),
      explanation: `${formatNumber(base, precision)} ${op} ${formatNumber(delta, precision)} (${p}%) = ${formatNumber(val, precision)}`,
      suggestedCalculatorIds: ['percentage-change', 'discount-calculator', 'sales-tax-vat'],
      kind: 'percent',
    };
  }

  // 3. Normalize common math aliases
  let normalized = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(')
    .replace(/\bln\(/g, 'log(')
    .replace(/\blog\(/g, 'log10(')
    .replace(/\b(\d*\.?\d+)\s*%/g, '($1 / 100)');

  // Handle log10 vs ln carefully: in standard universal expressions "log(1000)" means base-10 log = 3!
  // Already mapped \bln\( -> log( (natural log in mathjs) and \blog\( -> log10(.
  // Fix accidental log10(x, base) if user passed 2 arguments to log(x, b)
  if (/log10\([^,)]+,/.test(normalized)) {
    normalized = normalized.replace(/log10\(/g, 'log(');
  }

  // Handle temperature shorthand: "72 F to C", "100 C to F", "300 K to C"
  const tempMatch = input.match(/^([-+]?\d*\.?\d+)\s*°?\s*(c|f|k|celsius|fahrenheit|kelvin)\s+(?:to|in)\s+°?\s*(c|f|k|celsius|fahrenheit|kelvin)$/i);
  if (tempMatch) {
    const v = parseFloat(tempMatch[1]);
    const fromU = tempMatch[2][0].toLowerCase();
    const toU = tempMatch[3][0].toLowerCase();
    const toC = (val: number, u: string) => (u === 'c' ? val : u === 'f' ? (val - 32) * (5 / 9) : val - 273.15);
    const fromC = (c: number, u: string) => (u === 'c' ? c : u === 'f' ? c * (9 / 5) + 32 : c + 273.15);
    const out = fromC(toC(v, fromU), toU);
    const sym = toU === 'k' ? 'K' : `°${toU.toUpperCase()}`;
    return {
      valid: true,
      rawValue: out,
      formatted: `${formatNumber(out, precision)} ${sym}`,
      unit: sym,
      explanation: `Converted ${v} ${fromU.toUpperCase()} to ${formatNumber(out, precision)} ${sym}`,
      suggestedCalculatorIds: ['temperature-converter'],
      kind: 'unit',
    };
  }

  try {
    // Build angle-aware scope for trig functions when user doesn't pass explicit unit like "45 deg"
    const scope: Record<string, unknown> = {
      phi: 1.618033988749895,
      tau: Math.PI * 2,
      c: 299792458,
      g: 9.80665,
    };

    if (angleMode === 'DEG') {
      const toRad = (x: unknown) => {
        if (typeof x === 'number') return (x * Math.PI) / 180;
        return x;
      };
      const fromRad = (x: number) => (x * 180) / Math.PI;
      scope.sin = (x: unknown) => (typeof x === 'number' ? Math.sin(toRad(x) as number) : math.sin(x as never));
      scope.cos = (x: unknown) => (typeof x === 'number' ? Math.cos(toRad(x) as number) : math.cos(x as never));
      scope.tan = (x: unknown) => (typeof x === 'number' ? Math.tan(toRad(x) as number) : math.tan(x as never));
      scope.asin = (x: number) => fromRad(Math.asin(x));
      scope.acos = (x: number) => fromRad(Math.acos(x));
      scope.atan = (x: number) => fromRad(Math.atan(x));
    }

    const result = math.evaluate(normalized, scope);

    if (typeof result === 'function') {
      return {
        valid: false,
        formatted: '',
        error: 'Incomplete expression or function definition',
        suggestedCalculatorIds: ['graphing-calculator', ...suggestedCalculatorIds].slice(0, 4),
        kind: 'error',
      };
    }

    if (typeof result === 'number') {
      if (!Number.isFinite(result)) {
        return {
          valid: false,
          formatted: Number.isNaN(result) ? 'Undefined' : result > 0 ? '∞' : '-∞',
          error: 'Result is not a finite number',
          suggestedCalculatorIds,
          kind: 'error',
        };
      }
      // Clean floating point noise like sin(30 deg) = 0.49999999999999994
      const cleaned = Math.abs(result) < 1e-14 ? 0 : result;
      return {
        valid: true,
        rawValue: cleaned,
        formatted: formatNumber(cleaned, precision),
        explanation: `${input} = ${formatNumber(cleaned, precision)}`,
        suggestedCalculatorIds,
        kind: 'math',
      };
    }

    if (result && typeof result === 'object' && 'toNumber' in result && 'formatUnits' in result) {
      // mathjs Unit object (e.g. "50 km to miles")
      const unitObj = result as { toNumber: () => number; formatUnits: () => string; format: (opts: { precision: number }) => string };
      const unitStr = unitObj.formatUnits();
      let formattedUnit = '';
      try {
        const numericVal = unitObj.toNumber();
        formattedUnit = `${formatNumber(numericVal, precision)} ${unitStr}`;
        return {
          valid: true,
          rawValue: numericVal,
          unit: unitStr,
          formatted: formattedUnit,
          explanation: `${input} = ${formattedUnit}`,
          suggestedCalculatorIds: suggestedCalculatorIds.length ? suggestedCalculatorIds : ['length-converter', 'weight-converter'],
          kind: 'unit',
        };
      } catch {
        formattedUnit = unitObj.format({ precision });
        return {
          valid: true,
          formatted: formattedUnit,
          unit: unitStr,
          explanation: `${input} = ${formattedUnit}`,
          suggestedCalculatorIds,
          kind: 'unit',
        };
      }
    }

    if (result && typeof result === 'object' && 're' in result && 'im' in result) {
      const c = result as { re: number; im: number };
      const re = Math.abs(c.re) < 1e-12 ? 0 : c.re;
      const im = Math.abs(c.im) < 1e-12 ? 0 : c.im;
      const sign = im >= 0 ? '+' : '-';
      const formatted = `${formatNumber(re, precision)} ${sign} ${formatNumber(Math.abs(im), precision)}i`;
      return {
        valid: true,
        formatted,
        explanation: `Complex result: ${formatted}`,
        suggestedCalculatorIds: ['complex-numbers', ...suggestedCalculatorIds].slice(0, 4),
        kind: 'math',
      };
    }

    const strVal = math.format(result, { precision });
    return {
      valid: true,
      formatted: strVal,
      explanation: `${input} = ${strVal}`,
      suggestedCalculatorIds,
      kind: 'math',
    };
  } catch (err) {
    return {
      valid: false,
      formatted: '',
      error: err instanceof Error ? err.message : 'Invalid expression',
      suggestedCalculatorIds,
      kind: 'error',
    };
  }
}

export function evaluateFunctionAt(expr: string, xVal: number): number | null {
  try {
    const normalized = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/π/g, 'pi')
      .replace(/\bln\(/g, 'log(');
    const res = math.evaluate(normalized, { x: xVal, e: Math.E, pi: Math.PI });
    if (typeof res === 'number' && Number.isFinite(res)) {
      return res;
    }
    return null;
  } catch {
    return null;
  }
}

export const UNIVERSAL_EXAMPLES = [
  { expr: '250 * 1.18', label: 'Tax markup' },
  { expr: 'sqrt(144) + 2^10', label: 'Roots & powers' },
  { expr: 'sin(45 deg)', label: 'Trigonometry' },
  { expr: '15% of 8500', label: 'Percentage' },
  { expr: '100 USD to INR', label: 'Currency' },
  { expr: '50 km to miles', label: 'Units' },
  { expr: 'log(1000)', label: 'Logarithm' },
  { expr: '72 F to C', label: 'Temperature' },
];
