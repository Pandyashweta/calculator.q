import type { CalculatorDefinition } from '../../types/calculator';
import { formatNumber, formatPercent, num, parseNumberList, str } from '../../utils/format';

function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function fact(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export const STATISTICS_AND_GEOMETRY_CALCULATORS: CalculatorDefinition[] = [
  // ===================== STATISTICS (14) =====================
  {
    id: 'descriptive-statistics',
    name: 'Descriptive Statistics Suite',
    shortName: 'Descriptive Stats',
    category: 'statistics',
    template: 'statistics',
    description: 'Complete summary of any dataset: mean, median, quartiles (Q1/Q3/IQR), sample & population SD, variance, and skewness.',
    keywords: ['statistics', 'mean', 'median', 'iqr', 'quartiles', 'variance', 'sd', 'dataset'],
    formula: 's = √[Σ(xᵢ − x̄)² / (n − 1)]',
    inputs: [
      { id: 'data', label: 'Dataset Values (comma, space, or newline separated)', type: 'textarea', defaultValue: '12, 15, 18, 22, 22, 25, 28, 31, 35, 42, 48' },
    ],
    relatedIds: ['standard-deviation', 'z-score', 'linear-regression'],
    calculate: (inputs, { precision }) => {
      const arr = parseNumberList(str(inputs.data));
      if (arr.length < 2) return { primaryLabel: 'Mean ± SD', primaryValue: 'Need ≥ 2 values', breakdown: [], error: 'Enter at least 2 numeric values.' };
      const sorted = [...arr].sort((a, b) => a - b);
      const n = arr.length;
      const sum = arr.reduce((a, b) => a + b, 0);
      const mean = sum / n;
      const ss = arr.reduce((a, x) => a + (x - mean) ** 2, 0);
      const sampleVar = ss / (n - 1);
      const popVar = ss / n;
      const sampleSd = Math.sqrt(sampleVar);
      const popSd = Math.sqrt(popVar);
      const quantile = (q: number) => {
        const pos = (n - 1) * q;
        const lo = Math.floor(pos), hi = Math.ceil(pos);
        return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
      };
      const q1 = quantile(0.25), med = quantile(0.5), q3 = quantile(0.75);
      return {
        primaryLabel: 'Sample Mean (x̄)',
        primaryValue: formatNumber(mean, precision),
        secondaryText: `n = ${n} · Sample SD = ${formatNumber(sampleSd, 4)}`,
        breakdown: [
          { label: 'Sample Std Dev (s)', value: formatNumber(sampleSd, precision), highlight: true },
          { label: 'Population Std Dev (σ)', value: formatNumber(popSd, precision) },
          { label: 'Median (Q2)', value: formatNumber(med, precision) },
          { label: 'Q1 / Q3 / IQR', value: `${formatNumber(q1, 3)} / ${formatNumber(q3, 3)} / ${formatNumber(q3 - q1, 3)}` },
          { label: 'Sample Variance (s²)', value: formatNumber(sampleVar, precision) },
          { label: 'Min / Max / Range', value: `${formatNumber(sorted[0], 3)} / ${formatNumber(sorted[n - 1], 3)} / ${formatNumber(sorted[n - 1] - sorted[0], 3)}` },
        ],
      };
    },
  },
  {
    id: 'standard-deviation',
    name: 'Standard Deviation & Variance',
    shortName: 'Std Deviation',
    category: 'statistics',
    template: 'statistics',
    description: 'Calculate sample and population standard deviation, variance, standard error of mean, and CV%.',
    keywords: ['std dev', 'standard deviation', 'variance', 'sem', 'spread'],
    formula: 's = √(Σ(x − μ)² / (n−1))',
    inputs: [{ id: 'data', label: 'Observations', type: 'textarea', defaultValue: '84, 88, 91, 86, 95, 79, 90, 87' }],
    relatedIds: ['descriptive-statistics', 'confidence-interval'],
    calculate: (inputs, { precision }) => {
      const arr = parseNumberList(str(inputs.data));
      if (arr.length < 2) return { primaryLabel: 'Sample SD', primaryValue: 'Invalid', breakdown: [], error: 'Enter at least 2 numbers.' };
      const n = arr.length;
      const mean = arr.reduce((a, b) => a + b, 0) / n;
      const ss = arr.reduce((a, v) => a + (v - mean) ** 2, 0);
      const sd = Math.sqrt(ss / (n - 1));
      const popSd = Math.sqrt(ss / n);
      const sem = sd / Math.sqrt(n);
      const cv = mean !== 0 ? (sd / Math.abs(mean)) * 100 : 0;
      return {
        primaryLabel: 'Sample Standard Deviation (s)',
        primaryValue: formatNumber(sd, precision),
        breakdown: [
          { label: 'Population Std Dev (σ)', value: formatNumber(popSd, precision), highlight: true },
          { label: 'Mean (x̄)', value: formatNumber(mean, precision) },
          { label: 'Standard Error (SEM)', value: formatNumber(sem, precision) },
          { label: 'Coefficient of Variation', value: formatPercent(cv, 2) },
        ],
      };
    },
  },
  {
    id: 'z-score',
    name: 'Z-Score & Normal Percentile',
    shortName: 'Z-Score',
    category: 'statistics',
    template: 'statistics',
    description: 'Standardize any raw observation into a z-score and compute left-tail, right-tail, and two-tailed p-values.',
    keywords: ['z-score', 'normal', 'percentile', 'p-value', 'standardize'],
    formula: 'z = (x − μ) / σ',
    inputs: [
      { id: 'x', label: 'Observation (x)', type: 'number', defaultValue: 118, halfWidth: true },
      { id: 'mu', label: 'Mean (μ)', type: 'number', defaultValue: 100, halfWidth: true },
      { id: 'sigma', label: 'Std Deviation (σ)', type: 'number', defaultValue: 15, min: 0.0001, halfWidth: true },
    ],
    relatedIds: ['normal-distribution', 't-score', 'confidence-interval'],
    calculate: (inputs, { precision }) => {
      const x = num(inputs.x), mu = num(inputs.mu), sigma = num(inputs.sigma, 1);
      if (sigma <= 0) return { primaryLabel: 'Z-Score', primaryValue: 'Invalid', breakdown: [], error: 'σ must be > 0.' };
      const z = (x - mu) / sigma;
      const cdf = normalCdf(z);
      const twoTail = 2 * (1 - normalCdf(Math.abs(z)));
      return {
        primaryLabel: 'Z-Score',
        primaryValue: formatNumber(z, precision),
        breakdown: [
          { label: 'Percentile P(Z ≤ z)', value: formatPercent(cdf * 100, 3), highlight: true },
          { label: 'Upper Tail P(Z > z)', value: formatPercent((1 - cdf) * 100, 3) },
          { label: 'Two-Tailed p-value', value: formatNumber(twoTail, 5) },
        ],
      };
    },
  },
  {
    id: 'normal-distribution',
    name: 'Normal Distribution PDF & CDF',
    shortName: 'Normal Dist',
    category: 'statistics',
    template: 'statistics',
    description: 'Evaluate Gaussian probability density f(x), cumulative probability P(X ≤ x), and interval probability.',
    keywords: ['gaussian', 'normal distribution', 'bell curve', 'pdf', 'cdf'],
    formula: 'f(x) = (1 / (σ√2π)) exp(−(x−μ)² / 2σ²)',
    inputs: [
      { id: 'mu', label: 'Mean (μ)', type: 'number', defaultValue: 0, halfWidth: true },
      { id: 'sigma', label: 'Std Dev (σ)', type: 'number', defaultValue: 1, halfWidth: true },
      { id: 'x1', label: 'Lower Bound (a)', type: 'number', defaultValue: -1.96, halfWidth: true },
      { id: 'x2', label: 'Upper Bound (b)', type: 'number', defaultValue: 1.96, halfWidth: true },
    ],
    relatedIds: ['z-score', 'binomial-probability', 'poisson-distribution'],
    calculate: (inputs, { precision }) => {
      const mu = num(inputs.mu), s = Math.max(1e-9, num(inputs.sigma, 1));
      const a = num(inputs.x1), b = num(inputs.x2);
      const pInterval = Math.abs(normalCdf((b - mu) / s) - normalCdf((a - mu) / s));
      const pdfB = (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((b - mu) / s) ** 2);
      return {
        primaryLabel: `Probability P(${a} ≤ X ≤ ${b})`,
        primaryValue: formatPercent(pInterval * 100, 4),
        breakdown: [
          { label: 'Decimal Probability', value: formatNumber(pInterval, precision), highlight: true },
          { label: `CDF at Upper Bound P(X ≤ ${b})`, value: formatNumber(normalCdf((b - mu) / s), precision) },
          { label: `PDF Density f(${b})`, value: formatNumber(pdfB, precision) },
        ],
      };
    },
  },
  {
    id: 'linear-regression',
    name: 'Linear Regression (OLS) & R²',
    shortName: 'Linear Regression',
    category: 'statistics',
    template: 'statistics',
    description: 'Fit a least-squares line y = mx + b to paired (x, y) data and report Pearson r and R².',
    keywords: ['regression', 'ols', 'line of best fit', 'slope', 'r squared', 'trend'],
    formula: 'y = m·x + b',
    inputs: [
      { id: 'xs', label: 'X Values (comma-separated)', type: 'text', defaultValue: '1, 2, 3, 4, 5, 6' },
      { id: 'ys', label: 'Y Values (comma-separated)', type: 'text', defaultValue: '2.1, 3.9, 6.2, 8.1, 9.8, 12.3' },
    ],
    relatedIds: ['pearson-correlation', 'descriptive-statistics'],
    calculate: (inputs, { precision }) => {
      const xs = parseNumberList(str(inputs.xs)), ys = parseNumberList(str(inputs.ys));
      const n = Math.min(xs.length, ys.length);
      if (n < 2) return { primaryLabel: 'Regression Line', primaryValue: 'Need ≥ 2 pairs', breakdown: [], error: 'Provide at least 2 (x, y) pairs.' };
      const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n;
      const my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n;
      let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < n; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) ** 2;
        syy += (ys[i] - my) ** 2;
      }
      if (sxx === 0) return { primaryLabel: 'Regression Line', primaryValue: 'Vertical Line', breakdown: [], error: 'All X values are identical.' };
      const m = sxy / sxx;
      const b = my - m * mx;
      const r = syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
      return {
        primaryLabel: 'Best-Fit Equation',
        primaryValue: `y = ${formatNumber(m, 4)}x ${b >= 0 ? '+' : '−'} ${formatNumber(Math.abs(b), 4)}`,
        breakdown: [
          { label: 'Coefficient of Determination (R²)', value: formatNumber(r * r, precision), highlight: true },
          { label: 'Pearson Correlation (r)', value: formatNumber(r, precision) },
          { label: 'Slope (m)', value: formatNumber(m, precision) },
          { label: 'Y-Intercept (b)', value: formatNumber(b, precision) },
        ],
      };
    },
  },
  {
    id: 'pearson-correlation',
    name: 'Pearson Correlation Coefficient (r)',
    shortName: 'Correlation (r)',
    category: 'statistics',
    template: 'statistics',
    description: 'Quantify linear strength and direction between two paired variables with covariance.',
    keywords: ['correlation', 'pearson', 'covariance', 'r value'],
    formula: 'r = Σ(x−x̄)(y−ȳ) / √[Σ(x−x̄)² Σ(y−ȳ)²]',
    inputs: [
      { id: 'xs', label: 'Series X', type: 'text', defaultValue: '10, 20, 30, 40, 50' },
      { id: 'ys', label: 'Series Y', type: 'text', defaultValue: '14, 25, 29, 44, 52' },
    ],
    relatedIds: ['linear-regression', 'descriptive-statistics'],
    calculate: (inputs, { precision }) => {
      const xs = parseNumberList(str(inputs.xs)), ys = parseNumberList(str(inputs.ys));
      const n = Math.min(xs.length, ys.length);
      if (n < 2) return { primaryLabel: 'Pearson r', primaryValue: 'Invalid', breakdown: [], error: 'Need ≥ 2 paired values.' };
      const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n;
      const my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n;
      let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
      const r = sxx * syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
      const cov = sxy / (n - 1);
      const strength = Math.abs(r) > 0.8 ? 'Very Strong' : Math.abs(r) > 0.6 ? 'Strong' : Math.abs(r) > 0.3 ? 'Moderate' : 'Weak';
      return {
        primaryLabel: 'Pearson Correlation (r)',
        primaryValue: formatNumber(r, precision),
        breakdown: [
          { label: 'R² (Explained Variance)', value: formatPercent(r * r * 100, 2), highlight: true },
          { label: 'Sample Covariance', value: formatNumber(cov, precision) },
          { label: 'Interpretation', value: `${strength} ${r >= 0 ? 'Positive' : 'Negative'}` },
        ],
      };
    },
  },
  {
    id: 'confidence-interval',
    name: 'Confidence Interval for Mean',
    shortName: 'Confidence Int',
    category: 'statistics',
    template: 'statistics',
    description: 'Calculate margin of error and lower/upper confidence bounds at 90%, 95%, or 99% confidence.',
    keywords: ['confidence interval', 'margin of error', 'ci', '95%', 'statistics'],
    formula: 'CI = x̄ ± z × (s / √n)',
    inputs: [
      { id: 'mean', label: 'Sample Mean (x̄)', type: 'number', defaultValue: 64.5, halfWidth: true },
      { id: 'sd', label: 'Standard Deviation (s)', type: 'number', defaultValue: 8.2, halfWidth: true },
      { id: 'n', label: 'Sample Size (n)', type: 'number', defaultValue: 50, min: 2, halfWidth: true },
      {
        id: 'level',
        label: 'Confidence Level',
        type: 'select',
        defaultValue: '1.95996',
        halfWidth: true,
        options: [
          { label: '90% (z = 1.645)', value: '1.64485' },
          { label: '95% (z = 1.960)', value: '1.95996' },
          { label: '99% (z = 2.576)', value: '2.57583' },
        ],
      },
    ],
    relatedIds: ['sample-size', 'z-score'],
    calculate: (inputs, { precision }) => {
      const mean = num(inputs.mean), sd = Math.max(0, num(inputs.sd)), n = Math.max(1, num(inputs.n, 30)), z = num(inputs.level, 1.95996);
      const sem = sd / Math.sqrt(n);
      const moe = z * sem;
      return {
        primaryLabel: 'Confidence Interval [Lower, Upper]',
        primaryValue: `[${formatNumber(mean - moe, 3)}, ${formatNumber(mean + moe, 3)}]`,
        breakdown: [
          { label: 'Margin of Error (±)', value: `±${formatNumber(moe, precision)}`, highlight: true },
          { label: 'Standard Error (SEM)', value: formatNumber(sem, precision) },
        ],
      };
    },
  },
  {
    id: 'sample-size',
    name: 'Survey Sample Size Calculator',
    shortName: 'Sample Size',
    category: 'statistics',
    template: 'statistics',
    description: 'Determine minimum survey respondents needed for a target margin of error with finite population correction.',
    keywords: ['sample size', 'survey', 'polling', 'margin of error', 'cochran'],
    formula: 'n₀ = Z² · p(1−p) / E²',
    inputs: [
      { id: 'pop', label: 'Population Size (0 = Infinite)', type: 'number', defaultValue: 50000, halfWidth: true },
      { id: 'moe', label: 'Margin of Error (±%)', type: 'number', defaultValue: 5, unit: '%', halfWidth: true },
      {
        id: 'z',
        label: 'Confidence Level',
        type: 'select',
        defaultValue: '1.96',
        halfWidth: true,
        options: [
          { label: '90% (Z = 1.645)', value: '1.645' },
          { label: '95% (Z = 1.96)', value: '1.96' },
          { label: '99% (Z = 2.576)', value: '2.576' },
        ],
      },
      { id: 'p', label: 'Expected Proportion', type: 'number', defaultValue: 50, unit: '%', halfWidth: true },
    ],
    relatedIds: ['confidence-interval', 'ab-test-lift'],
    calculate: (inputs) => {
      const pop = Math.max(0, num(inputs.pop)), e = Math.max(0.001, num(inputs.moe) / 100);
      const z = num(inputs.z, 1.96), p = Math.max(0.01, Math.min(0.99, num(inputs.p, 50) / 100));
      const n0 = (z * z * p * (1 - p)) / (e * e);
      const nAdj = pop > 0 ? n0 / (1 + (n0 - 1) / pop) : n0;
      return {
        primaryLabel: 'Required Sample Size',
        primaryValue: `${Math.ceil(nAdj)} respondents`,
        breakdown: [
          { label: 'Uncorrected Infinite-Pop n₀', value: String(Math.ceil(n0)), highlight: true },
          { label: 'Population Coverage', value: pop > 0 ? formatPercent((Math.ceil(nAdj) / pop) * 100, 2) : 'Infinite' },
        ],
      };
    },
  },
  {
    id: 'binomial-probability',
    name: 'Binomial Probability Distribution',
    shortName: 'Binomial Prob',
    category: 'statistics',
    template: 'statistics',
    description: 'Compute exact P(X = k), cumulative P(X ≤ k), and P(X ≥ k) for n independent Bernoulli trials.',
    keywords: ['binomial', 'probability', 'trials', 'bernoulli', 'success'],
    formula: 'P(X=k) = C(n,k) · pᵏ · (1−p)^(n−k)',
    inputs: [
      { id: 'n', label: 'Number of Trials (n ≤ 100)', type: 'number', defaultValue: 10, min: 1, max: 100, step: 1, halfWidth: true },
      { id: 'k', label: 'Exact Successes (k)', type: 'number', defaultValue: 4, min: 0, max: 100, step: 1, halfWidth: true },
      { id: 'p', label: 'Success Probability (0–1)', type: 'number', defaultValue: 0.35, step: 0.01, halfWidth: true },
    ],
    relatedIds: ['poisson-distribution', 'permutations-combinations'],
    calculate: (inputs, { precision }) => {
      const n = Math.min(100, Math.max(1, Math.floor(num(inputs.n, 10))));
      const k = Math.min(n, Math.max(0, Math.floor(num(inputs.k, 4))));
      const p = Math.min(1, Math.max(0, num(inputs.p, 0.5)));
      const pmf = (m: number) => {
        let logC = 0;
        for (let i = 1; i <= m; i++) logC += Math.log(n - i + 1) - Math.log(i);
        return Math.exp(logC + m * Math.log(p || 1e-300) + (n - m) * Math.log(1 - p || 1e-300));
      };
      const exact = pmf(k);
      let cdf = 0;
      for (let i = 0; i <= k; i++) cdf += pmf(i);
      return {
        primaryLabel: `Exact Probability P(X = ${k})`,
        primaryValue: formatPercent(exact * 100, 4),
        breakdown: [
          { label: `Cumulative P(X ≤ ${k})`, value: formatPercent(cdf * 100, 4), highlight: true },
          { label: `At Least P(X ≥ ${k})`, value: formatPercent((1 - cdf + exact) * 100, 4) },
          { label: 'Expected Mean (μ = np)', value: formatNumber(n * p, precision) },
          { label: 'Std Dev (σ)', value: formatNumber(Math.sqrt(n * p * (1 - p)), precision) },
        ],
      };
    },
  },
  {
    id: 'poisson-distribution',
    name: 'Poisson Distribution Calculator',
    shortName: 'Poisson',
    category: 'statistics',
    template: 'statistics',
    description: 'Model discrete arrival/event counts given average rate λ per interval.',
    keywords: ['poisson', 'lambda', 'arrival', 'events', 'probability'],
    formula: 'P(X=k) = (λᵏ · e^(−λ)) / k!',
    inputs: [
      { id: 'lambda', label: 'Average Rate (λ)', type: 'number', defaultValue: 4.5, min: 0.01, halfWidth: true },
      { id: 'k', label: 'Event Count (k)', type: 'number', defaultValue: 6, min: 0, max: 150, step: 1, halfWidth: true },
    ],
    relatedIds: ['binomial-probability', 'queueing-mm1'],
    calculate: (inputs) => {
      const lam = Math.max(0.001, num(inputs.lambda, 4));
      const k = Math.min(150, Math.max(0, Math.floor(num(inputs.k, 5))));
      const pmf = (m: number) => (Math.pow(lam, m) * Math.exp(-lam)) / fact(m);
      const exact = pmf(k);
      let cdf = 0;
      for (let i = 0; i <= k; i++) cdf += pmf(i);
      return {
        primaryLabel: `Exact P(X = ${k})`,
        primaryValue: formatPercent(exact * 100, 4),
        breakdown: [
          { label: `Cumulative P(X ≤ ${k})`, value: formatPercent(cdf * 100, 4), highlight: true },
          { label: `Tail P(X > ${k})`, value: formatPercent((1 - cdf) * 100, 4) },
          { label: 'Standard Deviation (√λ)', value: formatNumber(Math.sqrt(lam), 4) },
        ],
      };
    },
  },
  {
    id: 'chi-square',
    name: 'Chi-Square Goodness-of-Fit (χ²)',
    shortName: 'Chi-Square',
    category: 'statistics',
    template: 'statistics',
    description: 'Compute Pearson’s χ² statistic and degrees of freedom comparing observed vs expected frequencies.',
    keywords: ['chi square', 'hypothesis', 'goodness of fit', 'observed', 'expected'],
    formula: 'χ² = Σ (Oᵢ − Eᵢ)² / Eᵢ',
    inputs: [
      { id: 'obs', label: 'Observed Counts', type: 'text', defaultValue: '48, 35, 27, 40' },
      { id: 'exp', label: 'Expected Counts', type: 'text', defaultValue: '37.5, 37.5, 37.5, 37.5' },
    ],
    relatedIds: ['t-score', 'z-score'],
    calculate: (inputs, { precision }) => {
      const o = parseNumberList(str(inputs.obs)), e = parseNumberList(str(inputs.exp));
      const n = Math.min(o.length, e.length);
      if (n < 2 || e.slice(0, n).some((v) => v <= 0)) return { primaryLabel: 'χ² Statistic', primaryValue: 'Invalid', breakdown: [], error: 'Provide ≥ 2 pairs with positive expected counts.' };
      let chi2 = 0;
      for (let i = 0; i < n; i++) chi2 += ((o[i] - e[i]) ** 2) / e[i];
      return {
        primaryLabel: 'Chi-Square Statistic (χ²)',
        primaryValue: formatNumber(chi2, precision),
        breakdown: [
          { label: 'Degrees of Freedom (df)', value: String(n - 1), highlight: true },
          { label: 'Categories Compared', value: String(n) },
        ],
      };
    },
  },
  {
    id: 't-score',
    name: 'One-Sample T-Statistic',
    shortName: 'T-Score',
    category: 'statistics',
    template: 'statistics',
    description: 'Compute Student’s t-statistic and standard error for small-sample hypothesis testing against μ₀.',
    keywords: ['t-test', 't-score', 'student t', 'hypothesis'],
    formula: 't = (x̄ − μ₀) / (s / √n)',
    inputs: [
      { id: 'xbar', label: 'Sample Mean (x̄)', type: 'number', defaultValue: 52.4, halfWidth: true },
      { id: 'mu0', label: 'Null Hypothesis Mean (μ₀)', type: 'number', defaultValue: 50, halfWidth: true },
      { id: 's', label: 'Sample Std Dev (s)', type: 'number', defaultValue: 5.5, halfWidth: true },
      { id: 'n', label: 'Sample Size (n)', type: 'number', defaultValue: 25, min: 2, halfWidth: true },
    ],
    relatedIds: ['z-score', 'confidence-interval'],
    calculate: (inputs, { precision }) => {
      const xb = num(inputs.xbar), mu = num(inputs.mu0), s = Math.max(1e-9, num(inputs.s, 1)), n = Math.max(2, Math.round(num(inputs.n, 20)));
      const se = s / Math.sqrt(n);
      const t = (xb - mu) / se;
      return {
        primaryLabel: 'Student’s t-Statistic',
        primaryValue: formatNumber(t, precision),
        breakdown: [
          { label: 'Degrees of Freedom (n − 1)', value: String(n - 1), highlight: true },
          { label: 'Standard Error (s / √n)', value: formatNumber(se, precision) },
          { label: 'Cohen’s d Effect Size', value: formatNumber((xb - mu) / s, 3) },
        ],
      };
    },
  },
  {
    id: 'weighted-average',
    name: 'Weighted Average Calculator',
    shortName: 'Weighted Avg',
    category: 'statistics',
    template: 'statistics',
    description: 'Calculate weighted arithmetic mean from comma-separated values and matching weights.',
    keywords: ['weighted average', 'weighted mean', 'grades', 'portfolio'],
    formula: 'x̄_w = Σ(wᵢ · xᵢ) / Σwᵢ',
    inputs: [
      { id: 'vals', label: 'Values (x)', type: 'text', defaultValue: '88, 94, 79, 91' },
      { id: 'weights', label: 'Weights (w)', type: 'text', defaultValue: '20, 30, 15, 35' },
    ],
    relatedIds: ['average-calculator', 'weighted-grade'],
    calculate: (inputs, { precision }) => {
      const v = parseNumberList(str(inputs.vals)), w = parseNumberList(str(inputs.weights));
      const n = Math.min(v.length, w.length);
      if (n === 0) return { primaryLabel: 'Weighted Average', primaryValue: 'Invalid', breakdown: [], error: 'Enter values and weights.' };
      const sumW = w.slice(0, n).reduce((a, b) => a + b, 0);
      if (sumW === 0) return { primaryLabel: 'Weighted Average', primaryValue: 'Undefined', breakdown: [], error: 'Sum of weights cannot be zero.' };
      const sumWX = v.slice(0, n).reduce((a, val, i) => a + val * w[i], 0);
      return {
        primaryLabel: 'Weighted Mean',
        primaryValue: formatNumber(sumWX / sumW, precision),
        breakdown: [
          { label: 'Sum of Weights', value: formatNumber(sumW, 4), highlight: true },
          { label: 'Unweighted Mean', value: formatNumber(v.slice(0, n).reduce((a, b) => a + b, 0) / n, precision) },
        ],
      };
    },
  },
  {
    id: 'moving-average',
    name: 'Simple & Exponential Moving Average',
    shortName: 'Moving Avg',
    category: 'statistics',
    template: 'statistics',
    description: 'Compute latest SMA and EMA over a time series for forecasting and signal smoothing.',
    keywords: ['sma', 'ema', 'moving average', 'time series', 'smoothing'],
    formula: 'EMAₜ = α·xₜ + (1−α)·EMAₜ₋₁,  α = 2/(k+1)',
    inputs: [
      { id: 'series', label: 'Time Series (oldest → newest)', type: 'text', defaultValue: '102, 105, 103, 108, 112, 110, 115, 119' },
      { id: 'window', label: 'Window Length (k)', type: 'number', defaultValue: 4, min: 1, step: 1 },
    ],
    relatedIds: ['descriptive-statistics', 'linear-regression'],
    calculate: (inputs, { precision }) => {
      const s = parseNumberList(str(inputs.series));
      const k = Math.max(1, Math.min(s.length || 1, Math.floor(num(inputs.window, 3))));
      if (s.length === 0) return { primaryLabel: 'Latest SMA', primaryValue: 'Invalid', breakdown: [], error: 'Enter series values.' };
      const tail = s.slice(-k);
      const sma = tail.reduce((a, b) => a + b, 0) / tail.length;
      const alpha = 2 / (k + 1);
      let ema = s[0];
      for (let i = 1; i < s.length; i++) ema = alpha * s[i] + (1 - alpha) * ema;
      return {
        primaryLabel: `Latest ${k}-Period SMA`,
        primaryValue: formatNumber(sma, precision),
        breakdown: [
          { label: `Latest ${k}-Period EMA`, value: formatNumber(ema, precision), highlight: true },
          { label: 'Smoothing Factor (α)', value: formatNumber(alpha, 4) },
          { label: 'Latest Observation', value: formatNumber(s[s.length - 1], precision) },
        ],
      };
    },
  },

  // ===================== GEOMETRY (18) =====================
  {
    id: 'circle-calculator',
    name: 'Circle Properties Calculator',
    shortName: 'Circle',
    category: 'geometry',
    template: 'geometry',
    description: 'Compute area, circumference, diameter, and chord/inscribed square dimensions from circle radius.',
    keywords: ['circle', 'radius', 'diameter', 'circumference', 'area', 'pi'],
    formula: 'A = πr²,  C = 2πr',
    inputs: [{ id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 12, min: 0 }],
    relatedIds: ['arc-sector', 'sphere-calculator', 'ellipse-calculator'],
    calculate: (inputs, { precision }) => {
      const r = Math.max(0, num(inputs.r));
      return {
        primaryLabel: 'Circle Area (A)',
        primaryValue: formatNumber(Math.PI * r * r, precision),
        breakdown: [
          { label: 'Circumference (2πr)', value: formatNumber(2 * Math.PI * r, precision), highlight: true },
          { label: 'Diameter (2r)', value: formatNumber(2 * r, precision) },
          { label: 'Inscribed Square Side', value: formatNumber(r * Math.SQRT2, precision) },
        ],
      };
    },
  },
  {
    id: 'triangle-solver',
    name: 'Triangle Solver (SSS Heron’s Formula)',
    shortName: 'Triangle SSS',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate triangle area, perimeter, all three interior angles, inradius, and circumradius from sides a, b, c.',
    keywords: ['triangle', 'heron', 'angles', 'law of cosines', 'sss', 'area'],
    formula: 'A = √[s(s−a)(s−b)(s−c)]',
    inputs: [
      { id: 'a', label: 'Side a', type: 'number', defaultValue: 7, halfWidth: true },
      { id: 'b', label: 'Side b', type: 'number', defaultValue: 8, halfWidth: true },
      { id: 'c', label: 'Side c', type: 'number', defaultValue: 9, halfWidth: true },
    ],
    relatedIds: ['right-triangle', 'regular-polygon'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c);
      if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) {
        return { primaryLabel: 'Triangle Area', primaryValue: 'Invalid', breakdown: [], error: 'Sides violate the triangle inequality.' };
      }
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      const deg = (rad: number) => (rad * 180) / Math.PI;
      const A = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c)));
      const B = deg(Math.acos((a * a + c * c - b * b) / (2 * a * c)));
      const C = 180 - A - B;
      return {
        primaryLabel: 'Triangle Area',
        primaryValue: formatNumber(area, precision),
        breakdown: [
          { label: 'Angles (A, B, C)', value: `${formatNumber(A, 2)}°, ${formatNumber(B, 2)}°, ${formatNumber(C, 2)}°`, highlight: true },
          { label: 'Perimeter', value: formatNumber(a + b + c, precision) },
          { label: 'Inradius / Circumradius', value: `${formatNumber(area / s, 3)} / ${formatNumber((a * b * c) / (4 * area), 3)}` },
        ],
      };
    },
  },
  {
    id: 'right-triangle',
    name: 'Right Triangle & Pythagoras',
    shortName: 'Pythagoras',
    category: 'geometry',
    template: 'geometry',
    description: 'Solve hypotenuse, acute angles, area, and altitude of a right-angled triangle from legs a and b.',
    keywords: ['pythagoras', 'hypotenuse', 'right triangle', 'legs', 'a^2+b^2=c^2'],
    formula: 'c = √(a² + b²)',
    inputs: [
      { id: 'a', label: 'Leg a', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'b', label: 'Leg b', type: 'number', defaultValue: 4, halfWidth: true },
    ],
    relatedIds: ['triangle-solver', 'roof-pitch'],
    calculate: (inputs, { precision }) => {
      const a = Math.max(0, num(inputs.a)), b = Math.max(0, num(inputs.b));
      const c = Math.hypot(a, b);
      const alpha = (Math.atan2(a, b) * 180) / Math.PI;
      const beta = 90 - alpha;
      return {
        primaryLabel: 'Hypotenuse (c)',
        primaryValue: formatNumber(c, precision),
        breakdown: [
          { label: 'Area (½ab)', value: formatNumber(0.5 * a * b, precision), highlight: true },
          { label: 'Perimeter', value: formatNumber(a + b + c, precision) },
          { label: 'Acute Angles (α, β)', value: `${formatNumber(alpha, 2)}°, ${formatNumber(beta, 2)}°` },
          { label: 'Altitude to Hypotenuse', value: c > 0 ? formatNumber((a * b) / c, precision) : '0' },
        ],
      };
    },
  },
  {
    id: 'rectangle-square',
    name: 'Rectangle & Diagonal Calculator',
    shortName: 'Rectangle',
    category: 'geometry',
    template: 'geometry',
    description: 'Compute area, perimeter, diagonal length, and aspect ratio for rectangles and squares.',
    keywords: ['rectangle', 'square', 'diagonal', 'perimeter', 'area'],
    formula: 'A = w × h,  d = √(w² + h²)',
    inputs: [
      { id: 'w', label: 'Width (w)', type: 'number', defaultValue: 16, halfWidth: true },
      { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 9, halfWidth: true },
    ],
    relatedIds: ['trapezoid-calculator', 'aspect-ratio'],
    calculate: (inputs, { precision }) => {
      const w = Math.max(0, num(inputs.w)), h = Math.max(0, num(inputs.h));
      return {
        primaryLabel: 'Area',
        primaryValue: formatNumber(w * h, precision),
        breakdown: [
          { label: 'Diagonal (d)', value: formatNumber(Math.hypot(w, h), precision), highlight: true },
          { label: 'Perimeter', value: formatNumber(2 * (w + h), precision) },
        ],
      };
    },
  },
  {
    id: 'trapezoid-calculator',
    name: 'Trapezoid Area & Median',
    shortName: 'Trapezoid',
    category: 'geometry',
    template: 'geometry',
    description: 'Find trapezoid area and midsegment length from parallel bases a, b and height h.',
    keywords: ['trapezoid', 'trapezium', 'area', 'midsegment'],
    formula: 'A = ((a + b) / 2) × h',
    inputs: [
      { id: 'a', label: 'Top Base (a)', type: 'number', defaultValue: 8, halfWidth: true },
      { id: 'b', label: 'Bottom Base (b)', type: 'number', defaultValue: 14, halfWidth: true },
      { id: 'h', label: 'Vertical Height (h)', type: 'number', defaultValue: 6, halfWidth: true },
    ],
    relatedIds: ['rectangle-square', 'triangle-solver'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), h = num(inputs.h);
      const m = (a + b) / 2;
      return {
        primaryLabel: 'Trapezoid Area',
        primaryValue: formatNumber(m * h, precision),
        breakdown: [{ label: 'Median / Midsegment', value: formatNumber(m, precision), highlight: true }],
      };
    },
  },
  {
    id: 'regular-polygon',
    name: 'Regular Polygon Calculator',
    shortName: 'Regular Polygon',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate area, apothem, perimeter, circumradius, and interior angle for any n-sided regular polygon.',
    keywords: ['polygon', 'hexagon', 'octagon', 'pentagon', 'apothem'],
    formula: 'A = (n · s²) / (4 · tan(π/n))',
    inputs: [
      { id: 'n', label: 'Number of Sides (n ≥ 3)', type: 'number', defaultValue: 6, min: 3, step: 1, halfWidth: true },
      { id: 's', label: 'Side Length (s)', type: 'number', defaultValue: 10, halfWidth: true },
    ],
    relatedIds: ['polygon-angles', 'circle-calculator'],
    calculate: (inputs, { precision }) => {
      const n = Math.max(3, Math.floor(num(inputs.n, 6))), s = Math.max(0, num(inputs.s));
      const area = (n * s * s) / (4 * Math.tan(Math.PI / n));
      const apothem = s / (2 * Math.tan(Math.PI / n));
      const R = s / (2 * Math.sin(Math.PI / n));
      return {
        primaryLabel: `${n}-Gon Area`,
        primaryValue: formatNumber(area, precision),
        breakdown: [
          { label: 'Perimeter', value: formatNumber(n * s, precision), highlight: true },
          { label: 'Apothem (Inradius)', value: formatNumber(apothem, precision) },
          { label: 'Circumradius', value: formatNumber(R, precision) },
          { label: 'Each Interior Angle', value: `${formatNumber(((n - 2) * 180) / n, 2)}°` },
        ],
      };
    },
  },
  {
    id: 'ellipse-calculator',
    name: 'Ellipse Area & Perimeter',
    shortName: 'Ellipse',
    category: 'geometry',
    template: 'geometry',
    description: 'Compute ellipse area, Ramanujan perimeter approximation, eccentricity, and focal distance.',
    keywords: ['ellipse', 'oval', 'semi-major', 'eccentricity', 'ramanujan'],
    formula: 'A = πab,  e = √(1 − b²/a²)',
    inputs: [
      { id: 'a', label: 'Semi-Major Axis (a)', type: 'number', defaultValue: 10, halfWidth: true },
      { id: 'b', label: 'Semi-Minor Axis (b)', type: 'number', defaultValue: 6, halfWidth: true },
    ],
    relatedIds: ['circle-calculator', 'orbital-period'],
    calculate: (inputs, { precision }) => {
      const a = Math.max(0, num(inputs.a)), b = Math.max(0, num(inputs.b));
      const major = Math.max(a, b), minor = Math.min(a, b);
      const area = Math.PI * a * b;
      const h = ((a - b) ** 2) / ((a + b) ** 2 || 1);
      const perim = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
      const ecc = major > 0 ? Math.sqrt(1 - (minor * minor) / (major * major)) : 0;
      return {
        primaryLabel: 'Ellipse Area',
        primaryValue: formatNumber(area, precision),
        breakdown: [
          { label: 'Perimeter (Ramanujan)', value: formatNumber(perim, precision), highlight: true },
          { label: 'Eccentricity (e)', value: formatNumber(ecc, 5) },
          { label: 'Focal Distance (c)', value: formatNumber(Math.sqrt(major * major - minor * minor), precision) },
        ],
      };
    },
  },
  {
    id: 'sphere-calculator',
    name: 'Sphere Volume & Surface Area',
    shortName: 'Sphere',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate 3D sphere volume, surface area, and equatorial circumference from radius.',
    keywords: ['sphere', 'ball', 'volume', 'surface area', '3d'],
    formula: 'V = (4/3)πr³,  SA = 4πr²',
    inputs: [{ id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 5, min: 0 }],
    relatedIds: ['cylinder-calculator', 'cone-calculator', 'circle-calculator'],
    calculate: (inputs, { precision }) => {
      const r = Math.max(0, num(inputs.r));
      return {
        primaryLabel: 'Sphere Volume',
        primaryValue: formatNumber((4 / 3) * Math.PI * r ** 3, precision),
        breakdown: [
          { label: 'Surface Area (4πr²)', value: formatNumber(4 * Math.PI * r * r, precision), highlight: true },
          { label: 'Great Circle Circumference', value: formatNumber(2 * Math.PI * r, precision) },
        ],
      };
    },
  },
  {
    id: 'cylinder-calculator',
    name: 'Cylinder Volume & Surface Area',
    shortName: 'Cylinder',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate total volume, lateral area, and total surface area of a right circular cylinder.',
    keywords: ['cylinder', 'tank', 'pipe', 'volume', 'surface area'],
    formula: 'V = πr²h,  SA = 2πr(r + h)',
    inputs: [
      { id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 4, halfWidth: true },
      { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 12, halfWidth: true },
    ],
    relatedIds: ['cone-calculator', 'sphere-calculator'],
    calculate: (inputs, { precision }) => {
      const r = Math.max(0, num(inputs.r)), h = Math.max(0, num(inputs.h));
      const v = Math.PI * r * r * h;
      const lat = 2 * Math.PI * r * h;
      return {
        primaryLabel: 'Cylinder Volume',
        primaryValue: formatNumber(v, precision),
        breakdown: [
          { label: 'Total Surface Area', value: formatNumber(lat + 2 * Math.PI * r * r, precision), highlight: true },
          { label: 'Lateral Surface Area', value: formatNumber(lat, precision) },
        ],
      };
    },
  },
  {
    id: 'cone-calculator',
    name: 'Cone Volume & Slant Height',
    shortName: 'Cone',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate volume, slant height, lateral area, and total surface area of a right circular cone.',
    keywords: ['cone', 'slant height', 'volume', '3d'],
    formula: 'V = (1/3)πr²h,  l = √(r² + h²)',
    inputs: [
      { id: 'r', label: 'Base Radius (r)', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 12, halfWidth: true },
    ],
    relatedIds: ['frustum-cone', 'cylinder-calculator'],
    calculate: (inputs, { precision }) => {
      const r = Math.max(0, num(inputs.r)), h = Math.max(0, num(inputs.h));
      const l = Math.hypot(r, h);
      return {
        primaryLabel: 'Cone Volume',
        primaryValue: formatNumber((Math.PI * r * r * h) / 3, precision),
        breakdown: [
          { label: 'Slant Height (l)', value: formatNumber(l, precision), highlight: true },
          { label: 'Lateral Area (πrl)', value: formatNumber(Math.PI * r * l, precision) },
          { label: 'Total Surface Area', value: formatNumber(Math.PI * r * (r + l), precision) },
        ],
      };
    },
  },
  {
    id: 'rectangular-prism',
    name: 'Rectangular Prism / Box Volume',
    shortName: 'Box / Prism',
    category: 'geometry',
    template: 'geometry',
    description: 'Find 3D box volume, surface area, and internal space diagonal.',
    keywords: ['box', 'cuboid', 'prism', 'volume', 'shipping'],
    formula: 'V = l·w·h,  d = √(l² + w² + h²)',
    inputs: [
      { id: 'l', label: 'Length (l)', type: 'number', defaultValue: 12, halfWidth: true },
      { id: 'w', label: 'Width (w)', type: 'number', defaultValue: 8, halfWidth: true },
      { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 6, halfWidth: true },
    ],
    relatedIds: ['cylinder-calculator', 'concrete-volume'],
    calculate: (inputs, { precision }) => {
      const l = num(inputs.l), w = num(inputs.w), h = num(inputs.h);
      return {
        primaryLabel: 'Volume',
        primaryValue: formatNumber(l * w * h, precision),
        breakdown: [
          { label: 'Surface Area', value: formatNumber(2 * (l * w + l * h + w * h), precision), highlight: true },
          { label: 'Space Diagonal', value: formatNumber(Math.hypot(l, w, h), precision) },
        ],
      };
    },
  },
  {
    id: 'pyramid-calculator',
    name: 'Square Pyramid Calculator',
    shortName: 'Pyramid',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate volume, slant height, and surface area of a right square pyramid.',
    keywords: ['pyramid', 'square base', 'volume', '3d'],
    formula: 'V = (1/3)b²h',
    inputs: [
      { id: 'b', label: 'Base Edge (b)', type: 'number', defaultValue: 10, halfWidth: true },
      { id: 'h', label: 'Vertical Height (h)', type: 'number', defaultValue: 12, halfWidth: true },
    ],
    relatedIds: ['cone-calculator', 'rectangular-prism'],
    calculate: (inputs, { precision }) => {
      const b = num(inputs.b), h = num(inputs.h);
      const slant = Math.hypot(b / 2, h);
      return {
        primaryLabel: 'Pyramid Volume',
        primaryValue: formatNumber((b * b * h) / 3, precision),
        breakdown: [
          { label: 'Total Surface Area', value: formatNumber(b * b + 2 * b * slant, precision), highlight: true },
          { label: 'Face Slant Height', value: formatNumber(slant, precision) },
        ],
      };
    },
  },
  {
    id: 'torus-calculator',
    name: 'Torus (Donut) Volume & Surface',
    shortName: 'Torus',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate volume and surface area of a 3D torus from major radius R and tube radius r.',
    keywords: ['torus', 'donut', 'ring', 'o-ring', 'volume'],
    formula: 'V = 2π²Rr²,  SA = 4π²Rr',
    inputs: [
      { id: 'R', label: 'Major Radius (R)', type: 'number', defaultValue: 10, halfWidth: true },
      { id: 'r', label: 'Tube Radius (r)', type: 'number', defaultValue: 3, halfWidth: true },
    ],
    relatedIds: ['sphere-calculator', 'cylinder-calculator'],
    calculate: (inputs, { precision }) => {
      const R = num(inputs.R), r = num(inputs.r);
      return {
        primaryLabel: 'Torus Volume',
        primaryValue: formatNumber(2 * Math.PI ** 2 * R * r * r, precision),
        breakdown: [{ label: 'Surface Area', value: formatNumber(4 * Math.PI ** 2 * R * r, precision), highlight: true }],
      };
    },
  },
  {
    id: 'arc-sector',
    name: 'Arc Length, Chord & Sector Area',
    shortName: 'Arc & Sector',
    category: 'geometry',
    template: 'geometry',
    description: 'Solve circular arc length, sector area, segment area, and chord length from radius and central angle.',
    keywords: ['arc', 'sector', 'chord', 'segment', 'circle'],
    formula: 's = rθ,  Area = ½r²θ',
    inputs: [
      { id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 15, halfWidth: true },
      { id: 'deg', label: 'Central Angle (θ)', type: 'number', defaultValue: 60, unit: '°', halfWidth: true },
    ],
    relatedIds: ['circle-calculator', 'angle-converter'],
    calculate: (inputs, { precision }) => {
      const r = num(inputs.r), rad = (num(inputs.deg) * Math.PI) / 180;
      const arc = r * rad;
      const sector = 0.5 * r * r * rad;
      const chord = 2 * r * Math.sin(rad / 2);
      const segment = sector - 0.5 * r * r * Math.sin(rad);
      return {
        primaryLabel: 'Arc Length (s)',
        primaryValue: formatNumber(arc, precision),
        breakdown: [
          { label: 'Sector Area', value: formatNumber(sector, precision), highlight: true },
          { label: 'Chord Length', value: formatNumber(chord, precision) },
          { label: 'Circular Segment Area', value: formatNumber(segment, precision) },
        ],
      };
    },
  },
  {
    id: 'midpoint-slope',
    name: '2D Line Slope, Midpoint & Equation',
    shortName: 'Slope & Line',
    category: 'geometry',
    template: 'geometry',
    description: 'Compute slope m, y-intercept, distance, midpoint, and slope-intercept equation from two 2D points.',
    keywords: ['slope', 'midpoint', 'line equation', 'y=mx+b', 'distance'],
    formula: 'm = (y₂ − y₁) / (x₂ − x₁)',
    inputs: [
      { id: 'x1', label: 'x₁', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'y1', label: 'y₁', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'x2', label: 'x₂', type: 'number', defaultValue: 8, halfWidth: true },
      { id: 'y2', label: 'y₂', type: 'number', defaultValue: 15, halfWidth: true },
    ],
    relatedIds: ['euclidean-distance-3d', 'interpolation-linear'],
    calculate: (inputs, { precision }) => {
      const x1 = num(inputs.x1), y1 = num(inputs.y1), x2 = num(inputs.x2), y2 = num(inputs.y2);
      const dx = x2 - x1, dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      const m = dx !== 0 ? dy / dx : Infinity;
      const b = Number.isFinite(m) ? y1 - m * x1 : NaN;
      return {
        primaryLabel: 'Slope (m)',
        primaryValue: Number.isFinite(m) ? formatNumber(m, precision) : 'Vertical (∞)',
        breakdown: [
          { label: 'Line Equation', value: Number.isFinite(m) ? `y = ${formatNumber(m, 3)}x ${b >= 0 ? '+' : '−'} ${formatNumber(Math.abs(b), 3)}` : `x = ${x1}`, highlight: true },
          { label: 'Distance', value: formatNumber(dist, precision) },
          { label: 'Midpoint', value: `(${formatNumber((x1 + x2) / 2, 3)}, ${formatNumber((y1 + y2) / 2, 3)})` },
          { label: 'Angle of Inclination', value: `${formatNumber((Math.atan2(dy, dx) * 180) / Math.PI, 2)}°` },
        ],
      };
    },
  },
  {
    id: 'polygon-angles',
    name: 'Polygon Interior & Exterior Angles',
    shortName: 'Polygon Angles',
    category: 'geometry',
    template: 'geometry',
    description: 'Compute total interior angle sum, per-vertex angle, exterior angle, and number of diagonals.',
    keywords: ['polygon', 'angles', 'diagonals', 'interior', 'exterior'],
    formula: 'Sum = (n − 2) × 180°,  Diagonals = n(n − 3)/2',
    inputs: [{ id: 'n', label: 'Number of Sides (n ≥ 3)', type: 'number', defaultValue: 8, min: 3, step: 1 }],
    relatedIds: ['regular-polygon', 'triangle-solver'],
    calculate: (inputs) => {
      const n = Math.max(3, Math.floor(num(inputs.n, 8)));
      return {
        primaryLabel: 'Sum of Interior Angles',
        primaryValue: `${formatNumber((n - 2) * 180, 0)}°`,
        breakdown: [
          { label: 'Each Regular Interior Angle', value: `${formatNumber(((n - 2) * 180) / n, 3)}°`, highlight: true },
          { label: 'Each Exterior Angle', value: `${formatNumber(360 / n, 3)}°` },
          { label: 'Total Diagonals', value: formatNumber((n * (n - 3)) / 2, 0) },
        ],
      };
    },
  },
  {
    id: 'frustum-cone',
    name: 'Conical Frustum Volume',
    shortName: 'Cone Frustum',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate volume and lateral surface area of a truncated cone (bucket, hopper, lampshade).',
    keywords: ['frustum', 'truncated cone', 'hopper', 'bucket', 'volume'],
    formula: 'V = (πh/3)(R² + Rr + r²)',
    inputs: [
      { id: 'R', label: 'Bottom Radius (R)', type: 'number', defaultValue: 8, halfWidth: true },
      { id: 'r', label: 'Top Radius (r)', type: 'number', defaultValue: 5, halfWidth: true },
      { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 10, halfWidth: true },
    ],
    relatedIds: ['cone-calculator', 'cylinder-calculator'],
    calculate: (inputs, { precision }) => {
      const R = num(inputs.R), r = num(inputs.r), h = num(inputs.h);
      const v = (Math.PI * h / 3) * (R * R + R * r + r * r);
      const s = Math.hypot(R - r, h);
      const lat = Math.PI * (R + r) * s;
      return {
        primaryLabel: 'Frustum Volume',
        primaryValue: formatNumber(v, precision),
        breakdown: [
          { label: 'Slant Height', value: formatNumber(s, precision) },
          { label: 'Lateral Area', value: formatNumber(lat, precision), highlight: true },
        ],
      };
    },
  },
  {
    id: 'haversine-distance',
    name: 'Great-Circle Geodesic Distance (Haversine)',
    shortName: 'GPS Distance',
    category: 'geometry',
    template: 'geometry',
    description: 'Calculate exact shortest Earth-surface flight distance and initial bearing between two latitude/longitude points.',
    keywords: ['haversine', 'gps', 'latitude', 'longitude', 'geodesic', 'flight distance'],
    formula: 'd = 2R · arcsin(√[sin²(Δφ/2) + cos φ₁ cos φ₂ sin²(Δλ/2)])',
    inputs: [
      { id: 'lat1', label: 'Point 1 Latitude (°)', type: 'number', defaultValue: 37.7749, halfWidth: true },
      { id: 'lon1', label: 'Point 1 Longitude (°)', type: 'number', defaultValue: -122.4194, halfWidth: true },
      { id: 'lat2', label: 'Point 2 Latitude (°)', type: 'number', defaultValue: 51.5074, halfWidth: true },
      { id: 'lon2', label: 'Point 2 Longitude (°)', type: 'number', defaultValue: -0.1278, halfWidth: true },
    ],
    relatedIds: ['length-converter', 'sphere-calculator'],
    calculate: (inputs) => {
      const toRad = (d: number) => (d * Math.PI) / 180;
      const lat1 = toRad(num(inputs.lat1)), lon1 = toRad(num(inputs.lon1));
      const lat2 = toRad(num(inputs.lat2)), lon2 = toRad(num(inputs.lon2));
      const dLat = lat2 - lat1, dLon = lon2 - lon1;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
      const km = 2 * 6371.0088 * Math.asin(Math.sqrt(a));
      const y = Math.sin(dLon) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
      const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
      return {
        primaryLabel: 'Great-Circle Distance',
        primaryValue: `${formatNumber(km, 2)} km`,
        breakdown: [
          { label: 'Statute Miles', value: `${formatNumber(km * 0.621371, 2)} mi`, highlight: true },
          { label: 'Nautical Miles', value: `${formatNumber(km / 1.852, 2)} nmi` },
          { label: 'Initial Bearing', value: `${formatNumber(bearing, 1)}°` },
        ],
      };
    },
  },
];
