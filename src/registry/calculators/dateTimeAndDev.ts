import type { CalculatorDefinition } from '../../types/calculator';
import { formatNumber, formatPercent, num, str } from '../../utils/format';

function parseDate(v: string): Date {
  const parts = v.split('-').map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date();
}

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let res = 0;
  for (const p of parts) {
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    res = ((res << 8) | n) >>> 0;
  }
  return res;
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  const full = cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const chan = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

function crc32(input: string): string {
  let crc = 0xffffffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i);
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export const DATETIME_AND_DEV_CALCULATORS: CalculatorDefinition[] = [
  // ===================== DATE & TIME (12) =====================
  {
    id: 'age-calculator',
    name: 'Exact Age Calculator',
    shortName: 'Age Calculator',
    category: 'datetime',
    template: 'datetime',
    description: 'Calculate exact chronological age in years, months, days, total weeks, hours, and countdown to next birthday.',
    keywords: ['age', 'birthday', 'dob', 'years old', 'date of birth'],
    formula: 'Target Date − Date of Birth',
    inputs: [
      { id: 'dob', label: 'Date of Birth', type: 'date', defaultValue: '1994-06-15', halfWidth: true },
      { id: 'asOf', label: 'Age at Date', type: 'date', defaultValue: '2026-11-27', halfWidth: true },
    ],
    relatedIds: ['date-difference', 'add-subtract-days', 'countdown-days'],
    calculate: (inputs) => {
      const dob = parseDate(str(inputs.dob, '1994-06-15'));
      const asOf = parseDate(str(inputs.asOf, '2026-11-27'));
      if (asOf < dob) return { primaryLabel: 'Age', primaryValue: 'Invalid', breakdown: [], error: 'Target date must be after Date of Birth.' };
      let years = asOf.getFullYear() - dob.getFullYear();
      let months = asOf.getMonth() - dob.getMonth();
      let days = asOf.getDate() - dob.getDate();
      if (days < 0) {
        months -= 1;
        const prevMonthDays = new Date(asOf.getFullYear(), asOf.getMonth(), 0).getDate();
        days += prevMonthDays;
      }
      if (months < 0) { years -= 1; months += 12; }
      const totalDays = Math.floor((asOf.getTime() - dob.getTime()) / 86400000);
      const nextBday = new Date(asOf.getFullYear(), dob.getMonth(), dob.getDate());
      if (nextBday <= asOf) nextBday.setFullYear(asOf.getFullYear() + 1);
      const daysUntilBday = Math.ceil((nextBday.getTime() - asOf.getTime()) / 86400000);
      return {
        primaryLabel: 'Exact Chronological Age',
        primaryValue: `${years} yrs, ${months} mos, ${days} days`,
        breakdown: [
          { label: 'Total Days Lived', value: formatNumber(totalDays, 0), highlight: true },
          { label: 'Total Weeks', value: formatNumber(Math.floor(totalDays / 7), 0) },
          { label: 'Total Hours (approx)', value: formatNumber(totalDays * 24, 0) },
          { label: 'Next Birthday In', value: `${daysUntilBday} days` },
        ],
      };
    },
  },
  {
    id: 'date-difference',
    name: 'Date Difference & Duration',
    shortName: 'Date Diff',
    category: 'datetime',
    template: 'datetime',
    description: 'Count calendar days, weeks, months, and weekend vs weekday split between any two dates.',
    keywords: ['days between', 'date diff', 'duration', 'calendar', 'interval'],
    formula: 'Δ = End Date − Start Date',
    inputs: [
      { id: 'start', label: 'Start Date', type: 'date', defaultValue: '2026-01-01', halfWidth: true },
      { id: 'end', label: 'End Date', type: 'date', defaultValue: '2026-12-31', halfWidth: true },
    ],
    relatedIds: ['business-days', 'add-subtract-days', 'age-calculator'],
    calculate: (inputs) => {
      const d1 = parseDate(str(inputs.start, '2026-01-01'));
      const d2 = parseDate(str(inputs.end, '2026-12-31'));
      const diffMs = Math.abs(d2.getTime() - d1.getTime());
      const totalDays = Math.round(diffMs / 86400000);
      let weekdays = 0;
      const cur = new Date(Math.min(d1.getTime(), d2.getTime()));
      for (let i = 0; i < totalDays; i++) {
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) weekdays++;
        cur.setDate(cur.getDate() + 1);
      }
      return {
        primaryLabel: 'Total Calendar Days',
        primaryValue: `${formatNumber(totalDays, 0)} days`,
        breakdown: [
          { label: 'Weeks + Remainder', value: `${Math.floor(totalDays / 7)} wks, ${totalDays % 7} days`, highlight: true },
          { label: 'Weekdays (Mon–Fri)', value: formatNumber(weekdays, 0) },
          { label: 'Weekend Days', value: formatNumber(totalDays - weekdays, 0) },
          { label: 'Hours / Minutes', value: `${formatNumber(totalDays * 24, 0)} hrs` },
        ],
      };
    },
  },
  {
    id: 'add-subtract-days',
    name: 'Add or Subtract Days from Date',
    shortName: 'Date Offset',
    category: 'datetime',
    template: 'datetime',
    description: 'Shift a date forward or backward by any number of days, weeks, or months.',
    keywords: ['add days', 'subtract days', 'deadline', 'due date', 'offset'],
    formula: 'Result Date = Start Date ± (Days + 7×Weeks)',
    inputs: [
      { id: 'start', label: 'Base Date', type: 'date', defaultValue: '2026-11-27', halfWidth: true },
      { id: 'days', label: 'Days to Add (negative to subtract)', type: 'number', defaultValue: 90, step: 1, halfWidth: true },
      { id: 'weeks', label: 'Additional Weeks', type: 'number', defaultValue: 0, step: 1, halfWidth: true },
    ],
    relatedIds: ['date-difference', 'business-days'],
    calculate: (inputs) => {
      const base = parseDate(str(inputs.start, '2026-11-27'));
      const offset = Math.round(num(inputs.days)) + Math.round(num(inputs.weeks)) * 7;
      const out = new Date(base);
      out.setDate(out.getDate() + offset);
      const formatted = out.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const iso = `${out.getFullYear()}-${String(out.getMonth() + 1).padStart(2, '0')}-${String(out.getDate()).padStart(2, '0')}`;
      return {
        primaryLabel: 'Resulting Date',
        primaryValue: formatted,
        breakdown: [
          { label: 'ISO 8601 Date', value: iso, highlight: true },
          { label: 'Total Shift', value: `${offset >= 0 ? '+' : ''}${offset} days` },
        ],
      };
    },
  },
  {
    id: 'business-days',
    name: 'Business Days Calculator',
    shortName: 'Business Days',
    category: 'datetime',
    template: 'datetime',
    description: 'Compute working days (Mon–Fri) between two dates excluding optional holiday count.',
    keywords: ['working days', 'business days', 'sla', 'weekdays', 'workdays'],
    formula: 'Net Workdays = Mon–Fri Days − Holidays',
    inputs: [
      { id: 'start', label: 'Start Date', type: 'date', defaultValue: '2026-11-01', halfWidth: true },
      { id: 'end', label: 'End Date', type: 'date', defaultValue: '2026-12-15', halfWidth: true },
      { id: 'holidays', label: 'Public Holidays in Range', type: 'number', defaultValue: 2, min: 0, step: 1, halfWidth: true },
    ],
    relatedIds: ['date-difference', 'work-hours'],
    calculate: (inputs) => {
      const d1 = parseDate(str(inputs.start, '2026-11-01'));
      const d2 = parseDate(str(inputs.end, '2026-12-15'));
      const s = new Date(Math.min(d1.getTime(), d2.getTime()));
      const e = new Date(Math.max(d1.getTime(), d2.getTime()));
      let count = 0;
      const cur = new Date(s);
      while (cur <= e) {
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) count++;
        cur.setDate(cur.getDate() + 1);
      }
      const net = Math.max(0, count - Math.round(num(inputs.holidays)));
      return {
        primaryLabel: 'Net Business Days',
        primaryValue: `${net} workdays`,
        breakdown: [
          { label: 'Gross Weekdays (inclusive)', value: `${count} days`, highlight: true },
          { label: 'Standard 8h Work Hours', value: `${formatNumber(net * 8, 0)} hours` },
          { label: 'Holidays Deducted', value: String(Math.round(num(inputs.holidays))) },
        ],
      };
    },
  },
  {
    id: 'time-duration',
    name: 'Time Duration & Adder',
    shortName: 'Time Duration',
    category: 'datetime',
    template: 'datetime',
    description: 'Calculate elapsed time between two 24-hour clock timestamps in hours, decimal hours, and minutes.',
    keywords: ['time', 'hours', 'duration', 'elapsed', 'shift', 'timesheet'],
    formula: 'Elapsed = End Time − Start Time − Break',
    inputs: [
      { id: 'start', label: 'Start Time', type: 'time', defaultValue: '09:15', halfWidth: true },
      { id: 'end', label: 'End Time', type: 'time', defaultValue: '17:45', halfWidth: true },
      { id: 'breakMin', label: 'Unpaid Break (minutes)', type: 'number', defaultValue: 30, min: 0, halfWidth: true },
    ],
    relatedIds: ['work-hours', 'time-unit-converter'],
    calculate: (inputs) => {
      const [sh, sm] = str(inputs.start, '09:00').split(':').map(Number);
      const [eh, em] = str(inputs.end, '17:00').split(':').map(Number);
      let diffMin = (eh * 60 + em) - (sh * 60 + sm);
      if (diffMin < 0) diffMin += 24 * 60;
      const netMin = Math.max(0, diffMin - num(inputs.breakMin));
      const hrs = Math.floor(netMin / 60);
      const mins = Math.round(netMin % 60);
      return {
        primaryLabel: 'Net Elapsed Duration',
        primaryValue: `${hrs}h ${mins}m`,
        breakdown: [
          { label: 'Decimal Hours (Timesheet)', value: `${formatNumber(netMin / 60, 2)} hrs`, highlight: true },
          { label: 'Total Minutes', value: `${netMin} min` },
          { label: 'Total Seconds', value: formatNumber(netMin * 60, 0) },
        ],
      };
    },
  },
  {
    id: 'timezone-converter',
    name: 'World Timezone Converter',
    shortName: 'Timezones',
    category: 'datetime',
    template: 'datetime',
    description: 'Convert a clock time cleanly across major global UTC offsets (PST, EST, UTC, CET, IST, SGT, JST).',
    keywords: ['timezone', 'utc', 'est', 'pst', 'ist', 'gmt', 'meeting', 'world clock'],
    formula: 'Target = Source + (Target Offset − Source Offset)',
    inputs: [
      { id: 'time', label: 'Source Clock Time', type: 'time', defaultValue: '10:00', halfWidth: true },
      {
        id: 'fromTz',
        label: 'From Timezone',
        type: 'select',
        defaultValue: '-8',
        halfWidth: true,
        options: [
          { label: 'PST / Los Angeles (UTC−8)', value: '-8' },
          { label: 'EST / New York (UTC−5)', value: '-5' },
          { label: 'UTC / London (UTC+0)', value: '0' },
          { label: 'CET / Berlin (UTC+1)', value: '1' },
          { label: 'GST / Dubai (UTC+4)', value: '4' },
          { label: 'IST / India (UTC+5:30)', value: '5.5' },
          { label: 'SGT / Singapore (UTC+8)', value: '8' },
          { label: 'JST / Tokyo (UTC+9)', value: '9' },
          { label: 'AEDT / Sydney (UTC+11)', value: '11' },
        ],
      },
      {
        id: 'toTz',
        label: 'To Timezone',
        type: 'select',
        defaultValue: '5.5',
        halfWidth: true,
        options: [
          { label: 'PST / Los Angeles (UTC−8)', value: '-8' },
          { label: 'EST / New York (UTC−5)', value: '-5' },
          { label: 'UTC / London (UTC+0)', value: '0' },
          { label: 'CET / Berlin (UTC+1)', value: '1' },
          { label: 'GST / Dubai (UTC+4)', value: '4' },
          { label: 'IST / India (UTC+5:30)', value: '5.5' },
          { label: 'SGT / Singapore (UTC+8)', value: '8' },
          { label: 'JST / Tokyo (UTC+9)', value: '9' },
          { label: 'AEDT / Sydney (UTC+11)', value: '11' },
        ],
      },
    ],
    relatedIds: ['unix-timestamp', 'time-duration'],
    calculate: (inputs) => {
      const [h, m] = str(inputs.time, '10:00').split(':').map(Number);
      const fromOff = num(inputs.fromTz, 0);
      const toOff = num(inputs.toTz, 0);
      const deltaMin = (toOff - fromOff) * 60;
      let total = h * 60 + m + deltaMin;
      let dayShift = 'Same day';
      if (total >= 1440) { total -= 1440; dayShift = 'Next day (+1d)'; }
      else if (total < 0) { total += 1440; dayShift = 'Previous day (−1d)'; }
      const th = Math.floor(total / 60);
      const tm = Math.round(total % 60);
      const pad = (v: number) => String(v).padStart(2, '0');
      const ampm = th >= 12 ? 'PM' : 'AM';
      const h12 = th % 12 || 12;
      return {
        primaryLabel: 'Converted Local Time',
        primaryValue: `${pad(th)}:${pad(tm)} (${h12}:${pad(tm)} ${ampm})`,
        breakdown: [
          { label: 'Day Offset', value: dayShift, highlight: true },
          { label: 'Time Difference', value: `${toOff - fromOff >= 0 ? '+' : ''}${toOff - fromOff} hours` },
        ],
      };
    },
  },
  {
    id: 'unix-timestamp',
    name: 'Unix Epoch Timestamp Converter',
    shortName: 'Unix Epoch',
    category: 'datetime',
    template: 'datetime',
    description: 'Convert Unix seconds or milliseconds to human-readable UTC and ISO-8601 timestamps.',
    keywords: ['unix', 'epoch', 'timestamp', 'posix', 'iso8601', 'utc'],
    formula: 'Seconds since 1970-01-01T00:00:00Z',
    inputs: [
      { id: 'epoch', label: 'Unix Timestamp (seconds or ms)', type: 'number', defaultValue: 1795703536 },
    ],
    relatedIds: ['timezone-converter', 'date-difference'],
    calculate: (inputs) => {
      const raw = num(inputs.epoch, 1795703536);
      const ms = Math.abs(raw) > 1e11 ? raw : raw * 1000;
      const d = new Date(ms);
      if (Number.isNaN(d.getTime())) return { primaryLabel: 'ISO Timestamp', primaryValue: 'Invalid', breakdown: [], error: 'Invalid timestamp.' };
      return {
        primaryLabel: 'ISO-8601 UTC Date',
        primaryValue: d.toISOString(),
        breakdown: [
          { label: 'UTC String', value: d.toUTCString(), highlight: true },
          { label: 'Local Browser Time', value: d.toLocaleString() },
          { label: 'Epoch (Seconds)', value: String(Math.floor(ms / 1000)) },
          { label: 'Epoch (Milliseconds)', value: String(Math.floor(ms)) },
        ],
      };
    },
  },
  {
    id: 'countdown-days',
    name: 'Event Countdown & Milestones',
    shortName: 'Countdown',
    category: 'datetime',
    template: 'datetime',
    description: 'Track exact days, weeks, and percentage of year elapsed until any upcoming milestone date.',
    keywords: ['countdown', 'days until', 'launch', 'deadline', 'event'],
    formula: 'Remaining = Target − Reference',
    inputs: [
      { id: 'from', label: 'Reference Date', type: 'date', defaultValue: '2026-11-27', halfWidth: true },
      { id: 'target', label: 'Target Event Date', type: 'date', defaultValue: '2027-01-01', halfWidth: true },
    ],
    relatedIds: ['date-difference', 'week-number'],
    calculate: (inputs) => {
      const f = parseDate(str(inputs.from, '2026-11-27'));
      const t = parseDate(str(inputs.target, '2027-01-01'));
      const diffDays = Math.round((t.getTime() - f.getTime()) / 86400000);
      return {
        primaryLabel: diffDays >= 0 ? 'Days Remaining' : 'Days Elapsed Since',
        primaryValue: `${Math.abs(diffDays)} days`,
        breakdown: [
          { label: 'Weeks', value: `${formatNumber(Math.abs(diffDays) / 7, 1)} weeks`, highlight: true },
          { label: 'Hours', value: formatNumber(Math.abs(diffDays) * 24, 0) },
          { label: 'Status', value: diffDays > 0 ? 'Upcoming' : diffDays === 0 ? 'Today' : 'In the Past' },
        ],
      };
    },
  },
  {
    id: 'week-number',
    name: 'ISO Week Number & Day of Year',
    shortName: 'Week Number',
    category: 'datetime',
    template: 'datetime',
    description: 'Determine the ISO-8601 week number, ordinal day of year (1–366), and quarter for any calendar date.',
    keywords: ['week number', 'iso week', 'day of year', 'quarter', 'julian'],
    formula: 'ISO-8601 Week 1 contains Jan 4',
    inputs: [{ id: 'date', label: 'Calendar Date', type: 'date', defaultValue: '2026-11-27' }],
    relatedIds: ['leap-year', 'date-difference'],
    calculate: (inputs) => {
      const d = parseDate(str(inputs.date, '2026-11-27'));
      const startOfYear = new Date(d.getFullYear(), 0, 1);
      const dayOfYear = Math.floor((d.getTime() - startOfYear.getTime()) / 86400000) + 1;
      const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
      const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
      const quarter = Math.floor(d.getMonth() / 3) + 1;
      return {
        primaryLabel: 'ISO-8601 Week Number',
        primaryValue: `Week ${weekNo} (${d.getFullYear()})`,
        breakdown: [
          { label: 'Day of Year', value: `Day ${dayOfYear} of 365`, highlight: true },
          { label: 'Calendar Quarter', value: `Q${quarter}` },
          { label: 'Year Progress', value: formatPercent((dayOfYear / 365) * 100, 1) },
        ],
      };
    },
  },
  {
    id: 'leap-year',
    name: 'Leap Year Checker',
    shortName: 'Leap Year',
    category: 'datetime',
    template: 'datetime',
    description: 'Verify Gregorian leap year rules and display the nearest surrounding leap years.',
    keywords: ['leap year', 'february 29', 'gregorian', 'calendar'],
    formula: '(Y % 4 == 0 && Y % 100 != 0) || (Y % 400 == 0)',
    inputs: [{ id: 'year', label: 'Year', type: 'number', defaultValue: 2028, step: 1 }],
    relatedIds: ['week-number', 'date-difference'],
    calculate: (inputs) => {
      const y = Math.round(num(inputs.year, 2028));
      const isLeap = (yr: number) => (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      const leap = isLeap(y);
      let next = y + 1; while (!isLeap(next)) next++;
      let prev = y - 1; while (!isLeap(prev)) prev--;
      return {
        primaryLabel: `Is ${y} a Leap Year?`,
        primaryValue: leap ? 'Yes — Leap Year (366 days)' : 'No — Common Year (365 days)',
        breakdown: [
          { label: 'Previous Leap Year', value: String(prev) },
          { label: 'Next Leap Year', value: String(next), highlight: true },
        ],
      };
    },
  },
  {
    id: 'sleep-cycle',
    name: 'Sleep Cycle Calculator',
    shortName: 'Sleep Cycles',
    category: 'datetime',
    template: 'datetime',
    description: 'Plan optimal bedtimes around 90-minute REM/NREM sleep cycles and average 15-minute sleep onset latency.',
    keywords: ['sleep', 'rem', 'bedtime', 'wake up', '90 minute'],
    formula: 'Bedtime = Wake Time − (Cycles × 90m + 15m)',
    inputs: [{ id: 'wake', label: 'Desired Wake-Up Time', type: 'time', defaultValue: '07:00' }],
    relatedIds: ['work-hours', 'time-duration'],
    calculate: (inputs) => {
      const [wh, wm] = str(inputs.wake, '07:00').split(':').map(Number);
      const wakeMin = wh * 60 + wm;
      const fmt = (mins: number) => {
        const norm = ((mins % 1440) + 1440) % 1440;
        const h = Math.floor(norm / 60), m = norm % 60;
        const ap = h >= 12 ? 'PM' : 'AM';
        return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ap}`;
      };
      return {
        primaryLabel: 'Recommended Bedtime (5 Cycles · 7.5h)',
        primaryValue: fmt(wakeMin - 5 * 90 - 15),
        breakdown: [
          { label: '6 Cycles (9h sleep)', value: fmt(wakeMin - 6 * 90 - 15) },
          { label: '5 Cycles (7.5h optimal)', value: fmt(wakeMin - 5 * 90 - 15), highlight: true },
          { label: '4 Cycles (6h minimum)', value: fmt(wakeMin - 4 * 90 - 15) },
        ],
      };
    },
  },
  {
    id: 'work-hours',
    name: 'Weekly Work Hours & Overtime',
    shortName: 'Work Hours',
    category: 'datetime',
    template: 'datetime',
    description: 'Compute regular vs overtime weekly compensation and effective blended hourly pay.',
    keywords: ['overtime', 'work hours', 'timesheet', 'wages', 'payroll'],
    formula: 'Pay = RegHrs × Rate + OTHrs × Rate × Multiplier',
    inputs: [
      { id: 'hours', label: 'Total Weekly Hours', type: 'number', defaultValue: 46, halfWidth: true },
      { id: 'rate', label: 'Hourly Rate', type: 'number', defaultValue: 45, unit: '$/hr', halfWidth: true },
      { id: 'threshold', label: 'Regular Hours Cap', type: 'number', defaultValue: 40, halfWidth: true },
      { id: 'otMult', label: 'Overtime Multiplier', type: 'number', defaultValue: 1.5, step: 0.1, halfWidth: true },
    ],
    relatedIds: ['hourly-to-salary', 'time-duration'],
    calculate: (inputs) => {
      const h = Math.max(0, num(inputs.hours)), r = Math.max(0, num(inputs.rate));
      const cap = Math.max(0, num(inputs.threshold, 40)), mult = Math.max(1, num(inputs.otMult, 1.5));
      const reg = Math.min(h, cap), ot = Math.max(0, h - cap);
      const gross = reg * r + ot * r * mult;
      return {
        primaryLabel: 'Gross Weekly Pay',
        primaryValue: `$${formatNumber(gross, 2)}`,
        breakdown: [
          { label: `Regular Pay (${reg}h)`, value: `$${formatNumber(reg * r, 2)}` },
          { label: `Overtime Pay (${ot}h @ ${mult}×)`, value: `$${formatNumber(ot * r * mult, 2)}`, highlight: true },
          { label: 'Effective Blended Rate', value: h > 0 ? `$${formatNumber(gross / h, 2)}/hr` : '—' },
        ],
      };
    },
  },

  // ===================== PROGRAMMING & DEVELOPER (15) =====================
  {
    id: 'programmer-calculator',
    name: 'Programmer Base & Bitwise Calculator',
    shortName: 'Programmer',
    category: 'programming',
    template: 'programmer',
    description: 'Interactive HEX, DEC, OCT, and BIN converter with 64-bit/32-bit bitwise AND, OR, XOR, NOT, and shift operations.',
    keywords: ['programmer', 'hex', 'binary', 'octal', 'decimal', 'bitwise', 'xor', 'shift', 'base'],
    relatedIds: ['ipv4-subnet', 'bitwise-operations', 'chmod-calculator'],
  },
  {
    id: 'ipv4-subnet',
    name: 'IPv4 Subnet & CIDR Calculator',
    shortName: 'IPv4 / CIDR',
    category: 'programming',
    template: 'formula',
    description: 'Compute network address, broadcast address, subnet mask, wildcard mask, and usable host range from IPv4/CIDR.',
    keywords: ['ip', 'ipv4', 'cidr', 'subnet', 'netmask', 'networking', 'devops', 'vpc'],
    formula: 'Usable Hosts = 2^(32 − prefix) − 2',
    inputs: [
      { id: 'ip', label: 'IPv4 Address', type: 'text', defaultValue: '192.168.10.42', halfWidth: true },
      { id: 'prefix', label: 'CIDR Prefix (/0 – /32)', type: 'number', defaultValue: 24, min: 0, max: 32, step: 1, halfWidth: true },
    ],
    relatedIds: ['programmer-calculator', 'bandwidth-download'],
    calculate: (inputs) => {
      const ipNum = ipToInt(str(inputs.ip, '192.168.10.42'));
      const prefix = Math.max(0, Math.min(32, Math.floor(num(inputs.prefix, 24))));
      if (ipNum === null) return { primaryLabel: 'Network CIDR', primaryValue: 'Invalid IP', breakdown: [], error: 'Enter a valid IPv4 address (e.g. 10.0.1.5).' };
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      const wildcard = (~mask) >>> 0;
      const network = (ipNum & mask) >>> 0;
      const broadcast = (network | wildcard) >>> 0;
      const totalAddrs = Math.pow(2, 32 - prefix);
      const usable = prefix >= 31 ? (prefix === 32 ? 1 : 2) : totalAddrs - 2;
      const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
      const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
      return {
        primaryLabel: 'Network Address',
        primaryValue: `${intToIp(network)}/${prefix}`,
        breakdown: [
          { label: 'Subnet Mask', value: intToIp(mask), highlight: true },
          { label: 'Usable Host Range', value: `${intToIp(firstHost)} – ${intToIp(lastHost)}` },
          { label: 'Broadcast Address', value: intToIp(broadcast) },
          { label: 'Usable Hosts / Total IPs', value: `${formatNumber(usable, 0)} / ${formatNumber(totalAddrs, 0)}` },
          { label: 'Wildcard Mask', value: intToIp(wildcard) },
        ],
      };
    },
  },
  {
    id: 'color-converter',
    name: 'Color Converter (HEX / RGB / HSL / CMYK)',
    shortName: 'Color Spaces',
    category: 'programming',
    template: 'formula',
    description: 'Translate CSS colors accurately between HEX, RGB, HSL, CMYK, and relative luminance.',
    keywords: ['color', 'hex', 'rgb', 'hsl', 'cmyk', 'css', 'design'],
    formula: 'sRGB → HSL & CMYK',
    inputs: [{ id: 'hex', label: 'HEX Color Code', type: 'text', defaultValue: '#E54826' }],
    relatedIds: ['wcag-contrast', 'css-clamp'],
    calculate: (inputs) => {
      const rgb = hexToRgb(str(inputs.hex, '#E54826'));
      if (!rgb) return { primaryLabel: 'RGB', primaryValue: 'Invalid HEX', breakdown: [], error: 'Use 3 or 6 digit HEX (e.g. #E54826).' };
      const [r, g, b] = rgb;
      const rn = r / 255, gn = g / 255, bn = b / 255;
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
      let h = 0;
      if (d !== 0) {
        if (max === rn) h = ((gn - bn) / d) % 6;
        else if (max === gn) h = (bn - rn) / d + 2;
        else h = (rn - gn) / d + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
      }
      const l = (max + min) / 2;
      const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      const k = 1 - max;
      const c = k < 1 ? (1 - rn - k) / (1 - k) : 0;
      const m = k < 1 ? (1 - gn - k) / (1 - k) : 0;
      const y = k < 1 ? (1 - bn - k) / (1 - k) : 0;
      return {
        primaryLabel: 'RGB Value',
        primaryValue: `rgb(${r}, ${g}, ${b})`,
        breakdown: [
          { label: 'HSL', value: `hsl(${h}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`, highlight: true },
          { label: 'CMYK', value: `${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%` },
          { label: 'Relative Luminance', value: formatNumber(relLuminance(rgb), 4) },
        ],
      };
    },
  },
  {
    id: 'wcag-contrast',
    name: 'WCAG Accessibility Contrast Ratio',
    shortName: 'WCAG Contrast',
    category: 'programming',
    template: 'formula',
    description: 'Check AA and AAA readability contrast ratios between foreground and background HEX colors.',
    keywords: ['wcag', 'contrast', 'a11y', 'accessibility', 'color', 'aa', 'aaa'],
    formula: 'CR = (L₁ + 0.05) / (L₂ + 0.05)',
    inputs: [
      { id: 'fg', label: 'Foreground Text HEX', type: 'text', defaultValue: '#171717', halfWidth: true },
      { id: 'bg', label: 'Background Surface HEX', type: 'text', defaultValue: '#FFFFFF', halfWidth: true },
    ],
    relatedIds: ['color-converter', 'typography-unit-converter'],
    calculate: (inputs) => {
      const fg = hexToRgb(str(inputs.fg, '#171717'));
      const bg = hexToRgb(str(inputs.bg, '#FFFFFF'));
      if (!fg || !bg) return { primaryLabel: 'Contrast Ratio', primaryValue: 'Invalid HEX', breakdown: [], error: 'Enter valid 6-digit HEX colors.' };
      const l1 = relLuminance(fg), l2 = relLuminance(bg);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      return {
        primaryLabel: 'WCAG Contrast Ratio',
        primaryValue: `${formatNumber(ratio, 2)} : 1`,
        breakdown: [
          { label: 'Normal Text AA (≥ 4.5:1)', value: ratio >= 4.5 ? 'Pass' : 'Fail', highlight: true },
          { label: 'Normal Text AAA (≥ 7.0:1)', value: ratio >= 7.0 ? 'Pass' : 'Fail' },
          { label: 'Large Text / UI AA (≥ 3.0:1)', value: ratio >= 3.0 ? 'Pass' : 'Fail' },
        ],
      };
    },
  },
  {
    id: 'chmod-calculator',
    name: 'Unix Chmod Permissions Calculator',
    shortName: 'Chmod',
    category: 'programming',
    template: 'formula',
    description: 'Translate Unix octal chmod codes (e.g. 755, 644) to symbolic rwx notation and permission breakdown.',
    keywords: ['chmod', 'unix', 'linux', 'permissions', 'octal', 'rwx', 'shell'],
    formula: 'Read=4, Write=2, Execute=1',
    inputs: [{ id: 'octal', label: '3-Digit Octal Mode (e.g. 755)', type: 'text', defaultValue: '755' }],
    relatedIds: ['programmer-calculator', 'bitwise-operations'],
    calculate: (inputs) => {
      const code = str(inputs.octal, '755').trim();
      if (!/^[0-7]{3}$/.test(code)) return { primaryLabel: 'Symbolic Mode', primaryValue: 'Invalid', breakdown: [], error: 'Enter 3 octal digits (0–7), e.g. 644 or 755.' };
      const toSym = (d: number) => `${d & 4 ? 'r' : '-'}${d & 2 ? 'w' : '-'}${d & 1 ? 'x' : '-'}`;
      const [u, g, o] = code.split('').map(Number);
      const sym = `${toSym(u)}${toSym(g)}${toSym(o)}`;
      return {
        primaryLabel: 'Symbolic Permission',
        primaryValue: `-${sym}`,
        breakdown: [
          { label: 'Shell Command', value: `chmod ${code} <file>`, highlight: true },
          { label: 'Owner (User)', value: `${u} (${toSym(u)})` },
          { label: 'Group', value: `${g} (${toSym(g)})` },
          { label: 'Public (Others)', value: `${o} (${toSym(o)})` },
        ],
      };
    },
  },
  {
    id: 'base64-codec',
    name: 'Base64 Encoder & Decoder',
    shortName: 'Base64',
    category: 'programming',
    template: 'formula',
    description: 'Encode UTF-8 text to Base64 or decode Base64 strings back to readable UTF-8 text.',
    keywords: ['base64', 'encode', 'decode', 'utf8', 'developer'],
    formula: 'RFC 4648 Base64 Encoding',
    inputs: [
      {
        id: 'mode',
        label: 'Operation',
        type: 'select',
        defaultValue: 'encode',
        options: [
          { label: 'Encode Text → Base64', value: 'encode' },
          { label: 'Decode Base64 → Text', value: 'decode' },
        ],
      },
      { id: 'text', label: 'Input String', type: 'textarea', defaultValue: 'CalcuDesk Precision Engine' },
    ],
    relatedIds: ['url-encoder', 'checksum-crc32'],
    calculate: (inputs) => {
      const mode = str(inputs.mode, 'encode');
      const text = str(inputs.text);
      try {
        const out = mode === 'encode'
          ? btoa(unescape(encodeURIComponent(text)))
          : decodeURIComponent(escape(atob(text.trim())));
        return {
          primaryLabel: mode === 'encode' ? 'Base64 Output' : 'Decoded Text',
          primaryValue: out || '(empty)',
          breakdown: [
            { label: 'Input Length', value: `${text.length} chars` },
            { label: 'Output Length', value: `${out.length} chars`, highlight: true },
          ],
        };
      } catch {
        return { primaryLabel: 'Base64 Output', primaryValue: 'Invalid Base64', breakdown: [], error: 'Input is not a valid Base64 string.' };
      }
    },
  },
  {
    id: 'url-encoder',
    name: 'URL Percent Encoder / Decoder',
    shortName: 'URL Codec',
    category: 'programming',
    template: 'formula',
    description: 'Safely percent-encode query parameters or decode escaped URIs.',
    keywords: ['url', 'uri', 'encodeURIComponent', 'query string', 'percent'],
    formula: 'RFC 3986 Percent-Encoding',
    inputs: [
      {
        id: 'mode',
        label: 'Mode',
        type: 'select',
        defaultValue: 'encode',
        options: [
          { label: 'Encode URI Component', value: 'encode' },
          { label: 'Decode URI Component', value: 'decode' },
        ],
      },
      { id: 'text', label: 'Input Text', type: 'textarea', defaultValue: 'https://calcudesk.app/search?q=100 USD to INR&mode=deg' },
    ],
    relatedIds: ['base64-codec', 'json-size'],
    calculate: (inputs) => {
      const mode = str(inputs.mode, 'encode');
      const text = str(inputs.text);
      try {
        const out = mode === 'encode' ? encodeURIComponent(text) : decodeURIComponent(text);
        return {
          primaryLabel: mode === 'encode' ? 'Encoded String' : 'Decoded String',
          primaryValue: out,
          breakdown: [
            { label: 'Byte Size (UTF-8)', value: `${new TextEncoder().encode(out).length} bytes` },
          ],
        };
      } catch {
        return { primaryLabel: 'Output', primaryValue: 'Error', breakdown: [], error: 'Malformed percent-encoding sequence.' };
      }
    },
  },
  {
    id: 'bitwise-operations',
    name: 'Bitwise Logic & Shift Evaluator',
    shortName: 'Bitwise Ops',
    category: 'programming',
    template: 'formula',
    description: 'Evaluate 32-bit AND, OR, XOR, NAND, and bit-shift operations showing aligned binary & hex.',
    keywords: ['bitwise', 'and', 'or', 'xor', 'shift', 'mask', 'binary'],
    formula: 'A & B, A | B, A ^ B, A << k, A >> k',
    inputs: [
      { id: 'a', label: 'Operand A (Decimal)', type: 'number', defaultValue: 214, step: 1, halfWidth: true },
      { id: 'b', label: 'Operand B (Decimal)', type: 'number', defaultValue: 93, step: 1, halfWidth: true },
    ],
    relatedIds: ['programmer-calculator', 'chmod-calculator'],
    calculate: (inputs) => {
      const a = Math.trunc(num(inputs.a)) | 0;
      const b = Math.trunc(num(inputs.b)) | 0;
      const fmt = (n: number) => `${n >>> 0} (0x${(n >>> 0).toString(16).toUpperCase()} · 0b${(n >>> 0).toString(2).padStart(8, '0')})`;
      return {
        primaryLabel: 'A XOR B (A ^ B)',
        primaryValue: fmt(a ^ b),
        breakdown: [
          { label: 'A AND B (A & B)', value: fmt(a & b), highlight: true },
          { label: 'A OR B (A | B)', value: fmt(a | b) },
          { label: 'NOT A (~A, 32-bit)', value: fmt(~a) },
          { label: 'A << 1 / A >> 1', value: `${(a << 1) >>> 0} / ${(a >>> 1)}` },
        ],
      };
    },
  },
  {
    id: 'bandwidth-download',
    name: 'File Download & Transfer Time',
    shortName: 'Transfer Time',
    category: 'programming',
    template: 'formula',
    description: 'Estimate exact download or upload duration accounting for network protocol overhead.',
    keywords: ['download', 'upload', 'transfer', 'bandwidth', 'eta', 'mbps'],
    formula: 'Time = (FileSize × 8) / (Bandwidth × Efficiency)',
    inputs: [
      { id: 'sizeGb', label: 'File Size', type: 'number', defaultValue: 25, unit: 'GB', halfWidth: true },
      { id: 'speedMbps', label: 'Connection Speed', type: 'number', defaultValue: 300, unit: 'Mbps', halfWidth: true },
      { id: 'efficiency', label: 'TCP Protocol Efficiency', type: 'number', defaultValue: 90, unit: '%', halfWidth: true },
    ],
    relatedIds: ['data-rate-converter', 'digital-storage-converter'],
    calculate: (inputs) => {
      const gb = Math.max(0, num(inputs.sizeGb));
      const mbps = Math.max(0.01, num(inputs.speedMbps));
      const eff = Math.max(10, Math.min(100, num(inputs.efficiency, 90))) / 100;
      const bits = gb * 1000 * 1000 * 1000 * 8;
      const secs = bits / (mbps * 1e6 * eff);
      const h = Math.floor(secs / 3600);
      const m = Math.floor((secs % 3600) / 60);
      const s = Math.round(secs % 60);
      const label = h > 0 ? `${h}h ${m}m ${s}s` : m > 0 ? `${m}m ${s}s` : `${formatNumber(secs, 1)}s`;
      return {
        primaryLabel: 'Estimated Transfer Time',
        primaryValue: label,
        breakdown: [
          { label: 'Effective Throughput', value: `${formatNumber((mbps * eff) / 8, 2)} MB/s`, highlight: true },
          { label: 'Total Seconds', value: `${formatNumber(secs, 1)} s` },
        ],
      };
    },
  },
  {
    id: 'checksum-crc32',
    name: 'CRC-32 & FNV-1a Checksum',
    shortName: 'Checksum',
    category: 'programming',
    template: 'formula',
    description: 'Generate deterministic CRC-32 and 32-bit FNV-1a non-cryptographic hashes for strings and payloads.',
    keywords: ['crc32', 'hash', 'checksum', 'fnv', 'digest'],
    formula: 'IEEE 802.3 CRC-32 Polynomial 0xEDB88320',
    inputs: [{ id: 'text', label: 'Payload String', type: 'textarea', defaultValue: 'Hello, CalcuDesk!' }],
    relatedIds: ['base64-codec', 'token-entropy'],
    calculate: (inputs) => {
      const text = str(inputs.text);
      const c32 = crc32(text);
      let fnv = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) {
        fnv ^= text.charCodeAt(i);
        fnv = Math.imul(fnv, 0x01000193);
      }
      const fnvHex = (fnv >>> 0).toString(16).toUpperCase().padStart(8, '0');
      return {
        primaryLabel: 'CRC-32 Checksum (Hex)',
        primaryValue: `0x${c32}`,
        breakdown: [
          { label: 'FNV-1a 32-bit Hash', value: `0x${fnvHex}`, highlight: true },
          { label: 'UTF-8 Byte Length', value: `${new TextEncoder().encode(text).length} bytes` },
        ],
      };
    },
  },
  {
    id: 'token-entropy',
    name: 'Password & Token Entropy',
    shortName: 'Entropy',
    category: 'programming',
    template: 'formula',
    description: 'Compute Shannon keyspace entropy in bits and estimate brute-force crack resistance.',
    keywords: ['password', 'entropy', 'bits', 'security', 'keyspace', 'uuid'],
    formula: 'H = L × log₂(N)',
    inputs: [
      { id: 'length', label: 'Character Length (L)', type: 'number', defaultValue: 16, min: 1, max: 256, step: 1, halfWidth: true },
      { id: 'charset', label: 'Alphabet Size (N)', type: 'number', defaultValue: 94, min: 2, max: 256, step: 1, halfWidth: true, helpText: 'Digits=10, Hex=16, Alphanum=62, ASCII=94' },
    ],
    relatedIds: ['shannon-entropy', 'checksum-crc32'],
    calculate: (inputs) => {
      const L = Math.max(1, num(inputs.length, 16)), N = Math.max(2, num(inputs.charset, 62));
      const bits = L * Math.log2(N);
      const strength = bits < 40 ? 'Weak' : bits < 60 ? 'Moderate' : bits < 80 ? 'Strong' : 'Cryptographically Strong';
      const combosExp = (L * Math.log10(N));
      return {
        primaryLabel: 'Keyspace Entropy',
        primaryValue: `${formatNumber(bits, 2)} bits`,
        breakdown: [
          { label: 'Security Rating', value: strength, highlight: true },
          { label: 'Total Combinations', value: `~10^${formatNumber(combosExp, 1)}` },
          { label: 'Entropy per Character', value: `${formatNumber(Math.log2(N), 2)} bits` },
        ],
      };
    },
  },
  {
    id: 'ascii-unicode',
    name: 'ASCII & Unicode Codepoint Inspector',
    shortName: 'Unicode Lookup',
    category: 'programming',
    template: 'formula',
    description: 'Inspect UTF-16 codepoints, hex escapes, binary representation, and UTF-8 byte counts.',
    keywords: ['ascii', 'unicode', 'utf8', 'codepoint', 'char'],
    formula: 'Character → U+XXXX / Dec / Binary',
    inputs: [{ id: 'text', label: 'Character or Short Text', type: 'text', defaultValue: 'Σπ' }],
    relatedIds: ['programmer-calculator', 'base64-codec'],
    calculate: (inputs) => {
      const t = str(inputs.text, 'A');
      const chars = Array.from(t).slice(0, 8);
      if (chars.length === 0) return { primaryLabel: 'Codepoint', primaryValue: '—', breakdown: [] };
      const cp = chars[0].codePointAt(0) ?? 0;
      const bytes = new TextEncoder().encode(t).length;
      return {
        primaryLabel: `First Character ('${chars[0]}')`,
        primaryValue: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
        breakdown: [
          { label: 'Decimal Codepoint', value: String(cp), highlight: true },
          { label: 'Binary', value: `0b${cp.toString(2)}` },
          { label: 'All Characters (Hex)', value: chars.map((c) => `U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`).join(' ') },
          { label: 'Total UTF-8 Bytes', value: `${bytes} bytes` },
        ],
      };
    },
  },
  {
    id: 'json-size',
    name: 'JSON Validator & Payload Size',
    shortName: 'JSON Inspector',
    category: 'programming',
    template: 'formula',
    description: 'Validate JSON syntax, count keys/nesting depth, and compare raw vs minified UTF-8 byte sizes.',
    keywords: ['json', 'minify', 'payload', 'api', 'bytes', 'validate'],
    formula: 'JSON.parse + UTF-8 Byte Counting',
    inputs: [
      { id: 'json', label: 'JSON Payload', type: 'textarea', defaultValue: '{\n  "service": "CalcuDesk",\n  "tools": 265,\n  "precision": 14,\n  "offline": true\n}' },
    ],
    relatedIds: ['url-encoder', 'bandwidth-download'],
    calculate: (inputs) => {
      const raw = str(inputs.json);
      try {
        const parsed = JSON.parse(raw);
        const min = JSON.stringify(parsed);
        const rawBytes = new TextEncoder().encode(raw).length;
        const minBytes = new TextEncoder().encode(min).length;
        const savings = rawBytes > 0 ? ((rawBytes - minBytes) / rawBytes) * 100 : 0;
        const keys = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 0;
        return {
          primaryLabel: 'Valid JSON (Minified Size)',
          primaryValue: `${minBytes} bytes`,
          breakdown: [
            { label: 'Original Size', value: `${rawBytes} bytes` },
            { label: 'Minification Savings', value: formatPercent(savings, 1), highlight: true },
            { label: 'Top-Level Keys / Items', value: String(keys) },
            { label: 'Root Type', value: Array.isArray(parsed) ? 'Array' : typeof parsed },
          ],
        };
      } catch (e) {
        return { primaryLabel: 'JSON Validation', primaryValue: 'Syntax Error', breakdown: [], error: e instanceof Error ? e.message : 'Invalid JSON' };
      }
    },
  },
  {
    id: 'regex-tester',
    name: 'Regular Expression Match Counter',
    shortName: 'Regex Tester',
    category: 'programming',
    template: 'formula',
    description: 'Test JavaScript regular expressions against sample text and inspect all matched tokens.',
    keywords: ['regex', 'regexp', 'pattern', 'match', 'parse'],
    formula: 'new RegExp(pattern, flags)',
    inputs: [
      { id: 'pattern', label: 'Regex Pattern', type: 'text', defaultValue: '\\b\\d+(?:\\.\\d+)?\\b', halfWidth: true },
      { id: 'flags', label: 'Flags', type: 'text', defaultValue: 'g', halfWidth: true },
      { id: 'sample', label: 'Test String', type: 'textarea', defaultValue: 'Order #4821: 3 items @ $19.95 each = $59.85 total.' },
    ],
    relatedIds: ['json-size', 'url-encoder'],
    calculate: (inputs) => {
      const pat = str(inputs.pattern);
      const flags = str(inputs.flags, 'g');
      const sample = str(inputs.sample);
      try {
        const re = new RegExp(pat, flags.includes('g') ? flags : flags + 'g');
        const matches = Array.from(sample.matchAll(re)).map((m) => m[0]);
        return {
          primaryLabel: 'Total Matches Found',
          primaryValue: `${matches.length} matches`,
          breakdown: [
            { label: 'Matched Tokens', value: matches.length > 0 ? matches.slice(0, 12).join('  ·  ') : 'No matches', highlight: true },
            { label: 'Expression', value: `/${pat}/${flags}` },
          ],
        };
      } catch (e) {
        return { primaryLabel: 'Regex Result', primaryValue: 'Invalid Pattern', breakdown: [], error: e instanceof Error ? e.message : 'Invalid regex' };
      }
    },
  },
  {
    id: 'big-o-estimator',
    name: 'Algorithm Complexity (Big-O) Estimator',
    shortName: 'Big-O Ops',
    category: 'programming',
    template: 'formula',
    description: 'Estimate operation counts and wall-clock runtime across O(log n), O(n), O(n log n), and O(n²).',
    keywords: ['big o', 'complexity', 'algorithm', 'runtime', 'performance'],
    formula: 'Runtime = Operations / Ops-per-Second',
    inputs: [
      { id: 'n', label: 'Input Size (n)', type: 'number', defaultValue: 100000, min: 1, halfWidth: true },
      { id: 'opsPerSec', label: 'CPU Ops / Second', type: 'number', defaultValue: 1e8, halfWidth: true },
    ],
    relatedIds: ['logarithm-calculator', 'bandwidth-download'],
    calculate: (inputs) => {
      const n = Math.max(1, num(inputs.n, 10000));
      const ops = Math.max(1, num(inputs.opsPerSec, 1e8));
      const fmtT = (c: number) => {
        const s = c / ops;
        if (s < 1e-3) return `${formatNumber(s * 1e6, 2)} µs`;
        if (s < 1) return `${formatNumber(s * 1e3, 2)} ms`;
        if (s < 60) return `${formatNumber(s, 2)} s`;
        return `${formatNumber(s / 60, 2)} min`;
      };
      const nlogn = n * Math.log2(n);
      const n2 = n * n;
      return {
        primaryLabel: 'O(n log n) Estimated Runtime',
        primaryValue: fmtT(nlogn),
        breakdown: [
          { label: 'O(log₂ n)', value: `${formatNumber(Math.log2(n), 1)} ops · ${fmtT(Math.log2(n))}` },
          { label: 'O(n)', value: `${formatNumber(n, 0)} ops · ${fmtT(n)}` },
          { label: 'O(n log₂ n)', value: `${formatNumber(nlogn, 0)} ops · ${fmtT(nlogn)}`, highlight: true },
          { label: 'O(n²)', value: `${n2.toExponential(2)} ops · ${fmtT(n2)}` },
        ],
      };
    },
  },
];
