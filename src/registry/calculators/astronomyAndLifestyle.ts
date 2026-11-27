import type { CalculatorDefinition } from '../../types/calculator';
import { formatCurrency, formatNumber, num, str } from '../../utils/format';

export const ASTRONOMY_AND_LIFESTYLE_CALCULATORS: CalculatorDefinition[] = [
  // ===================== ASTRONOMY & SPACE (11) =====================
  {
    id: 'escape-velocity',
    name: 'Planetary Escape Velocity',
    shortName: 'Escape Velocity',
    category: 'astronomy',
    template: 'formula',
    description: 'Compute surface escape velocity and low circular orbital speed from body mass and radius.',
    keywords: ['escape velocity', 'rocket', 'orbit', 'space', 'planet', 'gravity'],
    formula: 'v_e = √(2GM / R)',
    inputs: [
      { id: 'massKg', label: 'Celestial Body Mass (kg)', type: 'number', defaultValue: 5.972e24, halfWidth: true },
      { id: 'radiusKm', label: 'Body Radius', type: 'number', defaultValue: 6371, unit: 'km', halfWidth: true },
    ],
    presets: [
      { label: 'Earth', values: { massKg: 5.972e24, radiusKm: 6371 } },
      { label: 'Mars', values: { massKg: 6.417e23, radiusKm: 3389.5 } },
      { label: 'Moon', values: { massKg: 7.348e22, radiusKm: 1737.4 } },
    ],
    relatedIds: ['orbital-period', 'schwarzschild-radius', 'planetary-gravity'],
    calculate: (inputs, { precision }) => {
      const G = 6.6743e-11;
      const M = Math.max(1, num(inputs.massKg)), R = Math.max(1, num(inputs.radiusKm) * 1000);
      const ve = Math.sqrt((2 * G * M) / R);
      const vOrb = ve / Math.SQRT2;
      return {
        primaryLabel: 'Escape Velocity (vₑ)',
        primaryValue: `${formatNumber(ve / 1000, precision)} km/s`,
        breakdown: [
          { label: 'Low Circular Orbit Speed', value: `${formatNumber(vOrb / 1000, 3)} km/s`, highlight: true },
          { label: 'Meters per Second', value: `${formatNumber(ve, 1)} m/s` },
          { label: 'Surface Gravity (g)', value: `${formatNumber((G * M) / (R * R), 3)} m/s²` },
        ],
      };
    },
  },
  {
    id: 'orbital-period',
    name: 'Orbital Period (Kepler’s 3rd Law)',
    shortName: 'Orbital Period',
    category: 'astronomy',
    template: 'formula',
    description: 'Calculate orbital period and mean orbital velocity for satellites around Earth or planets around the Sun.',
    keywords: ['kepler', 'orbit', 'satellite', 'geo', 'leo', 'period'],
    formula: 'T = 2π √(a³ / GM)',
    inputs: [
      { id: 'altKm', label: 'Orbit Altitude Above Earth', type: 'number', defaultValue: 408, unit: 'km', halfWidth: true },
    ],
    presets: [
      { label: 'ISS (~408 km LEO)', values: { altKm: 408 } },
      { label: 'GPS (~20,200 km MEO)', values: { altKm: 20200 } },
      { label: 'Geostationary (35,786 km)', values: { altKm: 35786 } },
    ],
    relatedIds: ['escape-velocity', 'centripetal-force'],
    calculate: (inputs) => {
      const r = (6371 + Math.max(0, num(inputs.altKm))) * 1000;
      const mu = 3.986004418e14;
      const T = 2 * Math.PI * Math.sqrt(r ** 3 / mu);
      const v = Math.sqrt(mu / r);
      return {
        primaryLabel: 'Orbital Period (T)',
        primaryValue: T >= 7200 ? `${formatNumber(T / 3600, 2)} hours` : `${formatNumber(T / 60, 2)} minutes`,
        breakdown: [
          { label: 'Orbital Velocity', value: `${formatNumber(v / 1000, 3)} km/s`, highlight: true },
          { label: 'Orbits per 24h Day', value: formatNumber(86400 / T, 2) },
        ],
      };
    },
  },
  {
    id: 'planet-weight',
    name: 'Weight Across Solar System Worlds',
    shortName: 'Planet Weight',
    category: 'astronomy',
    template: 'formula',
    description: 'Compare your apparent weight on the Moon, Mars, Venus, Jupiter, Saturn, and Titan.',
    keywords: ['weight on mars', 'moon', 'jupiter', 'planets', 'gravity'],
    formula: 'W_planet = Mass × g_planet',
    inputs: [{ id: 'weightKg', label: 'Earth Weight', type: 'number', defaultValue: 75, unit: 'kg' }],
    relatedIds: ['planetary-gravity', 'escape-velocity'],
    calculate: (inputs) => {
      const w = num(inputs.weightKg);
      return {
        primaryLabel: 'Weight on Mars (0.378 g)',
        primaryValue: `${formatNumber(w * 0.378, 1)} kg-f`,
        breakdown: [
          { label: 'Moon (0.165 g)', value: `${formatNumber(w * 0.165, 1)} kg-f`, highlight: true },
          { label: 'Venus (0.904 g)', value: `${formatNumber(w * 0.904, 1)} kg-f` },
          { label: 'Jupiter (2.528 g)', value: `${formatNumber(w * 2.528, 1)} kg-f` },
          { label: 'Saturn (1.065 g)', value: `${formatNumber(w * 1.065, 1)} kg-f` },
        ],
      };
    },
  },
  {
    id: 'astro-distance',
    name: 'Light-Year, Parsec & AU Converter',
    shortName: 'Cosmic Units',
    category: 'astronomy',
    template: 'formula',
    description: 'Convert interstellar and solar-system distances across Light-Years, Parsecs, AU, and kilometers.',
    keywords: ['light year', 'parsec', 'au', 'astronomical unit', 'space distance'],
    formula: '1 pc ≈ 3.26156 ly ≈ 206,265 AU',
    inputs: [{ id: 'ly', label: 'Distance in Light-Years', type: 'number', defaultValue: 4.2465, unit: 'ly' }],
    relatedIds: ['length-converter', 'distance-modulus'],
    calculate: (inputs, { precision }) => {
      const ly = num(inputs.ly);
      return {
        primaryLabel: 'Distance in Parsecs',
        primaryValue: `${formatNumber(ly / 3.261563777, precision)} pc`,
        breakdown: [
          { label: 'Astronomical Units (AU)', value: `${formatNumber(ly * 63241.077, 1)} AU`, highlight: true },
          { label: 'Kilometers', value: `${(ly * 9.46073e12).toExponential(4)} km` },
        ],
      };
    },
  },
  {
    id: 'schwarzschild-radius',
    name: 'Black Hole Schwarzschild Radius',
    shortName: 'Black Hole Rₛ',
    category: 'astronomy',
    template: 'formula',
    description: 'Calculate the event horizon radius of a non-rotating black hole from solar masses.',
    keywords: ['black hole', 'schwarzschild', 'event horizon', 'relativity'],
    formula: 'Rₛ = 2GM / c²',
    inputs: [{ id: 'solarMasses', label: 'Mass (Solar Masses M☉)', type: 'number', defaultValue: 10, unit: 'M☉' }],
    relatedIds: ['time-dilation', 'escape-velocity'],
    calculate: (inputs, { precision }) => {
      const m = num(inputs.solarMasses) * 1.98847e30;
      const rsKm = ((2 * 6.6743e-11 * m) / (299792458 ** 2)) / 1000;
      return {
        primaryLabel: 'Event Horizon Radius (Rₛ)',
        primaryValue: `${formatNumber(rsKm, precision)} km`,
        breakdown: [{ label: 'Diameter (2Rₛ)', value: `${formatNumber(rsKm * 2, precision)} km`, highlight: true }],
      };
    },
  },
  {
    id: 'telescope-optics',
    name: 'Telescope Magnification, F-Ratio & Exit Pupil',
    shortName: 'Telescope',
    category: 'astronomy',
    template: 'formula',
    description: 'Calculate visual magnification, focal ratio, exit pupil, and Dawes’ angular resolution limit.',
    keywords: ['telescope', 'eyepiece', 'aperture', 'magnification', 'dawes'],
    formula: 'Mag = F_scope / F_eyepiece,  Dawes = 116 / Aperture_mm',
    inputs: [
      { id: 'aperture', label: 'Aperture Diameter', type: 'number', defaultValue: 200, unit: 'mm', halfWidth: true },
      { id: 'focal', label: 'Telescope Focal Length', type: 'number', defaultValue: 1000, unit: 'mm', halfWidth: true },
      { id: 'eyepiece', label: 'Eyepiece Focal Length', type: 'number', defaultValue: 10, unit: 'mm', halfWidth: true },
    ],
    relatedIds: ['depth-of-field', 'focal-crop'],
    calculate: (inputs) => {
      const D = Math.max(10, num(inputs.aperture)), F = num(inputs.focal), fe = Math.max(1, num(inputs.eyepiece));
      const mag = F / fe;
      const fRatio = F / D;
      return {
        primaryLabel: 'Magnification Power',
        primaryValue: `${formatNumber(mag, 1)}×`,
        breakdown: [
          { label: 'Focal Ratio', value: `f/${formatNumber(fRatio, 1)}`, highlight: true },
          { label: 'Exit Pupil', value: `${formatNumber(D / mag, 2)} mm` },
          { label: 'Dawes’ Resolution Limit', value: `${formatNumber(116 / D, 2)} arcsec` },
          { label: 'Max Useful Magnification (~2×D)', value: `${Math.round(D * 2)}×` },
        ],
      };
    },
  },
  {
    id: 'distance-modulus',
    name: 'Stellar Magnitude & Distance Modulus',
    shortName: 'Star Magnitude',
    category: 'astronomy',
    template: 'formula',
    description: 'Calculate absolute magnitude M from apparent magnitude m and star distance in parsecs.',
    keywords: ['magnitude', 'star', 'luminosity', 'parsec', 'astronomy'],
    formula: 'M = m − 5·log₁₀(d / 10)',
    inputs: [
      { id: 'm', label: 'Apparent Magnitude (m)', type: 'number', defaultValue: -1.46, halfWidth: true },
      { id: 'pc', label: 'Distance (parsecs)', type: 'number', defaultValue: 2.64, min: 0.001, halfWidth: true },
    ],
    relatedIds: ['astro-distance', 'habitable-zone'],
    calculate: (inputs) => {
      const m = num(inputs.m), d = Math.max(0.0001, num(inputs.pc));
      const M = m - 5 * Math.log10(d / 10);
      return {
        primaryLabel: 'Absolute Magnitude (M)',
        primaryValue: formatNumber(M, 3),
        breakdown: [
          { label: 'Distance Modulus (m − M)', value: formatNumber(m - M, 3), highlight: true },
          { label: 'Distance in Light-Years', value: `${formatNumber(d * 3.26156, 2)} ly` },
        ],
      };
    },
  },
  {
    id: 'time-dilation',
    name: 'Special Relativity Time Dilation (Lorentz)',
    shortName: 'Time Dilation',
    category: 'astronomy',
    template: 'formula',
    description: 'Compute Lorentz factor γ, dilated observer time, and length contraction at relativistic speeds.',
    keywords: ['relativity', 'lorentz', 'time dilation', 'einstein', 'speed of light'],
    formula: 'γ = 1 / √(1 − (v/c)²)',
    inputs: [
      { id: 'beta', label: 'Velocity Fraction (v/c, 0–0.9999)', type: 'number', defaultValue: 0.85, step: 0.01, halfWidth: true },
      { id: 'properYears', label: 'Ship Proper Time', type: 'number', defaultValue: 5, unit: 'yrs', halfWidth: true },
    ],
    relatedIds: ['schwarzschild-radius', 'redshift-velocity'],
    calculate: (inputs, { precision }) => {
      const b = Math.min(0.999999, Math.max(0, num(inputs.beta)));
      const gamma = 1 / Math.sqrt(1 - b * b);
      const earthYrs = num(inputs.properYears) * gamma;
      return {
        primaryLabel: 'Earth Observer Elapsed Time',
        primaryValue: `${formatNumber(earthYrs, precision)} years`,
        breakdown: [
          { label: 'Lorentz Factor (γ)', value: formatNumber(gamma, 4), highlight: true },
          { label: 'Length Contraction Ratio (1/γ)', value: formatNumber(1 / gamma, 4) },
        ],
      };
    },
  },
  {
    id: 'redshift-velocity',
    name: 'Cosmological Redshift (z) & Recession Speed',
    shortName: 'Redshift (z)',
    category: 'astronomy',
    template: 'formula',
    description: 'Compute relativistic recession velocity and Hubble distance estimate from spectral redshift z.',
    keywords: ['redshift', 'hubble', 'galaxy', 'cosmology', 'doppler'],
    formula: 'v/c = ((z+1)² − 1) / ((z+1)² + 1)',
    inputs: [{ id: 'z', label: 'Observed Redshift (z)', type: 'number', defaultValue: 0.15, min: 0, step: 0.01 }],
    relatedIds: ['time-dilation', 'doppler-effect'],
    calculate: (inputs) => {
      const z = Math.max(0, num(inputs.z));
      const zp1 = (z + 1) ** 2;
      const beta = (zp1 - 1) / (zp1 + 1);
      const vKms = beta * 299792.458;
      const mpc = vKms / 70; // H0 ≈ 70 km/s/Mpc
      return {
        primaryLabel: 'Relativistic Recession Velocity',
        primaryValue: `${formatNumber(vKms, 1)} km/s (${formatNumber(beta, 4)} c)`,
        breakdown: [{ label: 'Hubble Distance (H₀ = 70)', value: `${formatNumber(mpc, 1)} Mpc`, highlight: true }],
      };
    },
  },
  {
    id: 'planetary-gravity',
    name: 'Surface Gravity of Any World',
    shortName: 'Surface Gravity',
    category: 'astronomy',
    template: 'formula',
    description: 'Calculate surface gravitational acceleration g = GM/R² from planet mass and radius.',
    keywords: ['surface gravity', 'exoplanet', 'g-force', 'astronomy'],
    formula: 'g = G · M / R²',
    inputs: [
      { id: 'earthMasses', label: 'Planet Mass (Earth Masses M⊕)', type: 'number', defaultValue: 1.5, halfWidth: true },
      { id: 'earthRadii', label: 'Planet Radius (Earth Radii R⊕)', type: 'number', defaultValue: 1.2, halfWidth: true },
    ],
    relatedIds: ['planet-weight', 'escape-velocity'],
    calculate: (inputs) => {
      const gRel = num(inputs.earthMasses) / Math.max(0.01, num(inputs.earthRadii) ** 2);
      return {
        primaryLabel: 'Surface Gravity',
        primaryValue: `${formatNumber(gRel * 9.80665, 3)} m/s²`,
        breakdown: [{ label: 'Relative to Earth (g)', value: `${formatNumber(gRel, 3)} g`, highlight: true }],
      };
    },
  },
  {
    id: 'habitable-zone',
    name: 'Circumstellar Habitable Zone',
    shortName: 'Habitable Zone',
    category: 'astronomy',
    template: 'formula',
    description: 'Estimate conservative inner and outer liquid-water orbital boundaries from stellar luminosity.',
    keywords: ['habitable zone', 'goldilocks', 'exoplanet', 'star luminosity'],
    formula: 'r_in = √(L / 1.1),  r_out = √(L / 0.53)',
    inputs: [{ id: 'lum', label: 'Star Luminosity (Solar L☉)', type: 'number', defaultValue: 1.0, min: 0.0001 }],
    relatedIds: ['distance-modulus', 'orbital-period'],
    calculate: (inputs) => {
      const L = Math.max(0.0001, num(inputs.lum));
      return {
        primaryLabel: 'Habitable Zone Range',
        primaryValue: `${formatNumber(Math.sqrt(L / 1.1), 3)} – ${formatNumber(Math.sqrt(L / 0.53), 3)} AU`,
        breakdown: [{ label: 'Earth-Equivalent Flux Distance', value: `${formatNumber(Math.sqrt(L), 3)} AU`, highlight: true }],
      };
    },
  },

  // ===================== LIFESTYLE (12) =====================
  {
    id: 'fuel-cost',
    name: 'Road Trip Fuel Cost & Split',
    shortName: 'Fuel Cost',
    category: 'lifestyle',
    template: 'formula',
    description: 'Estimate trip gasoline/diesel cost, fuel volume needed, and per-passenger split.',
    keywords: ['gas', 'fuel', 'road trip', 'mpg', 'mileage', 'driving'],
    formula: 'Cost = (Distance / MPG) × Price',
    inputs: [
      { id: 'dist', label: 'Trip Distance', type: 'number', defaultValue: 380, unit: 'mi', halfWidth: true },
      { id: 'mpg', label: 'Vehicle Efficiency', type: 'number', defaultValue: 30, unit: 'mpg', halfWidth: true },
      { id: 'price', label: 'Fuel Price per Gallon', type: 'number', defaultValue: 3.75, unit: '$', halfWidth: true },
      { id: 'riders', label: 'Passengers Splitting', type: 'number', defaultValue: 2, min: 1, step: 1, halfWidth: true },
    ],
    relatedIds: ['ev-charging', 'fuel-economy-converter'],
    calculate: (inputs) => {
      const gal = num(inputs.dist) / Math.max(1, num(inputs.mpg));
      const cost = gal * num(inputs.price);
      return {
        primaryLabel: 'Total Trip Fuel Cost',
        primaryValue: formatCurrency(cost),
        breakdown: [
          { label: 'Cost per Passenger', value: formatCurrency(cost / Math.max(1, num(inputs.riders))), highlight: true },
          { label: 'Fuel Required', value: `${formatNumber(gal, 2)} gallons` },
          { label: 'Cost per Mile', value: formatCurrency(cost / Math.max(1, num(inputs.dist))) },
        ],
      };
    },
  },
  {
    id: 'ev-charging',
    name: 'EV Charging Time & Cost',
    shortName: 'EV Charging',
    category: 'lifestyle',
    template: 'formula',
    description: 'Compute electric vehicle charge duration, kWh added, and electricity cost across L1/L2/DC fast chargers.',
    keywords: ['ev', 'electric car', 'tesla', 'charging', 'kwh', 'battery'],
    formula: 'Hours = kWh_needed / (Charger_kW × Efficiency)',
    inputs: [
      { id: 'battery', label: 'Battery Capacity', type: 'number', defaultValue: 75, unit: 'kWh', halfWidth: true },
      { id: 'fromPct', label: 'Current State of Charge', type: 'number', defaultValue: 20, unit: '%', halfWidth: true },
      { id: 'toPct', label: 'Target State of Charge', type: 'number', defaultValue: 80, unit: '%', halfWidth: true },
      { id: 'chargerKw', label: 'Charger Power', type: 'number', defaultValue: 11, unit: 'kW', halfWidth: true },
      { id: 'rate', label: 'Electricity Rate', type: 'number', defaultValue: 0.16, unit: '$/kWh', halfWidth: true },
    ],
    relatedIds: ['fuel-cost', 'electricity-cost'],
    calculate: (inputs) => {
      const deltaPct = Math.max(0, num(inputs.toPct) - num(inputs.fromPct)) / 100;
      const kwh = num(inputs.battery) * deltaPct;
      const drawn = kwh / 0.9; // 90% charging efficiency
      const hrs = drawn / Math.max(0.5, num(inputs.chargerKw));
      const cost = drawn * num(inputs.rate);
      return {
        primaryLabel: 'Estimated Charging Time',
        primaryValue: `${Math.floor(hrs)}h ${Math.round((hrs % 1) * 60)}m`,
        breakdown: [
          { label: 'Total Electricity Cost', value: formatCurrency(cost), highlight: true },
          { label: 'Energy Added / Drawn', value: `${formatNumber(kwh, 1)} / ${formatNumber(drawn, 1)} kWh` },
        ],
      };
    },
  },
  {
    id: 'electricity-cost',
    name: 'Home Appliance Electricity Cost',
    shortName: 'Power Cost',
    category: 'lifestyle',
    template: 'formula',
    description: 'Calculate daily, monthly, and annual utility bills for any appliance or workstation wattage.',
    keywords: ['electricity', 'kwh', 'watts', 'utility bill', 'energy'],
    formula: 'Daily kWh = (Watts × Hours) / 1000',
    inputs: [
      { id: 'watts', label: 'Device Power Draw', type: 'number', defaultValue: 450, unit: 'W', halfWidth: true },
      { id: 'hours', label: 'Usage per Day', type: 'number', defaultValue: 8, unit: 'hrs', halfWidth: true },
      { id: 'rate', label: 'Utility Rate', type: 'number', defaultValue: 0.17, unit: '$/kWh', halfWidth: true },
    ],
    relatedIds: ['solar-payback', 'ev-charging'],
    calculate: (inputs) => {
      const kwhDay = (num(inputs.watts) * num(inputs.hours)) / 1000;
      const moCost = kwhDay * 30.4375 * num(inputs.rate);
      return {
        primaryLabel: 'Monthly Electricity Cost',
        primaryValue: formatCurrency(moCost),
        breakdown: [
          { label: 'Annual Cost', value: formatCurrency(moCost * 12), highlight: true },
          { label: 'Monthly Energy Usage', value: `${formatNumber(kwhDay * 30.4375, 1)} kWh` },
        ],
      };
    },
  },
  {
    id: 'solar-payback',
    name: 'Rooftop Solar Panel ROI & Payback',
    shortName: 'Solar ROI',
    category: 'lifestyle',
    template: 'financial',
    description: 'Estimate annual solar kWh generation, bill offset, and net payback period after incentives.',
    keywords: ['solar', 'panels', 'pv', 'payback', 'renewable'],
    formula: 'Annual kWh = System_kW × SunHours × 365 × 0.8',
    inputs: [
      { id: 'kw', label: 'System Size', type: 'number', defaultValue: 7.5, unit: 'kW', halfWidth: true },
      { id: 'sunHrs', label: 'Peak Sun Hours / Day', type: 'number', defaultValue: 5.0, unit: 'hrs', halfWidth: true },
      { id: 'cost', label: 'Net System Cost (after credits)', type: 'number', defaultValue: 16500, unit: '$', halfWidth: true },
      { id: 'rate', label: 'Electricity Rate', type: 'number', defaultValue: 0.19, unit: '$/kWh', halfWidth: true },
    ],
    relatedIds: ['electricity-cost', 'payback-period'],
    calculate: (inputs) => {
      const annKwh = num(inputs.kw) * num(inputs.sunHrs) * 365 * 0.8;
      const annSave = annKwh * num(inputs.rate);
      const payback = annSave > 0 ? num(inputs.cost) / annSave : 0;
      return {
        primaryLabel: 'Estimated Solar Payback',
        primaryValue: `${formatNumber(payback, 1)} years`,
        breakdown: [
          { label: 'Annual Bill Savings', value: formatCurrency(annSave), highlight: true },
          { label: 'Annual Generation', value: `${formatNumber(annKwh, 0)} kWh/yr` },
          { label: '25-Year Net Savings', value: formatCurrency(annSave * 25 - num(inputs.cost)) },
        ],
      };
    },
  },
  {
    id: 'recipe-scaler',
    name: 'Cooking Recipe Servings Scaler',
    shortName: 'Recipe Scaler',
    category: 'lifestyle',
    template: 'formula',
    description: 'Proportionally scale recipe ingredient weights and volumes from original to target servings.',
    keywords: ['recipe', 'cooking', 'baking', 'servings', 'scale', 'kitchen'],
    formula: 'Scaled = Original × (TargetServings / BaseServings)',
    inputs: [
      { id: 'baseServ', label: 'Original Servings', type: 'number', defaultValue: 4, min: 1, halfWidth: true },
      { id: 'targetServ', label: 'Target Servings', type: 'number', defaultValue: 10, min: 1, halfWidth: true },
      { id: 'qty', label: 'Ingredient Quantity', type: 'number', defaultValue: 250, unit: 'g / mL', halfWidth: true },
    ],
    relatedIds: ['coffee-ratio', 'volume-converter'],
    calculate: (inputs) => {
      const factor = num(inputs.targetServ) / Math.max(0.1, num(inputs.baseServ));
      const out = num(inputs.qty) * factor;
      return {
        primaryLabel: 'Scaled Ingredient Quantity',
        primaryValue: formatNumber(out, 2),
        breakdown: [{ label: 'Recipe Scale Multiplier', value: `${formatNumber(factor, 3)}×`, highlight: true }],
      };
    },
  },
  {
    id: 'coffee-ratio',
    name: 'Coffee-to-Water Brew Ratio',
    shortName: 'Coffee Ratio',
    category: 'lifestyle',
    template: 'formula',
    description: 'Dial in pour-over, French press, AeroPress, or espresso grind mass and water volume.',
    keywords: ['coffee', 'pour over', 'espresso', 'ratio', 'grams', 'barista'],
    formula: 'Water (g) = Coffee (g) × Ratio',
    inputs: [
      { id: 'coffeeG', label: 'Ground Coffee Dose', type: 'number', defaultValue: 20, unit: 'g', halfWidth: true },
      { id: 'ratio', label: 'Brew Ratio (1 : X)', type: 'number', defaultValue: 16, halfWidth: true, helpText: 'Espresso 2, AeroPress 14, Pour-over 16' },
    ],
    relatedIds: ['recipe-scaler'],
    calculate: (inputs) => {
      const water = num(inputs.coffeeG) * num(inputs.ratio);
      const yieldMl = Math.max(0, water - num(inputs.coffeeG) * 2);
      return {
        primaryLabel: 'Total Brew Water',
        primaryValue: `${formatNumber(water, 0)} g (mL)`,
        breakdown: [
          { label: 'Net Beverage Yield (after grounds absorb ~2×)', value: `${formatNumber(yieldMl, 0)} mL`, highlight: true },
          { label: 'Standard 240 mL Mugs', value: formatNumber(yieldMl / 240, 2) },
        ],
      };
    },
  },
  {
    id: 'shoe-size',
    name: 'International Shoe Size Converter',
    shortName: 'Shoe Sizes',
    category: 'lifestyle',
    template: 'formula',
    description: 'Convert US Men’s/Women’s, UK, EU, and Mondopoint (cm) shoe sizing accurately.',
    keywords: ['shoe size', 'eu', 'uk', 'us', 'footwear', 'cm'],
    formula: 'EU ≈ US_Men + 33,  UK ≈ US_Men − 1',
    inputs: [{ id: 'usMen', label: 'US Men’s Size', type: 'number', defaultValue: 10, step: 0.5 }],
    relatedIds: ['clothing-size', 'length-converter'],
    calculate: (inputs) => {
      const usM = num(inputs.usMen, 10);
      return {
        primaryLabel: 'European Size (EU)',
        primaryValue: `EU ${formatNumber(Math.round((usM + 33) * 2) / 2, 1)}`,
        breakdown: [
          { label: 'UK Size', value: `UK ${formatNumber(usM - 1, 1)}`, highlight: true },
          { label: 'US Women’s Equivalent', value: `US ${formatNumber(usM + 1.5, 1)}` },
          { label: 'Foot Length (Mondopoint)', value: `${formatNumber((usM + 22) * 0.8466, 1)} cm` },
        ],
      };
    },
  },
  {
    id: 'clothing-size',
    name: 'Apparel Chest / Waist Size Guide',
    shortName: 'Apparel Size',
    category: 'lifestyle',
    template: 'formula',
    description: 'Map chest circumference in inches or centimeters to international XS–XXL and EU suit sizes.',
    keywords: ['clothing', 'shirt size', 'suit', 'eu size', 'chest'],
    formula: 'EU Suit ≈ Chest_cm / 2',
    inputs: [{ id: 'chestIn', label: 'Chest Measurement', type: 'number', defaultValue: 40, unit: 'in' }],
    relatedIds: ['shoe-size', 'length-converter'],
    calculate: (inputs) => {
      const c = num(inputs.chestIn, 40);
      const cm = c * 2.54;
      const letter = c < 35 ? 'XS' : c < 38 ? 'S' : c < 41 ? 'M' : c < 44 ? 'L' : c < 47 ? 'XL' : 'XXL';
      return {
        primaryLabel: 'International Letter Size',
        primaryValue: letter,
        breakdown: [
          { label: 'EU / IT Suit Size', value: `EU ${Math.round(cm / 2)}`, highlight: true },
          { label: 'Chest in Centimeters', value: `${formatNumber(cm, 1)} cm` },
        ],
      };
    },
  },
  {
    id: 'rent-vs-buy',
    name: 'Rent vs Buy Quick Ratio (Price-to-Rent)',
    shortName: 'Rent vs Buy',
    category: 'lifestyle',
    template: 'financial',
    description: 'Evaluate housing affordability using the Price-to-Rent ratio and annual unrecoverable ownership costs.',
    keywords: ['rent vs buy', 'housing', 'real estate', 'price to rent'],
    formula: 'Price-to-Rent = Home Price / (Monthly Rent × 12)',
    inputs: [
      { id: 'homePrice', label: 'Home Purchase Price', type: 'number', defaultValue: 450000, unit: '$', halfWidth: true },
      { id: 'monthlyRent', label: 'Comparable Monthly Rent', type: 'number', defaultValue: 2200, unit: '$', halfWidth: true },
    ],
    relatedIds: ['mortgage-calculator', 'loan-emi'],
    calculate: (inputs) => {
      const price = num(inputs.homePrice), rentYr = Math.max(1, num(inputs.monthlyRent) * 12);
      const ratio = price / rentYr;
      const verdict = ratio <= 15 ? 'Strongly Favors Buying' : ratio <= 20 ? 'Balanced (Depends on Stay Length)' : 'Favors Renting & Investing Difference';
      return {
        primaryLabel: 'Price-to-Rent Ratio',
        primaryValue: formatNumber(ratio, 1),
        breakdown: [
          { label: 'Market Signal', value: verdict, highlight: true },
          { label: 'Annual Rent Equivalent', value: formatCurrency(rentYr) },
        ],
      };
    },
  },
  {
    id: 'carbon-footprint',
    name: 'Travel CO₂ Emissions Estimator',
    shortName: 'Travel CO₂',
    category: 'lifestyle',
    template: 'formula',
    description: 'Estimate kilograms of CO₂ emitted across flights, petrol cars, EVs, and rail travel.',
    keywords: ['carbon', 'co2', 'emissions', 'flight', 'climate', 'sustainability'],
    formula: 'CO₂ (kg) = Distance_km × Mode_Factor',
    inputs: [
      { id: 'km', label: 'Distance Traveled', type: 'number', defaultValue: 1200, unit: 'km', halfWidth: true },
      {
        id: 'mode',
        label: 'Transport Mode',
        type: 'select',
        defaultValue: '0.17',
        halfWidth: true,
        options: [
          { label: 'Economy Flight (0.17 kg/km)', value: '0.17' },
          { label: 'Petrol Car Solo (0.19 kg/km)', value: '0.19' },
          { label: 'Electric Vehicle (0.05 kg/km)', value: '0.05' },
          { label: 'High-Speed Rail (0.03 kg/km)', value: '0.03' },
        ],
      },
    ],
    relatedIds: ['fuel-cost', 'ev-charging'],
    calculate: (inputs) => {
      const kg = num(inputs.km) * num(inputs.mode, 0.17);
      return {
        primaryLabel: 'Estimated CO₂ Emissions',
        primaryValue: `${formatNumber(kg, 1)} kg CO₂`,
        breakdown: [
          { label: 'Metric Tonnes', value: `${formatNumber(kg / 1000, 3)} tCO₂e`, highlight: true },
          { label: 'Mature Tree-Years to Offset (~21 kg/yr)', value: `${formatNumber(kg / 21, 1)} tree-years` },
        ],
      };
    },
  },
  {
    id: 'pet-age',
    name: 'Dog & Cat Age in Human Years',
    shortName: 'Pet Age',
    category: 'lifestyle',
    template: 'formula',
    description: 'Convert canine (UCSD epigenetic log model) and feline ages into equivalent human years.',
    keywords: ['dog age', 'cat age', 'pet', 'human years'],
    formula: 'Dog (UCSD): 16·ln(age) + 31',
    inputs: [
      { id: 'pet', label: 'Pet Type', type: 'select', defaultValue: 'dog', halfWidth: true, options: [{ label: 'Dog (Epigenetic Formula)', value: 'dog' }, { label: 'Cat (AAHA Standard)', value: 'cat' }] },
      { id: 'age', label: 'Pet Age (Years)', type: 'number', defaultValue: 4, min: 0.25, step: 0.25, halfWidth: true },
    ],
    relatedIds: ['age-calculator'],
    calculate: (inputs) => {
      const pet = str(inputs.pet, 'dog'), age = Math.max(0.25, num(inputs.age, 4));
      const human = pet === 'dog'
        ? Math.max(1, 16 * Math.log(age) + 31)
        : age <= 1 ? age * 15 : age <= 2 ? 15 + (age - 1) * 9 : 24 + (age - 2) * 4;
      return {
        primaryLabel: 'Equivalent Human Age',
        primaryValue: `~${Math.round(human)} human years`,
        breakdown: [{ label: 'Exact Model Estimate', value: `${formatNumber(human, 1)} years`, highlight: true }],
      };
    },
  },
  {
    id: 'aquarium-calculator',
    name: 'Aquarium Volume, Water Weight & Heater',
    shortName: 'Aquarium',
    category: 'lifestyle',
    template: 'formula',
    description: 'Compute tank water capacity in gallons/liters, filled weight, and recommended heater wattage.',
    keywords: ['aquarium', 'fish tank', 'gallons', 'heater', 'water weight'],
    formula: 'Gallons = (L × W × H inches) / 231',
    inputs: [
      { id: 'l', label: 'Length', type: 'number', defaultValue: 36, unit: 'in', halfWidth: true },
      { id: 'w', label: 'Width', type: 'number', defaultValue: 18, unit: 'in', halfWidth: true },
      { id: 'h', label: 'Height', type: 'number', defaultValue: 18, unit: 'in', halfWidth: true },
    ],
    relatedIds: ['volume-converter', 'rectangular-prism'],
    calculate: (inputs) => {
      const gal = (num(inputs.l) * num(inputs.w) * num(inputs.h)) / 231;
      const liters = gal * 3.78541;
      return {
        primaryLabel: 'Tank Water Volume',
        primaryValue: `${formatNumber(gal, 1)} US gal (${formatNumber(liters, 0)} L)`,
        breakdown: [
          { label: 'Water Weight Alone', value: `${formatNumber(gal * 8.34, 0)} lb (${formatNumber(liters, 0)} kg)`, highlight: true },
          { label: 'Recommended Heater (~4 W/gal)', value: `${Math.ceil((gal * 4) / 25) * 25} W` },
        ],
      };
    },
  },
];
