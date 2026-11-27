import type { CalculatorDefinition } from '../../types/calculator';
import { formatNumber, num, str } from '../../utils/format';
import { evaluateFunctionAt } from '../../engines/mathEngine';

function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export const SCIENTIFIC_AND_ADVANCED_CALCULATORS: CalculatorDefinition[] = [
  // ===================== SCIENTIFIC (10) =====================
  {
    id: 'scientific-calculator',
    name: 'Scientific Calculator',
    shortName: 'Scientific',
    category: 'scientific',
    template: 'scientific',
    description: 'Full-featured scientific calculator with DEG/RAD trigonometry, inverse trig, logarithms, factorials, constants, and parentheses.',
    keywords: ['scientific', 'trig', 'sin', 'cos', 'tan', 'log', 'ln', 'pi', 'factorial', 'rad', 'deg'],
    relatedIds: ['graphing-calculator', 'logarithm-calculator', 'trigonometry-suite'],
  },
  {
    id: 'trigonometry-suite',
    name: 'Trigonometric Functions Suite',
    shortName: 'Trigonometry',
    category: 'scientific',
    template: 'formula',
    description: 'Evaluate all six trigonometric ratios (sin, cos, tan, csc, sec, cot) simultaneously for any angle in degrees or radians.',
    keywords: ['sin', 'cos', 'tan', 'csc', 'sec', 'cot', 'angle', 'trig'],
    formula: 'sin²θ + cos²θ = 1',
    inputs: [
      { id: 'angle', label: 'Angle (θ)', type: 'number', defaultValue: 45, halfWidth: true },
      {
        id: 'unit',
        label: 'Angle Unit',
        type: 'select',
        defaultValue: 'deg',
        halfWidth: true,
        options: [
          { label: 'Degrees (°)', value: 'deg' },
          { label: 'Radians (rad)', value: 'rad' },
          { label: 'Gradians (gon)', value: 'gon' },
        ],
      },
    ],
    relatedIds: ['scientific-calculator', 'hyperbolic-functions', 'polar-cartesian'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.angle);
      const u = str(inputs.unit, 'deg');
      const rad = u === 'deg' ? (a * Math.PI) / 180 : u === 'gon' ? (a * Math.PI) / 200 : a;
      const deg = (rad * 180) / Math.PI;
      const s = Math.abs(Math.sin(rad)) < 1e-14 ? 0 : Math.sin(rad);
      const c = Math.abs(Math.cos(rad)) < 1e-14 ? 0 : Math.cos(rad);
      const t = Math.abs(c) < 1e-12 ? Infinity : s / c;
      return {
        primaryLabel: `sin(${a}${u === 'deg' ? '°' : ' ' + u})`,
        primaryValue: formatNumber(s, precision),
        breakdown: [
          { label: 'cos(θ)', value: formatNumber(c, precision), highlight: true },
          { label: 'tan(θ)', value: Number.isFinite(t) ? formatNumber(t, precision) : 'Undefined (∞)' },
          { label: 'csc(θ) = 1/sin', value: Math.abs(s) > 1e-12 ? formatNumber(1 / s, precision) : 'Undefined' },
          { label: 'sec(θ) = 1/cos', value: Math.abs(c) > 1e-12 ? formatNumber(1 / c, precision) : 'Undefined' },
          { label: 'cot(θ) = cos/sin', value: Math.abs(s) > 1e-12 ? formatNumber(c / s, precision) : 'Undefined' },
          { label: 'Equivalent Angles', value: `${formatNumber(deg, 4)}° · ${formatNumber(rad, 5)} rad` },
        ],
      };
    },
  },
  {
    id: 'logarithm-calculator',
    name: 'Logarithm & Antilog Calculator',
    shortName: 'Logarithms',
    category: 'scientific',
    template: 'formula',
    description: 'Calculate base-10, natural (ln), binary (log₂), and arbitrary base-b logarithms plus antilogarithms.',
    keywords: ['log', 'ln', 'log10', 'log2', 'antilog', 'base', 'natural log'],
    formula: 'log_b(x) = ln(x) / ln(b)',
    inputs: [
      { id: 'x', label: 'Value (x > 0)', type: 'number', defaultValue: 1000, halfWidth: true },
      { id: 'base', label: 'Base (b > 0, b ≠ 1)', type: 'number', defaultValue: 10, halfWidth: true },
    ],
    relatedIds: ['power-exponent', 'scientific-calculator', 'exponential-decay'],
    calculate: (inputs, { precision }) => {
      const x = num(inputs.x);
      const b = num(inputs.base, 10);
      if (x <= 0 || b <= 0 || b === 1) {
        return { primaryLabel: 'Logarithm', primaryValue: 'Undefined', breakdown: [], error: 'Requires x > 0, base > 0, and base ≠ 1.' };
      }
      const res = Math.log(x) / Math.log(b);
      return {
        primaryLabel: `log base ${b} of ${formatNumber(x, 4)}`,
        primaryValue: formatNumber(res, precision),
        breakdown: [
          { label: 'Natural Log ln(x)', value: formatNumber(Math.log(x), precision), highlight: true },
          { label: 'Common Log log₁₀(x)', value: formatNumber(Math.log10(x), precision) },
          { label: 'Binary Log log₂(x)', value: formatNumber(Math.log2(x), precision) },
          { label: `Antilog (${b}^${formatNumber(res, 3)})`, value: formatNumber(Math.pow(b, res), precision) },
        ],
        steps: [
          `Apply change of base: ln(${x}) / ln(${b})`,
          `${formatNumber(Math.log(x), 6)} / ${formatNumber(Math.log(b), 6)} = ${formatNumber(res, precision)}`,
        ],
      };
    },
  },
  {
    id: 'hyperbolic-functions',
    name: 'Hyperbolic Functions (sinh, cosh, tanh)',
    shortName: 'Hyperbolic',
    category: 'scientific',
    template: 'formula',
    description: 'Compute hyperbolic sine, cosine, tangent, and their inverse hyperbolic values for engineering & catenary math.',
    keywords: ['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'catenary'],
    formula: 'sinh(x) = (e^x − e^-x)/2, cosh(x) = (e^x + e^-x)/2',
    inputs: [{ id: 'x', label: 'Input Value (x)', type: 'number', defaultValue: 1.5 }],
    relatedIds: ['trigonometry-suite', 'scientific-calculator'],
    calculate: (inputs, { precision }) => {
      const x = num(inputs.x);
      return {
        primaryLabel: `sinh(${x})`,
        primaryValue: formatNumber(Math.sinh(x), precision),
        breakdown: [
          { label: 'cosh(x)', value: formatNumber(Math.cosh(x), precision), highlight: true },
          { label: 'tanh(x)', value: formatNumber(Math.tanh(x), precision) },
          { label: 'asinh(x)', value: formatNumber(Math.asinh(x), precision) },
          { label: 'acosh(x) (x ≥ 1)', value: x >= 1 ? formatNumber(Math.acosh(x), precision) : 'Domain x ≥ 1' },
          { label: 'atanh(x) (|x| < 1)', value: Math.abs(x) < 1 ? formatNumber(Math.atanh(x), precision) : 'Domain |x| < 1' },
        ],
      };
    },
  },
  {
    id: 'factorial-gamma',
    name: 'Factorial & Double Factorial',
    shortName: 'Factorial',
    category: 'scientific',
    template: 'formula',
    description: 'Compute n!, double factorial n!!, Stirling approximation, and trailing zeros count.',
    keywords: ['factorial', 'n!', 'stirling', 'combinatorics', 'gamma'],
    formula: 'n! = n × (n−1) × ... × 1',
    inputs: [{ id: 'n', label: 'Non-negative Integer (n ≤ 170)', type: 'number', defaultValue: 12, min: 0, max: 170, step: 1 }],
    relatedIds: ['permutations-combinations', 'scientific-calculator'],
    calculate: (inputs) => {
      const n = Math.floor(num(inputs.n, 0));
      if (n < 0 || n > 170) return { primaryLabel: 'n!', primaryValue: 'Out of range', breakdown: [], error: 'Enter an integer from 0 to 170.' };
      const f = factorial(n);
      let df = 1;
      for (let i = n; i > 0; i -= 2) df *= i;
      let zeros = 0;
      for (let p = 5; p <= n; p *= 5) zeros += Math.floor(n / p);
      const stirling = n === 0 ? 1 : Math.sqrt(2 * Math.PI * n) * Math.pow(n / Math.E, n);
      const digits = f === 0 ? 1 : Math.floor(Math.log10(f)) + 1;
      return {
        primaryLabel: `${n}!`,
        primaryValue: n <= 20 ? formatNumber(f, 0) : f.toExponential(6),
        breakdown: [
          { label: `Double Factorial (${n}!!)`, value: n <= 30 ? formatNumber(df, 0) : df.toExponential(5), highlight: true },
          { label: 'Total Digits', value: String(digits) },
          { label: 'Trailing Zeros', value: String(zeros) },
          { label: 'Stirling Approximation', value: n <= 20 ? formatNumber(stirling, 2) : stirling.toExponential(6) },
        ],
      };
    },
  },
  {
    id: 'permutations-combinations',
    name: 'Permutations & Combinations (nPr / nCr)',
    shortName: 'nPr & nCr',
    category: 'scientific',
    template: 'formula',
    description: 'Calculate ordered arrangements (nPr) and unordered selections (nCr) with and without repetition.',
    keywords: ['permutation', 'combination', 'npr', 'ncr', 'choose', 'binomial', 'combinatorics'],
    formula: 'nPr = n!/(n−r)!,  nCr = n!/(r!(n−r)!)',
    inputs: [
      { id: 'n', label: 'Total Items (n)', type: 'number', defaultValue: 10, min: 0, max: 170, step: 1, halfWidth: true },
      { id: 'r', label: 'Selected Items (r)', type: 'number', defaultValue: 3, min: 0, max: 170, step: 1, halfWidth: true },
    ],
    relatedIds: ['factorial-gamma', 'binomial-probability', 'dice-probability'],
    calculate: (inputs) => {
      const n = Math.floor(num(inputs.n));
      const r = Math.floor(num(inputs.r));
      if (n < 0 || r < 0 || r > n) return { primaryLabel: 'nCr', primaryValue: 'Invalid', breakdown: [], error: 'Requires 0 ≤ r ≤ n.' };
      const nPr = factorial(n) / factorial(n - r);
      const nCr = nPr / factorial(r);
      const permRep = Math.pow(n, r);
      const combRep = factorial(n + r - 1) / (factorial(r) * factorial(n - 1 || 0));
      return {
        primaryLabel: `Combinations C(${n}, ${r})`,
        primaryValue: formatNumber(nCr, 0),
        breakdown: [
          { label: `Permutations P(${n}, ${r})`, value: formatNumber(nPr, 0), highlight: true },
          { label: 'Permutations w/ Repetition (n^r)', value: formatNumber(permRep, 0) },
          { label: 'Combinations w/ Repetition', value: Number.isFinite(combRep) ? formatNumber(combRep, 0) : 'Overflow' },
        ],
      };
    },
  },
  {
    id: 'complex-numbers',
    name: 'Complex Number Arithmetic',
    shortName: 'Complex Math',
    category: 'scientific',
    template: 'formula',
    description: 'Perform addition, subtraction, multiplication, division, polar conversion, and conjugate on complex numbers (a + bi).',
    keywords: ['complex', 'imaginary', 'i', 'polar', 'modulus', 'argument', 'phasor'],
    formula: 'z = a + bi = r·e^(iθ)',
    inputs: [
      { id: 'a', label: 'z₁ Real (a)', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'b', label: 'z₁ Imag (b)', type: 'number', defaultValue: 4, halfWidth: true },
      {
        id: 'op',
        label: 'Operation',
        type: 'select',
        defaultValue: 'mul',
        options: [
          { label: 'Multiply (z₁ × z₂)', value: 'mul' },
          { label: 'Add (z₁ + z₂)', value: 'add' },
          { label: 'Subtract (z₁ − z₂)', value: 'sub' },
          { label: 'Divide (z₁ ÷ z₂)', value: 'div' },
        ],
      },
      { id: 'c', label: 'z₂ Real (c)', type: 'number', defaultValue: 1, halfWidth: true },
      { id: 'd', label: 'z₂ Imag (d)', type: 'number', defaultValue: -2, halfWidth: true },
    ],
    relatedIds: ['polar-cartesian', 'quadratic-solver', 'scientific-calculator'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c), d = num(inputs.d);
      const op = str(inputs.op, 'mul');
      let re = 0, im = 0;
      if (op === 'add') { re = a + c; im = b + d; }
      else if (op === 'sub') { re = a - c; im = b - d; }
      else if (op === 'mul') { re = a * c - b * d; im = a * d + b * c; }
      else {
        const denom = c * c + d * d;
        if (denom === 0) return { primaryLabel: 'Result', primaryValue: 'Undefined', breakdown: [], error: 'Cannot divide by 0 + 0i.' };
        re = (a * c + b * d) / denom;
        im = (b * c - a * d) / denom;
      }
      const r = Math.hypot(re, im);
      const thetaRad = Math.atan2(im, re);
      const thetaDeg = (thetaRad * 180) / Math.PI;
      const fmtC = `${formatNumber(re, precision)} ${im >= 0 ? '+' : '−'} ${formatNumber(Math.abs(im), precision)}i`;
      return {
        primaryLabel: 'Resulting Complex Number',
        primaryValue: fmtC,
        breakdown: [
          { label: 'Modulus |z|', value: formatNumber(r, precision), highlight: true },
          { label: 'Argument (θ)', value: `${formatNumber(thetaDeg, 3)}° (${formatNumber(thetaRad, 4)} rad)` },
          { label: 'Polar Form', value: `${formatNumber(r, 4)} ∠ ${formatNumber(thetaDeg, 2)}°` },
          { label: 'Complex Conjugate', value: `${formatNumber(re, 4)} ${im >= 0 ? '−' : '+'} ${formatNumber(Math.abs(im), 4)}i` },
        ],
      };
    },
  },
  {
    id: 'polar-cartesian',
    name: 'Polar ↔ Cartesian Coordinates',
    shortName: 'Polar/Cartesian',
    category: 'scientific',
    template: 'formula',
    description: 'Convert 2D coordinates between Cartesian (x, y) and Polar (r, θ) representations.',
    keywords: ['polar', 'cartesian', 'coordinates', 'angle', 'radius', 'vector'],
    formula: 'r = √(x² + y²), θ = atan2(y, x)',
    inputs: [
      {
        id: 'mode',
        label: 'Direction',
        type: 'select',
        defaultValue: 'c2p',
        options: [
          { label: 'Cartesian (x, y) → Polar (r, θ°)', value: 'c2p' },
          { label: 'Polar (r, θ°) → Cartesian (x, y)', value: 'p2c' },
        ],
      },
      { id: 'v1', label: 'x (or r)', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'v2', label: 'y (or θ in degrees)', type: 'number', defaultValue: 12, halfWidth: true },
    ],
    relatedIds: ['complex-numbers', 'trigonometry-suite', 'vector-operations'],
    calculate: (inputs, { precision }) => {
      const mode = str(inputs.mode, 'c2p');
      const v1 = num(inputs.v1), v2 = num(inputs.v2);
      if (mode === 'c2p') {
        const r = Math.hypot(v1, v2);
        const rad = Math.atan2(v2, v1);
        const deg = (rad * 180) / Math.PI;
        return {
          primaryLabel: 'Polar Coordinates (r, θ)',
          primaryValue: `(${formatNumber(r, precision)}, ${formatNumber(deg, 3)}°)`,
          breakdown: [
            { label: 'Radius (r)', value: formatNumber(r, precision), highlight: true },
            { label: 'Angle (degrees)', value: `${formatNumber(deg, 4)}°` },
            { label: 'Angle (radians)', value: `${formatNumber(rad, 5)} rad` },
          ],
        };
      }
      const rad = (v2 * Math.PI) / 180;
      const x = v1 * Math.cos(rad);
      const y = v1 * Math.sin(rad);
      return {
        primaryLabel: 'Cartesian Coordinates (x, y)',
        primaryValue: `(${formatNumber(x, precision)}, ${formatNumber(y, precision)})`,
        breakdown: [
          { label: 'x = r·cos(θ)', value: formatNumber(x, precision), highlight: true },
          { label: 'y = r·sin(θ)', value: formatNumber(y, precision), highlight: true },
        ],
      };
    },
  },
  {
    id: 'exponential-decay',
    name: 'Exponential Growth & Decay',
    shortName: 'Exp Growth',
    category: 'scientific',
    template: 'formula',
    description: 'Model continuous or discrete exponential growth and decay processes with doubling time and half-life.',
    keywords: ['exponential', 'growth', 'decay', 'doubling', 'half-life', 'population'],
    formula: 'N(t) = N₀ × e^(k·t)',
    inputs: [
      { id: 'n0', label: 'Initial Quantity (N₀)', type: 'number', defaultValue: 1000, halfWidth: true },
      { id: 'k', label: 'Rate Constant (k, % per unit t)', type: 'number', defaultValue: 7, unit: '%', halfWidth: true },
      { id: 't', label: 'Time Elapsed (t)', type: 'number', defaultValue: 10, halfWidth: true },
    ],
    relatedIds: ['half-life-decay', 'compound-interest', 'logarithm-calculator'],
    calculate: (inputs, { precision }) => {
      const n0 = num(inputs.n0);
      const k = num(inputs.k) / 100;
      const t = num(inputs.t);
      const nt = n0 * Math.exp(k * t);
      const charTime = k !== 0 ? Math.log(2) / Math.abs(k) : Infinity;
      return {
        primaryLabel: 'Quantity N(t)',
        primaryValue: formatNumber(nt, precision),
        breakdown: [
          { label: 'Absolute Change', value: formatNumber(nt - n0, precision), highlight: true },
          { label: k >= 0 ? 'Doubling Time' : 'Half-Life', value: Number.isFinite(charTime) ? formatNumber(charTime, 3) : '∞' },
          { label: 'Instantaneous Rate dN/dt', value: formatNumber(k * nt, precision) },
        ],
      };
    },
  },
  {
    id: 'interpolation-linear',
    name: 'Linear & Bilinear Interpolation',
    shortName: 'Interpolation',
    category: 'scientific',
    template: 'formula',
    description: 'Estimate intermediate y values between two known data points (x₁, y₁) and (x₂, y₂).',
    keywords: ['interpolate', 'lerp', 'extrapolate', 'table lookup', 'slope'],
    formula: 'y = y₁ + (x − x₁)(y₂ − y₁)/(x₂ − x₁)',
    inputs: [
      { id: 'x1', label: 'x₁', type: 'number', defaultValue: 20, halfWidth: true },
      { id: 'y1', label: 'y₁', type: 'number', defaultValue: 100, halfWidth: true },
      { id: 'x2', label: 'x₂', type: 'number', defaultValue: 40, halfWidth: true },
      { id: 'y2', label: 'y₂', type: 'number', defaultValue: 185, halfWidth: true },
      { id: 'x', label: 'Target x', type: 'number', defaultValue: 27.5 },
    ],
    relatedIds: ['linear-regression', 'midpoint-slope'],
    calculate: (inputs, { precision }) => {
      const x1 = num(inputs.x1), y1 = num(inputs.y1), x2 = num(inputs.x2), y2 = num(inputs.y2), x = num(inputs.x);
      if (x2 === x1) return { primaryLabel: 'Interpolated y', primaryValue: 'Undefined', breakdown: [], error: 'x₁ and x₂ must differ.' };
      const t = (x - x1) / (x2 - x1);
      const y = y1 + t * (y2 - y1);
      const slope = (y2 - y1) / (x2 - x1);
      return {
        primaryLabel: `Interpolated y at x = ${x}`,
        primaryValue: formatNumber(y, precision),
        breakdown: [
          { label: 'Interpolation Parameter (t)', value: formatNumber(t, 4), highlight: true },
          { label: 'Slope (m)', value: formatNumber(slope, precision) },
          { label: 'Mode', value: t >= 0 && t <= 1 ? 'Interpolation (within range)' : 'Extrapolation (outside range)' },
        ],
      };
    },
  },

  // ===================== ADVANCED MATHEMATICS (16) =====================
  {
    id: 'graphing-calculator',
    name: '2D Function Graphing Calculator',
    shortName: 'Graphing',
    category: 'advanced-math',
    template: 'graphing',
    description: 'Plot multiple mathematical functions f(x) simultaneously with interactive zoom, pan, cursor trace, and root/value table.',
    keywords: ['graph', 'plot', 'function', 'curve', 'parabola', 'sine', 'f(x)', 'chart'],
    relatedIds: ['derivative-evaluator', 'definite-integral', 'quadratic-solver'],
  },
  {
    id: 'quadratic-solver',
    name: 'Quadratic Equation Solver',
    shortName: 'Quadratic',
    category: 'advanced-math',
    template: 'equation',
    description: 'Solve ax² + bx + c = 0 with exact real or complex roots, discriminant analysis, vertex coordinates, and factored form.',
    keywords: ['quadratic', 'parabola', 'roots', 'discriminant', 'vertex', 'ax^2+bx+c'],
    formula: 'x = (−b ± √(b² − 4ac)) / 2a',
    inputs: [
      { id: 'a', label: 'Coefficient a (x²)', type: 'number', defaultValue: 1, halfWidth: true },
      { id: 'b', label: 'Coefficient b (x)', type: 'number', defaultValue: -5, halfWidth: true },
      { id: 'c', label: 'Constant c', type: 'number', defaultValue: 6, halfWidth: true },
    ],
    presets: [
      { label: 'x² − 5x + 6 = 0', values: { a: 1, b: -5, c: 6 } },
      { label: '2x² + 4x − 6 = 0', values: { a: 2, b: 4, c: -6 } },
      { label: 'x² + 2x + 5 = 0 (Complex)', values: { a: 1, b: 2, c: 5 } },
    ],
    relatedIds: ['cubic-solver', 'linear-system-2x2', 'graphing-calculator'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c);
      if (a === 0) return { primaryLabel: 'Roots', primaryValue: 'Not Quadratic', breakdown: [], error: 'Coefficient a must be non-zero.' };
      const disc = b * b - 4 * a * c;
      const vx = -b / (2 * a);
      const vy = a * vx * vx + b * vx + c;
      if (disc > 0) {
        const x1 = (-b + Math.sqrt(disc)) / (2 * a);
        const x2 = (-b - Math.sqrt(disc)) / (2 * a);
        return {
          primaryLabel: 'Two Real Roots',
          primaryValue: `x₁ = ${formatNumber(x1, precision)},  x₂ = ${formatNumber(x2, precision)}`,
          breakdown: [
            { label: 'Discriminant (Δ = b² − 4ac)', value: formatNumber(disc, precision), highlight: true },
            { label: 'Vertex (h, k)', value: `(${formatNumber(vx, 4)}, ${formatNumber(vy, 4)})` },
            { label: 'Axis of Symmetry', value: `x = ${formatNumber(vx, 4)}` },
            { label: 'Sum / Product of Roots', value: `${formatNumber(-b / a, 4)} / ${formatNumber(c / a, 4)}` },
          ],
          steps: [
            `Δ = (${b})² − 4(${a})(${c}) = ${formatNumber(disc, 4)} > 0 (two distinct real roots)`,
            `x₁ = (${-b} + √${formatNumber(disc, 4)}) / ${2 * a} = ${formatNumber(x1, precision)}`,
            `x₂ = (${-b} − √${formatNumber(disc, 4)}) / ${2 * a} = ${formatNumber(x2, precision)}`,
          ],
        };
      } else if (disc === 0) {
        return {
          primaryLabel: 'Repeated Real Root',
          primaryValue: `x = ${formatNumber(vx, precision)}`,
          breakdown: [
            { label: 'Discriminant (Δ)', value: '0 (tangent to x-axis)', highlight: true },
            { label: 'Vertex', value: `(${formatNumber(vx, 4)}, 0)` },
          ],
          steps: [`Δ = 0 ⇒ single double root at x = −b / 2a = ${formatNumber(vx, precision)}`],
        };
      }
      const im = Math.sqrt(-disc) / (2 * a);
      return {
        primaryLabel: 'Complex Conjugate Roots',
        primaryValue: `${formatNumber(vx, 4)} ± ${formatNumber(Math.abs(im), 4)}i`,
        breakdown: [
          { label: 'Discriminant (Δ)', value: `${formatNumber(disc, 4)} < 0`, highlight: true },
          { label: 'Vertex (h, k)', value: `(${formatNumber(vx, 4)}, ${formatNumber(vy, 4)})` },
        ],
        steps: [
          `Δ = ${formatNumber(disc, 4)} < 0 (no real x-intercepts)`,
          `Real part = ${formatNumber(vx, 4)}, Imaginary part = ±${formatNumber(Math.abs(im), 4)}i`,
        ],
      };
    },
  },
  {
    id: 'cubic-solver',
    name: 'Cubic Equation Solver',
    shortName: 'Cubic Solver',
    category: 'advanced-math',
    template: 'equation',
    description: 'Solve ax³ + bx² + cx + d = 0 using Cardano / trigonometric method for real and complex roots.',
    keywords: ['cubic', 'polynomial', 'degree 3', 'cardano', 'roots'],
    formula: 'ax³ + bx² + cx + d = 0',
    inputs: [
      { id: 'a', label: 'a (x³)', type: 'number', defaultValue: 1, halfWidth: true },
      { id: 'b', label: 'b (x²)', type: 'number', defaultValue: -6, halfWidth: true },
      { id: 'c', label: 'c (x)', type: 'number', defaultValue: 11, halfWidth: true },
      { id: 'd', label: 'd (const)', type: 'number', defaultValue: -6, halfWidth: true },
    ],
    relatedIds: ['quadratic-solver', 'polynomial-evaluator', 'newton-raphson'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c), d = num(inputs.d);
      if (a === 0) return { primaryLabel: 'Roots', primaryValue: 'Not Cubic', breakdown: [], error: 'Coefficient a must be non-zero.' };
      const p = (3 * a * c - b * b) / (3 * a * a);
      const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
      const disc = (q * q) / 4 + (p * p * p) / 27;
      const shift = -b / (3 * a);
      if (disc > 1e-12) {
        const u = Math.cbrt(-q / 2 + Math.sqrt(disc));
        const v = Math.cbrt(-q / 2 - Math.sqrt(disc));
        const r1 = u + v + shift;
        const re = -(u + v) / 2 + shift;
        const im = (Math.sqrt(3) / 2) * (u - v);
        return {
          primaryLabel: 'Real Root (1 Real, 2 Complex)',
          primaryValue: `x₁ = ${formatNumber(r1, precision)}`,
          breakdown: [
            { label: 'Complex Roots x₂, x₃', value: `${formatNumber(re, 4)} ± ${formatNumber(Math.abs(im), 4)}i`, highlight: true },
            { label: 'Inflection Point x', value: formatNumber(shift, 4) },
          ],
        };
      }
      const m = 2 * Math.sqrt(-p / 3);
      const theta = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * m)))) / 3;
      const r1 = m * Math.cos(theta) + shift;
      const r2 = m * Math.cos(theta - (2 * Math.PI) / 3) + shift;
      const r3 = m * Math.cos(theta - (4 * Math.PI) / 3) + shift;
      return {
        primaryLabel: 'Three Real Roots',
        primaryValue: `${formatNumber(r1, 4)}, ${formatNumber(r2, 4)}, ${formatNumber(r3, 4)}`,
        breakdown: [
          { label: 'Root x₁', value: formatNumber(r1, precision), highlight: true },
          { label: 'Root x₂', value: formatNumber(r2, precision) },
          { label: 'Root x₃', value: formatNumber(r3, precision) },
          { label: 'Inflection Point x', value: formatNumber(shift, 4) },
        ],
      };
    },
  },
  {
    id: 'linear-system-2x2',
    name: 'Linear System 2×2 Solver',
    shortName: '2×2 System',
    category: 'advanced-math',
    template: 'equation',
    description: 'Solve simultaneous linear equations a₁x + b₁y = c₁ and a₂x + b₂y = c₂ via Cramer’s rule.',
    keywords: ['simultaneous', 'linear system', 'cramer', 'equations', '2x2'],
    formula: 'x = (c₁b₂ − c₂b₁)/D,  y = (a₁c₂ − a₂c₁)/D',
    inputs: [
      { id: 'a1', label: 'a₁', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'b1', label: 'b₁', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'c1', label: 'c₁ (RHS 1)', type: 'number', defaultValue: 13, halfWidth: true },
      { id: 'a2', label: 'a₂', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'b2', label: 'b₂', type: 'number', defaultValue: -1, halfWidth: true },
      { id: 'c2', label: 'c₂ (RHS 2)', type: 'number', defaultValue: 7, halfWidth: true },
    ],
    relatedIds: ['matrix-2x2', 'quadratic-solver'],
    calculate: (inputs, { precision }) => {
      const a1 = num(inputs.a1), b1 = num(inputs.b1), c1 = num(inputs.c1);
      const a2 = num(inputs.a2), b2 = num(inputs.b2), c2 = num(inputs.c2);
      const D = a1 * b2 - a2 * b1;
      if (Math.abs(D) < 1e-12) return { primaryLabel: 'Solution', primaryValue: 'No Unique Solution', breakdown: [{ label: 'Determinant D', value: '0 (parallel or coincident lines)' }], error: 'System is singular (D = 0).' };
      const x = (c1 * b2 - c2 * b1) / D;
      const y = (a1 * c2 - a2 * c1) / D;
      return {
        primaryLabel: 'Unique Intersection (x, y)',
        primaryValue: `x = ${formatNumber(x, precision)},  y = ${formatNumber(y, precision)}`,
        breakdown: [
          { label: 'x', value: formatNumber(x, precision), highlight: true },
          { label: 'y', value: formatNumber(y, precision), highlight: true },
          { label: 'Determinant (D)', value: formatNumber(D, precision) },
        ],
      };
    },
  },
  {
    id: 'derivative-evaluator',
    name: 'Numerical Derivative f′(x) & f″(x)',
    shortName: 'Derivative',
    category: 'advanced-math',
    template: 'equation',
    description: 'Compute first and second derivatives at any point x₀ using high-order central finite differences.',
    keywords: ['calculus', 'derivative', 'differentiation', 'slope', 'tangent', 'f prime'],
    formula: "f'(x) ≈ (f(x+h) − f(x−h)) / (2h)",
    inputs: [
      { id: 'expr', label: 'Function f(x)', type: 'text', defaultValue: 'x^3 - 3*x + 2' },
      { id: 'x0', label: 'Point x₀', type: 'number', defaultValue: 2, halfWidth: true },
    ],
    relatedIds: ['definite-integral', 'graphing-calculator', 'newton-raphson'],
    calculate: (inputs, { precision }) => {
      const expr = str(inputs.expr, 'x^2');
      const x0 = num(inputs.x0, 1);
      const h = 1e-5;
      const fx = evaluateFunctionAt(expr, x0);
      const fp = evaluateFunctionAt(expr, x0 + h);
      const fm = evaluateFunctionAt(expr, x0 - h);
      if (fx === null || fp === null || fm === null) {
        return { primaryLabel: "f'(x₀)", primaryValue: 'Error', breakdown: [], error: 'Unable to evaluate f(x) at this point.' };
      }
      const d1 = (fp - fm) / (2 * h);
      const d2 = (fp - 2 * fx + fm) / (h * h);
      const intercept = fx - d1 * x0;
      return {
        primaryLabel: `First Derivative f′(${x0})`,
        primaryValue: formatNumber(d1, precision),
        breakdown: [
          { label: `Function Value f(${x0})`, value: formatNumber(fx, precision) },
          { label: `Second Derivative f″(${x0})`, value: formatNumber(d2, Math.min(precision, 4)), highlight: true },
          { label: 'Tangent Line', value: `y = ${formatNumber(d1, 3)}x ${intercept >= 0 ? '+' : '−'} ${formatNumber(Math.abs(intercept), 3)}` },
          { label: 'Concavity', value: d2 > 1e-4 ? 'Concave Up' : d2 < -1e-4 ? 'Concave Down' : 'Linear / Inflection' },
        ],
      };
    },
  },
  {
    id: 'definite-integral',
    name: 'Definite Integral (Simpson’s Rule)',
    shortName: 'Integral',
    category: 'advanced-math',
    template: 'equation',
    description: 'Numerically evaluate ∫ f(x) dx from a to b using adaptive composite Simpson’s 1/3 integration.',
    keywords: ['integral', 'calculus', 'area under curve', 'simpson', 'quadrature', 'integrate'],
    formula: '∫[a,b] f(x) dx',
    inputs: [
      { id: 'expr', label: 'Integrand f(x)', type: 'text', defaultValue: 'sin(x) + 0.5*x' },
      { id: 'a', label: 'Lower Limit (a)', type: 'number', defaultValue: 0, halfWidth: true },
      { id: 'b', label: 'Upper Limit (b)', type: 'number', defaultValue: 3.14159265, halfWidth: true },
    ],
    relatedIds: ['derivative-evaluator', 'graphing-calculator'],
    calculate: (inputs, { precision }) => {
      const expr = str(inputs.expr, 'x^2');
      const a = num(inputs.a, 0), b = num(inputs.b, 1);
      const n = 200;
      const h = (b - a) / n;
      let sum = 0;
      for (let i = 0; i <= n; i++) {
        const x = a + i * h;
        const y = evaluateFunctionAt(expr, x);
        if (y === null) return { primaryLabel: 'Integral', primaryValue: 'Undefined', breakdown: [], error: `Function undefined near x = ${formatNumber(x, 4)}.` };
        const w = i === 0 || i === n ? 1 : i % 2 === 0 ? 2 : 4;
        sum += w * y;
      }
      const area = (h / 3) * sum;
      const avgVal = b !== a ? area / (b - a) : 0;
      return {
        primaryLabel: `∫ f(x) dx from ${formatNumber(a, 4)} to ${formatNumber(b, 4)}`,
        primaryValue: formatNumber(area, precision),
        breakdown: [
          { label: 'Average Value on [a, b]', value: formatNumber(avgVal, precision), highlight: true },
          { label: 'Interval Width (b − a)', value: formatNumber(b - a, precision) },
          { label: 'Method', value: 'Composite Simpson 1/3 (n = 200)' },
        ],
      };
    },
  },
  {
    id: 'matrix-2x2',
    name: '2×2 Matrix Determinant & Inverse',
    shortName: '2×2 Matrix',
    category: 'advanced-math',
    template: 'formula',
    description: 'Compute determinant, trace, inverse matrix A⁻¹, eigenvalues, and transpose for any 2×2 matrix.',
    keywords: ['matrix', 'determinant', 'inverse', 'trace', 'linear algebra', '2x2'],
    formula: 'det(A) = ad − bc',
    inputs: [
      { id: 'a', label: 'a₁₁', type: 'number', defaultValue: 4, halfWidth: true },
      { id: 'b', label: 'a₁₂', type: 'number', defaultValue: 7, halfWidth: true },
      { id: 'c', label: 'a₂₁', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'd', label: 'a₂₂', type: 'number', defaultValue: 6, halfWidth: true },
    ],
    relatedIds: ['matrix-3x3', 'eigenvalue-2x2', 'linear-system-2x2'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c), d = num(inputs.d);
      const det = a * d - b * c;
      const trace = a + d;
      const invStr = Math.abs(det) > 1e-12
        ? `[${formatNumber(d / det, 3)}, ${formatNumber(-b / det, 3)}; ${formatNumber(-c / det, 3)}, ${formatNumber(a / det, 3)}]`
        : 'Singular (Not Invertible)';
      return {
        primaryLabel: 'Determinant det(A)',
        primaryValue: formatNumber(det, precision),
        breakdown: [
          { label: 'Inverse Matrix A⁻¹', value: invStr, highlight: true },
          { label: 'Trace (a₁₁ + a₂₂)', value: formatNumber(trace, precision) },
          { label: 'Invertibility', value: Math.abs(det) > 1e-12 ? 'Non-singular (Rank 2)' : 'Singular (Rank < 2)' },
        ],
      };
    },
  },
  {
    id: 'matrix-3x3',
    name: '3×3 Matrix Determinant & Trace',
    shortName: '3×3 Matrix',
    category: 'advanced-math',
    template: 'formula',
    description: 'Evaluate the determinant and trace of a 3×3 matrix using cofactor expansion.',
    keywords: ['matrix', '3x3', 'determinant', 'cofactor', 'linear algebra'],
    formula: 'det(A) = a(ei−fh) − b(di−fg) + c(dh−eg)',
    inputs: [
      { id: 'row1', label: 'Row 1 (3 numbers)', type: 'text', defaultValue: '2, -1, 0' },
      { id: 'row2', label: 'Row 2 (3 numbers)', type: 'text', defaultValue: '-1, 2, -1' },
      { id: 'row3', label: 'Row 3 (3 numbers)', type: 'text', defaultValue: '0, -1, 2' },
    ],
    relatedIds: ['matrix-2x2', 'vector-operations'],
    calculate: (inputs, { precision }) => {
      const r1 = str(inputs.row1).split(/[\s,]+/).map(Number);
      const r2 = str(inputs.row2).split(/[\s,]+/).map(Number);
      const r3 = str(inputs.row3).split(/[\s,]+/).map(Number);
      if ([...r1, ...r2, ...r3].some((v) => !Number.isFinite(v)) || r1.length < 3 || r2.length < 3 || r3.length < 3) {
        return { primaryLabel: 'Determinant', primaryValue: 'Invalid', breakdown: [], error: 'Each row must contain 3 numbers.' };
      }
      const [a, b, c] = r1, [d, e, f] = r2, [g, h, i] = r3;
      const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
      return {
        primaryLabel: 'Determinant det(A)',
        primaryValue: formatNumber(det, precision),
        breakdown: [
          { label: 'Trace (a₁₁ + a₂₂ + a₃₃)', value: formatNumber(a + e + i, precision), highlight: true },
          { label: 'Singular?', value: Math.abs(det) < 1e-12 ? 'Yes (det = 0)' : 'No (Invertible)' },
        ],
      };
    },
  },
  {
    id: 'eigenvalue-2x2',
    name: '2×2 Eigenvalue Calculator',
    shortName: 'Eigenvalues',
    category: 'advanced-math',
    template: 'formula',
    description: 'Find characteristic polynomial and real or complex eigenvalues λ₁, λ₂ of a 2×2 matrix.',
    keywords: ['eigenvalue', 'characteristic', 'matrix', 'spectral', 'lambda'],
    formula: 'λ² − tr(A)λ + det(A) = 0',
    inputs: [
      { id: 'a', label: 'a₁₁', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'b', label: 'a₁₂', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'c', label: 'a₂₁', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'd', label: 'a₂₂', type: 'number', defaultValue: 2, halfWidth: true },
    ],
    relatedIds: ['matrix-2x2', 'quadratic-solver'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c), d = num(inputs.d);
      const tr = a + d;
      const det = a * d - b * c;
      const disc = tr * tr - 4 * det;
      if (disc >= 0) {
        const l1 = (tr + Math.sqrt(disc)) / 2;
        const l2 = (tr - Math.sqrt(disc)) / 2;
        return {
          primaryLabel: 'Real Eigenvalues',
          primaryValue: `λ₁ = ${formatNumber(l1, 4)},  λ₂ = ${formatNumber(l2, 4)}`,
          breakdown: [
            { label: 'Spectral Radius ρ(A)', value: formatNumber(Math.max(Math.abs(l1), Math.abs(l2)), precision), highlight: true },
            { label: 'Trace (λ₁ + λ₂)', value: formatNumber(tr, precision) },
            { label: 'Determinant (λ₁·λ₂)', value: formatNumber(det, precision) },
          ],
        };
      }
      const re = tr / 2;
      const im = Math.sqrt(-disc) / 2;
      return {
        primaryLabel: 'Complex Eigenvalues',
        primaryValue: `${formatNumber(re, 4)} ± ${formatNumber(im, 4)}i`,
        breakdown: [
          { label: 'Modulus |λ|', value: formatNumber(Math.hypot(re, im), precision), highlight: true },
          { label: 'Trace', value: formatNumber(tr, precision) },
          { label: 'Determinant', value: formatNumber(det, precision) },
        ],
      };
    },
  },
  {
    id: 'vector-operations',
    name: '3D Vector Dot & Cross Product',
    shortName: '3D Vectors',
    category: 'advanced-math',
    template: 'formula',
    description: 'Compute dot product, cross product, magnitudes, unit vectors, and angle between two 3D vectors.',
    keywords: ['vector', 'dot product', 'cross product', 'magnitude', 'angle', '3d'],
    formula: 'u · v = |u||v|cos(θ),  u × v = normal vector',
    inputs: [
      { id: 'u', label: 'Vector u (x, y, z)', type: 'text', defaultValue: '2, 3, -1', halfWidth: true },
      { id: 'v', label: 'Vector v (x, y, z)', type: 'text', defaultValue: '4, -1, 2', halfWidth: true },
    ],
    relatedIds: ['euclidean-distance-3d', 'matrix-3x3', 'polar-cartesian'],
    calculate: (inputs, { precision }) => {
      const u = str(inputs.u).split(/[\s,]+/).map(Number);
      const v = str(inputs.v).split(/[\s,]+/).map(Number);
      if (u.length < 3 || v.length < 3 || [...u, ...v].some((n) => !Number.isFinite(n))) {
        return { primaryLabel: 'Dot Product', primaryValue: 'Invalid', breakdown: [], error: 'Enter 3 numbers per vector.' };
      }
      const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const magU = Math.hypot(u[0], u[1], u[2]);
      const magV = Math.hypot(v[0], v[1], v[2]);
      const cosT = magU * magV > 0 ? Math.max(-1, Math.min(1, dot / (magU * magV))) : 0;
      const angleDeg = (Math.acos(cosT) * 180) / Math.PI;
      return {
        primaryLabel: 'Dot Product (u · v)',
        primaryValue: formatNumber(dot, precision),
        breakdown: [
          { label: 'Cross Product (u × v)', value: `(${cross.map((x) => formatNumber(x, 3)).join(', ')})`, highlight: true },
          { label: 'Angle Between Vectors', value: `${formatNumber(angleDeg, 3)}°` },
          { label: 'Magnitudes |u| / |v|', value: `${formatNumber(magU, 4)} / ${formatNumber(magV, 4)}` },
          { label: 'Parallelogram Area |u × v|', value: formatNumber(Math.hypot(...cross), precision) },
        ],
      };
    },
  },
  {
    id: 'arithmetic-progression',
    name: 'Arithmetic Progression (AP)',
    shortName: 'Arithmetic Seq',
    category: 'advanced-math',
    template: 'formula',
    description: 'Find the nth term and sum of the first n terms of an arithmetic sequence.',
    keywords: ['sequence', 'series', 'arithmetic', 'ap', 'nth term', 'sum'],
    formula: 'aₙ = a₁ + (n−1)d,  Sₙ = n(a₁ + aₙ)/2',
    inputs: [
      { id: 'a1', label: 'First Term (a₁)', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'd', label: 'Common Difference (d)', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'n', label: 'Number of Terms (n)', type: 'number', defaultValue: 20, min: 1, step: 1, halfWidth: true },
    ],
    relatedIds: ['geometric-progression', 'fibonacci-sequence'],
    calculate: (inputs, { precision }) => {
      const a1 = num(inputs.a1), d = num(inputs.d), n = Math.max(1, Math.round(num(inputs.n, 1)));
      const an = a1 + (n - 1) * d;
      const sn = (n * (a1 + an)) / 2;
      const preview = Array.from({ length: Math.min(n, 6) }, (_, i) => formatNumber(a1 + i * d, 2)).join(', ');
      return {
        primaryLabel: `Sum of First ${n} Terms (Sₙ)`,
        primaryValue: formatNumber(sn, precision),
        breakdown: [
          { label: `${n}th Term (aₙ)`, value: formatNumber(an, precision), highlight: true },
          { label: 'Sequence Preview', value: n > 6 ? `${preview}, ...` : preview },
        ],
      };
    },
  },
  {
    id: 'geometric-progression',
    name: 'Geometric Progression (GP)',
    shortName: 'Geometric Seq',
    category: 'advanced-math',
    template: 'formula',
    description: 'Compute nth term, finite sum Sₙ, and infinite convergent sum S∞ of a geometric series.',
    keywords: ['geometric', 'series', 'gp', 'common ratio', 'infinite sum'],
    formula: 'aₙ = a₁·r^(n−1),  S∞ = a₁/(1−r) for |r|<1',
    inputs: [
      { id: 'a1', label: 'First Term (a₁)', type: 'number', defaultValue: 100, halfWidth: true },
      { id: 'r', label: 'Common Ratio (r)', type: 'number', defaultValue: 0.5, step: 'any', halfWidth: true },
      { id: 'n', label: 'Number of Terms (n)', type: 'number', defaultValue: 10, min: 1, step: 1, halfWidth: true },
    ],
    relatedIds: ['arithmetic-progression', 'fibonacci-sequence'],
    calculate: (inputs, { precision }) => {
      const a1 = num(inputs.a1), r = num(inputs.r), n = Math.max(1, Math.round(num(inputs.n, 1)));
      const an = a1 * Math.pow(r, n - 1);
      const sn = Math.abs(r - 1) < 1e-12 ? a1 * n : (a1 * (1 - Math.pow(r, n))) / (1 - r);
      const sinf = Math.abs(r) < 1 ? a1 / (1 - r) : null;
      return {
        primaryLabel: `Finite Sum (S_${n})`,
        primaryValue: formatNumber(sn, precision),
        breakdown: [
          { label: `${n}th Term (aₙ)`, value: formatNumber(an, precision), highlight: true },
          { label: 'Infinite Sum (S∞)', value: sinf !== null ? formatNumber(sinf, precision) : 'Diverges (|r| ≥ 1)' },
        ],
      };
    },
  },
  {
    id: 'fibonacci-sequence',
    name: 'Fibonacci & Golden Ratio',
    shortName: 'Fibonacci',
    category: 'advanced-math',
    template: 'formula',
    description: 'Generate the nth Fibonacci number, cumulative sum, and ratio convergence toward φ (1.618034).',
    keywords: ['fibonacci', 'golden ratio', 'phi', 'sequence', 'binet'],
    formula: 'Fₙ = Fₙ₋₁ + Fₙ₋₂',
    inputs: [{ id: 'n', label: 'Index n (0 – 75)', type: 'number', defaultValue: 20, min: 0, max: 75, step: 1 }],
    relatedIds: ['arithmetic-progression', 'geometric-progression'],
    calculate: (inputs) => {
      const n = Math.max(0, Math.min(75, Math.floor(num(inputs.n, 10))));
      let a = 0, b = 1;
      for (let i = 0; i < n; i++) { const t = a + b; a = b; b = t; }
      const ratio = a > 0 ? b / a : 0;
      return {
        primaryLabel: `Fibonacci F(${n})`,
        primaryValue: formatNumber(a, 0),
        breakdown: [
          { label: `Next Term F(${n + 1})`, value: formatNumber(b, 0), highlight: true },
          { label: 'Ratio F(n+1)/F(n)', value: a > 0 ? formatNumber(ratio, 8) : '—' },
          { label: 'Sum F(0)..F(n)', value: formatNumber(b + a - 1, 0) },
        ],
      };
    },
  },
  {
    id: 'polynomial-evaluator',
    name: 'Polynomial Evaluator (Horner’s Method)',
    shortName: 'Polynomial',
    category: 'advanced-math',
    template: 'formula',
    description: 'Evaluate P(x) and its derivative P′(x) for arbitrary degree polynomials from highest to lowest coefficients.',
    keywords: ['polynomial', 'horner', 'evaluate', 'coefficients'],
    formula: 'P(x) = cₙxⁿ + ... + c₁x + c₀',
    inputs: [
      { id: 'coeffs', label: 'Coefficients (highest degree first)', type: 'text', defaultValue: '2, -3, 0, 5, -1' },
      { id: 'x', label: 'Evaluate at x', type: 'number', defaultValue: 3 },
    ],
    relatedIds: ['quadratic-solver', 'cubic-solver', 'derivative-evaluator'],
    calculate: (inputs, { precision }) => {
      const coeffs = str(inputs.coeffs).split(/[\s,]+/).map(Number).filter(Number.isFinite);
      const x = num(inputs.x);
      if (coeffs.length === 0) return { primaryLabel: 'P(x)', primaryValue: 'Invalid', breakdown: [], error: 'Enter coefficients.' };
      let val = 0, deriv = 0;
      for (let i = 0; i < coeffs.length; i++) {
        deriv = deriv * x + val;
        val = val * x + coeffs[i];
      }
      return {
        primaryLabel: `P(${x})`,
        primaryValue: formatNumber(val, precision),
        breakdown: [
          { label: `Derivative P′(${x})`, value: formatNumber(deriv, precision), highlight: true },
          { label: 'Polynomial Degree', value: String(coeffs.length - 1) },
        ],
      };
    },
  },
  {
    id: 'binomial-expansion',
    name: 'Binomial Expansion (a + b)ⁿ',
    shortName: 'Binomial',
    category: 'advanced-math',
    template: 'formula',
    description: 'Expand (a + b)ⁿ numerically, display Pascal’s triangle row coefficients, and compute specific kth terms.',
    keywords: ['binomial', 'pascal', 'expansion', 'theorem', 'coefficients'],
    formula: '(a + b)ⁿ = Σ C(n,k) a^(n−k) b^k',
    inputs: [
      { id: 'a', label: 'a', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'b', label: 'b', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'n', label: 'Exponent n (0 – 12)', type: 'number', defaultValue: 5, min: 0, max: 12, step: 1, halfWidth: true },
    ],
    relatedIds: ['permutations-combinations', 'polynomial-evaluator'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), n = Math.max(0, Math.min(12, Math.floor(num(inputs.n, 4))));
      const row: number[] = [];
      let c = 1;
      for (let k = 0; k <= n; k++) {
        row.push(c);
        c = (c * (n - k)) / (k + 1);
      }
      const total = Math.pow(a + b, n);
      return {
        primaryLabel: `(${a} + ${b})^${n}`,
        primaryValue: formatNumber(total, precision),
        breakdown: [
          { label: `Pascal Row (n = ${n})`, value: row.join(', '), highlight: true },
          { label: 'Sum of Coefficients (2ⁿ)', value: formatNumber(Math.pow(2, n), 0) },
          { label: 'Number of Terms', value: String(n + 1) },
        ],
      };
    },
  },
  {
    id: 'euclidean-distance-3d',
    name: '3D Distance & Midpoint',
    shortName: '3D Distance',
    category: 'advanced-math',
    template: 'formula',
    description: 'Calculate Euclidean, Manhattan, and Chebyshev distances between two points in 3D space.',
    keywords: ['distance', '3d', 'euclidean', 'manhattan', 'midpoint', 'coordinates'],
    formula: 'd = √((x₂−x₁)² + (y₂−y₁)² + (z₂−z₁)²)',
    inputs: [
      { id: 'p1', label: 'Point 1 (x₁, y₁, z₁)', type: 'text', defaultValue: '1, 2, 3', halfWidth: true },
      { id: 'p2', label: 'Point 2 (x₂, y₂, z₂)', type: 'text', defaultValue: '4, 6, 8', halfWidth: true },
    ],
    relatedIds: ['vector-operations', 'midpoint-slope'],
    calculate: (inputs, { precision }) => {
      const p1 = str(inputs.p1).split(/[\s,]+/).map(Number);
      const p2 = str(inputs.p2).split(/[\s,]+/).map(Number);
      if (p1.length < 3 || p2.length < 3 || [...p1, ...p2].some((v) => !Number.isFinite(v))) {
        return { primaryLabel: 'Distance', primaryValue: 'Invalid', breakdown: [], error: 'Enter 3 coordinates per point.' };
      }
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2];
      const euclid = Math.hypot(dx, dy, dz);
      const manhattan = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
      const chebyshev = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2];
      return {
        primaryLabel: 'Euclidean Distance',
        primaryValue: formatNumber(euclid, precision),
        breakdown: [
          { label: 'Midpoint', value: `(${mid.map((m) => formatNumber(m, 3)).join(', ')})`, highlight: true },
          { label: 'Manhattan (L₁) Distance', value: formatNumber(manhattan, precision) },
          { label: 'Chebyshev (L∞) Distance', value: formatNumber(chebyshev, precision) },
        ],
      };
    },
  },
  {
    id: 'taylor-series',
    name: 'Taylor Series Approximator',
    shortName: 'Taylor Series',
    category: 'advanced-math',
    template: 'formula',
    description: 'Compare Maclaurin polynomial approximations of sin(x), cos(x), and eˣ against exact values.',
    keywords: ['taylor', 'maclaurin', 'series', 'approximation', 'error'],
    formula: 'Σ f⁽ⁿ⁾(0) xⁿ / n!',
    inputs: [
      {
        id: 'fn',
        label: 'Function',
        type: 'select',
        defaultValue: 'exp',
        halfWidth: true,
        options: [
          { label: 'eˣ (Exponential)', value: 'exp' },
          { label: 'sin(x) (Radians)', value: 'sin' },
          { label: 'cos(x) (Radians)', value: 'cos' },
        ],
      },
      { id: 'x', label: 'Value x', type: 'number', defaultValue: 1, halfWidth: true },
      { id: 'terms', label: 'Number of Terms (1–15)', type: 'number', defaultValue: 6, min: 1, max: 15, step: 1 },
    ],
    relatedIds: ['derivative-evaluator', 'definite-integral'],
    calculate: (inputs, { precision }) => {
      const fn = str(inputs.fn, 'exp');
      const x = num(inputs.x, 1);
      const terms = Math.max(1, Math.min(15, Math.floor(num(inputs.terms, 5))));
      let approx = 0;
      let exact = 0;
      if (fn === 'exp') {
        exact = Math.exp(x);
        for (let k = 0; k < terms; k++) approx += Math.pow(x, k) / factorial(k);
      } else if (fn === 'sin') {
        exact = Math.sin(x);
        for (let k = 0; k < terms; k++) approx += (Math.pow(-1, k) * Math.pow(x, 2 * k + 1)) / factorial(2 * k + 1);
      } else {
        exact = Math.cos(x);
        for (let k = 0; k < terms; k++) approx += (Math.pow(-1, k) * Math.pow(x, 2 * k)) / factorial(2 * k);
      }
      const err = Math.abs(exact - approx);
      return {
        primaryLabel: `Maclaurin Approx (${terms} terms)`,
        primaryValue: formatNumber(approx, precision),
        breakdown: [
          { label: 'Exact Value', value: formatNumber(exact, precision), highlight: true },
          { label: 'Absolute Error', value: err.toExponential(3) },
        ],
      };
    },
  },
];
