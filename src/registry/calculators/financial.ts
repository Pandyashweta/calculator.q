import type { CalculatorDefinition } from '../../types/calculator';
import { formatCurrency, formatNumber, formatPercent, num, parseNumberList, str } from '../../utils/format';

export const FINANCIAL_CALCULATORS: CalculatorDefinition[] = [
  {
    id: 'loan-emi',
    name: 'Loan EMI Calculator',
    shortName: 'Loan EMI',
    category: 'finance',
    template: 'financial',
    description: 'Calculate monthly EMI, total interest payable, total loan cost, and principal-to-interest breakdown.',
    keywords: ['emi', 'loan', 'monthly payment', 'amortization', 'interest', 'installment', 'personal loan'],
    formula: 'EMI = P × r × (1+r)ⁿ / ((1+r)ⁿ − 1)',
    inputs: [
      { id: 'principal', label: 'Loan Amount (P)', type: 'number', defaultValue: 250000, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Annual Interest Rate', type: 'number', defaultValue: 7.5, unit: '%', step: 0.1, halfWidth: true },
      { id: 'years', label: 'Loan Tenure', type: 'number', defaultValue: 15, unit: 'yrs', min: 1, max: 50, halfWidth: true },
    ],
    presets: [
      { label: '$250k · 7.5% · 15 yr', values: { principal: 250000, rate: 7.5, years: 15 } },
      { label: '$35k Auto · 6.2% · 5 yr', values: { principal: 35000, rate: 6.2, years: 5 } },
      { label: '$500k Home · 6.5% · 30 yr', values: { principal: 500000, rate: 6.5, years: 30 } },
    ],
    relatedIds: ['mortgage-calculator', 'auto-loan', 'compound-interest'],
    calculate: (inputs) => {
      const P = Math.max(0, num(inputs.principal));
      const annualRate = Math.max(0, num(inputs.rate));
      const years = Math.max(0.25, num(inputs.years, 1));
      const n = Math.round(years * 12);
      const r = annualRate / 12 / 100;
      const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalPayment = emi * n;
      const totalInterest = totalPayment - P;
      const interestRatio = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0;
      return {
        primaryLabel: 'Monthly EMI',
        primaryValue: formatCurrency(emi),
        secondaryText: `Over ${n} monthly installments at ${annualRate}% p.a.`,
        breakdown: [
          { label: 'Principal Amount', value: formatCurrency(P) },
          { label: 'Total Interest', value: formatCurrency(totalInterest), highlight: true },
          { label: 'Total Payment', value: formatCurrency(totalPayment), highlight: true },
          { label: 'Interest Share of Total', value: formatPercent(interestRatio, 1) },
          { label: 'Annual Repayment', value: formatCurrency(emi * 12) },
        ],
        chartSegments: [
          { label: 'Principal', value: P, color: '#171717' },
          { label: 'Total Interest', value: totalInterest, color: '#E54826' },
        ],
        steps: [
          `Monthly interest rate r = ${annualRate}% ÷ 12 = ${formatNumber(r * 100, 4)}%`,
          `Total installments n = ${years} × 12 = ${n} months`,
          `EMI = ${formatCurrency(emi)} / month → Total Interest = ${formatCurrency(totalInterest)}`,
        ],
      };
    },
  },
  {
    id: 'mortgage-calculator',
    name: 'Mortgage Payment Calculator',
    shortName: 'Mortgage',
    category: 'finance',
    template: 'financial',
    description: 'Estimate full monthly PITI mortgage payments including down payment, property tax, insurance, and HOA fees.',
    keywords: ['mortgage', 'home loan', 'house', 'piti', 'down payment', 'property tax'],
    formula: 'Monthly = P&I + (Tax + Insurance)/12 + HOA',
    inputs: [
      { id: 'homePrice', label: 'Home Price', type: 'number', defaultValue: 480000, unit: '$', halfWidth: true },
      { id: 'downPaymentPct', label: 'Down Payment', type: 'number', defaultValue: 20, unit: '%', halfWidth: true },
      { id: 'rate', label: 'Interest Rate (APR)', type: 'number', defaultValue: 6.45, unit: '%', step: 0.05, halfWidth: true },
      { id: 'term', label: 'Loan Term', type: 'number', defaultValue: 30, unit: 'yrs', halfWidth: true },
      { id: 'propTax', label: 'Annual Property Tax', type: 'number', defaultValue: 5400, unit: '$/yr', halfWidth: true },
      { id: 'insurance', label: 'Annual Insurance', type: 'number', defaultValue: 1600, unit: '$/yr', halfWidth: true },
    ],
    relatedIds: ['loan-emi', 'rent-vs-buy', 'debt-to-income'],
    calculate: (inputs) => {
      const price = Math.max(0, num(inputs.homePrice));
      const downPct = Math.max(0, Math.min(100, num(inputs.downPaymentPct)));
      const down = price * (downPct / 100);
      const loan = price - down;
      const r = num(inputs.rate) / 100 / 12;
      const n = Math.max(1, Math.round(num(inputs.term, 30) * 12));
      const pi = r === 0 ? loan / n : (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const monthlyTax = num(inputs.propTax) / 12;
      const monthlyIns = num(inputs.insurance) / 12;
      const totalMonthly = pi + monthlyTax + monthlyIns;
      const totalInterest = pi * n - loan;
      return {
        primaryLabel: 'Total Monthly Payment (PITI)',
        primaryValue: formatCurrency(totalMonthly),
        breakdown: [
          { label: 'Principal & Interest', value: formatCurrency(pi), highlight: true },
          { label: 'Loan Principal', value: formatCurrency(loan) },
          { label: 'Down Payment Cash', value: formatCurrency(down) },
          { label: 'Monthly Tax + Insurance', value: formatCurrency(monthlyTax + monthlyIns) },
          { label: 'Lifetime Interest Paid', value: formatCurrency(totalInterest), highlight: true },
        ],
        chartSegments: [
          { label: 'Principal & Interest', value: pi, color: '#171717' },
          { label: 'Property Tax', value: monthlyTax, color: '#E54826' },
          { label: 'Insurance', value: monthlyIns, color: '#737373' },
        ],
      };
    },
  },
  {
    id: 'compound-interest',
    name: 'Compound Interest Calculator',
    shortName: 'Compound Interest',
    category: 'finance',
    template: 'financial',
    description: 'Project investment growth with customizable compounding frequency and recurring monthly contributions.',
    keywords: ['compound', 'interest', 'savings', 'wealth', 'apy', 'growth', 'future value'],
    formula: 'A = P(1 + r/n)^(nt) + PMT × [((1+r/n)^(nt) − 1)/(r/n)]',
    inputs: [
      { id: 'principal', label: 'Initial Principal', type: 'number', defaultValue: 10000, unit: '$', halfWidth: true },
      { id: 'monthly', label: 'Monthly Contribution', type: 'number', defaultValue: 500, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Annual Return Rate', type: 'number', defaultValue: 8, unit: '%', step: 0.1, halfWidth: true },
      { id: 'years', label: 'Investment Horizon', type: 'number', defaultValue: 15, unit: 'yrs', halfWidth: true },
      {
        id: 'freq',
        label: 'Compounding Frequency',
        type: 'select',
        defaultValue: '12',
        options: [
          { label: 'Monthly (12/yr)', value: '12' },
          { label: 'Quarterly (4/yr)', value: '4' },
          { label: 'Semi-Annually (2/yr)', value: '2' },
          { label: 'Annually (1/yr)', value: '1' },
          { label: 'Daily (365/yr)', value: '365' },
        ],
      },
    ],
    relatedIds: ['sip-calculator', 'simple-interest', 'retirement-corpus'],
    calculate: (inputs) => {
      const P = Math.max(0, num(inputs.principal));
      const pmt = Math.max(0, num(inputs.monthly));
      const r = num(inputs.rate) / 100;
      const t = Math.max(0, num(inputs.years));
      const n = Math.max(1, num(inputs.freq, 12));
      const fvPrincipal = P * Math.pow(1 + r / n, n * t);
      const effMonthlyRate = Math.pow(1 + r / n, n / 12) - 1;
      const months = Math.round(t * 12);
      const fvContrib = effMonthlyRate === 0 ? pmt * months : pmt * ((Math.pow(1 + effMonthlyRate, months) - 1) / effMonthlyRate);
      const totalValue = fvPrincipal + fvContrib;
      const totalContributed = P + pmt * months;
      const totalInterest = totalValue - totalContributed;
      const apy = (Math.pow(1 + r / n, n) - 1) * 100;
      return {
        primaryLabel: 'Projected Future Value',
        primaryValue: formatCurrency(totalValue),
        breakdown: [
          { label: 'Total Contributed', value: formatCurrency(totalContributed) },
          { label: 'Compound Interest Earned', value: formatCurrency(totalInterest), highlight: true },
          { label: 'Effective Annual Yield (APY)', value: formatPercent(apy, 2) },
          { label: 'Growth Multiple', value: totalContributed > 0 ? `${formatNumber(totalValue / totalContributed, 2)}×` : '—' },
        ],
        chartSegments: [
          { label: 'Contributions', value: totalContributed, color: '#171717' },
          { label: 'Interest Earned', value: Math.max(0, totalInterest), color: '#E54826' },
        ],
      };
    },
  },
  {
    id: 'simple-interest',
    name: 'Simple Interest Calculator',
    shortName: 'Simple Interest',
    category: 'finance',
    template: 'financial',
    description: 'Compute flat simple interest and final maturity amount using I = P × r × t.',
    keywords: ['simple interest', 'flat rate', 'maturity', 'short term loan'],
    formula: 'I = P × r × t,  A = P + I',
    inputs: [
      { id: 'p', label: 'Principal (P)', type: 'number', defaultValue: 15000, unit: '$', halfWidth: true },
      { id: 'r', label: 'Annual Rate (r)', type: 'number', defaultValue: 6.5, unit: '%', halfWidth: true },
      { id: 't', label: 'Time Period (t)', type: 'number', defaultValue: 3, unit: 'yrs', halfWidth: true },
    ],
    relatedIds: ['compound-interest', 'fixed-deposit'],
    calculate: (inputs) => {
      const p = num(inputs.p), r = num(inputs.r) / 100, t = num(inputs.t);
      const interest = p * r * t;
      const total = p + interest;
      return {
        primaryLabel: 'Total Maturity Amount',
        primaryValue: formatCurrency(total),
        breakdown: [
          { label: 'Simple Interest Earned', value: formatCurrency(interest), highlight: true },
          { label: 'Annual Interest', value: formatCurrency(p * r) },
          { label: 'Monthly Interest', value: formatCurrency((p * r) / 12) },
        ],
      };
    },
  },
  {
    id: 'sip-calculator',
    name: 'SIP Investment Calculator',
    shortName: 'SIP Planner',
    category: 'finance',
    template: 'financial',
    description: 'Forecast Systematic Investment Plan (SIP) wealth accumulation with optional annual step-up percentage.',
    keywords: ['sip', 'mutual fund', 'monthly invest', 'step-up', 'wealth', 'dca'],
    formula: 'FV = P × [((1+i)ⁿ − 1)/i] × (1+i)',
    inputs: [
      { id: 'monthly', label: 'Monthly SIP Amount', type: 'number', defaultValue: 1000, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Expected Annual Return', type: 'number', defaultValue: 12, unit: '%', halfWidth: true },
      { id: 'years', label: 'Duration', type: 'number', defaultValue: 15, unit: 'yrs', halfWidth: true },
      { id: 'stepUp', label: 'Annual Step-Up', type: 'number', defaultValue: 5, unit: '%', halfWidth: true },
    ],
    relatedIds: ['compound-interest', 'lumpsum-investment', 'retirement-corpus'],
    calculate: (inputs) => {
      let monthly = Math.max(0, num(inputs.monthly));
      const r = num(inputs.rate) / 100 / 12;
      const years = Math.max(1, Math.round(num(inputs.years, 10)));
      const stepUp = num(inputs.stepUp) / 100;
      let corpus = 0;
      let invested = 0;
      for (let y = 0; y < years; y++) {
        for (let m = 0; m < 12; m++) {
          corpus = (corpus + monthly) * (1 + r);
          invested += monthly;
        }
        monthly *= 1 + stepUp;
      }
      const gains = corpus - invested;
      return {
        primaryLabel: 'Estimated Maturity Value',
        primaryValue: formatCurrency(corpus),
        breakdown: [
          { label: 'Total Invested', value: formatCurrency(invested) },
          { label: 'Wealth Gained', value: formatCurrency(gains), highlight: true },
          { label: 'Absolute Return', value: invested > 0 ? formatPercent((gains / invested) * 100, 1) : '0%' },
        ],
        chartSegments: [
          { label: 'Invested', value: invested, color: '#171717' },
          { label: 'Returns', value: Math.max(0, gains), color: '#E54826' },
        ],
      };
    },
  },
  {
    id: 'lumpsum-investment',
    name: 'Lumpsum Investment Calculator',
    shortName: 'Lumpsum',
    category: 'finance',
    template: 'financial',
    description: 'Estimate future value and inflation-adjusted real value of a one-time lumpsum investment.',
    keywords: ['lumpsum', 'one time', 'investment', 'real return'],
    formula: 'FV = P(1 + r)ᵗ',
    inputs: [
      { id: 'amount', label: 'Investment Amount', type: 'number', defaultValue: 50000, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Expected Annual Return', type: 'number', defaultValue: 10, unit: '%', halfWidth: true },
      { id: 'years', label: 'Time Horizon', type: 'number', defaultValue: 12, unit: 'yrs', halfWidth: true },
      { id: 'inflation', label: 'Expected Inflation', type: 'number', defaultValue: 3, unit: '%', halfWidth: true },
    ],
    relatedIds: ['sip-calculator', 'cagr-calculator', 'inflation-impact'],
    calculate: (inputs) => {
      const p = num(inputs.amount), r = num(inputs.rate) / 100, t = num(inputs.years), inf = num(inputs.inflation) / 100;
      const fv = p * Math.pow(1 + r, t);
      const realFv = fv / Math.pow(1 + inf, t);
      return {
        primaryLabel: 'Nominal Future Value',
        primaryValue: formatCurrency(fv),
        breakdown: [
          { label: 'Total Gains', value: formatCurrency(fv - p), highlight: true },
          { label: 'Inflation-Adjusted (Today’s $)', value: formatCurrency(realFv) },
          { label: 'Real Annual Rate', value: formatPercent(((1 + r) / (1 + inf) - 1) * 100, 2) },
        ],
      };
    },
  },
  {
    id: 'cagr-calculator',
    name: 'CAGR Calculator',
    shortName: 'CAGR',
    category: 'finance',
    template: 'financial',
    description: 'Compute Compound Annual Growth Rate between beginning and ending investment values.',
    keywords: ['cagr', 'annualized return', 'growth rate', 'portfolio'],
    formula: 'CAGR = (Ending / Beginning)^(1/n) − 1',
    inputs: [
      { id: 'start', label: 'Beginning Value', type: 'number', defaultValue: 25000, unit: '$', halfWidth: true },
      { id: 'end', label: 'Ending Value', type: 'number', defaultValue: 68500, unit: '$', halfWidth: true },
      { id: 'years', label: 'Number of Years', type: 'number', defaultValue: 7, min: 0.1, halfWidth: true },
    ],
    relatedIds: ['roi-calculator', 'rule-of-72', 'compound-interest'],
    calculate: (inputs) => {
      const s = num(inputs.start), e = num(inputs.end), y = num(inputs.years);
      if (s <= 0 || e <= 0 || y <= 0) return { primaryLabel: 'CAGR', primaryValue: 'Invalid', breakdown: [], error: 'All inputs must be positive.' };
      const cagr = (Math.pow(e / s, 1 / y) - 1) * 100;
      const absRet = ((e - s) / s) * 100;
      return {
        primaryLabel: 'Compound Annual Growth Rate',
        primaryValue: formatPercent(cagr, 2),
        breakdown: [
          { label: 'Total Absolute Return', value: formatPercent(absRet, 2), highlight: true },
          { label: 'Net Gain / Loss', value: formatCurrency(e - s) },
          { label: 'Capital Multiple', value: `${formatNumber(e / s, 2)}×` },
        ],
      };
    },
  },
  {
    id: 'roi-calculator',
    name: 'ROI Calculator',
    shortName: 'ROI',
    category: 'finance',
    template: 'financial',
    description: 'Measure Return on Investment, net profit, and annualized return over any holding period.',
    keywords: ['roi', 'return on investment', 'profit', 'gain'],
    formula: 'ROI = ((Final − Invested) / Invested) × 100',
    inputs: [
      { id: 'invested', label: 'Amount Invested', type: 'number', defaultValue: 18000, unit: '$', halfWidth: true },
      { id: 'returned', label: 'Amount Returned', type: 'number', defaultValue: 26400, unit: '$', halfWidth: true },
      { id: 'months', label: 'Holding Period', type: 'number', defaultValue: 18, unit: 'mos', halfWidth: true },
    ],
    relatedIds: ['cagr-calculator', 'npv-calculator', 'payback-period'],
    calculate: (inputs) => {
      const inv = num(inputs.invested), ret = num(inputs.returned), mos = Math.max(1, num(inputs.months, 12));
      if (inv <= 0) return { primaryLabel: 'ROI', primaryValue: 'Invalid', breakdown: [], error: 'Invested amount must be > 0.' };
      const profit = ret - inv;
      const roi = (profit / inv) * 100;
      const annRoi = ret > 0 ? (Math.pow(ret / inv, 12 / mos) - 1) * 100 : -100;
      return {
        primaryLabel: 'Return on Investment (ROI)',
        primaryValue: formatPercent(roi, 2),
        breakdown: [
          { label: 'Net Profit', value: formatCurrency(profit), highlight: true },
          { label: 'Annualized ROI', value: formatPercent(annRoi, 2) },
        ],
      };
    },
  },
  {
    id: 'retirement-corpus',
    name: 'Retirement Corpus & FIRE Planner',
    shortName: 'Retirement',
    category: 'finance',
    template: 'financial',
    description: 'Calculate required retirement nest egg using the 4% safe withdrawal rate and project savings gap.',
    keywords: ['retirement', 'fire', '401k', 'pension', 'withdrawal', 'nest egg'],
    formula: 'Target Corpus = Annual Expenses / Safe Withdrawal Rate',
    inputs: [
      { id: 'monthlyExp', label: 'Monthly Expenses (Today)', type: 'number', defaultValue: 4500, unit: '$', halfWidth: true },
      { id: 'yearsToRetire', label: 'Years Until Retirement', type: 'number', defaultValue: 22, unit: 'yrs', halfWidth: true },
      { id: 'currentSavings', label: 'Current Retirement Savings', type: 'number', defaultValue: 85000, unit: '$', halfWidth: true },
      { id: 'expectedReturn', label: 'Expected Annual Return', type: 'number', defaultValue: 8, unit: '%', halfWidth: true },
      { id: 'inflation', label: 'Inflation Rate', type: 'number', defaultValue: 3, unit: '%', halfWidth: true },
      { id: 'swr', label: 'Safe Withdrawal Rate', type: 'number', defaultValue: 4, unit: '%', halfWidth: true },
    ],
    relatedIds: ['sip-calculator', 'compound-interest', 'inflation-impact'],
    calculate: (inputs) => {
      const mExp = num(inputs.monthlyExp), yrs = Math.max(1, num(inputs.yearsToRetire));
      const cur = num(inputs.currentSavings), ret = num(inputs.expectedReturn) / 100;
      const inf = num(inputs.inflation) / 100, swr = Math.max(0.01, num(inputs.swr) / 100);
      const futureAnnualExp = mExp * 12 * Math.pow(1 + inf, yrs);
      const targetCorpus = futureAnnualExp / swr;
      const fvCurrent = cur * Math.pow(1 + ret, yrs);
      const shortfall = Math.max(0, targetCorpus - fvCurrent);
      const rM = ret / 12, n = yrs * 12;
      const reqMonthly = shortfall > 0 && rM > 0 ? (shortfall * rM) / (Math.pow(1 + rM, n) - 1) : 0;
      return {
        primaryLabel: 'Target Retirement Corpus',
        primaryValue: formatCurrency(targetCorpus),
        breakdown: [
          { label: 'Required Monthly Savings', value: formatCurrency(reqMonthly), highlight: true },
          { label: 'Future Annual Expenses', value: formatCurrency(futureAnnualExp) },
          { label: 'Projected Current Savings', value: formatCurrency(fvCurrent) },
          { label: 'Funding Gap', value: formatCurrency(shortfall) },
        ],
      };
    },
  },
  {
    id: 'inflation-impact',
    name: 'Inflation & Purchasing Power',
    shortName: 'Inflation',
    category: 'finance',
    template: 'financial',
    description: 'See how annual inflation erodes purchasing power and what future income matches today’s value.',
    keywords: ['inflation', 'cpi', 'purchasing power', 'future cost'],
    formula: 'Future Cost = Present × (1 + i)ⁿ',
    inputs: [
      { id: 'amount', label: 'Current Amount', type: 'number', defaultValue: 100000, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Annual Inflation Rate', type: 'number', defaultValue: 3.2, unit: '%', halfWidth: true },
      { id: 'years', label: 'Years', type: 'number', defaultValue: 15, unit: 'yrs', halfWidth: true },
    ],
    relatedIds: ['retirement-corpus', 'lumpsum-investment'],
    calculate: (inputs) => {
      const a = num(inputs.amount), i = num(inputs.rate) / 100, n = num(inputs.years);
      const futureEquiv = a * Math.pow(1 + i, n);
      const purchasingPower = a / Math.pow(1 + i, n);
      const lossPct = (1 - purchasingPower / (a || 1)) * 100;
      return {
        primaryLabel: `Equivalent Needed in ${n} Years`,
        primaryValue: formatCurrency(futureEquiv),
        breakdown: [
          { label: 'Future Purchasing Power of Today’s $', value: formatCurrency(purchasingPower), highlight: true },
          { label: 'Purchasing Power Eroded', value: formatPercent(lossPct, 1) },
        ],
      };
    },
  },
  {
    id: 'credit-card-payoff',
    name: 'Credit Card Payoff Calculator',
    shortName: 'Card Payoff',
    category: 'finance',
    template: 'financial',
    description: 'Determine exact months to become debt-free and total interest paid given a fixed monthly payment.',
    keywords: ['credit card', 'debt', 'payoff', 'apr', 'balance'],
    formula: 'n = −ln(1 − B·r/PMT) / ln(1+r)',
    inputs: [
      { id: 'balance', label: 'Current Balance', type: 'number', defaultValue: 6500, unit: '$', halfWidth: true },
      { id: 'apr', label: 'Annual APR', type: 'number', defaultValue: 21.9, unit: '%', halfWidth: true },
      { id: 'payment', label: 'Monthly Payment', type: 'number', defaultValue: 260, unit: '$', halfWidth: true },
    ],
    relatedIds: ['loan-emi', 'debt-to-income'],
    calculate: (inputs) => {
      const B = Math.max(0, num(inputs.balance)), r = num(inputs.apr) / 100 / 12, pmt = num(inputs.payment);
      const minInt = B * r;
      if (pmt <= minInt) return { primaryLabel: 'Payoff Time', primaryValue: 'Never', breakdown: [{ label: 'First Month Interest', value: formatCurrency(minInt) }], error: `Payment must exceed monthly interest (${formatCurrency(minInt)}).` };
      const months = r === 0 ? B / pmt : -Math.log(1 - (B * r) / pmt) / Math.log(1 + r);
      const totalPaid = months * pmt;
      const totalInt = totalPaid - B;
      return {
        primaryLabel: 'Months to Pay Off',
        primaryValue: `${Math.ceil(months)} months (${formatNumber(months / 12, 1)} yrs)`,
        breakdown: [
          { label: 'Total Interest Paid', value: formatCurrency(totalInt), highlight: true },
          { label: 'Total Amount Paid', value: formatCurrency(totalPaid) },
          { label: 'First Month Interest', value: formatCurrency(minInt) },
        ],
      };
    },
  },
  {
    id: 'auto-loan',
    name: 'Auto Loan Calculator',
    shortName: 'Auto Loan',
    category: 'finance',
    template: 'financial',
    description: 'Calculate car loan payments accounting for trade-in value, down payment, and sales tax.',
    keywords: ['car', 'auto', 'vehicle', 'loan', 'trade-in'],
    formula: 'Financed = (Price − Trade-In) × (1 + Tax) − Down',
    inputs: [
      { id: 'price', label: 'Vehicle Price', type: 'number', defaultValue: 38000, unit: '$', halfWidth: true },
      { id: 'down', label: 'Down Payment', type: 'number', defaultValue: 6000, unit: '$', halfWidth: true },
      { id: 'tradeIn', label: 'Trade-in Value', type: 'number', defaultValue: 4000, unit: '$', halfWidth: true },
      { id: 'tax', label: 'Sales Tax', type: 'number', defaultValue: 7, unit: '%', halfWidth: true },
      { id: 'rate', label: 'APR', type: 'number', defaultValue: 5.9, unit: '%', halfWidth: true },
      { id: 'months', label: 'Term (Months)', type: 'number', defaultValue: 60, unit: 'mos', halfWidth: true },
    ],
    relatedIds: ['loan-emi', 'fuel-cost'],
    calculate: (inputs) => {
      const taxable = Math.max(0, num(inputs.price) - num(inputs.tradeIn));
      const taxAmt = taxable * (num(inputs.tax) / 100);
      const financed = Math.max(0, taxable + taxAmt - num(inputs.down));
      const r = num(inputs.rate) / 100 / 12;
      const n = Math.max(1, Math.round(num(inputs.months, 60)));
      const pmt = r === 0 ? financed / n : (financed * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalInt = pmt * n - financed;
      return {
        primaryLabel: 'Monthly Car Payment',
        primaryValue: formatCurrency(pmt),
        breakdown: [
          { label: 'Amount Financed', value: formatCurrency(financed), highlight: true },
          { label: 'Total Interest', value: formatCurrency(totalInt) },
          { label: 'Sales Tax', value: formatCurrency(taxAmt) },
          { label: 'Total Cost of Vehicle', value: formatCurrency(pmt * n + num(inputs.down) + num(inputs.tradeIn)) },
        ],
      };
    },
  },
  {
    id: 'fixed-deposit',
    name: 'Fixed Deposit / CD Calculator',
    shortName: 'Fixed Deposit',
    category: 'finance',
    template: 'financial',
    description: 'Calculate maturity proceeds and effective yield for bank CDs and quarterly compounded fixed deposits.',
    keywords: ['fd', 'cd', 'certificate of deposit', 'fixed deposit', 'bank'],
    formula: 'A = P(1 + r/4)^(4t)',
    inputs: [
      { id: 'p', label: 'Deposit Principal', type: 'number', defaultValue: 25000, unit: '$', halfWidth: true },
      { id: 'r', label: 'Annual Interest Rate', type: 'number', defaultValue: 5.25, unit: '%', halfWidth: true },
      { id: 'years', label: 'Tenure', type: 'number', defaultValue: 3, unit: 'yrs', halfWidth: true },
    ],
    relatedIds: ['recurring-deposit', 'compound-interest'],
    calculate: (inputs) => {
      const p = num(inputs.p), r = num(inputs.r) / 100, t = num(inputs.years);
      const mat = p * Math.pow(1 + r / 4, 4 * t);
      const apy = (Math.pow(1 + r / 4, 4) - 1) * 100;
      return {
        primaryLabel: 'Maturity Amount',
        primaryValue: formatCurrency(mat),
        breakdown: [
          { label: 'Total Interest Earned', value: formatCurrency(mat - p), highlight: true },
          { label: 'Effective APY (Quarterly)', value: formatPercent(apy, 2) },
        ],
      };
    },
  },
  {
    id: 'recurring-deposit',
    name: 'Recurring Deposit (RD) Calculator',
    shortName: 'Recurring Deposit',
    category: 'finance',
    template: 'financial',
    description: 'Calculate maturity value for monthly recurring deposits compounded quarterly.',
    keywords: ['rd', 'recurring deposit', 'monthly savings'],
    formula: 'Quarterly compounded installment sum',
    inputs: [
      { id: 'monthly', label: 'Monthly Deposit', type: 'number', defaultValue: 500, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Annual Rate', type: 'number', defaultValue: 6.5, unit: '%', halfWidth: true },
      { id: 'months', label: 'Tenure (Months)', type: 'number', defaultValue: 36, unit: 'mos', halfWidth: true },
    ],
    relatedIds: ['fixed-deposit', 'sip-calculator'],
    calculate: (inputs) => {
      const p = num(inputs.monthly), r = num(inputs.rate) / 100, n = Math.max(1, Math.round(num(inputs.months, 12)));
      let total = 0;
      for (let m = 0; m < n; m++) {
        const remYears = (n - m) / 12;
        total += p * Math.pow(1 + r / 4, 4 * remYears);
      }
      const invested = p * n;
      return {
        primaryLabel: 'RD Maturity Value',
        primaryValue: formatCurrency(total),
        breakdown: [
          { label: 'Total Deposited', value: formatCurrency(invested) },
          { label: 'Interest Earned', value: formatCurrency(total - invested), highlight: true },
        ],
      };
    },
  },
  {
    id: 'npv-calculator',
    name: 'Net Present Value (NPV)',
    shortName: 'NPV',
    category: 'finance',
    template: 'financial',
    description: 'Discount a sequence of future annual cash flows to today’s value to evaluate capital projects.',
    keywords: ['npv', 'dcf', 'cash flow', 'discount rate', 'capital budgeting'],
    formula: 'NPV = −C₀ + Σ Cₜ / (1 + r)ᵗ',
    inputs: [
      { id: 'initial', label: 'Initial Investment (C₀)', type: 'number', defaultValue: 100000, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Discount Rate (WACC)', type: 'number', defaultValue: 10, unit: '%', halfWidth: true },
      { id: 'flows', label: 'Annual Cash Flows (comma-separated)', type: 'text', defaultValue: '30000, 35000, 40000, 45000, 50000' },
    ],
    relatedIds: ['present-value', 'roi-calculator', 'payback-period'],
    calculate: (inputs) => {
      const c0 = num(inputs.initial), r = num(inputs.rate) / 100;
      const flows = parseNumberList(str(inputs.flows));
      if (flows.length === 0) return { primaryLabel: 'NPV', primaryValue: 'Invalid', breakdown: [], error: 'Enter at least one cash flow.' };
      const pvSum = flows.reduce((acc, cf, idx) => acc + cf / Math.pow(1 + r, idx + 1), 0);
      const npv = pvSum - c0;
      const pi = c0 > 0 ? pvSum / c0 : 0;
      return {
        primaryLabel: 'Net Present Value (NPV)',
        primaryValue: formatCurrency(npv),
        breakdown: [
          { label: 'Present Value of Inflows', value: formatCurrency(pvSum), highlight: true },
          { label: 'Profitability Index (PI)', value: formatNumber(pi, 3) },
          { label: 'Decision Signal', value: npv > 0 ? 'Value Accretive (NPV > 0)' : 'Below Hurdle Rate (NPV ≤ 0)' },
        ],
      };
    },
  },
  {
    id: 'present-value',
    name: 'Present Value (PV) Calculator',
    shortName: 'Present Value',
    category: 'finance',
    template: 'financial',
    description: 'Find the present discounted worth of a future lumpsum payout.',
    keywords: ['present value', 'pv', 'discounting', 'time value of money'],
    formula: 'PV = FV / (1 + r)ⁿ',
    inputs: [
      { id: 'fv', label: 'Future Value (FV)', type: 'number', defaultValue: 50000, unit: '$', halfWidth: true },
      { id: 'r', label: 'Discount Rate', type: 'number', defaultValue: 7, unit: '%', halfWidth: true },
      { id: 'n', label: 'Periods (Years)', type: 'number', defaultValue: 10, halfWidth: true },
    ],
    relatedIds: ['future-value', 'npv-calculator'],
    calculate: (inputs) => {
      const fv = num(inputs.fv), r = num(inputs.r) / 100, n = num(inputs.n);
      const pv = fv / Math.pow(1 + r, n);
      return {
        primaryLabel: 'Present Value (PV)',
        primaryValue: formatCurrency(pv),
        breakdown: [
          { label: 'Total Discount Amount', value: formatCurrency(fv - pv), highlight: true },
          { label: 'Discount Factor', value: formatNumber(1 / Math.pow(1 + r, n), 5) },
        ],
      };
    },
  },
  {
    id: 'future-value',
    name: 'Future Value (FV) of Annuity',
    shortName: 'Future Value',
    category: 'finance',
    template: 'financial',
    description: 'Calculate future value of an initial deposit plus periodic annual payments.',
    keywords: ['future value', 'fv', 'annuity', 'tvm'],
    formula: 'FV = PV(1+r)ⁿ + PMT × ((1+r)ⁿ − 1)/r',
    inputs: [
      { id: 'pv', label: 'Present Value (PV)', type: 'number', defaultValue: 5000, unit: '$', halfWidth: true },
      { id: 'pmt', label: 'Annual Payment (PMT)', type: 'number', defaultValue: 2400, unit: '$', halfWidth: true },
      { id: 'r', label: 'Interest Rate', type: 'number', defaultValue: 7.5, unit: '%', halfWidth: true },
      { id: 'n', label: 'Years (n)', type: 'number', defaultValue: 10, halfWidth: true },
    ],
    relatedIds: ['present-value', 'compound-interest'],
    calculate: (inputs) => {
      const pv = num(inputs.pv), pmt = num(inputs.pmt), r = num(inputs.r) / 100, n = num(inputs.n);
      const fv = pv * Math.pow(1 + r, n) + (r === 0 ? pmt * n : pmt * ((Math.pow(1 + r, n) - 1) / r));
      return {
        primaryLabel: 'Future Value (FV)',
        primaryValue: formatCurrency(fv),
        breakdown: [
          { label: 'Total Cash Put In', value: formatCurrency(pv + pmt * n) },
          { label: 'Interest Growth', value: formatCurrency(fv - (pv + pmt * n)), highlight: true },
        ],
      };
    },
  },
  {
    id: 'rule-of-72',
    name: 'Rule of 72 & Doubling Time',
    shortName: 'Rule of 72',
    category: 'finance',
    template: 'financial',
    description: 'Compare the classic Rule of 72 heuristic against exact logarithmic doubling and tripling times.',
    keywords: ['rule of 72', 'double money', 'compounding', 'doubling time'],
    formula: 'Exact Years = ln(2) / ln(1 + r)',
    inputs: [{ id: 'rate', label: 'Annual Growth Rate', type: 'number', defaultValue: 9, unit: '%', min: 0.1 }],
    relatedIds: ['cagr-calculator', 'compound-interest'],
    calculate: (inputs) => {
      const r = Math.max(0.01, num(inputs.rate));
      const approx = 72 / r;
      const exact = Math.log(2) / Math.log(1 + r / 100);
      const triple = Math.log(3) / Math.log(1 + r / 100);
      return {
        primaryLabel: 'Exact Doubling Time',
        primaryValue: `${formatNumber(exact, 2)} years`,
        breakdown: [
          { label: 'Rule of 72 Estimate', value: `${formatNumber(approx, 2)} years`, highlight: true },
          { label: 'Exact Tripling Time', value: `${formatNumber(triple, 2)} years` },
          { label: 'Estimation Error', value: `${formatNumber(Math.abs(approx - exact), 2)} yrs` },
        ],
      };
    },
  },
  {
    id: 'debt-to-income',
    name: 'Debt-to-Income (DTI) Ratio',
    shortName: 'DTI Ratio',
    category: 'finance',
    template: 'financial',
    description: 'Assess mortgage and lending eligibility by comparing monthly debt obligations to gross income.',
    keywords: ['dti', 'debt to income', 'mortgage qualification', 'lending'],
    formula: 'DTI = (Total Monthly Debt / Gross Monthly Income) × 100',
    inputs: [
      { id: 'income', label: 'Gross Monthly Income', type: 'number', defaultValue: 9500, unit: '$', halfWidth: true },
      { id: 'housing', label: 'Housing / Rent / Mortgage', type: 'number', defaultValue: 2200, unit: '$', halfWidth: true },
      { id: 'otherDebt', label: 'Other Monthly Debt (Auto, Cards)', type: 'number', defaultValue: 650, unit: '$', halfWidth: true },
    ],
    relatedIds: ['mortgage-calculator', 'credit-card-payoff'],
    calculate: (inputs) => {
      const inc = Math.max(1, num(inputs.income));
      const h = Math.max(0, num(inputs.housing));
      const o = Math.max(0, num(inputs.otherDebt));
      const frontEnd = (h / inc) * 100;
      const backEnd = ((h + o) / inc) * 100;
      const tier = backEnd <= 36 ? 'Healthy (≤ 36%)' : backEnd <= 43 ? 'Acceptable (36–43%)' : 'Elevated (> 43%)';
      return {
        primaryLabel: 'Back-End DTI Ratio',
        primaryValue: formatPercent(backEnd, 1),
        breakdown: [
          { label: 'Front-End (Housing) DTI', value: formatPercent(frontEnd, 1), highlight: true },
          { label: 'Total Monthly Debt', value: formatCurrency(h + o) },
          { label: 'Lending Profile', value: tier },
        ],
      };
    },
  },
  {
    id: 'emergency-fund',
    name: 'Emergency Fund Target',
    shortName: 'Emergency Fund',
    category: 'finance',
    template: 'financial',
    description: 'Calculate recommended liquid cash reserves and months needed to reach full coverage.',
    keywords: ['emergency fund', 'rainy day', 'savings', 'runway'],
    formula: 'Target = Essential Monthly Expenses × Coverage Months',
    inputs: [
      { id: 'expenses', label: 'Monthly Essential Expenses', type: 'number', defaultValue: 3800, unit: '$', halfWidth: true },
      { id: 'months', label: 'Target Coverage', type: 'number', defaultValue: 6, unit: 'mos', halfWidth: true },
      { id: 'current', label: 'Current Cash Saved', type: 'number', defaultValue: 9000, unit: '$', halfWidth: true },
      { id: 'monthlySave', label: 'Monthly Contribution', type: 'number', defaultValue: 750, unit: '$', halfWidth: true },
    ],
    relatedIds: ['compound-interest', 'debt-to-income'],
    calculate: (inputs) => {
      const exp = num(inputs.expenses), mos = num(inputs.months, 6), cur = num(inputs.current), save = num(inputs.monthlySave);
      const target = exp * mos;
      const gap = Math.max(0, target - cur);
      const monthsToGoal = save > 0 ? Math.ceil(gap / save) : Infinity;
      return {
        primaryLabel: `${mos}-Month Emergency Target`,
        primaryValue: formatCurrency(target),
        breakdown: [
          { label: 'Current Coverage', value: exp > 0 ? `${formatNumber(cur / exp, 1)} months` : '—', highlight: true },
          { label: 'Remaining Gap', value: formatCurrency(gap) },
          { label: 'Time to Reach Target', value: gap === 0 ? 'Fully Funded' : Number.isFinite(monthsToGoal) ? `${monthsToGoal} months` : '—' },
        ],
      };
    },
  },
  {
    id: 'dividend-yield',
    name: 'Dividend Yield & Income',
    shortName: 'Dividend Yield',
    category: 'finance',
    template: 'financial',
    description: 'Calculate annual dividend yield, passive income, and Yield-on-Cost for equity positions.',
    keywords: ['dividend', 'yield', 'stocks', 'passive income', 'payout'],
    formula: 'Yield = (Annual Dividend / Share Price) × 100',
    inputs: [
      { id: 'price', label: 'Current Share Price', type: 'number', defaultValue: 145, unit: '$', halfWidth: true },
      { id: 'dividend', label: 'Annual Dividend / Share', type: 'number', defaultValue: 4.8, unit: '$', halfWidth: true },
      { id: 'shares', label: 'Shares Owned', type: 'number', defaultValue: 200, halfWidth: true },
    ],
    relatedIds: ['bond-ytm', 'roi-calculator'],
    calculate: (inputs) => {
      const p = Math.max(0.01, num(inputs.price)), d = num(inputs.dividend), sh = num(inputs.shares);
      const yld = (d / p) * 100;
      const annual = d * sh;
      return {
        primaryLabel: 'Annual Dividend Yield',
        primaryValue: formatPercent(yld, 2),
        breakdown: [
          { label: 'Annual Dividend Income', value: formatCurrency(annual), highlight: true },
          { label: 'Quarterly Payout', value: formatCurrency(annual / 4) },
          { label: 'Position Value', value: formatCurrency(p * sh) },
        ],
      };
    },
  },
  {
    id: 'bond-ytm',
    name: 'Bond Yield to Maturity (YTM)',
    shortName: 'Bond YTM',
    category: 'finance',
    template: 'financial',
    description: 'Estimate approximate Yield to Maturity and current yield for fixed-income bonds.',
    keywords: ['bond', 'ytm', 'coupon', 'fixed income', 'yield'],
    formula: 'YTM ≈ [C + (F − P)/n] / [(F + P)/2]',
    inputs: [
      { id: 'face', label: 'Face / Par Value (F)', type: 'number', defaultValue: 1000, unit: '$', halfWidth: true },
      { id: 'price', label: 'Market Price (P)', type: 'number', defaultValue: 940, unit: '$', halfWidth: true },
      { id: 'couponRate', label: 'Annual Coupon Rate', type: 'number', defaultValue: 5, unit: '%', halfWidth: true },
      { id: 'years', label: 'Years to Maturity (n)', type: 'number', defaultValue: 8, unit: 'yrs', halfWidth: true },
    ],
    relatedIds: ['dividend-yield', 'present-value'],
    calculate: (inputs) => {
      const F = num(inputs.face), P = Math.max(0.01, num(inputs.price)), cRate = num(inputs.couponRate) / 100, n = Math.max(0.5, num(inputs.years));
      const C = F * cRate;
      const ytm = ((C + (F - P) / n) / ((F + P) / 2)) * 100;
      const currentYield = (C / P) * 100;
      return {
        primaryLabel: 'Approximate Yield to Maturity',
        primaryValue: formatPercent(ytm, 2),
        breakdown: [
          { label: 'Current Yield', value: formatPercent(currentYield, 2), highlight: true },
          { label: 'Annual Coupon Payment', value: formatCurrency(C) },
          { label: 'Bond Status', value: P < F ? 'Trading at Discount' : P > F ? 'Trading at Premium' : 'Trading at Par' },
        ],
      };
    },
  },
];
