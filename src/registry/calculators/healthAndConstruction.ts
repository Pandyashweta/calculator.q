import type { CalculatorDefinition } from '../../types/calculator';
import { formatNumber, formatPercent, num, str } from '../../utils/format';

export const HEALTH_AND_CONSTRUCTION_CALCULATORS: CalculatorDefinition[] = [
  // ===================== HEALTH & FITNESS (14) =====================
  {
    id: 'bmi-calculator',
    name: 'BMI & Healthy Weight Range',
    shortName: 'BMI',
    category: 'health',
    template: 'formula',
    description: 'Compute Body Mass Index, WHO classification, Ponderal Index, and healthy weight range for height.',
    keywords: ['bmi', 'body mass index', 'weight', 'height', 'health', 'obesity'],
    formula: 'BMI = Weight (kg) / Height (m)²',
    inputs: [
      { id: 'weightKg', label: 'Weight', type: 'number', defaultValue: 72, unit: 'kg', halfWidth: true },
      { id: 'heightCm', label: 'Height', type: 'number', defaultValue: 176, unit: 'cm', halfWidth: true },
    ],
    relatedIds: ['bmr-tdee', 'body-fat-navy', 'ideal-body-weight'],
    calculate: (inputs) => {
      const w = Math.max(1, num(inputs.weightKg)), hM = Math.max(0.5, num(inputs.heightCm) / 100);
      const bmi = w / (hM * hM);
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal Weight' : bmi < 30 ? 'Overweight' : 'Obese';
      const minHealthy = 18.5 * hM * hM;
      const maxHealthy = 24.9 * hM * hM;
      return {
        primaryLabel: 'Body Mass Index (BMI)',
        primaryValue: `${formatNumber(bmi, 1)} kg/m²`,
        breakdown: [
          { label: 'WHO Classification', value: cat, highlight: true },
          { label: 'Healthy Weight Range', value: `${formatNumber(minHealthy, 1)} – ${formatNumber(maxHealthy, 1)} kg` },
          { label: 'BMI Prime (BMI / 25)', value: formatNumber(bmi / 25, 2) },
        ],
      };
    },
  },
  {
    id: 'bmr-tdee',
    name: 'BMR & Daily Calorie Needs (TDEE)',
    shortName: 'BMR & TDEE',
    category: 'health',
    template: 'formula',
    description: 'Estimate Basal Metabolic Rate (Mifflin-St Jeor) and Total Daily Energy Expenditure by activity tier.',
    keywords: ['bmr', 'tdee', 'calories', 'metabolism', 'weight loss', 'mifflin'],
    formula: 'Mifflin-St Jeor: 10W + 6.25H − 5A + s',
    inputs: [
      {
        id: 'sex',
        label: 'Biological Sex',
        type: 'select',
        defaultValue: 'male',
        halfWidth: true,
        options: [
          { label: 'Male', value: 'male' },
          { label: 'Female', value: 'female' },
        ],
      },
      { id: 'age', label: 'Age', type: 'number', defaultValue: 30, unit: 'yrs', halfWidth: true },
      { id: 'weight', label: 'Weight', type: 'number', defaultValue: 75, unit: 'kg', halfWidth: true },
      { id: 'height', label: 'Height', type: 'number', defaultValue: 178, unit: 'cm', halfWidth: true },
      {
        id: 'activity',
        label: 'Activity Level',
        type: 'select',
        defaultValue: '1.55',
        options: [
          { label: 'Sedentary (1.2×)', value: '1.2' },
          { label: 'Lightly Active (1.375×)', value: '1.375' },
          { label: 'Moderately Active (1.55×)', value: '1.55' },
          { label: 'Very Active (1.725×)', value: '1.725' },
          { label: 'Athlete (1.9×)', value: '1.9' },
        ],
      },
    ],
    relatedIds: ['macro-split', 'bmi-calculator', 'calories-burned'],
    calculate: (inputs) => {
      const sex = str(inputs.sex, 'male');
      const bmr = 10 * num(inputs.weight) + 6.25 * num(inputs.height) - 5 * num(inputs.age) + (sex === 'male' ? 5 : -161);
      const tdee = bmr * num(inputs.activity, 1.55);
      return {
        primaryLabel: 'Maintenance Calories (TDEE)',
        primaryValue: `${Math.round(tdee)} kcal/day`,
        breakdown: [
          { label: 'Basal Metabolic Rate (BMR)', value: `${Math.round(bmr)} kcal/day`, highlight: true },
          { label: 'Mild Deficit (−300 kcal)', value: `${Math.round(tdee - 300)} kcal/day` },
          { label: 'Weight Loss (−500 kcal)', value: `${Math.round(tdee - 500)} kcal/day` },
          { label: 'Lean Surplus (+300 kcal)', value: `${Math.round(tdee + 300)} kcal/day` },
        ],
      };
    },
  },
  {
    id: 'body-fat-navy',
    name: 'Body Fat Percentage (US Navy Method)',
    shortName: 'Body Fat %',
    category: 'health',
    template: 'formula',
    description: 'Estimate body fat percentage, fat mass, and lean body mass from waist, neck, and height measurements.',
    keywords: ['body fat', 'navy method', 'lean mass', 'composition'],
    formula: 'US Navy Circumference Equation',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', defaultValue: 'male', halfWidth: true, options: [{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }] },
      { id: 'weight', label: 'Weight', type: 'number', defaultValue: 78, unit: 'kg', halfWidth: true },
      { id: 'height', label: 'Height', type: 'number', defaultValue: 178, unit: 'cm', halfWidth: true },
      { id: 'waist', label: 'Waist', type: 'number', defaultValue: 84, unit: 'cm', halfWidth: true },
      { id: 'neck', label: 'Neck', type: 'number', defaultValue: 38, unit: 'cm', halfWidth: true },
      { id: 'hip', label: 'Hip (Female only)', type: 'number', defaultValue: 96, unit: 'cm', halfWidth: true },
    ],
    relatedIds: ['lean-body-mass', 'bmi-calculator'],
    calculate: (inputs) => {
      const sex = str(inputs.sex, 'male');
      const h = num(inputs.height), w = num(inputs.waist), n = num(inputs.neck), hip = num(inputs.hip), mass = num(inputs.weight);
      let bf = 0;
      if (sex === 'male') {
        if (w <= n) return { primaryLabel: 'Body Fat %', primaryValue: 'Invalid', breakdown: [], error: 'Waist must exceed neck circumference.' };
        bf = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
      } else {
        bf = 495 / (1.29579 - 0.35004 * Math.log10(w + hip - n) + 0.22100 * Math.log10(h)) - 450;
      }
      bf = Math.max(2, Math.min(60, bf));
      const fatMass = mass * (bf / 100);
      return {
        primaryLabel: 'Estimated Body Fat',
        primaryValue: formatPercent(bf, 1),
        breakdown: [
          { label: 'Lean Body Mass', value: `${formatNumber(mass - fatMass, 1)} kg`, highlight: true },
          { label: 'Fat Mass', value: `${formatNumber(fatMass, 1)} kg` },
        ],
      };
    },
  },
  {
    id: 'ideal-body-weight',
    name: 'Ideal Body Weight (Devine & Robinson)',
    shortName: 'Ideal Weight',
    category: 'health',
    template: 'formula',
    description: 'Compare clinical Devine, Robinson, and Miller ideal weight formulas for adult height.',
    keywords: ['ideal weight', 'devine', 'robinson', 'clinical'],
    formula: 'Devine: 50 kg (M) / 45.5 kg (F) + 2.3 kg per inch > 5ft',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', defaultValue: 'male', halfWidth: true, options: [{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }] },
      { id: 'heightCm', label: 'Height', type: 'number', defaultValue: 175, unit: 'cm', halfWidth: true },
    ],
    relatedIds: ['bmi-calculator', 'lean-body-mass'],
    calculate: (inputs) => {
      const m = str(inputs.sex, 'male') === 'male';
      const inchesOver5ft = Math.max(0, num(inputs.heightCm) / 2.54 - 60);
      const devine = (m ? 50 : 45.5) + 2.3 * inchesOver5ft;
      const robinson = (m ? 52 : 49) + (m ? 1.9 : 1.7) * inchesOver5ft;
      const miller = (m ? 56.2 : 53.1) + (m ? 1.41 : 1.36) * inchesOver5ft;
      return {
        primaryLabel: 'Devine Ideal Weight',
        primaryValue: `${formatNumber(devine, 1)} kg (${formatNumber(devine * 2.20462, 1)} lb)`,
        breakdown: [
          { label: 'Robinson Formula', value: `${formatNumber(robinson, 1)} kg`, highlight: true },
          { label: 'Miller Formula', value: `${formatNumber(miller, 1)} kg` },
        ],
      };
    },
  },
  {
    id: 'macro-split',
    name: 'Macronutrient Split Planner',
    shortName: 'Macros',
    category: 'health',
    template: 'formula',
    description: 'Convert daily calorie targets into exact grams of protein, carbohydrates, and dietary fat.',
    keywords: ['macros', 'protein', 'carbs', 'fat', 'nutrition', 'diet'],
    formula: 'Protein & Carbs = 4 kcal/g,  Fat = 9 kcal/g',
    inputs: [
      { id: 'calories', label: 'Daily Calories', type: 'number', defaultValue: 2200, unit: 'kcal', halfWidth: true },
      { id: 'proteinPct', label: 'Protein %', type: 'number', defaultValue: 30, unit: '%', halfWidth: true },
      { id: 'carbPct', label: 'Carbs %', type: 'number', defaultValue: 40, unit: '%', halfWidth: true },
      { id: 'fatPct', label: 'Fat %', type: 'number', defaultValue: 30, unit: '%', halfWidth: true },
    ],
    relatedIds: ['bmr-tdee', 'water-intake'],
    calculate: (inputs) => {
      const cal = num(inputs.calories);
      const p = num(inputs.proteinPct), c = num(inputs.carbPct), f = num(inputs.fatPct);
      const tot = p + c + f || 100;
      const pG = (cal * (p / tot)) / 4;
      const cG = (cal * (c / tot)) / 4;
      const fG = (cal * (f / tot)) / 9;
      return {
        primaryLabel: 'Daily Macro Targets',
        primaryValue: `${Math.round(pG)}g P · ${Math.round(cG)}g C · ${Math.round(fG)}g F`,
        breakdown: [
          { label: 'Protein (4 kcal/g)', value: `${Math.round(pG)} g (${Math.round(pG * 4)} kcal)`, highlight: true },
          { label: 'Carbohydrates (4 kcal/g)', value: `${Math.round(cG)} g (${Math.round(cG * 4)} kcal)` },
          { label: 'Fats (9 kcal/g)', value: `${Math.round(fG)} g (${Math.round(fG * 9)} kcal)` },
        ],
      };
    },
  },
  {
    id: 'heart-rate-zones',
    name: 'Target Heart Rate Zones (Karvonen)',
    shortName: 'HR Zones',
    category: 'health',
    template: 'formula',
    description: 'Compute Max HR and Zones 1–5 training bands using the Karvonen Heart Rate Reserve method.',
    keywords: ['heart rate', 'karvonen', 'zone 2', 'cardio', 'bpm', 'vo2'],
    formula: 'Target HR = Resting + % × (MaxHR − Resting)',
    inputs: [
      { id: 'age', label: 'Age', type: 'number', defaultValue: 32, unit: 'yrs', halfWidth: true },
      { id: 'restHr', label: 'Resting Heart Rate', type: 'number', defaultValue: 58, unit: 'bpm', halfWidth: true },
    ],
    relatedIds: ['running-pace', 'vo2-max'],
    calculate: (inputs) => {
      const maxHr = 208 - 0.7 * num(inputs.age, 30);
      const rest = num(inputs.restHr, 60);
      const hrr = maxHr - rest;
      const z = (lo: number, hi: number) => `${Math.round(rest + hrr * lo)} – ${Math.round(rest + hrr * hi)} bpm`;
      return {
        primaryLabel: 'Estimated Max Heart Rate (Tanaka)',
        primaryValue: `${Math.round(maxHr)} bpm`,
        breakdown: [
          { label: 'Zone 2 — Aerobic Base (60–70%)', value: z(0.6, 0.7), highlight: true },
          { label: 'Zone 3 — Tempo (70–80%)', value: z(0.7, 0.8) },
          { label: 'Zone 4 — Lactate Threshold (80–90%)', value: z(0.8, 0.9) },
          { label: 'Zone 5 — VO₂ Max (90–100%)', value: z(0.9, 1.0) },
        ],
      };
    },
  },
  {
    id: 'running-pace',
    name: 'Running Pace & Race Finish Predictor',
    shortName: 'Running Pace',
    category: 'health',
    template: 'formula',
    description: 'Calculate pace per km/mile, speed, and projected 5K, 10K, Half Marathon, and Marathon finish times.',
    keywords: ['pace', 'running', 'marathon', '5k', '10k', 'splits', 'min/km'],
    formula: 'Pace = Time / Distance',
    inputs: [
      { id: 'distKm', label: 'Distance', type: 'number', defaultValue: 10, unit: 'km', halfWidth: true },
      { id: 'minutes', label: 'Total Time (Minutes)', type: 'number', defaultValue: 48.5, unit: 'min', halfWidth: true },
    ],
    relatedIds: ['heart-rate-zones', 'vo2-max', 'speed-converter'],
    calculate: (inputs) => {
      const d = Math.max(0.1, num(inputs.distKm, 10)), t = Math.max(0.1, num(inputs.minutes, 50));
      const paceKm = t / d;
      const paceMi = paceKm * 1.60934;
      const fmtP = (m: number) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`;
      const fmtHMS = (mins: number) => {
        const h = Math.floor(mins / 60), m = Math.floor(mins % 60), s = Math.round((mins % 1) * 60);
        return h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
      };
      return {
        primaryLabel: 'Pace per Kilometer',
        primaryValue: `${fmtP(paceKm)} /km`,
        breakdown: [
          { label: 'Pace per Mile', value: `${fmtP(paceMi)} /mi`, highlight: true },
          { label: 'Average Speed', value: `${formatNumber((d / t) * 60, 2)} km/h` },
          { label: 'Half Marathon (21.1 km) at Pace', value: fmtHMS(paceKm * 21.0975) },
          { label: 'Full Marathon (42.2 km) at Pace', value: fmtHMS(paceKm * 42.195) },
        ],
      };
    },
  },
  {
    id: 'one-rep-max',
    name: 'One-Rep Max (1RM) Strength Estimator',
    shortName: '1RM Strength',
    category: 'health',
    template: 'formula',
    description: 'Estimate 1RM and percentage-based training loads using the Epley and Brzycki formulas.',
    keywords: ['1rm', 'bench press', 'squat', 'deadlift', 'lifting', 'epley'],
    formula: 'Epley: 1RM = Weight × (1 + Reps / 30)',
    inputs: [
      { id: 'weight', label: 'Weight Lifted', type: 'number', defaultValue: 100, unit: 'kg', halfWidth: true },
      { id: 'reps', label: 'Repetitions (1–15)', type: 'number', defaultValue: 5, min: 1, max: 20, step: 1, halfWidth: true },
    ],
    relatedIds: ['calories-burned', 'lean-body-mass'],
    calculate: (inputs) => {
      const w = num(inputs.weight), r = Math.max(1, num(inputs.reps, 1));
      const epley = r === 1 ? w : w * (1 + r / 30);
      const brzycki = r === 1 ? w : w * (36 / (37 - Math.min(r, 36)));
      return {
        primaryLabel: 'Estimated 1RM (Epley)',
        primaryValue: `${formatNumber(epley, 1)} kg`,
        breakdown: [
          { label: 'Brzycki Formula 1RM', value: `${formatNumber(brzycki, 1)} kg`, highlight: true },
          { label: '85% Working Load (~5 reps)', value: `${formatNumber(epley * 0.85, 1)} kg` },
          { label: '75% Hypertrophy (~10 reps)', value: `${formatNumber(epley * 0.75, 1)} kg` },
        ],
      };
    },
  },
  {
    id: 'water-intake',
    name: 'Daily Hydration & Water Intake',
    shortName: 'Water Intake',
    category: 'health',
    template: 'formula',
    description: 'Calculate personalized daily fluid intake based on body weight and exercise duration.',
    keywords: ['water', 'hydration', 'liters', 'glasses', 'health'],
    formula: 'Intake = 0.035 L/kg + 0.35 L per 30m workout',
    inputs: [
      { id: 'weightKg', label: 'Body Weight', type: 'number', defaultValue: 72, unit: 'kg', halfWidth: true },
      { id: 'exerciseMin', label: 'Daily Exercise', type: 'number', defaultValue: 45, unit: 'min', halfWidth: true },
    ],
    relatedIds: ['bmr-tdee', 'macro-split'],
    calculate: (inputs) => {
      const liters = num(inputs.weightKg) * 0.035 + (num(inputs.exerciseMin) / 30) * 0.35;
      return {
        primaryLabel: 'Recommended Daily Water',
        primaryValue: `${formatNumber(liters, 2)} Liters`,
        breakdown: [
          { label: 'Fluid Ounces (US)', value: `${Math.round(liters * 33.814)} fl oz`, highlight: true },
          { label: '250 mL Glasses', value: `${Math.ceil(liters / 0.25)} glasses` },
        ],
      };
    },
  },
  {
    id: 'vo2-max',
    name: 'VO₂ Max Estimator (Cooper 12-Min Test)',
    shortName: 'VO₂ Max',
    category: 'health',
    template: 'formula',
    description: 'Estimate aerobic capacity VO₂ Max (mL/kg/min) from Cooper 12-minute run distance.',
    keywords: ['vo2 max', 'cooper test', 'aerobic', 'endurance', 'fitness'],
    formula: 'VO₂ Max = (Distance_m − 504.9) / 44.73',
    inputs: [{ id: 'distM', label: '12-Minute Run Distance', type: 'number', defaultValue: 2650, unit: 'm' }],
    relatedIds: ['running-pace', 'heart-rate-zones'],
    calculate: (inputs) => {
      const d = num(inputs.distM);
      const vo2 = Math.max(10, (d - 504.9) / 44.73);
      const tier = vo2 >= 52 ? 'Superior' : vo2 >= 45 ? 'Excellent' : vo2 >= 38 ? 'Good' : 'Fair';
      return {
        primaryLabel: 'Estimated VO₂ Max',
        primaryValue: `${formatNumber(vo2, 1)} mL/kg/min`,
        breakdown: [
          { label: 'Cardio Fitness Tier', value: tier, highlight: true },
          { label: 'Average Speed', value: `${formatNumber((d / 1000) * 5, 2)} km/h` },
        ],
      };
    },
  },
  {
    id: 'lean-body-mass',
    name: 'Lean Body Mass (Boer Formula)',
    shortName: 'Lean Mass',
    category: 'health',
    template: 'formula',
    description: 'Compute clinical Lean Body Mass (LBM) and estimated skeletal muscle proportion.',
    keywords: ['lbm', 'lean body mass', 'boer', 'muscle'],
    formula: 'Boer: 0.407W + 0.267H − 19.2 (M)',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', defaultValue: 'male', halfWidth: true, options: [{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }] },
      { id: 'weight', label: 'Weight', type: 'number', defaultValue: 78, unit: 'kg', halfWidth: true },
      { id: 'height', label: 'Height', type: 'number', defaultValue: 180, unit: 'cm', halfWidth: true },
    ],
    relatedIds: ['body-fat-navy', 'ideal-body-weight'],
    calculate: (inputs) => {
      const m = str(inputs.sex, 'male') === 'male';
      const w = num(inputs.weight), h = num(inputs.height);
      const lbm = m ? 0.407 * w + 0.267 * h - 19.2 : 0.252 * w + 0.473 * h - 48.3;
      const bf = w > 0 ? ((w - lbm) / w) * 100 : 0;
      return {
        primaryLabel: 'Lean Body Mass (Boer)',
        primaryValue: `${formatNumber(lbm, 1)} kg`,
        breakdown: [
          { label: 'Implied Body Fat %', value: formatPercent(Math.max(0, bf), 1), highlight: true },
          { label: 'In Pounds', value: `${formatNumber(lbm * 2.20462, 1)} lb` },
        ],
      };
    },
  },
  {
    id: 'calories-burned',
    name: 'Calories Burned by Activity (MET)',
    shortName: 'Activity Burn',
    category: 'health',
    template: 'formula',
    description: 'Estimate energy expenditure during walking, running, cycling, swimming, or strength training using METs.',
    keywords: ['calories burned', 'met', 'workout', 'exercise', 'cardio'],
    formula: 'kcal = MET × 3.5 × Weight(kg) / 200 × Minutes',
    inputs: [
      {
        id: 'met',
        label: 'Activity (MET Value)',
        type: 'select',
        defaultValue: '9.8',
        options: [
          { label: 'Brisk Walking (4.3 MET)', value: '4.3' },
          { label: 'Cycling Moderate (7.5 MET)', value: '7.5' },
          { label: 'Running 10 km/h (9.8 MET)', value: '9.8' },
          { label: 'Swimming Laps (8.3 MET)', value: '8.3' },
          { label: 'Weight Lifting (5.0 MET)', value: '5.0' },
          { label: 'HIIT / Jump Rope (11.8 MET)', value: '11.8' },
        ],
      },
      { id: 'weight', label: 'Body Weight', type: 'number', defaultValue: 74, unit: 'kg', halfWidth: true },
      { id: 'minutes', label: 'Duration', type: 'number', defaultValue: 45, unit: 'min', halfWidth: true },
    ],
    relatedIds: ['bmr-tdee', 'running-pace'],
    calculate: (inputs) => {
      const met = num(inputs.met, 8), w = num(inputs.weight), min = num(inputs.minutes);
      const kcal = ((met * 3.5 * w) / 200) * min;
      return {
        primaryLabel: 'Estimated Calories Burned',
        primaryValue: `${Math.round(kcal)} kcal`,
        breakdown: [
          { label: 'Burn Rate', value: `${formatNumber(kcal / (min || 1), 1)} kcal/min`, highlight: true },
          { label: 'Kilojoules', value: `${Math.round(kcal * 4.184)} kJ` },
        ],
      };
    },
  },
  {
    id: 'bac-calculator',
    name: 'Blood Alcohol Content (Widmark)',
    shortName: 'BAC Estimate',
    category: 'health',
    template: 'formula',
    description: 'Educational Widmark formula BAC estimate and approximate elimination time.',
    keywords: ['bac', 'alcohol', 'widmark', 'drinks'],
    formula: 'BAC = [A / (r × W)] × 100 − 0.015 × t',
    inputs: [
      { id: 'drinks', label: 'Standard Drinks (14g alc each)', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'weightKg', label: 'Body Weight', type: 'number', defaultValue: 75, unit: 'kg', halfWidth: true },
      { id: 'hours', label: 'Hours Since First Drink', type: 'number', defaultValue: 1.5, halfWidth: true },
      { id: 'sex', label: 'Sex', type: 'select', defaultValue: '0.68', halfWidth: true, options: [{ label: 'Male (r = 0.68)', value: '0.68' }, { label: 'Female (r = 0.55)', value: '0.55' }] },
    ],
    relatedIds: ['water-intake', 'bmi-calculator'],
    calculate: (inputs) => {
      const alcGrams = num(inputs.drinks) * 14;
      const wGrams = Math.max(1000, num(inputs.weightKg) * 1000);
      const r = num(inputs.sex, 0.68);
      const bac = Math.max(0, (alcGrams / (wGrams * r)) * 100 - 0.015 * num(inputs.hours));
      const hrsToZero = bac / 0.015;
      return {
        primaryLabel: 'Estimated BAC',
        primaryValue: `${formatNumber(bac, 3)}%`,
        breakdown: [
          { label: 'Approx. Time to 0.00%', value: `${formatNumber(hrsToZero, 1)} hours`, highlight: true },
          { label: 'Note', value: 'Educational estimate only — never rely on formulas to drive.' },
        ],
      };
    },
  },
  {
    id: 'pregnancy-due-date',
    name: 'Pregnancy Due Date (Naegele’s Rule)',
    shortName: 'Due Date',
    category: 'health',
    template: 'datetime',
    description: 'Estimate expected delivery date (EDD) and gestational milestones from Last Menstrual Period.',
    keywords: ['pregnancy', 'due date', 'naegele', 'edd', 'gestation'],
    formula: 'EDD = LMP + 280 days (40 weeks)',
    inputs: [{ id: 'lmp', label: 'First Day of Last Period (LMP)', type: 'date', defaultValue: '2026-06-01' }],
    relatedIds: ['add-subtract-days', 'date-difference'],
    calculate: (inputs) => {
      const parts = str(inputs.lmp, '2026-06-01').split('-').map(Number);
      const lmp = new Date(parts[0], parts[1] - 1, parts[2]);
      const edd = new Date(lmp); edd.setDate(edd.getDate() + 280);
      const t2 = new Date(lmp); t2.setDate(t2.getDate() + 91);
      const t3 = new Date(lmp); t3.setDate(t3.getDate() + 189);
      const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return {
        primaryLabel: 'Estimated Due Date (40 Weeks)',
        primaryValue: fmt(edd),
        breakdown: [
          { label: '2nd Trimester Begins (Wk 13)', value: fmt(t2), highlight: true },
          { label: '3rd Trimester Begins (Wk 27)', value: fmt(t3) },
        ],
      };
    },
  },

  // ===================== CONSTRUCTION & ENGINEERING (14) =====================
  {
    id: 'concrete-volume',
    name: 'Concrete Slab Volume & Bags',
    shortName: 'Concrete',
    category: 'construction',
    template: 'formula',
    description: 'Estimate cubic yards, cubic meters, and 80-lb / 60-lb concrete bags needed with waste allowance.',
    keywords: ['concrete', 'slab', 'cement', 'bags', 'cubic yards', 'foundation'],
    formula: 'Volume = Length × Width × Thickness × (1 + Waste%)',
    inputs: [
      { id: 'len', label: 'Slab Length', type: 'number', defaultValue: 20, unit: 'ft', halfWidth: true },
      { id: 'wid', label: 'Slab Width', type: 'number', defaultValue: 12, unit: 'ft', halfWidth: true },
      { id: 'thickIn', label: 'Thickness', type: 'number', defaultValue: 4, unit: 'in', halfWidth: true },
      { id: 'waste', label: 'Waste Allowance', type: 'number', defaultValue: 10, unit: '%', halfWidth: true },
    ],
    relatedIds: ['gravel-mulch', 'brick-mortar', 'flooring-calculator'],
    calculate: (inputs) => {
      const cuFt = num(inputs.len) * num(inputs.wid) * (num(inputs.thickIn) / 12) * (1 + num(inputs.waste) / 100);
      const cuYd = cuFt / 27;
      const cuM = cuFt * 0.0283168;
      return {
        primaryLabel: 'Ready-Mix Concrete Volume',
        primaryValue: `${formatNumber(cuYd, 2)} yd³`,
        breakdown: [
          { label: 'Cubic Meters', value: `${formatNumber(cuM, 2)} m³`, highlight: true },
          { label: '80 lb Premix Bags (0.6 ft³)', value: `${Math.ceil(cuFt / 0.6)} bags` },
          { label: '60 lb Premix Bags (0.45 ft³)', value: `${Math.ceil(cuFt / 0.45)} bags` },
        ],
      };
    },
  },
  {
    id: 'paint-coverage',
    name: 'Wall Paint Coverage & Gallons',
    shortName: 'Paint Estimator',
    category: 'construction',
    template: 'formula',
    description: 'Estimate interior or exterior paint gallons/liters accounting for coats and door/window cutouts.',
    keywords: ['paint', 'wall', 'gallons', 'coats', 'interior'],
    formula: 'Gallons = (Net Wall Area × Coats) / Coverage',
    inputs: [
      { id: 'perim', label: 'Total Wall Perimeter', type: 'number', defaultValue: 56, unit: 'ft', halfWidth: true },
      { id: 'height', label: 'Ceiling Height', type: 'number', defaultValue: 9, unit: 'ft', halfWidth: true },
      { id: 'openings', label: 'Doors & Windows Area', type: 'number', defaultValue: 65, unit: 'ft²', halfWidth: true },
      { id: 'coats', label: 'Number of Coats', type: 'number', defaultValue: 2, min: 1, step: 1, halfWidth: true },
    ],
    relatedIds: ['drywall-sheets', 'flooring-calculator'],
    calculate: (inputs) => {
      const net = Math.max(0, num(inputs.perim) * num(inputs.height) - num(inputs.openings));
      const totalArea = net * Math.max(1, num(inputs.coats, 2));
      const gal = totalArea / 350;
      return {
        primaryLabel: 'Paint Required (350 ft²/gal)',
        primaryValue: `${formatNumber(gal, 2)} gal (${Math.ceil(gal)} cans)`,
        breakdown: [
          { label: 'Metric Liters', value: `${formatNumber(gal * 3.78541, 1)} L`, highlight: true },
          { label: 'Net Paintable Area (1 coat)', value: `${formatNumber(net, 0)} ft²` },
          { label: 'Total Coverage Area', value: `${formatNumber(totalArea, 0)} ft²` },
        ],
      };
    },
  },
  {
    id: 'flooring-calculator',
    name: 'Flooring & Tile Box Estimator',
    shortName: 'Flooring',
    category: 'construction',
    template: 'formula',
    description: 'Estimate hardwood, laminate, or tile square footage, waste margin, and box quantities.',
    keywords: ['flooring', 'tile', 'hardwood', 'laminate', 'boxes', 'sq ft'],
    formula: 'Boxes = ceil(Area × (1 + Waste) / BoxCoverage)',
    inputs: [
      { id: 'len', label: 'Room Length', type: 'number', defaultValue: 18, unit: 'ft', halfWidth: true },
      { id: 'wid', label: 'Room Width', type: 'number', defaultValue: 14, unit: 'ft', halfWidth: true },
      { id: 'waste', label: 'Cut Waste Margin', type: 'number', defaultValue: 10, unit: '%', halfWidth: true },
      { id: 'boxSqft', label: 'Coverage per Box', type: 'number', defaultValue: 22, unit: 'ft²', halfWidth: true },
    ],
    relatedIds: ['paint-coverage', 'area-converter'],
    calculate: (inputs) => {
      const raw = num(inputs.len) * num(inputs.wid);
      const withWaste = raw * (1 + num(inputs.waste) / 100);
      const boxes = Math.ceil(withWaste / Math.max(1, num(inputs.boxSqft, 20)));
      return {
        primaryLabel: 'Total Boxes to Order',
        primaryValue: `${boxes} boxes`,
        breakdown: [
          { label: 'Area with Waste', value: `${formatNumber(withWaste, 1)} ft² (${formatNumber(withWaste * 0.0929, 1)} m²)`, highlight: true },
          { label: 'Net Room Area', value: `${formatNumber(raw, 1)} ft²` },
        ],
      };
    },
  },
  {
    id: 'roof-pitch',
    name: 'Roof Pitch, Angle & Rafter Length',
    shortName: 'Roof Pitch',
    category: 'construction',
    template: 'formula',
    description: 'Calculate roof pitch (X:12), slope angle in degrees, multiplier factor, and exact rafter length.',
    keywords: ['roof', 'pitch', 'rafter', 'slope', 'framing'],
    formula: 'Rafter = √(Run² + Rise²)',
    inputs: [
      { id: 'run', label: 'Horizontal Run', type: 'number', defaultValue: 16, unit: 'ft', halfWidth: true },
      { id: 'rise', label: 'Vertical Rise', type: 'number', defaultValue: 6, unit: 'ft', halfWidth: true },
    ],
    relatedIds: ['slope-grade', 'right-triangle'],
    calculate: (inputs) => {
      const run = Math.max(0.01, num(inputs.run)), rise = Math.max(0, num(inputs.rise));
      const pitch = (rise / run) * 12;
      const angle = (Math.atan2(rise, run) * 180) / Math.PI;
      const rafter = Math.hypot(run, rise);
      return {
        primaryLabel: 'Roof Pitch',
        primaryValue: `${formatNumber(pitch, 2)} : 12`,
        breakdown: [
          { label: 'Rafter Length', value: `${formatNumber(rafter, 2)} ft`, highlight: true },
          { label: 'Slope Angle', value: `${formatNumber(angle, 2)}°` },
          { label: 'Area Multiplier', value: `${formatNumber(rafter / run, 4)}×` },
        ],
      };
    },
  },
  {
    id: 'staircase-calculator',
    name: 'Staircase Stringer & Rise/Run',
    shortName: 'Staircase',
    category: 'construction',
    template: 'formula',
    description: 'Compute code-compliant stair step count, riser height, total run, and stringer length.',
    keywords: ['stairs', 'staircase', 'riser', 'tread', 'stringer', 'carpentry'],
    formula: 'Steps = round(Total Rise / 7.25"),  Stringer = √(Rise² + Run²)',
    inputs: [
      { id: 'totalRise', label: 'Total Vertical Rise', type: 'number', defaultValue: 108, unit: 'in', halfWidth: true },
      { id: 'treadDepth', label: 'Tread Depth', type: 'number', defaultValue: 10.5, unit: 'in', halfWidth: true },
    ],
    relatedIds: ['roof-pitch', 'lumber-board-feet'],
    calculate: (inputs) => {
      const rise = Math.max(10, num(inputs.totalRise)), tread = Math.max(8, num(inputs.treadDepth, 10.5));
      const risers = Math.max(2, Math.round(rise / 7.25));
      const actualRiser = rise / risers;
      const totalRun = (risers - 1) * tread;
      const stringer = Math.hypot(rise, totalRun);
      return {
        primaryLabel: 'Number of Risers',
        primaryValue: `${risers} risers @ ${formatNumber(actualRiser, 2)}" each`,
        breakdown: [
          { label: 'Total Horizontal Run', value: `${formatNumber(totalRun, 1)} in (${formatNumber(totalRun / 12, 2)} ft)`, highlight: true },
          { label: 'Stringer Length', value: `${formatNumber(stringer, 1)} in` },
          { label: 'IRC Code Check (≤ 7.75")', value: actualRiser <= 7.75 ? 'Compliant' : 'Riser too steep' },
        ],
      };
    },
  },
  {
    id: 'brick-mortar',
    name: 'Brick & Mortar Wall Estimator',
    shortName: 'Bricks & Mortar',
    category: 'construction',
    template: 'formula',
    description: 'Estimate standard modular bricks and 80-lb mortar bags required for masonry walls.',
    keywords: ['brick', 'masonry', 'mortar', 'wall', 'block'],
    formula: 'Bricks ≈ 6.75 / ft² (standard modular)',
    inputs: [
      { id: 'len', label: 'Wall Length', type: 'number', defaultValue: 25, unit: 'ft', halfWidth: true },
      { id: 'height', label: 'Wall Height', type: 'number', defaultValue: 8, unit: 'ft', halfWidth: true },
      { id: 'waste', label: 'Waste %', type: 'number', defaultValue: 5, unit: '%', halfWidth: true },
    ],
    relatedIds: ['concrete-volume', 'drywall-sheets'],
    calculate: (inputs) => {
      const area = num(inputs.len) * num(inputs.height);
      const bricks = Math.ceil(area * 6.75 * (1 + num(inputs.waste) / 100));
      const mortarBags = Math.ceil(bricks / 140);
      return {
        primaryLabel: 'Total Modular Bricks',
        primaryValue: `${formatNumber(bricks, 0)} bricks`,
        breakdown: [
          { label: '80-lb Mortar Bags', value: `${mortarBags} bags`, highlight: true },
          { label: 'Wall Surface Area', value: `${formatNumber(area, 1)} ft²` },
        ],
      };
    },
  },
  {
    id: 'drywall-sheets',
    name: 'Drywall Sheet Estimator (4×8 / 4×12)',
    shortName: 'Drywall',
    category: 'construction',
    template: 'formula',
    description: 'Calculate drywall panel counts and joint compound buckets for room framing.',
    keywords: ['drywall', 'gypsum', 'sheetrock', 'panels'],
    formula: 'Sheets = ceil(Area × 1.1 / SheetArea)',
    inputs: [
      { id: 'area', label: 'Total Wall & Ceiling Area', type: 'number', defaultValue: 640, unit: 'ft²', halfWidth: true },
      { id: 'sheetArea', label: 'Sheet Size', type: 'select', defaultValue: '32', halfWidth: true, options: [{ label: '4×8 ft (32 ft²)', value: '32' }, { label: '4×10 ft (40 ft²)', value: '40' }, { label: '4×12 ft (48 ft²)', value: '48' }] },
    ],
    relatedIds: ['paint-coverage', 'lumber-board-feet'],
    calculate: (inputs) => {
      const area = num(inputs.area), s = num(inputs.sheetArea, 32);
      const sheets = Math.ceil((area * 1.1) / s);
      return {
        primaryLabel: 'Drywall Sheets Needed (+10% waste)',
        primaryValue: `${sheets} sheets`,
        breakdown: [
          { label: 'Drywall Screws (approx)', value: `${sheets * 32} screws`, highlight: true },
          { label: 'Joint Compound', value: `${Math.ceil(area / 450)} buckets (5-gal)` },
        ],
      };
    },
  },
  {
    id: 'lumber-board-feet',
    name: 'Lumber Board Feet Calculator',
    shortName: 'Board Feet',
    category: 'construction',
    template: 'formula',
    description: 'Calculate board footage (BF) and total timber cost for hardwood and framing lumber.',
    keywords: ['board feet', 'lumber', 'woodworking', 'timber', 'bf'],
    formula: 'BF = (Thickness" × Width" × Length_ft) / 12',
    inputs: [
      { id: 'thick', label: 'Thickness', type: 'number', defaultValue: 2, unit: 'in', halfWidth: true },
      { id: 'width', label: 'Width', type: 'number', defaultValue: 6, unit: 'in', halfWidth: true },
      { id: 'lenFt', label: 'Length', type: 'number', defaultValue: 10, unit: 'ft', halfWidth: true },
      { id: 'qty', label: 'Number of Boards', type: 'number', defaultValue: 12, step: 1, halfWidth: true },
    ],
    relatedIds: ['staircase-calculator', 'drywall-sheets'],
    calculate: (inputs) => {
      const bfOne = (num(inputs.thick) * num(inputs.width) * num(inputs.lenFt)) / 12;
      const totalBf = bfOne * num(inputs.qty, 1);
      return {
        primaryLabel: 'Total Board Feet',
        primaryValue: `${formatNumber(totalBf, 2)} BF`,
        breakdown: [
          { label: 'Board Feet per Piece', value: `${formatNumber(bfOne, 2)} BF`, highlight: true },
          { label: 'Cubic Feet Volume', value: `${formatNumber(totalBf / 12, 2)} ft³` },
        ],
      };
    },
  },
  {
    id: 'gravel-mulch',
    name: 'Gravel, Sand & Mulch Tonnage',
    shortName: 'Gravel & Mulch',
    category: 'construction',
    template: 'formula',
    description: 'Calculate cubic yards and estimated weight in tons for landscaping aggregates.',
    keywords: ['gravel', 'mulch', 'topsoil', 'tons', 'cubic yards', 'landscape'],
    formula: 'yd³ = (Area × Depth_in / 12) / 27',
    inputs: [
      { id: 'area', label: 'Coverage Area', type: 'number', defaultValue: 400, unit: 'ft²', halfWidth: true },
      { id: 'depthIn', label: 'Depth', type: 'number', defaultValue: 3, unit: 'in', halfWidth: true },
      { id: 'density', label: 'Material Type', type: 'select', defaultValue: '1.4', options: [{ label: 'Crushed Gravel (1.4 tons/yd³)', value: '1.4' }, { label: 'Sand (1.35 tons/yd³)', value: '1.35' }, { label: 'Topsoil (1.1 tons/yd³)', value: '1.1' }, { label: 'Wood Mulch (0.4 tons/yd³)', value: '0.4' }] },
    ],
    relatedIds: ['concrete-volume', 'area-converter'],
    calculate: (inputs) => {
      const yds = (num(inputs.area) * (num(inputs.depthIn) / 12)) / 27;
      const tons = yds * num(inputs.density, 1.4);
      return {
        primaryLabel: 'Volume Required',
        primaryValue: `${formatNumber(yds, 2)} yd³`,
        breakdown: [
          { label: 'Estimated Material Weight', value: `${formatNumber(tons, 2)} US tons`, highlight: true },
          { label: '2 cu.ft Landscape Bags', value: `${Math.ceil((yds * 27) / 2)} bags` },
        ],
      };
    },
  },
  {
    id: 'btu-room',
    name: 'HVAC Room Cooling / Heating BTU',
    shortName: 'Room BTU',
    category: 'construction',
    template: 'formula',
    description: 'Size an air conditioner or heat pump in BTU/hr and HVAC tonnage based on room size and insulation.',
    keywords: ['btu', 'hvac', 'air conditioner', 'cooling', 'tonnage'],
    formula: 'BTU = Area × 20 × Sun/Insulation Factor',
    inputs: [
      { id: 'sqft', label: 'Room Floor Area', type: 'number', defaultValue: 450, unit: 'ft²', halfWidth: true },
      { id: 'ceilFt', label: 'Ceiling Height', type: 'number', defaultValue: 9, unit: 'ft', halfWidth: true },
      { id: 'factor', label: 'Sun & Insulation', type: 'select', defaultValue: '1.0', options: [{ label: 'Well Insulated / Shaded (0.9×)', value: '0.9' }, { label: 'Average Room (1.0×)', value: '1.0' }, { label: 'Sunny / Kitchen / Top Floor (1.2×)', value: '1.2' }] },
    ],
    relatedIds: ['hvac-duct-velocity', 'power-converter'],
    calculate: (inputs) => {
      const btu = num(inputs.sqft) * 20 * (num(inputs.ceilFt, 8) / 8) * num(inputs.factor, 1);
      return {
        primaryLabel: 'Recommended Cooling Capacity',
        primaryValue: `${formatNumber(Math.ceil(btu / 500) * 500, 0)} BTU/hr`,
        breakdown: [
          { label: 'Cooling Tonnage', value: `${formatNumber(btu / 12000, 2)} tons`, highlight: true },
          { label: 'Thermal Power (kW)', value: `${formatNumber(btu * 0.00029307, 2)} kW` },
        ],
      };
    },
  },
  {
    id: 'beam-deflection',
    name: 'Simply Supported Beam Deflection',
    shortName: 'Beam Deflection',
    category: 'construction',
    template: 'formula',
    description: 'Compute maximum midspan deflection δ = PL³/(48EI) for a center point load on a simply supported beam.',
    keywords: ['beam', 'deflection', 'structural', 'modulus', 'moment of inertia'],
    formula: 'δ_max = (P · L³) / (48 · E · I)',
    inputs: [
      { id: 'loadN', label: 'Center Point Load (P)', type: 'number', defaultValue: 5000, unit: 'N', halfWidth: true },
      { id: 'lenM', label: 'Span Length (L)', type: 'number', defaultValue: 4, unit: 'm', halfWidth: true },
      { id: 'eGpa', label: 'Young’s Modulus (E)', type: 'number', defaultValue: 200, unit: 'GPa', halfWidth: true },
      { id: 'iCm4', label: 'Moment of Inertia (I)', type: 'number', defaultValue: 1200, unit: 'cm⁴', halfWidth: true },
    ],
    relatedIds: ['newtons-second-law', 'torque-converter'],
    calculate: (inputs) => {
      const P = num(inputs.loadN), L = num(inputs.lenM), E = num(inputs.eGpa) * 1e9, I = num(inputs.iCm4) * 1e-8;
      if (E <= 0 || I <= 0) return { primaryLabel: 'Deflection', primaryValue: 'Invalid', breakdown: [], error: 'E and I must be positive.' };
      const deltaM = (P * L ** 3) / (48 * E * I);
      const mm = deltaM * 1000;
      const ratio = deltaM > 0 ? L / deltaM : Infinity;
      return {
        primaryLabel: 'Max Midspan Deflection (δ)',
        primaryValue: `${formatNumber(mm, 3)} mm`,
        breakdown: [
          { label: 'Span-to-Deflection Ratio', value: `L / ${Math.round(ratio)}`, highlight: true },
          { label: 'Max Bending Moment (PL/4)', value: `${formatNumber((P * L) / 4, 1)} N·m` },
          { label: 'Serviceability (L/360)', value: ratio >= 360 ? 'Passes L/360' : 'Exceeds L/360' },
        ],
      };
    },
  },
  {
    id: 'voltage-drop',
    name: 'Electrical Wire Voltage Drop',
    shortName: 'Voltage Drop',
    category: 'construction',
    template: 'formula',
    description: 'Calculate DC / single-phase AC conductor voltage drop and % loss for copper wire runs.',
    keywords: ['voltage drop', 'awg', 'wire', 'electrical', 'nec', 'copper'],
    formula: 'V_drop = 2 × L × I × R_per_ft',
    inputs: [
      { id: 'volts', label: 'Source Voltage', type: 'number', defaultValue: 120, unit: 'V', halfWidth: true },
      { id: 'amps', label: 'Load Current', type: 'number', defaultValue: 15, unit: 'A', halfWidth: true },
      { id: 'distFt', label: 'One-Way Cable Distance', type: 'number', defaultValue: 100, unit: 'ft', halfWidth: true },
      {
        id: 'awg',
        label: 'Copper Wire Gauge',
        type: 'select',
        defaultValue: '1.93',
        halfWidth: true,
        options: [
          { label: '14 AWG (3.07 Ω/kft)', value: '3.07' },
          { label: '12 AWG (1.93 Ω/kft)', value: '1.93' },
          { label: '10 AWG (1.21 Ω/kft)', value: '1.21' },
          { label: '8 AWG (0.764 Ω/kft)', value: '0.764' },
          { label: '6 AWG (0.491 Ω/kft)', value: '0.491' },
        ],
      },
    ],
    relatedIds: ['ohms-law', 'resistor-network'],
    calculate: (inputs) => {
      const V = Math.max(1, num(inputs.volts)), I = num(inputs.amps), L = num(inputs.distFt), rKft = num(inputs.awg, 1.93);
      const drop = (2 * L * I * rKft) / 1000;
      const pct = (drop / V) * 100;
      return {
        primaryLabel: 'Voltage Drop',
        primaryValue: `${formatNumber(drop, 2)} V (${formatPercent(pct, 2)})`,
        breakdown: [
          { label: 'Voltage at Load', value: `${formatNumber(V - drop, 2)} V`, highlight: true },
          { label: 'NEC Branch Limit (≤ 3%)', value: pct <= 3 ? 'Within 3% Recommendation' : 'Consider Larger Gauge' },
        ],
      };
    },
  },
  {
    id: 'slope-grade',
    name: 'Slope, Road Grade & Elevation Angle',
    shortName: 'Slope & Grade',
    category: 'construction',
    template: 'formula',
    description: 'Convert between vertical rise/run, percent grade, ratio (1:X), and incline degrees for civil & ADA ramps.',
    keywords: ['grade', 'slope', 'ramp', 'ada', 'incline', 'drainage'],
    formula: 'Grade % = (Rise / Run) × 100',
    inputs: [
      { id: 'rise', label: 'Vertical Rise', type: 'number', defaultValue: 2.5, unit: 'm', halfWidth: true },
      { id: 'run', label: 'Horizontal Run', type: 'number', defaultValue: 30, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['roof-pitch', 'right-triangle'],
    calculate: (inputs) => {
      const rise = num(inputs.rise), run = Math.max(1e-6, num(inputs.run));
      const pct = (rise / run) * 100;
      const deg = (Math.atan2(rise, run) * 180) / Math.PI;
      const hyp = Math.hypot(rise, run);
      return {
        primaryLabel: 'Percent Grade',
        primaryValue: formatPercent(pct, 2),
        breakdown: [
          { label: 'Slope Angle', value: `${formatNumber(deg, 2)}°`, highlight: true },
          { label: 'Ratio Format', value: rise > 0 ? `1 : ${formatNumber(run / rise, 2)}` : 'Flat' },
          { label: 'Actual Ramp Length', value: `${formatNumber(hyp, 3)} m` },
        ],
      };
    },
  },
  {
    id: 'hvac-duct-velocity',
    name: 'HVAC Duct Air Velocity (CFM)',
    shortName: 'Duct Velocity',
    category: 'construction',
    template: 'formula',
    description: 'Compute air velocity (FPM) inside round ductwork to minimize noise and static pressure loss.',
    keywords: ['hvac', 'duct', 'cfm', 'fpm', 'airflow', 'ventilation'],
    formula: 'FPM = CFM / Area_ft²',
    inputs: [
      { id: 'cfm', label: 'Airflow Rate', type: 'number', defaultValue: 400, unit: 'CFM', halfWidth: true },
      { id: 'diamIn', label: 'Round Duct Diameter', type: 'number', defaultValue: 10, unit: 'in', halfWidth: true },
    ],
    relatedIds: ['btu-room', 'flow-rate-converter'],
    calculate: (inputs) => {
      const cfm = num(inputs.cfm), rFt = num(inputs.diamIn) / 24;
      const area = Math.PI * rFt * rFt;
      const fpm = area > 0 ? cfm / area : 0;
      return {
        primaryLabel: 'Duct Air Velocity',
        primaryValue: `${Math.round(fpm)} FPM`,
        breakdown: [
          { label: 'Velocity (m/s)', value: `${formatNumber(fpm * 0.00508, 2)} m/s`, highlight: true },
          { label: 'Acoustic Check (Branch ≤ 700 FPM)', value: fpm <= 700 ? 'Quiet Residential Range' : fpm <= 1000 ? 'Main Trunk Range' : 'High Noise Risk' },
        ],
      };
    },
  },
];
