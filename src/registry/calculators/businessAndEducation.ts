import type { CalculatorDefinition } from '../../types/calculator';
import { formatCurrency, formatNumber, formatPercent, num, parseNumberList, str } from '../../utils/format';

export const BUSINESS_AND_EDUCATION_CALCULATORS: CalculatorDefinition[] = [
  // ===================== BUSINESS & COMMERCE (14) =====================
  {
    id: 'break-even',
    name: 'Break-Even Point Analysis',
    shortName: 'Break-Even',
    category: 'business',
    template: 'financial',
    description: 'Determine minimum unit sales and revenue needed to cover fixed and variable costs.',
    keywords: ['break even', 'fixed costs', 'contribution margin', 'profitability', 'units'],
    formula: 'BEP Units = Fixed Costs / (Price − Variable Cost)',
    inputs: [
      { id: 'fixed', label: 'Monthly Fixed Costs', type: 'number', defaultValue: 24000, unit: '$', halfWidth: true },
      { id: 'price', label: 'Selling Price per Unit', type: 'number', defaultValue: 80, unit: '$', halfWidth: true },
      { id: 'varCost', label: 'Variable Cost per Unit', type: 'number', defaultValue: 32, unit: '$', halfWidth: true },
    ],
    relatedIds: ['profit-margin', 'saas-burn-rate', 'eoq-inventory'],
    calculate: (inputs) => {
      const f = num(inputs.fixed), p = num(inputs.price), v = num(inputs.varCost);
      const cm = p - v;
      if (cm <= 0) return { primaryLabel: 'Break-Even Units', primaryValue: 'Unprofitable', breakdown: [], error: 'Selling price must exceed variable cost.' };
      const units = Math.ceil(f / cm);
      const rev = units * p;
      return {
        primaryLabel: 'Break-Even Sales Volume',
        primaryValue: `${formatNumber(units, 0)} units`,
        breakdown: [
          { label: 'Break-Even Revenue', value: formatCurrency(rev), highlight: true },
          { label: 'Contribution Margin / Unit', value: formatCurrency(cm) },
          { label: 'Contribution Margin Ratio', value: formatPercent((cm / p) * 100, 1) },
        ],
      };
    },
  },
  {
    id: 'profit-margin',
    name: 'Gross, Operating & Net Profit Margin',
    shortName: 'Profit Margin',
    category: 'business',
    template: 'financial',
    description: 'Compute gross profit, EBITDA/operating margin, and bottom-line net margin from revenue and costs.',
    keywords: ['profit margin', 'gross margin', 'net margin', 'ebitda', 'p&l'],
    formula: 'Net Margin = (Revenue − COGS − OpEx − Tax) / Revenue',
    inputs: [
      { id: 'rev', label: 'Total Revenue', type: 'number', defaultValue: 185000, unit: '$', halfWidth: true },
      { id: 'cogs', label: 'Cost of Goods Sold (COGS)', type: 'number', defaultValue: 68000, unit: '$', halfWidth: true },
      { id: 'opex', label: 'Operating Expenses (OpEx)', type: 'number', defaultValue: 62000, unit: '$', halfWidth: true },
      { id: 'taxRate', label: 'Effective Tax Rate', type: 'number', defaultValue: 21, unit: '%', halfWidth: true },
    ],
    relatedIds: ['markup-margin', 'break-even', 'sales-tax-vat'],
    calculate: (inputs) => {
      const rev = Math.max(1, num(inputs.rev)), cogs = num(inputs.cogs), opex = num(inputs.opex), tax = num(inputs.taxRate) / 100;
      const gross = rev - cogs;
      const ebit = gross - opex;
      const net = ebit > 0 ? ebit * (1 - tax) : ebit;
      return {
        primaryLabel: 'Net Profit Margin',
        primaryValue: formatPercent((net / rev) * 100, 2),
        breakdown: [
          { label: 'Gross Profit Margin', value: `${formatPercent((gross / rev) * 100, 1)} (${formatCurrency(gross)})`, highlight: true },
          { label: 'Operating Margin (EBIT)', value: `${formatPercent((ebit / rev) * 100, 1)} (${formatCurrency(ebit)})` },
          { label: 'Net Income', value: formatCurrency(net) },
        ],
      };
    },
  },
  {
    id: 'saas-cac',
    name: 'Customer Acquisition Cost (CAC)',
    shortName: 'CAC & Payback',
    category: 'business',
    template: 'financial',
    description: 'Evaluate blended CAC and CAC payback period in months from marketing spend and new accounts.',
    keywords: ['cac', 'saas', 'acquisition', 'payback', 'marketing'],
    formula: 'CAC = Total Sales & Marketing Spend / New Customers',
    inputs: [
      { id: 'spend', label: 'Sales & Marketing Spend', type: 'number', defaultValue: 48000, unit: '$', halfWidth: true },
      { id: 'newCust', label: 'New Customers Acquired', type: 'number', defaultValue: 120, min: 1, halfWidth: true },
      { id: 'arpa', label: 'Monthly ARPA', type: 'number', defaultValue: 99, unit: '$/mo', halfWidth: true },
      { id: 'gm', label: 'Gross Margin %', type: 'number', defaultValue: 82, unit: '%', halfWidth: true },
    ],
    relatedIds: ['saas-ltv', 'saas-churn', 'saas-burn-rate'],
    calculate: (inputs) => {
      const cac = num(inputs.spend) / Math.max(1, num(inputs.newCust));
      const monthlyGm = num(inputs.arpa) * (num(inputs.gm) / 100);
      const payback = monthlyGm > 0 ? cac / monthlyGm : Infinity;
      return {
        primaryLabel: 'Customer Acquisition Cost (CAC)',
        primaryValue: formatCurrency(cac),
        breakdown: [
          { label: 'CAC Payback Period', value: Number.isFinite(payback) ? `${formatNumber(payback, 1)} months` : '—', highlight: true },
          { label: 'Gross Margin per Customer/mo', value: formatCurrency(monthlyGm) },
        ],
      };
    },
  },
  {
    id: 'saas-ltv',
    name: 'Customer Lifetime Value (LTV : CAC)',
    shortName: 'SaaS LTV',
    category: 'business',
    template: 'financial',
    description: 'Calculate gross-margin-adjusted LTV, average customer lifespan, and LTV:CAC health ratio.',
    keywords: ['ltv', 'clv', 'lifetime value', 'saas', 'churn', 'ratio'],
    formula: 'LTV = (ARPA × GrossMargin) / MonthlyChurn',
    inputs: [
      { id: 'arpa', label: 'Monthly Revenue / Account', type: 'number', defaultValue: 149, unit: '$', halfWidth: true },
      { id: 'gm', label: 'Gross Margin', type: 'number', defaultValue: 80, unit: '%', halfWidth: true },
      { id: 'churn', label: 'Monthly Logo Churn', type: 'number', defaultValue: 2.5, unit: '%', halfWidth: true },
      { id: 'cac', label: 'Blended CAC', type: 'number', defaultValue: 1200, unit: '$', halfWidth: true },
    ],
    relatedIds: ['saas-cac', 'saas-churn'],
    calculate: (inputs) => {
      const churn = Math.max(0.0001, num(inputs.churn) / 100);
      const ltv = (num(inputs.arpa) * (num(inputs.gm) / 100)) / churn;
      const ratio = num(inputs.cac) > 0 ? ltv / num(inputs.cac) : 0;
      return {
        primaryLabel: 'Customer Lifetime Value (LTV)',
        primaryValue: formatCurrency(ltv),
        breakdown: [
          { label: 'LTV : CAC Ratio', value: `${formatNumber(ratio, 2)} : 1`, highlight: true },
          { label: 'Average Customer Lifespan', value: `${formatNumber(1 / churn, 1)} months` },
          { label: 'Benchmark (≥ 3:1 Healthy)', value: ratio >= 3 ? 'Healthy Unit Economics' : 'Optimize Retention or CAC' },
        ],
      };
    },
  },
  {
    id: 'saas-churn',
    name: 'Monthly vs Annualized Churn & Retention',
    shortName: 'Churn & MRR',
    category: 'business',
    template: 'financial',
    description: 'Compound monthly customer churn into annualized churn and project 12-month retained ARR.',
    keywords: ['churn', 'retention', 'mrr', 'arr', 'saas'],
    formula: 'Annual Churn = 1 − (1 − MonthlyChurn)¹²',
    inputs: [
      { id: 'mrr', label: 'Starting MRR', type: 'number', defaultValue: 50000, unit: '$', halfWidth: true },
      { id: 'mChurn', label: 'Monthly Churn Rate', type: 'number', defaultValue: 3, unit: '%', halfWidth: true },
    ],
    relatedIds: ['saas-ltv', 'saas-burn-rate'],
    calculate: (inputs) => {
      const mrr = num(inputs.mrr), c = num(inputs.mChurn) / 100;
      const annRet = Math.pow(1 - c, 12);
      const annChurn = (1 - annRet) * 100;
      return {
        primaryLabel: 'Annualized Compounded Churn',
        primaryValue: formatPercent(annChurn, 2),
        breakdown: [
          { label: '12-Month Retention Rate', value: formatPercent(annRet * 100, 2), highlight: true },
          { label: 'Cohort MRR After 12 Months', value: formatCurrency(mrr * annRet) },
          { label: 'Current ARR Run-Rate', value: formatCurrency(mrr * 12) },
        ],
      };
    },
  },
  {
    id: 'saas-burn-rate',
    name: 'Startup Burn Rate & Cash Runway',
    shortName: 'Cash Runway',
    category: 'business',
    template: 'financial',
    description: 'Compute net monthly burn rate, remaining runway in months, and estimated zero-cash date.',
    keywords: ['burn rate', 'runway', 'startup', 'cash', 'treasury'],
    formula: 'Runway = Cash Balance / (Monthly Spend − Monthly Revenue)',
    inputs: [
      { id: 'cash', label: 'Current Cash Balance', type: 'number', defaultValue: 1250000, unit: '$', halfWidth: true },
      { id: 'rev', label: 'Monthly Cash Revenue', type: 'number', defaultValue: 45000, unit: '$', halfWidth: true },
      { id: 'spend', label: 'Monthly Gross Expenses', type: 'number', defaultValue: 115000, unit: '$', halfWidth: true },
    ],
    relatedIds: ['break-even', 'saas-cac'],
    calculate: (inputs) => {
      const netBurn = num(inputs.spend) - num(inputs.rev);
      if (netBurn <= 0) {
        return { primaryLabel: 'Cash Runway', primaryValue: 'Cash-Flow Positive', breakdown: [{ label: 'Monthly Net Surplus', value: formatCurrency(-netBurn), highlight: true }] };
      }
      const months = num(inputs.cash) / netBurn;
      return {
        primaryLabel: 'Estimated Cash Runway',
        primaryValue: `${formatNumber(months, 1)} months`,
        breakdown: [
          { label: 'Net Monthly Burn', value: formatCurrency(netBurn), highlight: true },
          { label: 'Runway in Years', value: `${formatNumber(months / 12, 2)} years` },
        ],
      };
    },
  },
  {
    id: 'hourly-to-salary',
    name: 'Hourly Wage ↔ Annual Salary',
    shortName: 'Salary Convert',
    category: 'business',
    template: 'financial',
    description: 'Convert hourly consulting or payroll rates to daily, weekly, monthly, and annual compensation.',
    keywords: ['salary', 'hourly', 'wage', 'annual', 'freelance', 'rate'],
    formula: 'Annual = Hourly × Hours/Week × Weeks/Year',
    inputs: [
      { id: 'hourly', label: 'Hourly Rate', type: 'number', defaultValue: 65, unit: '$/hr', halfWidth: true },
      { id: 'hoursWk', label: 'Hours per Week', type: 'number', defaultValue: 40, halfWidth: true },
      { id: 'weeksYr', label: 'Paid Weeks per Year', type: 'number', defaultValue: 52, halfWidth: true },
    ],
    relatedIds: ['work-hours', 'commission-calculator'],
    calculate: (inputs) => {
      const annual = num(inputs.hourly) * num(inputs.hoursWk) * num(inputs.weeksYr);
      return {
        primaryLabel: 'Gross Annual Salary',
        primaryValue: formatCurrency(annual),
        breakdown: [
          { label: 'Monthly Gross', value: formatCurrency(annual / 12), highlight: true },
          { label: 'Bi-Weekly Paycheck', value: formatCurrency(annual / 26) },
          { label: 'Daily Rate (8h)', value: formatCurrency(num(inputs.hourly) * 8) },
        ],
      };
    },
  },
  {
    id: 'sales-tax-vat',
    name: 'Sales Tax / VAT / GST Calculator',
    shortName: 'Tax / VAT / GST',
    category: 'business',
    template: 'financial',
    description: 'Add tax to net amounts OR extract inclusive VAT/GST backwards from gross receipts.',
    keywords: ['vat', 'gst', 'sales tax', 'reverse tax', 'invoice'],
    formula: 'Gross = Net × (1 + r),  Net = Gross / (1 + r)',
    inputs: [
      { id: 'amount', label: 'Amount', type: 'number', defaultValue: 1200, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Tax / VAT / GST Rate', type: 'number', defaultValue: 18, unit: '%', halfWidth: true },
      { id: 'mode', label: 'Calculation Mode', type: 'select', defaultValue: 'add', options: [{ label: 'Add Tax (Exclusive → Gross)', value: 'add' }, { label: 'Extract Tax (Inclusive → Net)', value: 'extract' }] },
    ],
    relatedIds: ['discount-calculator', 'profit-margin'],
    calculate: (inputs) => {
      const a = num(inputs.amount), r = num(inputs.rate) / 100;
      const isAdd = str(inputs.mode, 'add') === 'add';
      const net = isAdd ? a : a / (1 + r);
      const gross = isAdd ? a * (1 + r) : a;
      const tax = gross - net;
      return {
        primaryLabel: isAdd ? 'Total Including Tax' : 'Net Price Excluding Tax',
        primaryValue: formatCurrency(isAdd ? gross : net),
        breakdown: [
          { label: 'Tax Component', value: formatCurrency(tax), highlight: true },
          { label: isAdd ? 'Pre-Tax Subtotal' : 'Gross Total', value: formatCurrency(isAdd ? net : gross) },
        ],
      };
    },
  },
  {
    id: 'commission-calculator',
    name: 'Sales Commission & Quota Payout',
    shortName: 'Commission',
    category: 'business',
    template: 'financial',
    description: 'Compute total sales earnings combining base salary, commission rate, and accelerator bonus.',
    keywords: ['commission', 'sales', 'quota', 'ote', 'bonus'],
    formula: 'Earnings = Base + Sales × Rate',
    inputs: [
      { id: 'sales', label: 'Closed Sales Volume', type: 'number', defaultValue: 125000, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Commission Rate', type: 'number', defaultValue: 8, unit: '%', halfWidth: true },
      { id: 'base', label: 'Monthly Base Draw', type: 'number', defaultValue: 5000, unit: '$', halfWidth: true },
    ],
    relatedIds: ['hourly-to-salary', 'profit-margin'],
    calculate: (inputs) => {
      const comm = num(inputs.sales) * (num(inputs.rate) / 100);
      const total = comm + num(inputs.base);
      return {
        primaryLabel: 'Total Compensation',
        primaryValue: formatCurrency(total),
        breakdown: [
          { label: 'Commission Earned', value: formatCurrency(comm), highlight: true },
          { label: 'Variable Pay Share', value: total > 0 ? formatPercent((comm / total) * 100, 1) : '0%' },
        ],
      };
    },
  },
  {
    id: 'inventory-turnover',
    name: 'Inventory Turnover & Days on Hand',
    shortName: 'Inventory Turn',
    category: 'business',
    template: 'financial',
    description: 'Evaluate warehouse efficiency with annual inventory turnover ratio and Days Inventory Outstanding (DIO).',
    keywords: ['inventory', 'turnover', 'dio', 'supply chain', 'warehouse'],
    formula: 'Turnover = COGS / Avg Inventory,  DIO = 365 / Turnover',
    inputs: [
      { id: 'cogs', label: 'Annual COGS', type: 'number', defaultValue: 840000, unit: '$', halfWidth: true },
      { id: 'avgInv', label: 'Average Inventory Value', type: 'number', defaultValue: 140000, unit: '$', halfWidth: true },
    ],
    relatedIds: ['eoq-inventory', 'profit-margin'],
    calculate: (inputs) => {
      const turn = num(inputs.cogs) / Math.max(1, num(inputs.avgInv));
      const dio = turn > 0 ? 365 / turn : 0;
      return {
        primaryLabel: 'Inventory Turnover Ratio',
        primaryValue: `${formatNumber(turn, 2)}× / year`,
        breakdown: [{ label: 'Days Inventory Outstanding (DIO)', value: `${formatNumber(dio, 1)} days`, highlight: true }],
      };
    },
  },
  {
    id: 'eoq-inventory',
    name: 'Economic Order Quantity (EOQ)',
    shortName: 'EOQ Supply',
    category: 'business',
    template: 'financial',
    description: 'Minimize combined ordering and inventory holding costs using the Wilson EOQ formula.',
    keywords: ['eoq', 'wilson', 'ordering', 'supply chain', 'logistics'],
    formula: 'EOQ = √((2 × D × S) / H)',
    inputs: [
      { id: 'demand', label: 'Annual Demand (D)', type: 'number', defaultValue: 12000, unit: 'units', halfWidth: true },
      { id: 'orderCost', label: 'Fixed Cost per Order (S)', type: 'number', defaultValue: 150, unit: '$', halfWidth: true },
      { id: 'holdCost', label: 'Annual Holding Cost / Unit (H)', type: 'number', defaultValue: 4.5, unit: '$', halfWidth: true },
    ],
    relatedIds: ['inventory-turnover', 'break-even'],
    calculate: (inputs) => {
      const D = num(inputs.demand), S = num(inputs.orderCost), H = Math.max(0.01, num(inputs.holdCost));
      const eoq = Math.sqrt((2 * D * S) / H);
      const ordersYr = eoq > 0 ? D / eoq : 0;
      return {
        primaryLabel: 'Optimal Order Quantity (EOQ)',
        primaryValue: `${Math.round(eoq)} units / order`,
        breakdown: [
          { label: 'Optimal Orders per Year', value: formatNumber(ordersYr, 1), highlight: true },
          { label: 'Minimum Annual Inventory Cost', value: formatCurrency(Math.sqrt(2 * D * S * H)) },
        ],
      };
    },
  },
  {
    id: 'payback-period',
    name: 'Capital Payback Period',
    shortName: 'Payback Period',
    category: 'business',
    template: 'financial',
    description: 'Compute simple payback years and annual cash yield for equipment or project investments.',
    keywords: ['payback', 'capex', 'investment', 'recovery'],
    formula: 'Payback Years = Initial Outlay / Annual Cash Flow',
    inputs: [
      { id: 'cost', label: 'Initial CapEx Outlay', type: 'number', defaultValue: 75000, unit: '$', halfWidth: true },
      { id: 'annualCf', label: 'Annual Net Cash Inflow', type: 'number', defaultValue: 22500, unit: '$', halfWidth: true },
    ],
    relatedIds: ['npv-calculator', 'roi-calculator'],
    calculate: (inputs) => {
      const yrs = num(inputs.cost) / Math.max(0.01, num(inputs.annualCf));
      return {
        primaryLabel: 'Simple Payback Period',
        primaryValue: `${formatNumber(yrs, 2)} years`,
        breakdown: [
          { label: 'In Months', value: `${formatNumber(yrs * 12, 1)} months`, highlight: true },
          { label: 'Annual Cash Yield', value: formatPercent((num(inputs.annualCf) / Math.max(1, num(inputs.cost))) * 100, 1) },
        ],
      };
    },
  },
  {
    id: 'ab-test-lift',
    name: 'A/B Test Conversion Lift & Z-Test',
    shortName: 'A/B Test Lift',
    category: 'business',
    template: 'statistics',
    description: 'Compute relative conversion rate lift, pooled z-statistic, and two-sided statistical significance.',
    keywords: ['ab test', 'conversion', 'cro', 'experiment', 'significance', 'p-value'],
    formula: 'z = (p₂ − p₁) / √[p̂(1−p̂)(1/n₁ + 1/n₂)]',
    inputs: [
      { id: 'vA', label: 'Control Visitors (n₁)', type: 'number', defaultValue: 5000, halfWidth: true },
      { id: 'cA', label: 'Control Conversions', type: 'number', defaultValue: 210, halfWidth: true },
      { id: 'vB', label: 'Variant Visitors (n₂)', type: 'number', defaultValue: 5000, halfWidth: true },
      { id: 'cB', label: 'Variant Conversions', type: 'number', defaultValue: 258, halfWidth: true },
    ],
    relatedIds: ['sample-size', 'z-score'],
    calculate: (inputs) => {
      const n1 = Math.max(1, num(inputs.vA)), c1 = num(inputs.cA), n2 = Math.max(1, num(inputs.vB)), c2 = num(inputs.cB);
      const p1 = c1 / n1, p2 = c2 / n2;
      const lift = p1 > 0 ? ((p2 - p1) / p1) * 100 : 0;
      const pPool = (c1 + c2) / (n1 + n2);
      const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
      const z = se > 0 ? (p2 - p1) / se : 0;
      return {
        primaryLabel: 'Relative Conversion Lift',
        primaryValue: `${lift >= 0 ? '+' : ''}${formatPercent(lift, 2)}`,
        breakdown: [
          { label: 'Control vs Variant Rate', value: `${formatPercent(p1 * 100, 2)} → ${formatPercent(p2 * 100, 2)}`, highlight: true },
          { label: 'Z-Statistic', value: formatNumber(z, 3) },
          { label: '95% Significance (|z| ≥ 1.96)', value: Math.abs(z) >= 1.96 ? 'Statistically Significant' : 'Not Yet Significant' },
        ],
      };
    },
  },
  {
    id: 'cpm-cpc-roas',
    name: 'Ad Spend CPM, CPC & ROAS Calculator',
    shortName: 'Ad ROAS / CPM',
    category: 'business',
    template: 'financial',
    description: 'Compute Cost per Mille (CPM), Cost per Click (CPC), CTR, and Return on Ad Spend (ROAS).',
    keywords: ['roas', 'cpm', 'cpc', 'ctr', 'ads', 'marketing'],
    formula: 'ROAS = Revenue / Spend,  CPM = (Spend / Impressions) × 1000',
    inputs: [
      { id: 'spend', label: 'Ad Spend', type: 'number', defaultValue: 4500, unit: '$', halfWidth: true },
      { id: 'impr', label: 'Impressions', type: 'number', defaultValue: 320000, halfWidth: true },
      { id: 'clicks', label: 'Clicks', type: 'number', defaultValue: 6400, halfWidth: true },
      { id: 'revenue', label: 'Attributed Revenue', type: 'number', defaultValue: 18900, unit: '$', halfWidth: true },
    ],
    relatedIds: ['saas-cac', 'roi-calculator'],
    calculate: (inputs) => {
      const s = Math.max(0.01, num(inputs.spend)), imp = Math.max(1, num(inputs.impr)), cl = Math.max(1, num(inputs.clicks)), rev = num(inputs.revenue);
      return {
        primaryLabel: 'Return on Ad Spend (ROAS)',
        primaryValue: `${formatNumber(rev / s, 2)}× (${formatPercent((rev / s) * 100, 0)})`,
        breakdown: [
          { label: 'CPM (Cost per 1,000 Impr)', value: formatCurrency((s / imp) * 1000), highlight: true },
          { label: 'CPC (Cost per Click)', value: formatCurrency(s / cl) },
          { label: 'Click-Through Rate (CTR)', value: formatPercent((cl / imp) * 100, 2) },
        ],
      };
    },
  },

  // ===================== EDUCATION & ACADEMIC (10) =====================
  {
    id: 'gpa-calculator',
    name: 'Cumulative GPA Calculator (4.0 Scale)',
    shortName: 'GPA (4.0)',
    category: 'education',
    template: 'formula',
    description: 'Calculate semester and cumulative GPA combining existing transcript credits with current term grades.',
    keywords: ['gpa', 'college', 'grades', 'credits', 'academic', 'university'],
    formula: 'New GPA = (PrevGPA×PrevCr + TermPts) / (PrevCr + TermCr)',
    inputs: [
      { id: 'prevGpa', label: 'Previous Cumulative GPA', type: 'number', defaultValue: 3.55, max: 4, step: 0.01, halfWidth: true },
      { id: 'prevCr', label: 'Completed Credits', type: 'number', defaultValue: 60, halfWidth: true },
      { id: 'grades', label: 'Current Term Grade Points (e.g. 4.0, 3.7, 3.3, 4.0)', type: 'text', defaultValue: '4.0, 3.7, 3.3, 4.0' },
      { id: 'credits', label: 'Matching Course Credits', type: 'text', defaultValue: '4, 3, 3, 4' },
    ],
    relatedIds: ['weighted-grade', 'final-exam-score'],
    calculate: (inputs) => {
      const g = parseNumberList(str(inputs.grades)), c = parseNumberList(str(inputs.credits));
      const n = Math.min(g.length, c.length);
      const termCr = c.slice(0, n).reduce((a, b) => a + b, 0);
      const termPts = g.slice(0, n).reduce((a, v, i) => a + v * c[i], 0);
      const termGpa = termCr > 0 ? termPts / termCr : 0;
      const totalCr = num(inputs.prevCr) + termCr;
      const cumGpa = totalCr > 0 ? (num(inputs.prevGpa) * num(inputs.prevCr) + termPts) / totalCr : termGpa;
      return {
        primaryLabel: 'Updated Cumulative GPA',
        primaryValue: `${formatNumber(cumGpa, 3)} / 4.000`,
        breakdown: [
          { label: 'Current Term GPA', value: formatNumber(termGpa, 3), highlight: true },
          { label: 'Total Cumulative Credits', value: String(totalCr) },
        ],
      };
    },
  },
  {
    id: 'final-exam-score',
    name: 'Required Final Exam Score',
    shortName: 'Final Exam Need',
    category: 'education',
    template: 'formula',
    description: 'Find the exact score needed on your final exam to achieve a desired overall course grade.',
    keywords: ['final exam', 'grade needed', 'course grade', 'syllabus'],
    formula: 'Final = (Target − Current × (1 − w)) / w',
    inputs: [
      { id: 'current', label: 'Current Course Grade', type: 'number', defaultValue: 86.5, unit: '%', halfWidth: true },
      { id: 'target', label: 'Target Course Grade', type: 'number', defaultValue: 90, unit: '%', halfWidth: true },
      { id: 'weight', label: 'Final Exam Weight', type: 'number', defaultValue: 30, unit: '%', halfWidth: true },
    ],
    relatedIds: ['weighted-grade', 'gpa-calculator'],
    calculate: (inputs) => {
      const cur = num(inputs.current), tgt = num(inputs.target), w = Math.max(0.01, num(inputs.weight) / 100);
      const needed = (tgt - cur * (1 - w)) / w;
      const maxPossible = cur * (1 - w) + 100 * w;
      return {
        primaryLabel: 'Score Needed on Final Exam',
        primaryValue: formatPercent(needed, 2),
        breakdown: [
          { label: 'Feasibility', value: needed <= 100 ? (needed <= 0 ? 'Already Achieved!' : 'Achievable') : 'Exceeds 100% (Needs Extra Credit)', highlight: true },
          { label: 'Max Possible Course Grade (100% final)', value: formatPercent(maxPossible, 2) },
        ],
      };
    },
  },
  {
    id: 'weighted-grade',
    name: 'Weighted Course Grade',
    shortName: 'Course Grade',
    category: 'education',
    template: 'formula',
    description: 'Calculate overall syllabus percentage and letter grade from weighted assignment categories.',
    keywords: ['syllabus', 'weighted grade', 'letter grade', 'homework', 'exams'],
    formula: 'Overall = Σ(Scoreᵢ × Weightᵢ) / ΣWeightᵢ',
    inputs: [
      { id: 'scores', label: 'Category Scores (%)', type: 'text', defaultValue: '94, 86, 82, 91' },
      { id: 'weights', label: 'Category Weights (%)', type: 'text', defaultValue: '20, 30, 25, 25' },
    ],
    relatedIds: ['final-exam-score', 'gpa-calculator'],
    calculate: (inputs) => {
      const s = parseNumberList(str(inputs.scores)), w = parseNumberList(str(inputs.weights));
      const n = Math.min(s.length, w.length);
      const sumW = w.slice(0, n).reduce((a, b) => a + b, 0) || 1;
      const avg = s.slice(0, n).reduce((a, v, i) => a + v * w[i], 0) / sumW;
      const letter = avg >= 93 ? 'A' : avg >= 90 ? 'A−' : avg >= 87 ? 'B+' : avg >= 83 ? 'B' : avg >= 80 ? 'B−' : avg >= 70 ? 'C' : 'D/F';
      return {
        primaryLabel: 'Weighted Course Grade',
        primaryValue: `${formatPercent(avg, 2)} (${letter})`,
        breakdown: [{ label: 'Total Weight Accounted', value: formatPercent(sumW, 1), highlight: true }],
      };
    },
  },
  {
    id: 'reading-time',
    name: 'Reading & Speaking Time Estimator',
    shortName: 'Reading Time',
    category: 'education',
    template: 'formula',
    description: 'Estimate silent reading time and presentation speech duration from word count and WPM.',
    keywords: ['reading time', 'speech', 'words per minute', 'wpm', 'essay'],
    formula: 'Minutes = Words / WPM',
    inputs: [
      { id: 'words', label: 'Word Count', type: 'number', defaultValue: 2400, halfWidth: true },
      { id: 'wpm', label: 'Reading Speed', type: 'number', defaultValue: 230, unit: 'wpm', halfWidth: true },
    ],
    relatedIds: ['typing-speed', 'podcast-length'],
    calculate: (inputs) => {
      const w = num(inputs.words), r = Math.max(50, num(inputs.wpm, 230));
      const mins = w / r;
      const speechMins = w / 135;
      return {
        primaryLabel: 'Silent Reading Time',
        primaryValue: `${Math.floor(mins)}m ${Math.round((mins % 1) * 60)}s`,
        breakdown: [
          { label: 'Presentation Speaking Time (~135 wpm)', value: `${Math.floor(speechMins)}m ${Math.round((speechMins % 1) * 60)}s`, highlight: true },
          { label: 'Approx. Single-Spaced Pages', value: formatNumber(w / 500, 1) },
        ],
      };
    },
  },
  {
    id: 'typing-speed',
    name: 'Typing Speed (Gross / Net WPM)',
    shortName: 'Typing WPM',
    category: 'education',
    template: 'formula',
    description: 'Calculate standardized gross WPM, error-penalized net WPM, and accuracy rate.',
    keywords: ['typing', 'wpm', 'accuracy', 'keyboard'],
    formula: 'Net WPM = (Characters / 5 − Errors) / Minutes',
    inputs: [
      { id: 'chars', label: 'Total Characters Typed', type: 'number', defaultValue: 480, halfWidth: true },
      { id: 'errors', label: 'Uncorrected Errors', type: 'number', defaultValue: 4, halfWidth: true },
      { id: 'secs', label: 'Elapsed Time', type: 'number', defaultValue: 60, unit: 'sec', halfWidth: true },
    ],
    relatedIds: ['reading-time'],
    calculate: (inputs) => {
      const mins = Math.max(0.05, num(inputs.secs) / 60);
      const gross = (num(inputs.chars) / 5) / mins;
      const net = Math.max(0, gross - num(inputs.errors) / mins);
      const acc = num(inputs.chars) > 0 ? Math.max(0, ((num(inputs.chars) - num(inputs.errors)) / num(inputs.chars)) * 100) : 100;
      return {
        primaryLabel: 'Net Typing Speed',
        primaryValue: `${Math.round(net)} WPM`,
        breakdown: [
          { label: 'Gross WPM', value: `${Math.round(gross)} WPM`, highlight: true },
          { label: 'Accuracy', value: formatPercent(acc, 1) },
        ],
      };
    },
  },
  {
    id: 'attendance-percentage',
    name: 'Class Attendance & Margin Calculator',
    shortName: 'Attendance %',
    category: 'education',
    template: 'formula',
    description: 'Check current attendance percentage and how many classes you can miss or must attend to meet policy.',
    keywords: ['attendance', 'classes', 'minimum 75%', 'university'],
    formula: 'Attendance = Attended / Total × 100',
    inputs: [
      { id: 'attended', label: 'Classes Attended', type: 'number', defaultValue: 34, halfWidth: true },
      { id: 'total', label: 'Total Classes Held', type: 'number', defaultValue: 42, halfWidth: true },
      { id: 'target', label: 'Required Minimum', type: 'number', defaultValue: 75, unit: '%', halfWidth: true },
    ],
    relatedIds: ['gpa-calculator', 'study-planner'],
    calculate: (inputs) => {
      const att = num(inputs.attended), tot = Math.max(1, num(inputs.total)), req = num(inputs.target, 75) / 100;
      const pct = (att / tot) * 100;
      const canMiss = pct >= req * 100 ? Math.floor(att / req - tot) : 0;
      const mustAttend = pct < req * 100 ? Math.ceil((req * tot - att) / Math.max(0.01, 1 - req)) : 0;
      return {
        primaryLabel: 'Current Attendance',
        primaryValue: formatPercent(pct, 2),
        breakdown: [
          { label: pct >= req * 100 ? 'Safe Buffer (Can Miss)' : 'Consecutive Classes Needed', value: pct >= req * 100 ? `${canMiss} classes` : `${mustAttend} classes`, highlight: true },
        ],
      };
    },
  },
  {
    id: 'study-planner',
    name: 'Exam Study Pace & Daily Pages',
    shortName: 'Study Planner',
    category: 'education',
    template: 'formula',
    description: 'Break textbook chapters or syllabus topics into manageable daily study targets before exam day.',
    keywords: ['study', 'exam prep', 'pages per day', 'schedule'],
    formula: 'Daily Target = Remaining Units / Active Study Days',
    inputs: [
      { id: 'pages', label: 'Total Pages / Problems', type: 'number', defaultValue: 420, halfWidth: true },
      { id: 'days', label: 'Days Until Exam', type: 'number', defaultValue: 21, min: 1, halfWidth: true },
      { id: 'reviewDays', label: 'Final Review Buffer Days', type: 'number', defaultValue: 3, min: 0, halfWidth: true },
    ],
    relatedIds: ['reading-time', 'attendance-percentage'],
    calculate: (inputs) => {
      const active = Math.max(1, num(inputs.days) - num(inputs.reviewDays));
      const perDay = num(inputs.pages) / active;
      return {
        primaryLabel: 'Daily Study Target',
        primaryValue: `${formatNumber(perDay, 1)} pages / day`,
        breakdown: [
          { label: 'Active Learning Days', value: `${active} days`, highlight: true },
          { label: 'Weekly Pace', value: `${formatNumber(perDay * 7, 0)} pages / week` },
        ],
      };
    },
  },
  {
    id: 'curved-grade',
    name: 'Exam Grade Curve (Square-Root & Linear)',
    shortName: 'Grade Curve',
    category: 'education',
    template: 'formula',
    description: 'Compare classic square-root curving (10 × √score) against linear top-score scaling.',
    keywords: ['curve', 'exam curve', 'grading', 'square root curve'],
    formula: 'Sqrt Curve = 10 × √Score,  Linear = Score × (100 / Top)',
    inputs: [
      { id: 'raw', label: 'Raw Student Score', type: 'number', defaultValue: 68, unit: '%', halfWidth: true },
      { id: 'highest', label: 'Highest Class Score', type: 'number', defaultValue: 88, unit: '%', halfWidth: true },
    ],
    relatedIds: ['weighted-grade', 'percentile-rank'],
    calculate: (inputs) => {
      const raw = Math.max(0, num(inputs.raw)), hi = Math.max(1, num(inputs.highest));
      const sqrtCurve = Math.min(100, 10 * Math.sqrt(raw));
      const linear = Math.min(100, (raw / hi) * 100);
      return {
        primaryLabel: 'Square-Root Curved Score',
        primaryValue: formatPercent(sqrtCurve, 2),
        breakdown: [
          { label: 'Linear High-Score Scaling', value: formatPercent(linear, 2), highlight: true },
          { label: 'Flat Shift (+(100 − Top))', value: formatPercent(Math.min(100, raw + (100 - hi)), 2) },
        ],
      };
    },
  },
  {
    id: 'percentile-rank',
    name: 'Class Rank & Percentile Calculator',
    shortName: 'Percentile Rank',
    category: 'education',
    template: 'formula',
    description: 'Convert ordinal class or exam rank (e.g. #14 out of 350) into exact percentile standing.',
    keywords: ['rank', 'percentile', 'sat', 'gre', 'class standing'],
    formula: 'Percentile = ((N − Rank) / N) × 100',
    inputs: [
      { id: 'rank', label: 'Your Rank (1 = Top)', type: 'number', defaultValue: 14, min: 1, halfWidth: true },
      { id: 'total', label: 'Total Cohort Size (N)', type: 'number', defaultValue: 350, min: 1, halfWidth: true },
    ],
    relatedIds: ['z-score', 'gpa-calculator'],
    calculate: (inputs) => {
      const r = Math.max(1, num(inputs.rank)), n = Math.max(r, num(inputs.total));
      const pct = ((n - r) / n) * 100;
      const topPct = (r / n) * 100;
      return {
        primaryLabel: 'Percentile Standing',
        primaryValue: `${formatNumber(pct, 2)}th percentile`,
        breakdown: [{ label: 'Top Percentage Tier', value: `Top ${formatPercent(topPct, 2)}`, highlight: true }],
      };
    },
  },
  {
    id: 'text-density',
    name: 'Document Word, Character & Sentence Counter',
    shortName: 'Word Counter',
    category: 'education',
    template: 'formula',
    description: 'Inspect live word count, characters (with/without spaces), average word length, and sentence count.',
    keywords: ['word count', 'characters', 'essay', 'text stats'],
    formula: 'Lexical Token Analysis',
    inputs: [{ id: 'text', label: 'Paste Essay or Paragraph', type: 'textarea', defaultValue: 'Precision engineering demands clear instruments. Good calculators eliminate friction so attention stays on the problem.' }],
    relatedIds: ['reading-time', 'typing-speed'],
    calculate: (inputs) => {
      const t = str(inputs.text).trim();
      const words = t ? t.split(/\s+/).length : 0;
      const chars = t.length;
      const noSpace = t.replace(/\s+/g, '').length;
      const sentences = t ? (t.match(/[.!?]+/g)?.length || 1) : 0;
      return {
        primaryLabel: 'Word Count',
        primaryValue: `${words} words`,
        breakdown: [
          { label: 'Characters (with spaces)', value: String(chars), highlight: true },
          { label: 'Characters (no spaces)', value: String(noSpace) },
          { label: 'Sentences', value: String(sentences) },
          { label: 'Avg Word Length', value: words > 0 ? `${formatNumber(noSpace / words, 2)} chars` : '0' },
        ],
      };
    },
  },
];
