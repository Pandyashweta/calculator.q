import type { CalculatorDefinition, CategoryId } from '../types/calculator';
import { BASIC_MATH_CALCULATORS } from './calculators/basicMath';
import { SCIENTIFIC_AND_ADVANCED_CALCULATORS } from './calculators/scientificAndAdvanced';
import { FINANCIAL_CALCULATORS } from './calculators/financial';
import { UNIT_CONVERTER_CALCULATORS } from './calculators/unitConverters';
import { DATETIME_AND_DEV_CALCULATORS } from './calculators/dateTimeAndDev';
import { STATISTICS_AND_GEOMETRY_CALCULATORS } from './calculators/statisticsAndGeometry';
import { HEALTH_AND_CONSTRUCTION_CALCULATORS } from './calculators/healthAndConstruction';
import { PHYSICS_AND_CHEMISTRY_CALCULATORS } from './calculators/physicsAndChemistry';
import { BUSINESS_AND_EDUCATION_CALCULATORS } from './calculators/businessAndEducation';
import { ASTRONOMY_AND_LIFESTYLE_CALCULATORS } from './calculators/astronomyAndLifestyle';
import { GAMING_MEDIA_AND_ADVANCED_CALCULATORS } from './calculators/gamingMediaAndAdvanced';
import { CATEGORIES, CATEGORY_MAP } from './categories';

export { CATEGORIES, CATEGORY_MAP };

export const ALL_CALCULATORS: CalculatorDefinition[] = [
  ...BASIC_MATH_CALCULATORS,
  ...SCIENTIFIC_AND_ADVANCED_CALCULATORS,
  ...FINANCIAL_CALCULATORS,
  ...DATETIME_AND_DEV_CALCULATORS,
  ...UNIT_CONVERTER_CALCULATORS,
  ...STATISTICS_AND_GEOMETRY_CALCULATORS,
  ...HEALTH_AND_CONSTRUCTION_CALCULATORS,
  ...PHYSICS_AND_CHEMISTRY_CALCULATORS,
  ...BUSINESS_AND_EDUCATION_CALCULATORS,
  ...ASTRONOMY_AND_LIFESTYLE_CALCULATORS,
  ...GAMING_MEDIA_AND_ADVANCED_CALCULATORS,
];

export const CALCULATOR_MAP: Record<string, CalculatorDefinition> = Object.fromEntries(
  ALL_CALCULATORS.map((calc) => [calc.id, calc])
);

export const CALCULATORS_BY_CATEGORY: Record<CategoryId, CalculatorDefinition[]> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = ALL_CALCULATORS.filter((c) => c.category === cat.id);
    return acc;
  },
  {} as Record<CategoryId, CalculatorDefinition[]>
);

export function getCalculatorById(id: string): CalculatorDefinition | undefined {
  return CALCULATOR_MAP[id];
}

export function searchCalculators(query: string, limit = 40): CalculatorDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_CALCULATORS.slice(0, limit);

  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = ALL_CALCULATORS.map((calc) => {
    const nameL = calc.name.toLowerCase();
    const descL = calc.description.toLowerCase();
    const catName = (CATEGORY_MAP[calc.category]?.name ?? '').toLowerCase();
    const kwL = calc.keywords.join(' ').toLowerCase();

    let score = 0;
    if (nameL === q) score += 120;
    else if (nameL.startsWith(q)) score += 80;
    else if (nameL.includes(q)) score += 50;

    if (kwL.includes(q)) score += 35;
    if (catName.includes(q)) score += 20;
    if (descL.includes(q)) score += 12;

    let matchedAll = true;
    for (const tok of tokens) {
      const hit =
        nameL.includes(tok) || kwL.includes(tok) || descL.includes(tok) || catName.includes(tok);
      if (hit) {
        score += nameL.includes(tok) ? 18 : kwL.includes(tok) ? 12 : 6;
      } else {
        matchedAll = false;
      }
    }

    if (!matchedAll) score = Math.floor(score * 0.25);
    return { calc, score };
  })
    .filter((item) => item.score > 10)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.calc);
}

export const POPULAR_CALCULATOR_IDS = [
  'standard-calculator',
  'scientific-calculator',
  'loan-emi',
  'compound-interest',
  'percentage-calculator',
  'length-converter',
  'currency-converter',
  'graphing-calculator',
  'programmer-calculator',
  'bmi-calculator',
  'date-difference',
  'descriptive-statistics',
];
