import type { CalculatorDefinition } from '../../types/calculator';
import { formatNumber, formatPercent, num, str } from '../../utils/format';

const ATOMIC_MASSES: Record<string, number> = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999,
  F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06,
  Cl: 35.45, K: 39.098, Ca: 40.078, Fe: 55.845, Cu: 63.546, Zn: 65.38, Ag: 107.868, I: 126.904,
  Ba: 137.327, Au: 196.967, Hg: 200.592, Pb: 207.2,
};

function parseFormulaMass(formula: string): { mass: number; parts: string[]; error?: string } {
  const regex = /([A-Z][a-z]?)(\d*)/g;
  let match: RegExpExecArray | null;
  let total = 0;
  const parts: string[] = [];
  let matchedLen = 0;
  const cleaned = formula.replace(/\s+/g, '');
  while ((match = regex.exec(cleaned)) !== null) {
    const elem = match[1];
    const count = match[2] ? parseInt(match[2], 10) : 1;
    matchedLen += match[0].length;
    if (!(elem in ATOMIC_MASSES)) {
      return { mass: 0, parts: [], error: `Unknown element symbol "${elem}".` };
    }
    total += ATOMIC_MASSES[elem] * count;
    parts.push(`${elem}×${count} (${formatNumber(ATOMIC_MASSES[elem] * count, 3)})`);
  }
  if (matchedLen !== cleaned.length || total === 0) {
    return { mass: 0, parts: [], error: 'Use standard formula syntax like H2O, NaCl, or C6H12O6.' };
  }
  return { mass: total, parts };
}

export const PHYSICS_AND_CHEMISTRY_CALCULATORS: CalculatorDefinition[] = [
  // ===================== PHYSICS (16) =====================
  {
    id: 'kinematics-suvat',
    name: 'Kinematics (SUVAT) Motion Solver',
    shortName: 'Kinematics',
    category: 'physics',
    template: 'formula',
    description: 'Compute final velocity, displacement, and average speed under constant linear acceleration.',
    keywords: ['kinematics', 'suvat', 'velocity', 'acceleration', 'displacement', 'motion'],
    formula: 'v = u + at,  s = ut + ½at²',
    inputs: [
      { id: 'u', label: 'Initial Velocity (u)', type: 'number', defaultValue: 10, unit: 'm/s', halfWidth: true },
      { id: 'a', label: 'Acceleration (a)', type: 'number', defaultValue: 9.81, unit: 'm/s²', halfWidth: true },
      { id: 't', label: 'Time Elapsed (t)', type: 'number', defaultValue: 5, unit: 's', halfWidth: true },
    ],
    relatedIds: ['projectile-motion', 'newtons-second-law', 'kinetic-potential-energy'],
    calculate: (inputs, { precision }) => {
      const u = num(inputs.u), a = num(inputs.a), t = num(inputs.t);
      const v = u + a * t;
      const s = u * t + 0.5 * a * t * t;
      return {
        primaryLabel: 'Displacement (s)',
        primaryValue: `${formatNumber(s, precision)} m`,
        breakdown: [
          { label: 'Final Velocity (v)', value: `${formatNumber(v, precision)} m/s`, highlight: true },
          { label: 'Average Velocity', value: `${formatNumber((u + v) / 2, precision)} m/s` },
        ],
      };
    },
  },
  {
    id: 'newtons-second-law',
    name: 'Newton’s Second Law (F = ma)',
    shortName: 'Force (F=ma)',
    category: 'physics',
    template: 'formula',
    description: 'Compute net force, weight on Earth, and equivalent pounds-force from mass and acceleration.',
    keywords: ['newton', 'force', 'mass', 'acceleration', 'f=ma'],
    formula: 'F = m × a',
    inputs: [
      { id: 'm', label: 'Mass (m)', type: 'number', defaultValue: 25, unit: 'kg', halfWidth: true },
      { id: 'a', label: 'Acceleration (a)', type: 'number', defaultValue: 4.5, unit: 'm/s²', halfWidth: true },
    ],
    relatedIds: ['force-converter', 'momentum-impulse', 'centripetal-force'],
    calculate: (inputs, { precision }) => {
      const m = num(inputs.m), a = num(inputs.a), F = m * a;
      return {
        primaryLabel: 'Net Force (F)',
        primaryValue: `${formatNumber(F, precision)} N`,
        breakdown: [
          { label: 'In Pounds-Force', value: `${formatNumber(F / 4.44822, 3)} lbf`, highlight: true },
          { label: 'G-Force Equivalent', value: `${formatNumber(a / 9.80665, 3)} g` },
        ],
      };
    },
  },
  {
    id: 'kinetic-potential-energy',
    name: 'Kinetic & Potential Energy',
    shortName: 'Mechanical Energy',
    category: 'physics',
    template: 'formula',
    description: 'Compute translational kinetic energy (½mv²), gravitational potential energy (mgh), and total mechanical energy.',
    keywords: ['kinetic energy', 'potential energy', 'joules', 'mechanics', 'conservation'],
    formula: 'KE = ½mv²,  PE = mgh',
    inputs: [
      { id: 'm', label: 'Mass (m)', type: 'number', defaultValue: 12, unit: 'kg', halfWidth: true },
      { id: 'v', label: 'Velocity (v)', type: 'number', defaultValue: 15, unit: 'm/s', halfWidth: true },
      { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 20, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['energy-converter', 'kinematics-suvat'],
    calculate: (inputs, { precision }) => {
      const m = num(inputs.m), v = num(inputs.v), h = num(inputs.h);
      const ke = 0.5 * m * v * v;
      const pe = m * 9.80665 * h;
      return {
        primaryLabel: 'Total Mechanical Energy',
        primaryValue: `${formatNumber(ke + pe, precision)} J`,
        breakdown: [
          { label: 'Kinetic Energy (½mv²)', value: `${formatNumber(ke, precision)} J`, highlight: true },
          { label: 'Potential Energy (mgh)', value: `${formatNumber(pe, precision)} J` },
        ],
      };
    },
  },
  {
    id: 'ohms-law',
    name: 'Ohm’s Law & Electrical Power',
    shortName: 'Ohm’s Law',
    category: 'physics',
    template: 'formula',
    description: 'Solve current, electrical power (Watts), conductance, and heat dissipation from Voltage and Resistance.',
    keywords: ['ohm', 'voltage', 'current', 'resistance', 'watts', 'circuits', 'v=ir'],
    formula: 'V = I × R,  P = V × I = V² / R',
    inputs: [
      { id: 'v', label: 'Voltage (V)', type: 'number', defaultValue: 12, unit: 'V', halfWidth: true },
      { id: 'r', label: 'Resistance (R)', type: 'number', defaultValue: 470, unit: 'Ω', halfWidth: true },
    ],
    relatedIds: ['resistor-network', 'rc-circuit', 'voltage-drop'],
    calculate: (inputs, { precision }) => {
      const v = num(inputs.v), r = num(inputs.r);
      if (r <= 0) return { primaryLabel: 'Current', primaryValue: 'Short Circuit', breakdown: [], error: 'Resistance must be > 0 Ω.' };
      const i = v / r;
      const p = v * i;
      return {
        primaryLabel: 'Electric Current (I)',
        primaryValue: i < 1 ? `${formatNumber(i * 1000, precision)} mA` : `${formatNumber(i, precision)} A`,
        breakdown: [
          { label: 'Power Dissipated (P)', value: p < 1 ? `${formatNumber(p * 1000, 3)} mW` : `${formatNumber(p, precision)} W`, highlight: true },
          { label: 'Current in Amps', value: `${formatNumber(i, 6)} A` },
          { label: 'Conductance (G = 1/R)', value: `${formatNumber((1 / r) * 1000, 4)} mS` },
        ],
      };
    },
  },
  {
    id: 'resistor-network',
    name: 'Series & Parallel Resistors',
    shortName: 'Resistors',
    category: 'physics',
    template: 'formula',
    description: 'Compute equivalent series and parallel resistance for any comma-separated list of resistors.',
    keywords: ['resistor', 'parallel', 'series', 'ohms', 'electronics'],
    formula: 'R_ser = ΣRᵢ,  1/R_par = Σ(1/Rᵢ)',
    inputs: [{ id: 'resistors', label: 'Resistor Values in Ohms (Ω)', type: 'text', defaultValue: '220, 470, 1000' }],
    relatedIds: ['ohms-law', 'rc-circuit'],
    calculate: (inputs, { precision }) => {
      const vals = str(inputs.resistors).split(/[\s,]+/).map(Number).filter((x) => Number.isFinite(x) && x > 0);
      if (vals.length === 0) return { primaryLabel: 'Equivalent R', primaryValue: 'Invalid', breakdown: [], error: 'Enter positive ohm values.' };
      const rSer = vals.reduce((a, b) => a + b, 0);
      const rPar = 1 / vals.reduce((a, b) => a + 1 / b, 0);
      return {
        primaryLabel: 'Parallel Resistance (R_eq)',
        primaryValue: `${formatNumber(rPar, precision)} Ω`,
        breakdown: [
          { label: 'Series Resistance (ΣR)', value: `${formatNumber(rSer, precision)} Ω`, highlight: true },
          { label: 'Resistor Count', value: String(vals.length) },
        ],
      };
    },
  },
  {
    id: 'projectile-motion',
    name: 'Projectile Trajectory Calculator',
    shortName: 'Projectile',
    category: 'physics',
    template: 'formula',
    description: 'Compute horizontal range, apex height, and total flight time for a launched projectile.',
    keywords: ['projectile', 'ballistics', 'trajectory', 'range', 'launch'],
    formula: 'Range = (v₀² sin 2θ) / g',
    inputs: [
      { id: 'v0', label: 'Launch Speed (v₀)', type: 'number', defaultValue: 35, unit: 'm/s', halfWidth: true },
      { id: 'angle', label: 'Launch Angle (θ)', type: 'number', defaultValue: 45, unit: '°', halfWidth: true },
      { id: 'h0', label: 'Initial Height (h₀)', type: 'number', defaultValue: 0, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['kinematics-suvat', 'escape-velocity'],
    calculate: (inputs, { precision }) => {
      const v0 = Math.max(0, num(inputs.v0)), rad = (num(inputs.angle) * Math.PI) / 180, h0 = Math.max(0, num(inputs.h0));
      const g = 9.80665;
      const vx = v0 * Math.cos(rad), vy = v0 * Math.sin(rad);
      const tFlight = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
      const range = vx * tFlight;
      const maxH = h0 + (vy * vy) / (2 * g);
      return {
        primaryLabel: 'Horizontal Range',
        primaryValue: `${formatNumber(range, precision)} m`,
        breakdown: [
          { label: 'Maximum Height', value: `${formatNumber(maxH, precision)} m`, highlight: true },
          { label: 'Total Time of Flight', value: `${formatNumber(tFlight, precision)} s` },
          { label: 'Initial Components (vₓ, vᵧ)', value: `${formatNumber(vx, 2)}, ${formatNumber(vy, 2)} m/s` },
        ],
      };
    },
  },
  {
    id: 'gravitational-force',
    name: 'Universal Gravitation (Newton)',
    shortName: 'Gravity Force',
    category: 'physics',
    template: 'formula',
    description: 'Calculate mutual gravitational attraction between two masses separated by distance r.',
    keywords: ['gravity', 'newton', 'universal gravitation', 'mass', 'G'],
    formula: 'F = G · m₁ · m₂ / r²',
    inputs: [
      { id: 'm1', label: 'Mass 1 (m₁)', type: 'number', defaultValue: 5.972e24, unit: 'kg', halfWidth: true },
      { id: 'm2', label: 'Mass 2 (m₂)', type: 'number', defaultValue: 7.348e22, unit: 'kg', halfWidth: true },
      { id: 'r', label: 'Center Distance (r)', type: 'number', defaultValue: 3.844e8, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['escape-velocity', 'orbital-period'],
    calculate: (inputs) => {
      const G = 6.6743e-11;
      const r = Math.max(1e-12, num(inputs.r));
      const F = (G * num(inputs.m1) * num(inputs.m2)) / (r * r);
      return {
        primaryLabel: 'Gravitational Force (F)',
        primaryValue: `${F.toExponential(4)} N`,
        breakdown: [{ label: 'Constant G', value: '6.6743 × 10⁻¹¹ m³·kg⁻¹·s⁻²' }],
      };
    },
  },
  {
    id: 'coulombs-law',
    name: 'Coulomb’s Electrostatic Force',
    shortName: 'Coulomb’s Law',
    category: 'physics',
    template: 'formula',
    description: 'Compute electrostatic force between two point charges in vacuum (or dielectric medium).',
    keywords: ['coulomb', 'charge', 'electrostatic', 'electric field'],
    formula: 'F = kₑ · |q₁·q₂| / r²',
    inputs: [
      { id: 'q1', label: 'Charge q₁', type: 'number', defaultValue: 5, unit: 'µC', halfWidth: true },
      { id: 'q2', label: 'Charge q₂', type: 'number', defaultValue: -3, unit: 'µC', halfWidth: true },
      { id: 'r', label: 'Separation (r)', type: 'number', defaultValue: 0.25, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['ohms-law', 'gravitational-force'],
    calculate: (inputs, { precision }) => {
      const ke = 8.9875517923e9;
      const q1 = num(inputs.q1) * 1e-6, q2 = num(inputs.q2) * 1e-6, r = Math.max(1e-9, num(inputs.r));
      const F = (ke * Math.abs(q1 * q2)) / (r * r);
      return {
        primaryLabel: 'Electrostatic Force Magnitude',
        primaryValue: `${formatNumber(F, precision)} N`,
        breakdown: [
          { label: 'Interaction Type', value: q1 * q2 < 0 ? 'Attractive' : 'Repulsive', highlight: true },
        ],
      };
    },
  },
  {
    id: 'wave-speed',
    name: 'Wave Speed, Frequency & Wavelength',
    shortName: 'Wave Speed',
    category: 'physics',
    template: 'formula',
    description: 'Relate wave velocity v, frequency f, wavelength λ, period T, and photon energy.',
    keywords: ['wavelength', 'frequency', 'wave', 'photon', 'hertz', 'speed of light'],
    formula: 'λ = v / f,  E = h·f',
    inputs: [
      { id: 'v', label: 'Wave Velocity (v)', type: 'number', defaultValue: 299792458, unit: 'm/s', halfWidth: true },
      { id: 'f', label: 'Frequency (f)', type: 'number', defaultValue: 2.4e9, unit: 'Hz', halfWidth: true },
    ],
    relatedIds: ['frequency-converter', 'doppler-effect'],
    calculate: (inputs, { precision }) => {
      const v = num(inputs.v), f = Math.max(1e-12, num(inputs.f));
      const lambda = v / f;
      const period = 1 / f;
      const photonEv = (6.62607015e-34 * f) / 1.602176634e-19;
      return {
        primaryLabel: 'Wavelength (λ)',
        primaryValue: `${formatNumber(lambda, precision)} m`,
        breakdown: [
          { label: 'Wave Period (T)', value: `${period.toExponential(4)} s`, highlight: true },
          { label: 'Photon Energy (h·f)', value: `${photonEv.toExponential(4)} eV` },
        ],
      };
    },
  },
  {
    id: 'snells-law',
    name: 'Snell’s Law of Refraction',
    shortName: 'Snell’s Law',
    category: 'physics',
    template: 'formula',
    description: 'Calculate refraction angle and critical angle for total internal reflection across optical media.',
    keywords: ['optics', 'refraction', 'snell', 'refractive index', 'critical angle'],
    formula: 'n₁ · sin(θ₁) = n₂ · sin(θ₂)',
    inputs: [
      { id: 'n1', label: 'Medium 1 Index (n₁)', type: 'number', defaultValue: 1.0, halfWidth: true },
      { id: 'n2', label: 'Medium 2 Index (n₂)', type: 'number', defaultValue: 1.52, halfWidth: true },
      { id: 'theta1', label: 'Angle of Incidence (θ₁)', type: 'number', defaultValue: 35, unit: '°', halfWidth: true },
    ],
    relatedIds: ['trigonometry-suite', 'wave-speed'],
    calculate: (inputs, { precision }) => {
      const n1 = Math.max(1, num(inputs.n1, 1)), n2 = Math.max(1, num(inputs.n2, 1.5));
      const sin2 = (n1 / n2) * Math.sin((num(inputs.theta1) * Math.PI) / 180);
      const crit = n1 > n2 ? `${formatNumber((Math.asin(n2 / n1) * 180) / Math.PI, 2)}°` : 'N/A (n₁ ≤ n₂)';
      if (Math.abs(sin2) > 1) {
        return { primaryLabel: 'Refraction Outcome', primaryValue: 'Total Internal Reflection', breakdown: [{ label: 'Critical Angle', value: crit, highlight: true }] };
      }
      const theta2 = (Math.asin(sin2) * 180) / Math.PI;
      return {
        primaryLabel: 'Angle of Refraction (θ₂)',
        primaryValue: `${formatNumber(theta2, precision)}°`,
        breakdown: [
          { label: 'Critical Angle', value: crit, highlight: true },
          { label: 'Brewster’s Angle', value: `${formatNumber((Math.atan(n2 / n1) * 180) / Math.PI, 2)}°` },
        ],
      };
    },
  },
  {
    id: 'ideal-gas-law',
    name: 'Ideal Gas Law (PV = nRT)',
    shortName: 'Ideal Gas Law',
    category: 'physics',
    template: 'formula',
    description: 'Solve gas pressure P from moles n, Kelvin temperature T, and container volume V.',
    keywords: ['ideal gas', 'pv=nrt', 'thermodynamics', 'pressure', 'moles'],
    formula: 'P = (n · R · T) / V  (R = 8.31446 J/mol·K)',
    inputs: [
      { id: 'n', label: 'Amount of Gas (n)', type: 'number', defaultValue: 2, unit: 'mol', halfWidth: true },
      { id: 'tK', label: 'Temperature (T)', type: 'number', defaultValue: 298.15, unit: 'K', halfWidth: true },
      { id: 'volL', label: 'Volume (V)', type: 'number', defaultValue: 24.47, unit: 'L', halfWidth: true },
    ],
    relatedIds: ['boyles-law', 'pressure-converter'],
    calculate: (inputs, { precision }) => {
      const n = num(inputs.n), T = num(inputs.tK), Vm3 = Math.max(1e-9, num(inputs.volL) / 1000);
      const Pa = (n * 8.314462618 * T) / Vm3;
      return {
        primaryLabel: 'Gas Pressure (P)',
        primaryValue: `${formatNumber(Pa / 101325, precision)} atm`,
        breakdown: [
          { label: 'Kilopascals (kPa)', value: `${formatNumber(Pa / 1000, precision)} kPa`, highlight: true },
          { label: 'PSI', value: `${formatNumber(Pa / 6894.757, 3)} psi` },
        ],
      };
    },
  },
  {
    id: 'centripetal-force',
    name: 'Centripetal Force & Acceleration',
    shortName: 'Centripetal',
    category: 'physics',
    template: 'formula',
    description: 'Calculate inward centripetal force and acceleration for uniform circular motion.',
    keywords: ['centripetal', 'circular motion', 'rpm', 'orbit', 'curve'],
    formula: 'F_c = m · v² / r',
    inputs: [
      { id: 'm', label: 'Mass (m)', type: 'number', defaultValue: 1200, unit: 'kg', halfWidth: true },
      { id: 'v', label: 'Tangential Speed (v)', type: 'number', defaultValue: 20, unit: 'm/s', halfWidth: true },
      { id: 'r', label: 'Turn Radius (r)', type: 'number', defaultValue: 50, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['newtons-second-law', 'orbital-period'],
    calculate: (inputs, { precision }) => {
      const m = num(inputs.m), v = num(inputs.v), r = Math.max(1e-6, num(inputs.r));
      const ac = (v * v) / r;
      const fc = m * ac;
      return {
        primaryLabel: 'Centripetal Force',
        primaryValue: `${formatNumber(fc, precision)} N`,
        breakdown: [
          { label: 'Centripetal Acceleration', value: `${formatNumber(ac, precision)} m/s² (${formatNumber(ac / 9.80665, 2)} g)`, highlight: true },
          { label: 'Angular Velocity (ω)', value: `${formatNumber(v / r, 4)} rad/s` },
        ],
      };
    },
  },
  {
    id: 'momentum-impulse',
    name: 'Momentum & Impulse (p = mv)',
    shortName: 'Momentum',
    category: 'physics',
    template: 'formula',
    description: 'Compute linear momentum, impulse change Δp, and average impact force over contact duration.',
    keywords: ['momentum', 'impulse', 'collision', 'impact force'],
    formula: 'p = m·v,  F_avg = Δp / Δt',
    inputs: [
      { id: 'm', label: 'Mass (m)', type: 'number', defaultValue: 0.145, unit: 'kg', halfWidth: true },
      { id: 'dv', label: 'Velocity Change (Δv)', type: 'number', defaultValue: 40, unit: 'm/s', halfWidth: true },
      { id: 'dt', label: 'Contact Time (Δt)', type: 'number', defaultValue: 0.002, unit: 's', halfWidth: true },
    ],
    relatedIds: ['newtons-second-law', 'kinetic-potential-energy'],
    calculate: (inputs, { precision }) => {
      const p = num(inputs.m) * num(inputs.dv);
      const fAvg = p / Math.max(1e-9, num(inputs.dt));
      return {
        primaryLabel: 'Impulse (J = Δp)',
        primaryValue: `${formatNumber(p, precision)} N·s`,
        breakdown: [{ label: 'Average Impact Force', value: `${formatNumber(fAvg, 2)} N`, highlight: true }],
      };
    },
  },
  {
    id: 'pendulum-period',
    name: 'Simple Pendulum Period & Frequency',
    shortName: 'Pendulum',
    category: 'physics',
    template: 'formula',
    description: 'Calculate oscillation period and frequency of a simple gravity pendulum.',
    keywords: ['pendulum', 'period', 'harmonic', 'oscillation'],
    formula: 'T = 2π √(L / g)',
    inputs: [
      { id: 'len', label: 'Pendulum Length (L)', type: 'number', defaultValue: 1.0, unit: 'm', halfWidth: true },
      { id: 'g', label: 'Gravity (g)', type: 'number', defaultValue: 9.80665, unit: 'm/s²', halfWidth: true },
    ],
    relatedIds: ['wave-speed', 'planetary-gravity'],
    calculate: (inputs, { precision }) => {
      const T = 2 * Math.PI * Math.sqrt(Math.max(0, num(inputs.len)) / Math.max(1e-6, num(inputs.g, 9.80665)));
      return {
        primaryLabel: 'Oscillation Period (T)',
        primaryValue: `${formatNumber(T, precision)} s`,
        breakdown: [{ label: 'Frequency (1/T)', value: `${formatNumber(T > 0 ? 1 / T : 0, precision)} Hz`, highlight: true }],
      };
    },
  },
  {
    id: 'doppler-effect',
    name: 'Acoustic Doppler Shift',
    shortName: 'Doppler Shift',
    category: 'physics',
    template: 'formula',
    description: 'Compute observed sound frequency when a source approaches or recedes from an observer.',
    keywords: ['doppler', 'sound', 'frequency shift', 'acoustics'],
    formula: 'f_obs = f₀ × (c + v_obs) / (c − v_src)',
    inputs: [
      { id: 'f0', label: 'Emitted Frequency (f₀)', type: 'number', defaultValue: 700, unit: 'Hz', halfWidth: true },
      { id: 'vs', label: 'Source Speed (+ approaching)', type: 'number', defaultValue: 30, unit: 'm/s', halfWidth: true },
      { id: 'c', label: 'Speed of Sound (c)', type: 'number', defaultValue: 343, unit: 'm/s', halfWidth: true },
    ],
    relatedIds: ['wave-speed', 'redshift-velocity'],
    calculate: (inputs, { precision }) => {
      const f0 = num(inputs.f0), vs = num(inputs.vs), c = num(inputs.c, 343);
      if (c - vs <= 0) return { primaryLabel: 'Observed Freq', primaryValue: 'Supersonic', breakdown: [], error: 'Source speed must be < speed of sound.' };
      const fObs = f0 * (c / (c - vs));
      return {
        primaryLabel: 'Observed Frequency',
        primaryValue: `${formatNumber(fObs, precision)} Hz`,
        breakdown: [{ label: 'Frequency Shift (Δf)', value: `${fObs - f0 >= 0 ? '+' : ''}${formatNumber(fObs - f0, 2)} Hz`, highlight: true }],
      };
    },
  },
  {
    id: 'rc-circuit',
    name: 'RC Circuit Time Constant & Cutoff',
    shortName: 'RC Circuit',
    category: 'physics',
    template: 'formula',
    description: 'Calculate RC time constant τ = RC, 99% charge time (5τ), and −3 dB low-pass cutoff frequency.',
    keywords: ['rc circuit', 'capacitor', 'time constant', 'filter', 'cutoff'],
    formula: 'τ = R × C,  f_c = 1 / (2πRC)',
    inputs: [
      { id: 'rOhm', label: 'Resistance (R)', type: 'number', defaultValue: 10000, unit: 'Ω', halfWidth: true },
      { id: 'cUf', label: 'Capacitance (C)', type: 'number', defaultValue: 10, unit: 'µF', halfWidth: true },
    ],
    relatedIds: ['ohms-law', 'resistor-network'],
    calculate: (inputs, { precision }) => {
      const tau = num(inputs.rOhm) * (num(inputs.cUf) * 1e-6);
      const fc = tau > 0 ? 1 / (2 * Math.PI * tau) : 0;
      return {
        primaryLabel: 'Time Constant (τ = RC)',
        primaryValue: `${formatNumber(tau * 1000, precision)} ms`,
        breakdown: [
          { label: '−3 dB Cutoff Frequency', value: `${formatNumber(fc, precision)} Hz`, highlight: true },
          { label: '99.3% Full Charge (5τ)', value: `${formatNumber(tau * 5000, 2)} ms` },
        ],
      };
    },
  },

  // ===================== CHEMISTRY (12) =====================
  {
    id: 'molarity-calculator',
    name: 'Molarity & Solution Mass',
    shortName: 'Molarity',
    category: 'chemistry',
    template: 'formula',
    description: 'Calculate molar concentration (mol/L) and mass of solute needed for laboratory stock solutions.',
    keywords: ['molarity', 'molar', 'solution', 'moles', 'chemistry', 'concentration'],
    formula: 'M = mass / (MolarMass × Volume_L)',
    inputs: [
      { id: 'massG', label: 'Solute Mass', type: 'number', defaultValue: 5.844, unit: 'g', halfWidth: true },
      { id: 'mm', label: 'Molar Mass (e.g. NaCl = 58.44)', type: 'number', defaultValue: 58.44, unit: 'g/mol', halfWidth: true },
      { id: 'volMl', label: 'Solution Volume', type: 'number', defaultValue: 500, unit: 'mL', halfWidth: true },
    ],
    relatedIds: ['solution-dilution', 'molar-mass', 'stoichiometry-moles'],
    calculate: (inputs, { precision }) => {
      const moles = num(inputs.massG) / Math.max(1e-9, num(inputs.mm));
      const volL = Math.max(1e-9, num(inputs.volMl) / 1000);
      const M = moles / volL;
      return {
        primaryLabel: 'Molar Concentration (M)',
        primaryValue: `${formatNumber(M, precision)} mol/L`,
        breakdown: [
          { label: 'Moles of Solute', value: `${formatNumber(moles, precision)} mol`, highlight: true },
          { label: 'Millimolar (mM)', value: `${formatNumber(M * 1000, 2)} mM` },
        ],
      };
    },
  },
  {
    id: 'solution-dilution',
    name: 'Solution Dilution (C₁V₁ = C₂V₂)',
    shortName: 'Dilution C₁V₁',
    category: 'chemistry',
    template: 'formula',
    description: 'Find exact stock volume V₁ and solvent volume needed to prepare a diluted solution.',
    keywords: ['dilution', 'c1v1', 'stock', 'buffer', 'lab'],
    formula: 'V₁ = (C₂ × V₂) / C₁',
    inputs: [
      { id: 'c1', label: 'Stock Concentration (C₁)', type: 'number', defaultValue: 10, unit: 'M', halfWidth: true },
      { id: 'c2', label: 'Target Concentration (C₂)', type: 'number', defaultValue: 0.5, unit: 'M', halfWidth: true },
      { id: 'v2', label: 'Target Final Volume (V₂)', type: 'number', defaultValue: 250, unit: 'mL', halfWidth: true },
    ],
    relatedIds: ['molarity-calculator', 'ph-calculator'],
    calculate: (inputs, { precision }) => {
      const c1 = Math.max(1e-9, num(inputs.c1)), c2 = num(inputs.c2), v2 = num(inputs.v2);
      const v1 = (c2 * v2) / c1;
      return {
        primaryLabel: 'Stock Solution Volume (V₁)',
        primaryValue: `${formatNumber(v1, precision)} mL`,
        breakdown: [
          { label: 'Solvent / Water to Add', value: `${formatNumber(Math.max(0, v2 - v1), precision)} mL`, highlight: true },
          { label: 'Dilution Factor', value: `${formatNumber(c1 / (c2 || 1), 2)}×` },
        ],
      };
    },
  },
  {
    id: 'ph-calculator',
    name: 'pH, pOH & [H⁺] Concentration',
    shortName: 'pH & pOH',
    category: 'chemistry',
    template: 'formula',
    description: 'Convert hydrogen ion concentration [H⁺] to pH, pOH, [OH⁻], and acidity classification.',
    keywords: ['ph', 'poh', 'acid', 'base', 'hydrogen', 'alkaline'],
    formula: 'pH = −log₁₀[H⁺],  pH + pOH = 14',
    inputs: [{ id: 'hPlus', label: '[H⁺] Concentration (mol/L)', type: 'text', defaultValue: '0.00025' }],
    relatedIds: ['henderson-hasselbalch', 'molarity-calculator'],
    calculate: (inputs, { precision }) => {
      const h = parseFloat(str(inputs.hPlus));
      if (!Number.isFinite(h) || h <= 0) return { primaryLabel: 'pH', primaryValue: 'Invalid', breakdown: [], error: 'Enter positive molar concentration (e.g. 1e-4).' };
      const ph = -Math.log10(h);
      const poh = 14 - ph;
      const cls = ph < 6.95 ? 'Acidic' : ph > 7.05 ? 'Basic / Alkaline' : 'Neutral';
      return {
        primaryLabel: 'Solution pH (at 25°C)',
        primaryValue: formatNumber(ph, Math.min(precision, 3)),
        breakdown: [
          { label: 'Classification', value: cls, highlight: true },
          { label: 'pOH', value: formatNumber(poh, 3) },
          { label: '[OH⁻] Concentration', value: `${Math.pow(10, -poh).toExponential(3)} M` },
        ],
      };
    },
  },
  {
    id: 'molar-mass',
    name: 'Molecular Weight / Molar Mass',
    shortName: 'Molar Mass',
    category: 'chemistry',
    template: 'formula',
    description: 'Parse chemical formulas (H2O, C6H12O6, H2SO4, NaCl) into exact IUPAC molar mass in g/mol.',
    keywords: ['molar mass', 'molecular weight', 'formula', 'periodic table', 'atoms'],
    formula: 'MM = Σ (Atomic Mass × Count)',
    inputs: [{ id: 'formula', label: 'Chemical Formula', type: 'text', defaultValue: 'C6H12O6' }],
    presets: [
      { label: 'Glucose (C6H12O6)', values: { formula: 'C6H12O6' } },
      { label: 'Sulfuric Acid (H2SO4)', values: { formula: 'H2SO4' } },
      { label: 'Caffeine (C8H10N4O2)', values: { formula: 'C8H10N4O2' } },
    ],
    relatedIds: ['molarity-calculator', 'stoichiometry-moles'],
    calculate: (inputs, { precision }) => {
      const res = parseFormulaMass(str(inputs.formula, 'H2O'));
      if (res.error) return { primaryLabel: 'Molar Mass', primaryValue: 'Invalid', breakdown: [], error: res.error };
      return {
        primaryLabel: `Molar Mass of ${str(inputs.formula)}`,
        primaryValue: `${formatNumber(res.mass, Math.min(precision, 4))} g/mol`,
        breakdown: [{ label: 'Elemental Breakdown', value: res.parts.join(' · '), highlight: true }],
      };
    },
  },
  {
    id: 'percent-yield',
    name: 'Reaction Percent Yield',
    shortName: 'Percent Yield',
    category: 'chemistry',
    template: 'formula',
    description: 'Compare actual laboratory product mass against theoretical stoichiometric yield.',
    keywords: ['percent yield', 'synthesis', 'reaction', 'theoretical'],
    formula: '% Yield = (Actual / Theoretical) × 100',
    inputs: [
      { id: 'actual', label: 'Actual Yield', type: 'number', defaultValue: 18.4, unit: 'g', halfWidth: true },
      { id: 'theoretical', label: 'Theoretical Yield', type: 'number', defaultValue: 22.0, unit: 'g', halfWidth: true },
    ],
    relatedIds: ['stoichiometry-moles', 'molar-mass'],
    calculate: (inputs) => {
      const act = num(inputs.actual), th = Math.max(1e-9, num(inputs.theoretical));
      const pct = (act / th) * 100;
      return {
        primaryLabel: 'Percent Yield',
        primaryValue: formatPercent(pct, 2),
        breakdown: [{ label: 'Mass Loss', value: `${formatNumber(Math.max(0, th - act), 3)} g`, highlight: true }],
      };
    },
  },
  {
    id: 'half-life-decay',
    name: 'Radioactive Half-Life Decay',
    shortName: 'Half-Life',
    category: 'chemistry',
    template: 'formula',
    description: 'Compute remaining isotope quantity, decay constant λ, and mean lifetime τ.',
    keywords: ['half-life', 'radioactive', 'decay', 'isotope', 'carbon 14'],
    formula: 'N(t) = N₀ · (1/2)^(t / t½)',
    inputs: [
      { id: 'n0', label: 'Initial Quantity (N₀)', type: 'number', defaultValue: 100, halfWidth: true },
      { id: 'tHalf', label: 'Half-Life (t½)', type: 'number', defaultValue: 5730, halfWidth: true },
      { id: 't', label: 'Elapsed Time (t)', type: 'number', defaultValue: 11460, halfWidth: true },
    ],
    relatedIds: ['exponential-decay', 'arrhenius-rate'],
    calculate: (inputs, { precision }) => {
      const n0 = num(inputs.n0), th = Math.max(1e-9, num(inputs.tHalf)), t = num(inputs.t);
      const nt = n0 * Math.pow(0.5, t / th);
      const lam = Math.LN2 / th;
      return {
        primaryLabel: 'Remaining Quantity N(t)',
        primaryValue: formatNumber(nt, precision),
        breakdown: [
          { label: 'Half-Lives Elapsed', value: formatNumber(t / th, 3), highlight: true },
          { label: 'Decay Constant (λ)', value: lam.toExponential(4) },
          { label: 'Mean Lifetime (1/λ)', value: formatNumber(1 / lam, 2) },
        ],
      };
    },
  },
  {
    id: 'boyles-law',
    name: 'Boyle’s Law (P₁V₁ = P₂V₂)',
    shortName: 'Boyle’s Law',
    category: 'chemistry',
    template: 'formula',
    description: 'Solve isothermal gas pressure P₂ after volume expansion or compression.',
    keywords: ['boyle', 'gas law', 'pressure', 'volume', 'isothermal'],
    formula: 'P₂ = (P₁ · V₁) / V₂',
    inputs: [
      { id: 'p1', label: 'Initial Pressure (P₁)', type: 'number', defaultValue: 1.0, unit: 'atm', halfWidth: true },
      { id: 'v1', label: 'Initial Volume (V₁)', type: 'number', defaultValue: 12, unit: 'L', halfWidth: true },
      { id: 'v2', label: 'Final Volume (V₂)', type: 'number', defaultValue: 4, unit: 'L', halfWidth: true },
    ],
    relatedIds: ['charles-law', 'ideal-gas-law'],
    calculate: (inputs, { precision }) => {
      const p2 = (num(inputs.p1) * num(inputs.v1)) / Math.max(1e-9, num(inputs.v2));
      return {
        primaryLabel: 'Final Pressure (P₂)',
        primaryValue: `${formatNumber(p2, precision)} atm`,
        breakdown: [{ label: 'Compression Ratio', value: `${formatNumber(num(inputs.v1) / Math.max(1e-9, num(inputs.v2)), 2)}×`, highlight: true }],
      };
    },
  },
  {
    id: 'charles-law',
    name: 'Charles’s Law (V₁/T₁ = V₂/T₂)',
    shortName: 'Charles’s Law',
    category: 'chemistry',
    template: 'formula',
    description: 'Calculate isobaric gas volume expansion with Kelvin temperature change.',
    keywords: ['charles', 'gas law', 'temperature', 'volume'],
    formula: 'V₂ = V₁ × (T₂ / T₁)',
    inputs: [
      { id: 'v1', label: 'Initial Volume (V₁)', type: 'number', defaultValue: 5, unit: 'L', halfWidth: true },
      { id: 't1', label: 'Initial Temp (T₁)', type: 'number', defaultValue: 293.15, unit: 'K', halfWidth: true },
      { id: 't2', label: 'Final Temp (T₂)', type: 'number', defaultValue: 373.15, unit: 'K', halfWidth: true },
    ],
    relatedIds: ['boyles-law', 'ideal-gas-law'],
    calculate: (inputs, { precision }) => {
      const v2 = num(inputs.v1) * (num(inputs.t2) / Math.max(1e-9, num(inputs.t1)));
      return {
        primaryLabel: 'Final Volume (V₂)',
        primaryValue: `${formatNumber(v2, precision)} L`,
        breakdown: [{ label: 'Volume Change', value: `${v2 - num(inputs.v1) >= 0 ? '+' : ''}${formatNumber(v2 - num(inputs.v1), 3)} L`, highlight: true }],
      };
    },
  },
  {
    id: 'henderson-hasselbalch',
    name: 'Henderson-Hasselbalch Buffer pH',
    shortName: 'Buffer pH',
    category: 'chemistry',
    template: 'formula',
    description: 'Compute exact buffer solution pH from weak acid pKa and conjugate base/acid ratio.',
    keywords: ['buffer', 'pka', 'henderson', 'hasselbalch', 'biochemistry'],
    formula: 'pH = pKₐ + log₁₀([A⁻] / [HA])',
    inputs: [
      { id: 'pka', label: 'Acid pKₐ (e.g. Acetate = 4.76)', type: 'number', defaultValue: 4.76, halfWidth: true },
      { id: 'base', label: 'Conjugate Base [A⁻]', type: 'number', defaultValue: 0.15, unit: 'M', halfWidth: true },
      { id: 'acid', label: 'Weak Acid [HA]', type: 'number', defaultValue: 0.10, unit: 'M', halfWidth: true },
    ],
    relatedIds: ['ph-calculator', 'molarity-calculator'],
    calculate: (inputs) => {
      const pka = num(inputs.pka), b = Math.max(1e-9, num(inputs.base)), a = Math.max(1e-9, num(inputs.acid));
      const ph = pka + Math.log10(b / a);
      return {
        primaryLabel: 'Buffer Solution pH',
        primaryValue: formatNumber(ph, 3),
        breakdown: [{ label: 'Base / Acid Ratio', value: formatNumber(b / a, 3), highlight: true }],
      };
    },
  },
  {
    id: 'arrhenius-rate',
    name: 'Arrhenius Reaction Rate Constant',
    shortName: 'Arrhenius Rate',
    category: 'chemistry',
    template: 'formula',
    description: 'Evaluate temperature-dependent reaction rate constant k from activation energy Eₐ.',
    keywords: ['arrhenius', 'kinetics', 'activation energy', 'rate constant'],
    formula: 'k = A · exp(−Eₐ / RT)',
    inputs: [
      { id: 'A', label: 'Pre-exponential Factor (A)', type: 'number', defaultValue: 1e11, halfWidth: true },
      { id: 'eaKj', label: 'Activation Energy (Eₐ)', type: 'number', defaultValue: 65, unit: 'kJ/mol', halfWidth: true },
      { id: 'tK', label: 'Temperature (T)', type: 'number', defaultValue: 298.15, unit: 'K', halfWidth: true },
    ],
    relatedIds: ['half-life-decay', 'ideal-gas-law'],
    calculate: (inputs) => {
      const k = num(inputs.A) * Math.exp(-(num(inputs.eaKj) * 1000) / (8.3144626 * Math.max(1, num(inputs.tK))));
      return {
        primaryLabel: 'Rate Constant (k)',
        primaryValue: `${k.toExponential(4)} s⁻¹`,
        breakdown: [{ label: 'Boltzmann Factor exp(−Ea/RT)', value: Math.exp(-(num(inputs.eaKj) * 1000) / (8.3144626 * num(inputs.tK))).toExponential(3), highlight: true }],
      };
    },
  },
  {
    id: 'osmotic-pressure',
    name: 'Osmotic Pressure (van ’t Hoff)',
    shortName: 'Osmotic Pressure',
    category: 'chemistry',
    template: 'formula',
    description: 'Calculate solution osmotic pressure Π = iMRT for biological and membrane systems.',
    keywords: ['osmotic', 'van t hoff', 'membrane', 'molarity'],
    formula: 'Π = i · M · R · T',
    inputs: [
      { id: 'i', label: 'van ’t Hoff Factor (i)', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'M', label: 'Molarity (M)', type: 'number', defaultValue: 0.15, unit: 'mol/L', halfWidth: true },
      { id: 'tK', label: 'Temperature (T)', type: 'number', defaultValue: 310.15, unit: 'K', halfWidth: true },
    ],
    relatedIds: ['molarity-calculator', 'ideal-gas-law'],
    calculate: (inputs, { precision }) => {
      const pi = num(inputs.i) * num(inputs.M) * 0.082057366 * num(inputs.tK);
      return {
        primaryLabel: 'Osmotic Pressure (Π)',
        primaryValue: `${formatNumber(pi, precision)} atm`,
        breakdown: [{ label: 'In Kilopascals', value: `${formatNumber(pi * 101.325, 2)} kPa`, highlight: true }],
      };
    },
  },
  {
    id: 'stoichiometry-moles',
    name: 'Mass ↔ Moles ↔ Avogadro Particles',
    shortName: 'Moles & Atoms',
    category: 'chemistry',
    template: 'formula',
    description: 'Convert sample mass in grams into moles and exact particle/molecule count using Avogadro’s number.',
    keywords: ['avogadro', 'moles', 'stoichiometry', 'molecules', 'grams'],
    formula: 'n = m / M,  N = n × 6.02214 × 10²³',
    inputs: [
      { id: 'mass', label: 'Sample Mass', type: 'number', defaultValue: 18.015, unit: 'g', halfWidth: true },
      { id: 'mm', label: 'Molar Mass', type: 'number', defaultValue: 18.015, unit: 'g/mol', halfWidth: true },
    ],
    relatedIds: ['molar-mass', 'molarity-calculator'],
    calculate: (inputs, { precision }) => {
      const n = num(inputs.mass) / Math.max(1e-9, num(inputs.mm));
      const N = n * 6.02214076e23;
      return {
        primaryLabel: 'Amount of Substance (n)',
        primaryValue: `${formatNumber(n, precision)} mol`,
        breakdown: [
          { label: 'Molecules / Atoms (N)', value: N.toExponential(4), highlight: true },
          { label: 'Millimoles (mmol)', value: `${formatNumber(n * 1000, 3)} mmol` },
        ],
      };
    },
  },
];
