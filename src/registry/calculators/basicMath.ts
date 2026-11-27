import type { CalculatorDefinition } from '../../types/calculator';
import { formatCurrency, formatNumber, formatPercent, num, parseNumberList, str } from '../../utils/format';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function primeFactors(n: number): number[] {
  let numVal = Math.floor(Math.abs(n));
  if (numVal < 2) return [];
  const factors: number[] = [];
  while (numVal % 2 === 0) {
    factors.push(2);
    numVal /= 2;
  }
  let d = 3;
  while (d * d <= numVal) {
    while (numVal % d === 0) {
      factors.push(d);
      numVal /= d;
    }
    d += 2;
  }
  if (numVal > 1) factors.push(numVal);
  return factors;
}

function toRoman(n: number): string {
  const val = Math.floor(n);
  if (val <= 0 || val > 3999) return 'Out of range (1–3999)';
  const pairs: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let rem = val;
  let out = '';
  for (const [v, sym] of pairs) {
    while (rem >= v) {
      out += sym;
      rem -= v;
    }
  }
  return out;
}

export const BASIC_MATH_CALCULATORS: CalculatorDefinition[] = [
  {
    id: 'standard-calculator',
    name: 'Standard Calculator',
    shortName: 'Standard',
    category: 'basic',
    template: 'standard',
    description: 'Full desktop arithmetic keypad with keyboard input, memory registers (MC, MR, M+, M-), and live expression tape.',
    keywords: ['basic', 'arithmetic', 'add', 'subtract', 'multiply', 'divide', 'keypad', 'desk'],
    relatedIds: ['scientific-calculator', 'percentage-calculator', 'fraction-calculator'],
  },
  {
    id: 'percentage-calculator',
    name: 'Percentage Calculator',
    shortName: 'Percentage',
    category: 'basic',
    template: 'formula',
    description: 'Calculate X% of Y, find what percent one number is of another, and apply percentage increases or decreases.',
    keywords: ['percent', '%', 'ratio', 'portion', 'of', 'increase', 'decrease'],
    formula: 'Result = (P / 100) × Base',
    inputs: [
      { id: 'percent', label: 'Percentage (P)', type: 'number', defaultValue: 15, unit: '%', halfWidth: true },
      { id: 'base', label: 'Base Value (Y)', type: 'number', defaultValue: 8500, halfWidth: true },
    ],
    presets: [
      { label: '15% of 8,500', values: { percent: 15, base: 8500 } },
      { label: '18% tax on 250', values: { percent: 18, base: 250 } },
      { label: '25% of 1,200', values: { percent: 25, base: 1200 } },
    ],
    relatedIds: ['percentage-change', 'discount-calculator', 'markup-margin'],
    calculate: (inputs, { precision }) => {
      const p = num(inputs.percent);
      const y = num(inputs.base);
      const res = (p / 100) * y;
      const added = y + res;
      const subtracted = y - res;
      const whatPct = y !== 0 ? (p / y) * 100 : 0;
      return {
        primaryLabel: `${p}% of ${formatNumber(y, precision)}`,
        primaryValue: formatNumber(res, precision),
        breakdown: [
          { label: `${formatNumber(y, 2)} + ${p}%`, value: formatNumber(added, precision), highlight: true },
          { label: `${formatNumber(y, 2)} − ${p}%`, value: formatNumber(subtracted, precision) },
          { label: `${p} as % of ${formatNumber(y, 2)}`, value: formatPercent(whatPct, 4) },
          { label: 'Decimal Multiplier', value: formatNumber(p / 100, 6) },
        ],
        steps: [
          `Convert percentage to decimal: ${p}% ÷ 100 = ${formatNumber(p / 100, 6)}`,
          `Multiply by base value: ${formatNumber(p / 100, 6)} × ${formatNumber(y, precision)} = ${formatNumber(res, precision)}`,
        ],
        formulaUsed: `(${p} / 100) × ${y}`,
      };
    },
  },
  {
    id: 'percentage-change',
    name: 'Percentage Change',
    shortName: '% Change',
    category: 'basic',
    template: 'formula',
    description: 'Compute percentage increase, decrease, and absolute difference between an initial and final value.',
    keywords: ['growth', 'delta', 'increase', 'decrease', 'difference', 'yoy', 'change'],
    formula: '% Change = ((Final − Initial) / |Initial|) × 100',
    inputs: [
      { id: 'initial', label: 'Initial Value', type: 'number', defaultValue: 420, halfWidth: true },
      { id: 'final', label: 'Final Value', type: 'number', defaultValue: 546, halfWidth: true },
    ],
    relatedIds: ['percentage-calculator', 'cagr-calculator', 'discount-calculator'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.initial);
      const b = num(inputs.final);
      if (a === 0) return { primaryLabel: 'Percentage Change', primaryValue: 'Undefined', breakdown: [], error: 'Initial value cannot be zero.' };
      const diff = b - a;
      const pct = (diff / Math.abs(a)) * 100;
      const ratio = b / a;
      const symDiff = (Math.abs(diff) / ((Math.abs(a) + Math.abs(b)) / 2 || 1)) * 100;
      return {
        primaryLabel: diff >= 0 ? 'Percentage Increase' : 'Percentage Decrease',
        primaryValue: `${diff >= 0 ? '+' : ''}${formatNumber(pct, Math.min(precision, 4))}%`,
        breakdown: [
          { label: 'Absolute Difference', value: `${diff >= 0 ? '+' : ''}${formatNumber(diff, precision)}`, highlight: true },
          { label: 'Multiplier Factor', value: `${formatNumber(ratio, 4)}×` },
          { label: 'Symmetric % Difference', value: formatPercent(symDiff, 3) },
        ],
        steps: [
          `Difference: ${b} − ${a} = ${formatNumber(diff, precision)}`,
          `Divide by |Initial|: ${formatNumber(diff, precision)} / ${Math.abs(a)} = ${formatNumber(diff / Math.abs(a), 6)}`,
          `Multiply by 100 = ${formatNumber(pct, 4)}%`,
        ],
      };
    },
  },
  {
    id: 'discount-calculator',
    name: 'Discount & Sale Price',
    shortName: 'Discount',
    category: 'basic',
    template: 'formula',
    description: 'Determine final price, total savings, stacked coupon discounts, and optional sales tax.',
    keywords: ['sale', 'coupon', 'savings', 'off', 'price', 'markdown', 'retail'],
    formula: 'Final = Price × (1 − d₁) × (1 − d₂) × (1 + tax)',
    inputs: [
      { id: 'price', label: 'Original Price', type: 'number', defaultValue: 249.99, unit: '$', halfWidth: true },
      { id: 'discount', label: 'Discount', type: 'number', defaultValue: 25, unit: '%', halfWidth: true },
      { id: 'extraDiscount', label: 'Additional Coupon', type: 'number', defaultValue: 10, unit: '%', halfWidth: true },
      { id: 'tax', label: 'Sales Tax', type: 'number', defaultValue: 8.25, unit: '%', halfWidth: true },
    ],
    relatedIds: ['percentage-calculator', 'sales-tax-vat', 'tip-calculator'],
    calculate: (inputs) => {
      const price = Math.max(0, num(inputs.price));
      const d1 = num(inputs.discount) / 100;
      const d2 = num(inputs.extraDiscount) / 100;
      const tax = num(inputs.tax) / 100;
      const afterD1 = price * (1 - d1);
      const afterD2 = afterD1 * (1 - d2);
      const savings = price - afterD2;
      const taxAmt = afterD2 * tax;
      const finalPrice = afterD2 + taxAmt;
      const effectivePct = price > 0 ? (savings / price) * 100 : 0;
      return {
        primaryLabel: 'Final Price (with tax)',
        primaryValue: formatCurrency(finalPrice),
        breakdown: [
          { label: 'Total Savings', value: formatCurrency(savings), highlight: true },
          { label: 'Effective Discount', value: formatPercent(effectivePct, 2) },
          { label: 'Subtotal Before Tax', value: formatCurrency(afterD2) },
          { label: 'Sales Tax Amount', value: formatCurrency(taxAmt) },
        ],
        steps: [
          `After primary discount (${num(inputs.discount)}%): ${formatCurrency(afterD1)}`,
          `After extra coupon (${num(inputs.extraDiscount)}%): ${formatCurrency(afterD2)}`,
          `Add ${num(inputs.tax)}% tax (${formatCurrency(taxAmt)}): ${formatCurrency(finalPrice)}`,
        ],
      };
    },
  },
  {
    id: 'tip-calculator',
    name: 'Tip & Bill Split',
    shortName: 'Tip Split',
    category: 'basic',
    template: 'formula',
    description: 'Split restaurant bills fairly with customizable gratuity, tax exclusion, and per-person rounding.',
    keywords: ['gratuity', 'restaurant', 'split', 'bill', 'dining', 'check'],
    formula: 'Per Person = (Bill × (1 + Tip%)) / People',
    inputs: [
      { id: 'bill', label: 'Bill Subtotal', type: 'number', defaultValue: 148.5, unit: '$', halfWidth: true },
      { id: 'tip', label: 'Tip Percentage', type: 'number', defaultValue: 18, unit: '%', halfWidth: true },
      { id: 'people', label: 'Number of People', type: 'number', defaultValue: 4, min: 1, step: 1, halfWidth: true },
    ],
    relatedIds: ['percentage-calculator', 'discount-calculator'],
    calculate: (inputs) => {
      const bill = Math.max(0, num(inputs.bill));
      const tipPct = Math.max(0, num(inputs.tip));
      const people = Math.max(1, Math.round(num(inputs.people, 1)));
      const tipAmount = bill * (tipPct / 100);
      const total = bill + tipAmount;
      const perPerson = total / people;
      return {
        primaryLabel: 'Total Per Person',
        primaryValue: formatCurrency(perPerson),
        breakdown: [
          { label: 'Total Bill + Tip', value: formatCurrency(total), highlight: true },
          { label: 'Total Tip Amount', value: formatCurrency(tipAmount) },
          { label: 'Tip Per Person', value: formatCurrency(tipAmount / people) },
          { label: 'Rounded Up Per Person', value: formatCurrency(Math.ceil(perPerson)) },
        ],
        steps: [
          `Tip: ${formatCurrency(bill)} × ${tipPct}% = ${formatCurrency(tipAmount)}`,
          `Grand Total: ${formatCurrency(bill)} + ${formatCurrency(tipAmount)} = ${formatCurrency(total)}`,
          `Per Person (${people}): ${formatCurrency(total)} ÷ ${people} = ${formatCurrency(perPerson)}`,
        ],
      };
    },
  },
  {
    id: 'fraction-calculator',
    name: 'Fraction Calculator',
    shortName: 'Fractions',
    category: 'basic',
    template: 'formula',
    description: 'Add, subtract, multiply, or divide two fractions with automatic simplification and mixed number output.',
    keywords: ['fraction', 'numerator', 'denominator', 'simplify', 'mixed number', 'rational'],
    formula: 'a/b ∘ c/d (reduced by GCD)',
    inputs: [
      { id: 'n1', label: 'Fraction 1 Numerator', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'd1', label: 'Fraction 1 Denominator', type: 'number', defaultValue: 4, halfWidth: true },
      {
        id: 'op',
        label: 'Operation',
        type: 'select',
        defaultValue: 'add',
        options: [
          { label: 'Add (+)', value: 'add' },
          { label: 'Subtract (−)', value: 'sub' },
          { label: 'Multiply (×)', value: 'mul' },
          { label: 'Divide (÷)', value: 'div' },
        ],
      },
      { id: 'n2', label: 'Fraction 2 Numerator', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'd2', label: 'Fraction 2 Denominator', type: 'number', defaultValue: 6, halfWidth: true },
    ],
    relatedIds: ['gcd-lcm', 'ratio-proportion', 'percentage-calculator'],
    calculate: (inputs, { precision }) => {
      const n1 = Math.round(num(inputs.n1));
      const d1 = Math.round(num(inputs.d1, 1));
      const n2 = Math.round(num(inputs.n2));
      const d2 = Math.round(num(inputs.d2, 1));
      const op = str(inputs.op, 'add');
      if (d1 === 0 || d2 === 0) return { primaryLabel: 'Result', primaryValue: 'Undefined', breakdown: [], error: 'Denominators cannot be zero.' };
      let rn = 0;
      let rd = 1;
      if (op === 'add') { rn = n1 * d2 + n2 * d1; rd = d1 * d2; }
      else if (op === 'sub') { rn = n1 * d2 - n2 * d1; rd = d1 * d2; }
      else if (op === 'mul') { rn = n1 * n2; rd = d1 * d2; }
      else {
        if (n2 === 0) return { primaryLabel: 'Result', primaryValue: 'Undefined', breakdown: [], error: 'Cannot divide by zero.' };
        rn = n1 * d2; rd = d1 * n2;
      }
      if (rd < 0) { rn = -rn; rd = -rd; }
      const g = gcd(rn, rd);
      const sn = rn / g;
      const sd = rd / g;
      const dec = sn / sd;
      const whole = Math.trunc(sn / sd);
      const rem = Math.abs(sn % sd);
      const mixed = whole !== 0 && rem !== 0 ? `${whole} ${rem}/${sd}` : `${sn}/${sd}`;
      return {
        primaryLabel: 'Simplified Fraction',
        primaryValue: sd === 1 ? `${sn}` : `${sn} / ${sd}`,
        breakdown: [
          { label: 'Mixed Number', value: mixed, highlight: true },
          { label: 'Decimal Value', value: formatNumber(dec, precision) },
          { label: 'Percentage', value: formatPercent(dec * 100, 3) },
          { label: 'Unreduced Form', value: `${rn} / ${rd}` },
        ],
        steps: [
          `Raw computation produces ${rn}/${rd}`,
          `Greatest Common Divisor GCD(${Math.abs(rn)}, ${rd}) = ${g}`,
          `Divide numerator & denominator by ${g} → ${sn}/${sd}`,
        ],
      };
    },
  },
  {
    id: 'ratio-proportion',
    name: 'Ratio & Proportion Solver',
    shortName: 'Ratio',
    category: 'basic',
    template: 'formula',
    description: 'Solve A : B = C : X proportions, simplify ratios, and scale aspect ratios cleanly.',
    keywords: ['ratio', 'proportion', 'scale', 'cross multiply', 'aspect'],
    formula: 'A / B = C / X  ⇒  X = (B × C) / A',
    inputs: [
      { id: 'a', label: 'A (Left Numerator)', type: 'number', defaultValue: 16, halfWidth: true },
      { id: 'b', label: 'B (Left Denominator)', type: 'number', defaultValue: 9, halfWidth: true },
      { id: 'c', label: 'C (Target Left)', type: 'number', defaultValue: 1920, halfWidth: true },
    ],
    relatedIds: ['aspect-ratio', 'fraction-calculator', 'recipe-scaler'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a);
      const b = num(inputs.b);
      const c = num(inputs.c);
      if (a === 0) return { primaryLabel: 'Solved X', primaryValue: 'Undefined', breakdown: [], error: 'Value A cannot be zero.' };
      const x = (b * c) / a;
      const g = gcd(a, b);
      return {
        primaryLabel: 'Solved Value (X)',
        primaryValue: formatNumber(x, precision),
        breakdown: [
          { label: 'Full Proportion', value: `${a} : ${b} = ${c} : ${formatNumber(x, 3)}`, highlight: true },
          { label: 'Simplified Base Ratio', value: `${Math.round(a / g)} : ${Math.round(b / g)}` },
          { label: 'Scale Factor (C / A)', value: `${formatNumber(c / a, 4)}×` },
        ],
        steps: [
          `Cross-multiply: ${a} × X = ${b} × ${c} = ${formatNumber(b * c, precision)}`,
          `Divide by ${a}: X = ${formatNumber(x, precision)}`,
        ],
      };
    },
  },
  {
    id: 'average-calculator',
    name: 'Average & Mean Calculator',
    shortName: 'Average',
    category: 'basic',
    template: 'formula',
    description: 'Compute arithmetic mean, geometric mean, harmonic mean, median, sum, and range of any dataset.',
    keywords: ['mean', 'average', 'median', 'sum', 'range', 'list'],
    formula: 'Mean = (Σxᵢ) / n',
    inputs: [
      { id: 'values', label: 'Numbers (comma or space separated)', type: 'textarea', defaultValue: '18, 24, 31, 29, 42, 36, 28', placeholder: 'e.g. 10, 20, 30, 40' },
    ],
    relatedIds: ['descriptive-statistics', 'weighted-average', 'standard-deviation'],
    calculate: (inputs, { precision }) => {
      const list = parseNumberList(str(inputs.values));
      if (list.length === 0) return { primaryLabel: 'Arithmetic Mean', primaryValue: '—', breakdown: [], error: 'Enter at least one valid number.' };
      const sorted = [...list].sort((a, b) => a - b);
      const sum = list.reduce((acc, v) => acc + v, 0);
      const mean = sum / list.length;
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
      const allPos = list.every((v) => v > 0);
      const geom = allPos ? Math.exp(list.reduce((acc, v) => acc + Math.log(v), 0) / list.length) : NaN;
      const harm = allPos ? list.length / list.reduce((acc, v) => acc + 1 / v, 0) : NaN;
      return {
        primaryLabel: 'Arithmetic Mean',
        primaryValue: formatNumber(mean, precision),
        breakdown: [
          { label: 'Count (n)', value: String(list.length) },
          { label: 'Sum (Σx)', value: formatNumber(sum, precision), highlight: true },
          { label: 'Median', value: formatNumber(median, precision) },
          { label: 'Min / Max', value: `${formatNumber(sorted[0], 4)} / ${formatNumber(sorted[sorted.length - 1], 4)}` },
          { label: 'Geometric Mean', value: Number.isFinite(geom) ? formatNumber(geom, precision) : 'Requires > 0' },
          { label: 'Harmonic Mean', value: Number.isFinite(harm) ? formatNumber(harm, precision) : 'Requires > 0' },
        ],
        steps: [
          `Parsed ${list.length} numeric values`,
          `Sum = ${formatNumber(sum, precision)}`,
          `Arithmetic Mean = ${formatNumber(sum, precision)} ÷ ${list.length} = ${formatNumber(mean, precision)}`,
        ],
      };
    },
  },
  {
    id: 'gcd-lcm',
    name: 'GCD & LCM Calculator',
    shortName: 'GCD & LCM',
    category: 'basic',
    template: 'formula',
    description: 'Find Greatest Common Divisor (Euclidean algorithm) and Least Common Multiple for two or more integers.',
    keywords: ['gcd', 'lcm', 'gcf', 'hcf', 'divisor', 'multiple', 'euclid'],
    formula: 'LCM(a, b) = |a × b| / GCD(a, b)',
    inputs: [
      { id: 'numbers', label: 'Integers (comma or space separated)', type: 'text', defaultValue: '48, 180, 72' },
    ],
    relatedIds: ['prime-factorization', 'fraction-calculator', 'modulo-calculator'],
    calculate: (inputs) => {
      const vals = parseNumberList(str(inputs.numbers)).map((v) => Math.abs(Math.round(v))).filter((v) => v > 0);
      if (vals.length < 2) return { primaryLabel: 'GCD / LCM', primaryValue: '—', breakdown: [], error: 'Enter at least two positive integers.' };
      const g = vals.reduce((acc, v) => gcd(acc, v));
      const l = vals.reduce((acc, v) => (acc / gcd(acc, v)) * v);
      return {
        primaryLabel: 'Greatest Common Divisor (GCD)',
        primaryValue: formatNumber(g, 0),
        breakdown: [
          { label: 'Least Common Multiple (LCM)', value: formatNumber(l, 0), highlight: true },
          { label: 'Coprime Check', value: g === 1 ? 'Yes (Relatively Prime)' : 'No' },
          { label: 'Input Count', value: `${vals.length} integers` },
        ],
        steps: [
          `Values: ${vals.join(', ')}`,
          `Apply Euclidean algorithm iteratively → GCD = ${g}`,
          `Compute LCM iteratively via (a / GCD) × b → LCM = ${formatNumber(l, 0)}`,
        ],
      };
    },
  },
  {
    id: 'prime-factorization',
    name: 'Prime Factorization & Primality',
    shortName: 'Prime Factors',
    category: 'basic',
    template: 'formula',
    description: 'Decompose integers into prime factors, test primality, and count total divisors.',
    keywords: ['prime', 'factor', 'factorization', 'composite', 'divisors', 'number theory'],
    formula: 'n = p₁^e₁ × p₂^e₂ × ...',
    inputs: [
      { id: 'n', label: 'Positive Integer (n)', type: 'number', defaultValue: 2520, min: 2, max: 1e12, step: 1 },
    ],
    relatedIds: ['gcd-lcm', 'modulo-calculator'],
    calculate: (inputs) => {
      const n = Math.floor(Math.abs(num(inputs.n, 2)));
      if (n < 2) return { primaryLabel: 'Prime Factors', primaryValue: 'N/A', breakdown: [], error: 'Enter an integer ≥ 2.' };
      const factors = primeFactors(n);
      const counts = new Map<number, number>();
      factors.forEach((f) => counts.set(f, (counts.get(f) ?? 0) + 1));
      const expStr = Array.from(counts.entries())
        .map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`))
        .join(' × ');
      const totalDivisors = Array.from(counts.values()).reduce((acc, e) => acc * (e + 1), 1);
      const isPrime = factors.length === 1;
      return {
        primaryLabel: isPrime ? 'Prime Number' : 'Prime Factorization',
        primaryValue: expStr,
        breakdown: [
          { label: 'Classification', value: isPrime ? 'Prime' : 'Composite', highlight: true },
          { label: 'Expanded Factors', value: factors.join(' × ') },
          { label: 'Distinct Prime Factors', value: String(counts.size) },
          { label: 'Total Positive Divisors', value: String(totalDivisors) },
        ],
        steps: [
          `Trial division of ${formatNumber(n, 0)} starting from 2`,
          `Resulting prime factors: ${factors.join(', ')}`,
          `Exponential notation: ${expStr}`,
        ],
      };
    },
  },
  {
    id: 'roman-numerals',
    name: 'Roman Numeral Converter',
    shortName: 'Roman Numerals',
    category: 'basic',
    template: 'formula',
    description: 'Convert Arabic integers (1–3999) into classical Roman numerals with additive/subtractive breakdown.',
    keywords: ['roman', 'numeral', 'latin', 'year', 'arabic', 'convert'],
    formula: 'I=1, V=5, X=10, L=50, C=100, D=500, M=1000',
    inputs: [
      { id: 'number', label: 'Integer (1 – 3999)', type: 'number', defaultValue: 2026, min: 1, max: 3999, step: 1 },
    ],
    relatedIds: ['programmer-calculator', 'scientific-notation'],
    calculate: (inputs) => {
      const n = Math.floor(num(inputs.number, 2026));
      if (n < 1 || n > 3999) return { primaryLabel: 'Roman Numeral', primaryValue: 'Invalid', breakdown: [], error: 'Value must be between 1 and 3999.' };
      const roman = toRoman(n);
      const thousands = Math.floor(n / 1000) * 1000;
      const hundreds = Math.floor((n % 1000) / 100) * 100;
      const tens = Math.floor((n % 100) / 10) * 10;
      const ones = n % 10;
      return {
        primaryLabel: 'Roman Numeral',
        primaryValue: roman,
        breakdown: [
          { label: 'Thousands', value: thousands ? `${thousands} → ${toRoman(thousands)}` : '—' },
          { label: 'Hundreds', value: hundreds ? `${hundreds} → ${toRoman(hundreds)}` : '—' },
          { label: 'Tens', value: tens ? `${tens} → ${toRoman(tens)}` : '—' },
          { label: 'Ones', value: ones ? `${ones} → ${toRoman(ones)}` : '—' },
        ],
      };
    },
  },
  {
    id: 'modulo-calculator',
    name: 'Modulo & Euclidean Division',
    shortName: 'Modulo',
    category: 'basic',
    template: 'formula',
    description: 'Compute quotient, remainder, true mathematical modulo, and divisibility check.',
    keywords: ['mod', 'modulo', 'remainder', 'division', 'quotient', 'divisible'],
    formula: 'a = q × b + r',
    inputs: [
      { id: 'a', label: 'Dividend (a)', type: 'number', defaultValue: 137, halfWidth: true },
      { id: 'b', label: 'Divisor (b)', type: 'number', defaultValue: 12, halfWidth: true },
    ],
    relatedIds: ['gcd-lcm', 'prime-factorization', 'programmer-calculator'],
    calculate: (inputs) => {
      const a = num(inputs.a);
      const b = num(inputs.b);
      if (b === 0) return { primaryLabel: 'a mod b', primaryValue: 'Undefined', breakdown: [], error: 'Divisor cannot be zero.' };
      const q = Math.trunc(a / b);
      const rem = a % b;
      const euclidMod = ((a % b) + Math.abs(b)) % Math.abs(b);
      return {
        primaryLabel: `${a} mod ${b}`,
        primaryValue: formatNumber(euclidMod, 6),
        breakdown: [
          { label: 'Integer Quotient (q)', value: formatNumber(q, 0), highlight: true },
          { label: 'Truncated Remainder', value: formatNumber(rem, 6) },
          { label: 'Exact Decimal', value: formatNumber(a / b, 6) },
          { label: 'Divisible Exactly?', value: rem === 0 ? 'Yes' : 'No' },
        ],
        steps: [`${a} = ${q} × ${b} + ${formatNumber(rem, 4)}`],
      };
    },
  },
  {
    id: 'power-exponent',
    name: 'Power & Exponent Calculator',
    shortName: 'Exponents',
    category: 'basic',
    template: 'formula',
    description: 'Compute arbitrary bases raised to positive, negative, or fractional exponents alongside logarithmic equivalents.',
    keywords: ['power', 'exponent', 'raise', 'square', 'cube', 'x^y'],
    formula: 'y = b^x',
    inputs: [
      { id: 'base', label: 'Base (b)', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'exp', label: 'Exponent (x)', type: 'number', defaultValue: 16, halfWidth: true },
    ],
    relatedIds: ['nth-root', 'logarithm-calculator', 'scientific-notation'],
    calculate: (inputs, { precision }) => {
      const b = num(inputs.base);
      const x = num(inputs.exp);
      const res = Math.pow(b, x);
      return {
        primaryLabel: `${b}^${x}`,
        primaryValue: formatNumber(res, precision),
        breakdown: [
          { label: 'Scientific Notation', value: Number.isFinite(res) ? res.toExponential(4) : 'Overflow' },
          { label: 'Reciprocal (b^-x)', value: res !== 0 ? formatNumber(1 / res, precision) : 'Undefined' },
          { label: 'Natural Log ln(y)', value: res > 0 ? formatNumber(Math.log(res), precision) : 'Undefined' },
        ],
      };
    },
  },
  {
    id: 'nth-root',
    name: 'Square, Cube & Nth Root',
    shortName: 'Nth Root',
    category: 'basic',
    template: 'formula',
    description: 'Compute principal nth roots including square root, cube root, and fractional radicals.',
    keywords: ['root', 'sqrt', 'cbrt', 'radical', 'nth root'],
    formula: 'ⁿ√x = x^(1/n)',
    inputs: [
      { id: 'x', label: 'Radicand (x)', type: 'number', defaultValue: 1728, halfWidth: true },
      { id: 'n', label: 'Root Index (n)', type: 'number', defaultValue: 3, halfWidth: true },
    ],
    relatedIds: ['power-exponent', 'scientific-calculator'],
    calculate: (inputs, { precision }) => {
      const x = num(inputs.x);
      const n = num(inputs.n, 2);
      if (n === 0) return { primaryLabel: 'Nth Root', primaryValue: 'Undefined', breakdown: [], error: 'Root index n cannot be zero.' };
      const isOddInt = Number.isInteger(n) && Math.abs(n) % 2 === 1;
      if (x < 0 && !isOddInt) return { primaryLabel: 'Nth Root', primaryValue: 'Complex', breakdown: [], error: 'Even root of a negative number is imaginary.' };
      const res = x < 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n);
      return {
        primaryLabel: `${n}-th Root of ${formatNumber(x, 4)}`,
        primaryValue: formatNumber(res, precision),
        breakdown: [
          { label: 'Square Root (√x)', value: x >= 0 ? formatNumber(Math.sqrt(x), precision) : 'Imaginary' },
          { label: 'Cube Root (∛x)', value: formatNumber(Math.cbrt(x), precision) },
          { label: 'Verification (res^n)', value: formatNumber(Math.pow(res, n), precision) },
        ],
      };
    },
  },
  {
    id: 'scientific-notation',
    name: 'Scientific & Engineering Notation',
    shortName: 'Sci Notation',
    category: 'basic',
    template: 'formula',
    description: 'Convert numbers between standard decimal, scientific notation, engineering SI prefixes, and E-notation.',
    keywords: ['scientific', 'engineering', 'exponent', 'mantissa', 'si prefix', 'order of magnitude'],
    formula: 'a × 10^b  (1 ≤ |a| < 10)',
    inputs: [
      { id: 'value', label: 'Number (decimal or E-notation)', type: 'text', defaultValue: '299792458' },
      { id: 'sigFigs', label: 'Significant Figures', type: 'number', defaultValue: 4, min: 1, max: 12, step: 1 },
    ],
    relatedIds: ['power-exponent', 'scientific-calculator'],
    calculate: (inputs) => {
      const raw = parseFloat(str(inputs.value).replace(/,/g, ''));
      const sig = Math.min(12, Math.max(1, Math.round(num(inputs.sigFigs, 4))));
      if (!Number.isFinite(raw)) return { primaryLabel: 'Scientific Notation', primaryValue: 'Invalid', breakdown: [], error: 'Enter a valid numeric value.' };
      const expStr = raw.toExponential(sig - 1);
      const [mantissa, expPart] = expStr.split('e');
      const expNum = parseInt(expPart, 10);
      const engExp = Math.floor(expNum / 3) * 3;
      const engMantissa = raw / Math.pow(10, engExp);
      const siMap: Record<number, string> = {
        [-12]: 'p (pico)', [-9]: 'n (nano)', [-6]: 'μ (micro)', [-3]: 'm (milli)',
        0: '(base)', 3: 'k (kilo)', 6: 'M (mega)', 9: 'G (giga)', 12: 'T (tera)',
      };
      return {
        primaryLabel: 'Scientific Notation',
        primaryValue: `${mantissa} × 10^${expNum}`,
        breakdown: [
          { label: 'E-Notation', value: expStr, highlight: true },
          { label: 'Engineering Notation', value: `${formatNumber(engMantissa, sig)} × 10^${engExp}` },
          { label: 'SI Metric Prefix', value: siMap[engExp] ?? `10^${engExp}` },
          { label: 'Order of Magnitude', value: `10^${expNum}` },
        ],
      };
    },
  },
  {
    id: 'markup-margin',
    name: 'Markup vs Profit Margin',
    shortName: 'Markup/Margin',
    category: 'basic',
    template: 'formula',
    description: 'Quickly convert between cost, selling price, gross margin percentage, and markup percentage.',
    keywords: ['markup', 'margin', 'cost', 'price', 'profit', 'retail'],
    formula: 'Margin = (Price − Cost) / Price; Markup = (Price − Cost) / Cost',
    inputs: [
      { id: 'cost', label: 'Unit Cost', type: 'number', defaultValue: 65, unit: '$', halfWidth: true },
      { id: 'price', label: 'Selling Price', type: 'number', defaultValue: 100, unit: '$', halfWidth: true },
    ],
    relatedIds: ['profit-margin', 'discount-calculator', 'break-even'],
    calculate: (inputs) => {
      const cost = num(inputs.cost);
      const price = num(inputs.price);
      const profit = price - cost;
      const margin = price !== 0 ? (profit / price) * 100 : 0;
      const markup = cost !== 0 ? (profit / cost) * 100 : 0;
      return {
        primaryLabel: 'Gross Profit Margin',
        primaryValue: formatPercent(margin, 2),
        breakdown: [
          { label: 'Markup Percentage', value: formatPercent(markup, 2), highlight: true },
          { label: 'Unit Profit', value: formatCurrency(profit) },
          { label: 'Price-to-Cost Ratio', value: cost !== 0 ? `${formatNumber(price / cost, 3)}×` : '—' },
        ],
      };
    },
  },
  {
    id: 'significant-figures',
    name: 'Significant Figures Counter & Rounder',
    shortName: 'Sig Figs',
    category: 'basic',
    template: 'formula',
    description: 'Count significant figures in any measurement and round to a target precision cleanly.',
    keywords: ['sig fig', 'significant', 'rounding', 'precision', 'lab', 'measurement'],
    formula: 'IEEE Significant Digit Rules',
    inputs: [
      { id: 'input', label: 'Measurement Value', type: 'text', defaultValue: '0.0045080', halfWidth: true },
      { id: 'target', label: 'Round to N Sig Figs', type: 'number', defaultValue: 3, min: 1, max: 12, step: 1, halfWidth: true },
    ],
    relatedIds: ['scientific-notation', 'scientific-calculator'],
    calculate: (inputs) => {
      const rawStr = str(inputs.input).trim();
      const val = parseFloat(rawStr);
      const target = Math.max(1, Math.min(12, Math.round(num(inputs.target, 3))));
      if (!Number.isFinite(val)) return { primaryLabel: 'Significant Figures', primaryValue: 'Invalid', breakdown: [], error: 'Enter a valid numeric string.' };
      const cleaned = rawStr.replace(/^[+-]/, '').split(/[eE]/)[0];
      let sigCount = 0;
      if (cleaned.includes('.')) {
        const stripped = cleaned.replace('.', '').replace(/^0+/, '');
        sigCount = stripped.length || 1;
      } else {
        const stripped = cleaned.replace(/^0+/, '').replace(/0+$/, '');
        sigCount = stripped.length || 1;
      }
      const rounded = Number(val.toPrecision(target));
      return {
        primaryLabel: `Rounded to ${target} Sig Figs`,
        primaryValue: val.toPrecision(target),
        breakdown: [
          { label: 'Original Sig Fig Count', value: `${sigCount} significant figures`, highlight: true },
          { label: 'Standard Decimal', value: formatNumber(rounded, 10, false) },
          { label: 'Scientific Form', value: val.toExponential(target - 1) },
        ],
      };
    },
  },
];
