export type CategoryId =
  | 'basic'
  | 'scientific'
  | 'advanced-math'
  | 'finance'
  | 'datetime'
  | 'units'
  | 'programming'
  | 'statistics'
  | 'geometry'
  | 'health'
  | 'construction'
  | 'physics'
  | 'chemistry'
  | 'business'
  | 'education'
  | 'astronomy'
  | 'lifestyle'
  | 'gaming'
  | 'media'
  | 'advanced';

export type CalculatorTemplate =
  | 'standard'
  | 'scientific'
  | 'formula'
  | 'financial'
  | 'converter'
  | 'statistics'
  | 'datetime'
  | 'programmer'
  | 'geometry'
  | 'graphing'
  | 'equation';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  dotColor: string;
}

export type InputFieldType = 'number' | 'select' | 'text' | 'textarea' | 'date' | 'time' | 'toggle';

export interface SelectOption {
  label: string;
  value: string;
}

export interface InputFieldDef {
  id: string;
  label: string;
  type: InputFieldType;
  defaultValue: string | number | boolean;
  unit?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number | 'any';
  options?: SelectOption[];
  helpText?: string;
  halfWidth?: boolean;
}

export interface ResultBreakdownItem {
  label: string;
  value: string;
  unit?: string;
  highlight?: boolean;
  subtext?: string;
}

export interface ChartSegment {
  label: string;
  value: number;
  color: string;
}

export interface CalculationOutput {
  primaryLabel: string;
  primaryValue: string;
  primaryUnit?: string;
  secondaryText?: string;
  breakdown: ResultBreakdownItem[];
  steps?: string[];
  formulaUsed?: string;
  chartSegments?: ChartSegment[];
  error?: string;
}

export interface CalculatorPreset {
  label: string;
  values: Record<string, string | number | boolean>;
}

export interface UnitOption {
  id: string;
  label: string;
  symbol: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

export interface CalculatorDefinition {
  id: string;
  name: string;
  shortName?: string;
  category: CategoryId;
  template: CalculatorTemplate;
  description: string;
  keywords: string[];
  formula?: string;
  formulaDescription?: string;
  inputs?: InputFieldDef[];
  units?: UnitOption[];
  defaultFromUnit?: string;
  defaultToUnit?: string;
  defaultUnitValue?: number;
  presets?: CalculatorPreset[];
  relatedIds?: string[];
  calculate?: (
    inputs: Record<string, string | number | boolean>,
    options: { angleMode: 'DEG' | 'RAD'; precision: number }
  ) => CalculationOutput;
}

export interface HistoryEntry {
  id: string;
  calculatorId: string;
  calculatorName: string;
  expression: string;
  result: string;
  timestamp: number;
  inputs?: Record<string, string | number | boolean>;
  details?: ResultBreakdownItem[];
}

export interface SavedCalculation {
  id: string;
  title: string;
  note?: string;
  calculatorId: string;
  calculatorName: string;
  expression: string;
  result: string;
  inputs?: Record<string, string | number | boolean>;
  breakdown?: ResultBreakdownItem[];
  createdAt: number;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  angleMode: 'DEG' | 'RAD';
  precision: number;
  thousandsSeparator: boolean;
  scientificThreshold: number;
  compactMode: boolean;
}

export type WorkspaceView =
  | { type: 'overview' }
  | { type: 'universal' }
  | { type: 'history' }
  | { type: 'favorites' }
  | { type: 'saved' }
  | { type: 'category'; categoryId: CategoryId }
  | { type: 'calculator'; calculatorId: string };
