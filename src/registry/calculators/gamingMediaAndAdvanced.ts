import type { CalculatorDefinition } from '../../types/calculator';
import { formatCurrency, formatNumber, formatPercent, num, parseNumberList, str } from '../../utils/format';
import { evaluateFunctionAt } from '../../engines/mathEngine';

export const GAMING_MEDIA_AND_ADVANCED_CALCULATORS: CalculatorDefinition[] = [
  // ===================== GAMING & SPORTS (12) =====================
  {
    id: 'elo-rating',
    name: 'Elo Rating Change & Win Expectancy',
    shortName: 'Elo Rating',
    category: 'gaming',
    template: 'formula',
    description: 'Compute expected win probability and post-match Elo adjustments for chess, esports, and competitive ladders.',
    keywords: ['elo', 'chess', 'fide', 'mmr', 'rating', 'win probability'],
    formula: 'E_A = 1 / (1 + 10^((R_B − R_A)/400))',
    inputs: [
      { id: 'ra', label: 'Your Rating (R_A)', type: 'number', defaultValue: 1650, halfWidth: true },
      { id: 'rb', label: 'Opponent Rating (R_B)', type: 'number', defaultValue: 1780, halfWidth: true },
      { id: 'k', label: 'K-Factor', type: 'number', defaultValue: 20, halfWidth: true },
    ],
    relatedIds: ['chess-clock', 'win-rate-rank'],
    calculate: (inputs) => {
      const ra = num(inputs.ra), rb = num(inputs.rb), k = num(inputs.k, 20);
      const ea = 1 / (1 + Math.pow(10, (rb - ra) / 400));
      return {
        primaryLabel: 'Expected Win Probability',
        primaryValue: formatPercent(ea * 100, 1),
        breakdown: [
          { label: 'On Win (Score = 1)', value: `+${formatNumber(k * (1 - ea), 1)} → ${Math.round(ra + k * (1 - ea))}`, highlight: true },
          { label: 'On Draw (Score = 0.5)', value: `${k * (0.5 - ea) >= 0 ? '+' : ''}${formatNumber(k * (0.5 - ea), 1)}` },
          { label: 'On Loss (Score = 0)', value: `${formatNumber(k * (0 - ea), 1)} → ${Math.round(ra - k * ea)}` },
        ],
      };
    },
  },
  {
    id: 'dice-probability',
    name: 'Tabletop Dice Probability (NdS)',
    shortName: 'Dice Odds',
    category: 'gaming',
    template: 'formula',
    description: 'Compute average roll, min/max range, standard deviation, and probability of rolling all maxes on NdS dice.',
    keywords: ['dice', 'dnd', 'd20', 'rpg', 'tabletop', 'probability'],
    formula: 'Mean = N × (S + 1) / 2',
    inputs: [
      { id: 'n', label: 'Number of Dice (N)', type: 'number', defaultValue: 3, min: 1, max: 100, step: 1, halfWidth: true },
      { id: 's', label: 'Sides per Die (S)', type: 'number', defaultValue: 6, min: 2, max: 100, step: 1, halfWidth: true },
      { id: 'mod', label: 'Flat Modifier (+/−)', type: 'number', defaultValue: 2, step: 1, halfWidth: true },
    ],
    relatedIds: ['permutations-combinations', 'crit-dps'],
    calculate: (inputs) => {
      const n = Math.max(1, Math.floor(num(inputs.n, 2))), s = Math.max(2, Math.floor(num(inputs.s, 6))), mod = num(inputs.mod);
      const mean = n * ((s + 1) / 2) + mod;
      const sd = Math.sqrt(n * ((s * s - 1) / 12));
      return {
        primaryLabel: `Expected Average (${n}d${s}${mod >= 0 ? '+' + mod : mod})`,
        primaryValue: formatNumber(mean, 2),
        breakdown: [
          { label: 'Minimum – Maximum Roll', value: `${n + mod} – ${n * s + mod}`, highlight: true },
          { label: 'Standard Deviation', value: formatNumber(sd, 2) },
          { label: 'Odds of Max Roll', value: `1 in ${formatNumber(Math.pow(s, n), 0)}` },
        ],
      };
    },
  },
  {
    id: 'mouse-edpi',
    name: 'FPS Mouse eDPI & cm/360°',
    shortName: 'Mouse eDPI',
    category: 'gaming',
    template: 'formula',
    description: 'Standardize mouse sensitivity across FPS titles using eDPI and physical cm per 360° turn.',
    keywords: ['edpi', 'dpi', 'sensitivity', 'fps', 'valorant', 'cs2', 'cm/360'],
    formula: 'eDPI = DPI × In-Game Sensitivity',
    inputs: [
      { id: 'dpi', label: 'Mouse Hardware DPI', type: 'number', defaultValue: 800, halfWidth: true },
      { id: 'sens', label: 'In-Game Sensitivity (CS2/Source yaw 0.022)', type: 'number', defaultValue: 1.15, step: 0.01, halfWidth: true },
    ],
    relatedIds: ['crit-dps', 'win-rate-rank'],
    calculate: (inputs) => {
      const dpi = Math.max(50, num(inputs.dpi, 800)), sens = Math.max(0.01, num(inputs.sens, 1));
      const edpi = dpi * sens;
      const cm360 = (360 / (edpi * 0.022)) * 2.54;
      return {
        primaryLabel: 'Effective DPI (eDPI)',
        primaryValue: formatNumber(edpi, 1),
        breakdown: [
          { label: '360° Turn Distance', value: `${formatNumber(cm360, 2)} cm (${formatNumber(cm360 / 2.54, 2)} in)`, highlight: true },
          { label: '180° Flick Distance', value: `${formatNumber(cm360 / 2, 2)} cm` },
        ],
      };
    },
  },
  {
    id: 'crit-dps',
    name: 'RPG Critical Hit & Effective DPS',
    shortName: 'Crit & DPS',
    category: 'gaming',
    template: 'formula',
    description: 'Compute expected damage per hit and sustained DPS factoring critical chance and crit multiplier.',
    keywords: ['dps', 'crit', 'rpg', 'damage', 'attack speed', 'gaming'],
    formula: 'DPS = Base × (1 + CritChance × (CritMult − 1)) × APS',
    inputs: [
      { id: 'base', label: 'Base Hit Damage', type: 'number', defaultValue: 240, halfWidth: true },
      { id: 'aps', label: 'Attacks per Second', type: 'number', defaultValue: 1.8, step: 0.05, halfWidth: true },
      { id: 'critPct', label: 'Critical Chance', type: 'number', defaultValue: 35, unit: '%', halfWidth: true },
      { id: 'critMult', label: 'Critical Damage Multiplier', type: 'number', defaultValue: 2.2, unit: '×', halfWidth: true },
    ],
    relatedIds: ['dice-probability', 'win-rate-rank'],
    calculate: (inputs) => {
      const base = num(inputs.base), aps = num(inputs.aps), cc = Math.min(1, Math.max(0, num(inputs.critPct) / 100)), cm = num(inputs.critMult, 2);
      const avgHit = base * (1 + cc * (cm - 1));
      const dps = avgHit * aps;
      return {
        primaryLabel: 'Effective Sustained DPS',
        primaryValue: `${formatNumber(dps, 1)} DPS`,
        breakdown: [
          { label: 'Expected Damage / Hit', value: formatNumber(avgHit, 1), highlight: true },
          { label: 'Critical Hit Damage', value: formatNumber(base * cm, 1) },
        ],
      };
    },
  },
  {
    id: 'win-rate-rank',
    name: 'Competitive Win Rate & Climb Games',
    shortName: 'Win Rate',
    category: 'gaming',
    template: 'formula',
    description: 'Compute current win percentage and estimate net matches required to climb a ranked tier.',
    keywords: ['win rate', 'ranked', 'climb', 'lp', 'mmr'],
    formula: 'Net Gain/Game = (W% × Gain) − ((1−W%) × Loss)',
    inputs: [
      { id: 'wins', label: 'Wins', type: 'number', defaultValue: 64, halfWidth: true },
      { id: 'losses', label: 'Losses', type: 'number', defaultValue: 48, halfWidth: true },
      { id: 'ptsNeeded', label: 'Points to Target Rank', type: 'number', defaultValue: 200, halfWidth: true },
      { id: 'ptsPerMatch', label: 'Avg Points per Win/Loss', type: 'number', defaultValue: 20, halfWidth: true },
    ],
    relatedIds: ['elo-rating', 'kelly-criterion'],
    calculate: (inputs) => {
      const w = num(inputs.wins), l = num(inputs.losses), tot = Math.max(1, w + l);
      const wr = w / tot;
      const ev = (2 * wr - 1) * num(inputs.ptsPerMatch, 20);
      const games = ev > 0 ? Math.ceil(num(inputs.ptsNeeded) / ev) : Infinity;
      return {
        primaryLabel: 'Win Rate',
        primaryValue: formatPercent(wr * 100, 2),
        breakdown: [
          { label: 'Expected Net Points / Match', value: `${ev >= 0 ? '+' : ''}${formatNumber(ev, 2)} pts`, highlight: true },
          { label: 'Estimated Matches to Target', value: Number.isFinite(games) ? `${games} games` : 'Need > 50% WR' },
        ],
      };
    },
  },
  {
    id: 'implied-odds',
    name: 'Betting Odds & Implied Probability',
    shortName: 'Implied Odds',
    category: 'gaming',
    template: 'formula',
    description: 'Convert decimal odds into implied probability, American moneyline, and expected payout.',
    keywords: ['odds', 'moneyline', 'parlay', 'implied probability', 'sports'],
    formula: 'Implied Prob = 1 / Decimal Odds',
    inputs: [
      { id: 'decOdds', label: 'Decimal Odds (e.g. 2.50)', type: 'number', defaultValue: 2.5, min: 1.01, step: 0.05, halfWidth: true },
      { id: 'stake', label: 'Stake Amount', type: 'number', defaultValue: 100, unit: '$', halfWidth: true },
    ],
    relatedIds: ['kelly-criterion', 'win-rate-rank'],
    calculate: (inputs) => {
      const d = Math.max(1.01, num(inputs.decOdds, 2)), s = num(inputs.stake);
      const prob = (1 / d) * 100;
      const american = d >= 2 ? `+${Math.round((d - 1) * 100)}` : `${Math.round(-100 / (d - 1))}`;
      return {
        primaryLabel: 'Implied Probability',
        primaryValue: formatPercent(prob, 2),
        breakdown: [
          { label: 'American Moneyline', value: american, highlight: true },
          { label: 'Total Payout / Net Profit', value: `${formatCurrency(s * d)} / ${formatCurrency(s * (d - 1))}` },
        ],
      };
    },
  },
  {
    id: 'kelly-criterion',
    name: 'Kelly Criterion Optimal Stake',
    shortName: 'Kelly Criterion',
    category: 'gaming',
    template: 'formula',
    description: 'Compute full and half-Kelly bankroll allocation fraction for positive-EV opportunities.',
    keywords: ['kelly', 'bankroll', 'edge', 'ev', 'sizing'],
    formula: 'f* = (b·p − q) / b',
    inputs: [
      { id: 'probPct', label: 'Estimated Win Probability', type: 'number', defaultValue: 55, unit: '%', halfWidth: true },
      { id: 'decOdds', label: 'Decimal Payout Odds', type: 'number', defaultValue: 2.1, step: 0.05, halfWidth: true },
      { id: 'bankroll', label: 'Total Bankroll', type: 'number', defaultValue: 10000, unit: '$', halfWidth: true },
    ],
    relatedIds: ['implied-odds', 'roi-calculator'],
    calculate: (inputs) => {
      const p = num(inputs.probPct) / 100, q = 1 - p, b = Math.max(0.01, num(inputs.decOdds) - 1);
      const f = Math.max(0, (b * p - q) / b);
      return {
        primaryLabel: 'Full Kelly Allocation',
        primaryValue: formatPercent(f * 100, 2),
        breakdown: [
          { label: 'Full Kelly Stake', value: formatCurrency(f * num(inputs.bankroll)), highlight: true },
          { label: 'Conservative Half-Kelly', value: `${formatPercent(f * 50, 2)} (${formatCurrency(f * 0.5 * num(inputs.bankroll))})` },
          { label: 'Expected Value Edge', value: formatPercent((p * b - q) * 100, 2) },
        ],
      };
    },
  },
  {
    id: 'chess-clock',
    name: 'Chess Time Control & Move Budget',
    shortName: 'Chess Clock',
    category: 'gaming',
    template: 'formula',
    description: 'Estimate total game clock time and average seconds per move for Fischer increment formats.',
    keywords: ['chess', 'blitz', 'rapid', 'increment', 'clock'],
    formula: 'Total = Base + (Moves × Increment)',
    inputs: [
      { id: 'baseMin', label: 'Base Minutes per Side', type: 'number', defaultValue: 10, unit: 'min', halfWidth: true },
      { id: 'incSec', label: 'Fischer Increment', type: 'number', defaultValue: 5, unit: 'sec', halfWidth: true },
      { id: 'moves', label: 'Expected Game Length', type: 'number', defaultValue: 45, unit: 'moves', halfWidth: true },
    ],
    relatedIds: ['elo-rating'],
    calculate: (inputs) => {
      const totalSecSide = num(inputs.baseMin) * 60 + num(inputs.moves) * num(inputs.incSec);
      const perMove = totalSecSide / Math.max(1, num(inputs.moves));
      return {
        primaryLabel: 'Average Time per Move',
        primaryValue: `${formatNumber(perMove, 1)} sec / move`,
        breakdown: [
          { label: 'Max Total Game Time (Both Sides)', value: `${formatNumber((totalSecSide * 2) / 60, 1)} minutes`, highlight: true },
        ],
      };
    },
  },
  {
    id: 'cricket-nrr',
    name: 'Cricket Run Rate & Net Run Rate (NRR)',
    shortName: 'Cricket NRR',
    category: 'gaming',
    template: 'formula',
    description: 'Compute scoring run rate, conceded rate, and tournament Net Run Rate.',
    keywords: ['cricket', 'nrr', 'run rate', 'overs', 'ipl'],
    formula: 'NRR = (RunsFor / OversFaced) − (RunsAgainst / OversBowled)',
    inputs: [
      { id: 'rf', label: 'Runs Scored', type: 'number', defaultValue: 186, halfWidth: true },
      { id: 'of', label: 'Overs Faced', type: 'number', defaultValue: 20, halfWidth: true },
      { id: 'ra', label: 'Runs Conceded', type: 'number', defaultValue: 162, halfWidth: true },
      { id: 'ob', label: 'Overs Bowled', type: 'number', defaultValue: 20, halfWidth: true },
    ],
    relatedIds: ['round-robin'],
    calculate: (inputs) => {
      const forRate = num(inputs.rf) / Math.max(0.1, num(inputs.of));
      const agRate = num(inputs.ra) / Math.max(0.1, num(inputs.ob));
      const nrr = forRate - agRate;
      return {
        primaryLabel: 'Net Run Rate (NRR)',
        primaryValue: `${nrr >= 0 ? '+' : ''}${formatNumber(nrr, 3)}`,
        breakdown: [
          { label: 'Scoring Rate', value: `${formatNumber(forRate, 2)} RPO`, highlight: true },
          { label: 'Economy Rate Conceded', value: `${formatNumber(agRate, 2)} RPO` },
        ],
      };
    },
  },
  {
    id: 'golf-handicap',
    name: 'Golf Score Differential (WHS)',
    shortName: 'Golf Differential',
    category: 'gaming',
    template: 'formula',
    description: 'Calculate World Handicap System single-round score differential from gross score, course rating, and slope.',
    keywords: ['golf', 'handicap', 'whs', 'slope', 'course rating'],
    formula: 'Diff = (113 / Slope) × (Score − CourseRating)',
    inputs: [
      { id: 'score', label: 'Adjusted Gross Score', type: 'number', defaultValue: 84, halfWidth: true },
      { id: 'rating', label: 'Course Rating', type: 'number', defaultValue: 71.8, halfWidth: true },
      { id: 'slope', label: 'Slope Rating', type: 'number', defaultValue: 128, halfWidth: true },
    ],
    relatedIds: ['average-calculator'],
    calculate: (inputs) => {
      const diff = (113 / Math.max(55, num(inputs.slope, 113))) * (num(inputs.score) - num(inputs.rating));
      return {
        primaryLabel: 'WHS Score Differential',
        primaryValue: formatNumber(diff, 1),
        breakdown: [{ label: 'Strokes Over Course Rating', value: formatNumber(num(inputs.score) - num(inputs.rating), 1), highlight: true }],
      };
    },
  },
  {
    id: 'baseball-ops',
    name: 'Baseball Batting Avg, OBP, SLG & OPS',
    shortName: 'Baseball OPS',
    category: 'gaming',
    template: 'formula',
    description: 'Compute complete sabermetric slash line (AVG / OBP / SLG) and OPS from box-score stats.',
    keywords: ['baseball', 'ops', 'obp', 'slg', 'batting average', 'sabermetrics'],
    formula: 'OPS = OBP + SLG',
    inputs: [
      { id: 'ab', label: 'At-Bats (AB)', type: 'number', defaultValue: 450, halfWidth: true },
      { id: 'h', label: 'Hits (H)', type: 'number', defaultValue: 132, halfWidth: true },
      { id: 'bb', label: 'Walks + HBP', type: 'number', defaultValue: 54, halfWidth: true },
      { id: 'tb', label: 'Total Bases (TB)', type: 'number', defaultValue: 234, halfWidth: true },
    ],
    relatedIds: ['average-calculator'],
    calculate: (inputs) => {
      const ab = Math.max(1, num(inputs.ab)), h = num(inputs.h), bb = num(inputs.bb), tb = num(inputs.tb);
      const avg = h / ab, obp = (h + bb) / (ab + bb), slg = tb / ab, ops = obp + slg;
      const fmt3 = (v: number) => v.toFixed(3).replace(/^0/, '');
      return {
        primaryLabel: 'On-Base Plus Slugging (OPS)',
        primaryValue: fmt3(ops),
        breakdown: [
          { label: 'Slash Line (AVG / OBP / SLG)', value: `${fmt3(avg)} / ${fmt3(obp)} / ${fmt3(slg)}`, highlight: true },
        ],
      };
    },
  },
  {
    id: 'round-robin',
    name: 'Tournament Round-Robin Match Count',
    shortName: 'Tournament Grid',
    category: 'gaming',
    template: 'formula',
    description: 'Calculate total fixtures and rounds needed for single or double round-robin leagues.',
    keywords: ['tournament', 'league', 'round robin', 'schedule', 'teams'],
    formula: 'Matches = N × (N − 1) / 2',
    inputs: [
      { id: 'teams', label: 'Number of Teams (N)', type: 'number', defaultValue: 12, min: 2, step: 1, halfWidth: true },
      { id: 'legs', label: 'Format', type: 'select', defaultValue: '1', halfWidth: true, options: [{ label: 'Single Round-Robin (1×)', value: '1' }, { label: 'Home & Away Double (2×)', value: '2' }] },
    ],
    relatedIds: ['permutations-combinations'],
    calculate: (inputs) => {
      const n = Math.max(2, Math.floor(num(inputs.teams, 8))), legs = num(inputs.legs, 1);
      const matches = ((n * (n - 1)) / 2) * legs;
      const rounds = (n % 2 === 0 ? n - 1 : n) * legs;
      return {
        primaryLabel: 'Total Scheduled Matches',
        primaryValue: `${formatNumber(matches, 0)} matches`,
        breakdown: [
          { label: 'Total Rounds / Matchdays', value: `${rounds} rounds`, highlight: true },
          { label: 'Matches per Team', value: `${(n - 1) * legs} matches` },
        ],
      };
    },
  },

  // ===================== DIGITAL & MEDIA (12) =====================
  {
    id: 'aspect-ratio',
    name: 'Aspect Ratio & Resolution Scaler',
    shortName: 'Aspect Ratio',
    category: 'media',
    template: 'formula',
    description: 'Simplify screen/video resolution ratios (e.g. 16:9, 21:9) and calculate proportional resize heights.',
    keywords: ['aspect ratio', 'resolution', '16:9', '4k', 'resize', 'video'],
    formula: 'New Height = (Target Width × H) / W',
    inputs: [
      { id: 'w', label: 'Source Width (px)', type: 'number', defaultValue: 3840, halfWidth: true },
      { id: 'h', label: 'Source Height (px)', type: 'number', defaultValue: 2160, halfWidth: true },
      { id: 'targetW', label: 'Target Resize Width', type: 'number', defaultValue: 1280, halfWidth: true },
    ],
    relatedIds: ['screen-ppi', 'video-bitrate'],
    calculate: (inputs) => {
      const w = Math.max(1, Math.round(num(inputs.w, 1920))), h = Math.max(1, Math.round(num(inputs.h, 1080)));
      const gcdFn = (a: number, b: number): number => (b === 0 ? a : gcdFn(b, a % b));
      const g = gcdFn(w, h);
      const targetH = Math.round((num(inputs.targetW, 1280) * h) / w);
      return {
        primaryLabel: 'Simplified Aspect Ratio',
        primaryValue: `${w / g} : ${h / g}`,
        breakdown: [
          { label: 'Scaled Dimensions', value: `${num(inputs.targetW)} × ${targetH} px`, highlight: true },
          { label: 'Decimal Ratio', value: `${formatNumber(w / h, 4)} : 1` },
          { label: 'Megapixels', value: `${formatNumber((w * h) / 1e6, 2)} MP` },
        ],
      };
    },
  },
  {
    id: 'video-bitrate',
    name: 'Video Bitrate & Storage File Size',
    shortName: 'Video File Size',
    category: 'media',
    template: 'formula',
    description: 'Estimate exported MP4/ProRes video file sizes from bitrate (Mbps) and timeline duration.',
    keywords: ['video', 'bitrate', 'mbps', 'storage', 'editing', 'mp4', 'prores'],
    formula: 'GB = (Bitrate_Mbps × Seconds) / 8000',
    inputs: [
      { id: 'mbps', label: 'Video + Audio Bitrate', type: 'number', defaultValue: 45, unit: 'Mbps', halfWidth: true },
      { id: 'mins', label: 'Video Duration', type: 'number', defaultValue: 30, unit: 'min', halfWidth: true },
    ],
    relatedIds: ['audio-file-size', 'digital-storage-converter'],
    calculate: (inputs) => {
      const gb = (num(inputs.mbps) * num(inputs.mins) * 60) / 8000;
      return {
        primaryLabel: 'Estimated Video File Size',
        primaryValue: gb >= 1 ? `${formatNumber(gb, 2)} GB` : `${formatNumber(gb * 1000, 1)} MB`,
        breakdown: [
          { label: 'Data Rate per Minute', value: `${formatNumber((num(inputs.mbps) * 60) / 8, 1)} MB/min`, highlight: true },
          { label: '1 TB Drive Capacity', value: `${formatNumber(1000 / Math.max(0.001, (num(inputs.mbps) * 3600) / 8000), 1)} hours` },
        ],
      };
    },
  },
  {
    id: 'image-dpi',
    name: 'Print DPI & Physical Dimensions',
    shortName: 'Print DPI',
    category: 'media',
    template: 'formula',
    description: 'Compute maximum crisp print size in inches and centimeters for any pixel resolution and DPI.',
    keywords: ['dpi', 'ppi', 'print', 'poster', 'resolution', 'megapixels'],
    formula: 'Print Inches = Pixels / DPI',
    inputs: [
      { id: 'w', label: 'Image Width', type: 'number', defaultValue: 6000, unit: 'px', halfWidth: true },
      { id: 'h', label: 'Image Height', type: 'number', defaultValue: 4000, unit: 'px', halfWidth: true },
      { id: 'dpi', label: 'Target Print DPI', type: 'number', defaultValue: 300, unit: 'dpi', halfWidth: true },
    ],
    relatedIds: ['screen-ppi', 'aspect-ratio'],
    calculate: (inputs) => {
      const dpi = Math.max(10, num(inputs.dpi, 300));
      const wi = num(inputs.w) / dpi, hi = num(inputs.h) / dpi;
      return {
        primaryLabel: `Print Size at ${dpi} DPI`,
        primaryValue: `${formatNumber(wi, 2)}" × ${formatNumber(hi, 2)}"`,
        breakdown: [
          { label: 'Metric Print Size', value: `${formatNumber(wi * 2.54, 1)} × ${formatNumber(hi * 2.54, 1)} cm`, highlight: true },
          { label: 'Sensor Resolution', value: `${formatNumber((num(inputs.w) * num(inputs.h)) / 1e6, 2)} MP` },
        ],
      };
    },
  },
  {
    id: 'audio-file-size',
    name: 'Uncompressed Audio (WAV/PCM) Size',
    shortName: 'Audio File Size',
    category: 'media',
    template: 'formula',
    description: 'Calculate exact studio WAV/PCM file size from sample rate, bit depth, channels, and track length.',
    keywords: ['wav', 'audio', 'pcm', 'sample rate', 'bit depth', 'studio'],
    formula: 'Bytes = SampleRate × (BitDepth/8) × Channels × Seconds',
    inputs: [
      { id: 'sr', label: 'Sample Rate', type: 'select', defaultValue: '48000', halfWidth: true, options: [{ label: '44.1 kHz (CD)', value: '44100' }, { label: '48 kHz (Video)', value: '48000' }, { label: '96 kHz (Hi-Res)', value: '96000' }] },
      { id: 'bits', label: 'Bit Depth', type: 'select', defaultValue: '24', halfWidth: true, options: [{ label: '16-bit', value: '16' }, { label: '24-bit', value: '24' }, { label: '32-bit float', value: '32' }] },
      { id: 'ch', label: 'Channels', type: 'number', defaultValue: 2, min: 1, step: 1, halfWidth: true },
      { id: 'mins', label: 'Duration', type: 'number', defaultValue: 5, unit: 'min', halfWidth: true },
    ],
    relatedIds: ['video-bitrate', 'podcast-length'],
    calculate: (inputs) => {
      const bps = num(inputs.sr, 48000) * num(inputs.bits, 24) * num(inputs.ch, 2);
      const mb = (bps * num(inputs.mins) * 60) / 8 / 1e6;
      return {
        primaryLabel: 'Uncompressed WAV Size',
        primaryValue: `${formatNumber(mb, 2)} MB`,
        breakdown: [
          { label: 'PCM Bitrate', value: `${formatNumber(bps / 1000, 0)} kbps`, highlight: true },
          { label: 'MP3 320 kbps Equivalent', value: `${formatNumber((320000 * num(inputs.mins) * 60) / 8 / 1e6, 2)} MB` },
        ],
      };
    },
  },
  {
    id: 'frame-timecode',
    name: 'Video Frame Count ↔ Timecode',
    shortName: 'Timecode / FPS',
    category: 'media',
    template: 'formula',
    description: 'Convert total frames to SMPTE HH:MM:SS:FF timecode across 24, 25, 30, and 60 fps.',
    keywords: ['timecode', 'smpte', 'fps', 'frames', 'animation', 'cinema'],
    formula: 'Seconds = Frames / FPS',
    inputs: [
      { id: 'frames', label: 'Total Frame Count', type: 'number', defaultValue: 4320, step: 1, halfWidth: true },
      { id: 'fps', label: 'Frame Rate (FPS)', type: 'select', defaultValue: '24', halfWidth: true, options: [{ label: '24 fps (Cinema)', value: '24' }, { label: '25 fps (PAL)', value: '25' }, { label: '30 fps (NTSC/Web)', value: '30' }, { label: '60 fps (High Motion)', value: '60' }] },
    ],
    relatedIds: ['video-bitrate', 'aspect-ratio'],
    calculate: (inputs) => {
      const f = Math.max(0, Math.round(num(inputs.frames))), fps = num(inputs.fps, 24);
      const totalSec = Math.floor(f / fps);
      const ff = f % fps;
      const hh = Math.floor(totalSec / 3600), mm = Math.floor((totalSec % 3600) / 60), ss = totalSec % 60;
      const p = (n: number) => String(n).padStart(2, '0');
      return {
        primaryLabel: 'SMPTE Timecode (HH:MM:SS:FF)',
        primaryValue: `${p(hh)}:${p(mm)}:${p(ss)}:${p(ff)}`,
        breakdown: [{ label: 'Exact Seconds', value: `${formatNumber(f / fps, 3)} s`, highlight: true }],
      };
    },
  },
  {
    id: 'photography-exposure',
    name: 'Photography Exposure Value (EV)',
    shortName: 'Exposure EV',
    category: 'media',
    template: 'formula',
    description: 'Compute Exposure Value EV₁₀₀ from aperture f-stop, shutter speed, and ISO sensitivity.',
    keywords: ['exposure', 'ev', 'aperture', 'shutter', 'iso', 'camera'],
    formula: 'EV = log₂(N² / t) − log₂(ISO / 100)',
    inputs: [
      { id: 'fstop', label: 'Aperture (f-number)', type: 'number', defaultValue: 2.8, step: 0.1, halfWidth: true },
      { id: 'shutterDenom', label: 'Shutter Speed (1 / X sec)', type: 'number', defaultValue: 250, halfWidth: true },
      { id: 'iso', label: 'ISO Sensitivity', type: 'number', defaultValue: 400, halfWidth: true },
    ],
    relatedIds: ['depth-of-field', 'focal-crop'],
    calculate: (inputs) => {
      const N = Math.max(0.7, num(inputs.fstop, 2.8)), t = 1 / Math.max(0.01, num(inputs.shutterDenom, 125)), iso = Math.max(25, num(inputs.iso, 100));
      const ev = Math.log2((N * N) / t) - Math.log2(iso / 100);
      const scene = ev >= 14 ? 'Bright Sunlight' : ev >= 11 ? 'Overcast Daylight' : ev >= 7 ? 'Bright Indoors' : 'Low Light / Night';
      return {
        primaryLabel: 'Exposure Value (EV₁₀₀)',
        primaryValue: `${formatNumber(ev, 2)} EV`,
        breakdown: [{ label: 'Typical Lighting Scene', value: scene, highlight: true }],
      };
    },
  },
  {
    id: 'depth-of-field',
    name: 'Camera Depth of Field & Hyperfocal',
    shortName: 'Depth of Field',
    category: 'media',
    template: 'formula',
    description: 'Calculate hyperfocal distance, near/far sharp focus limits, and total depth of field (Full Frame).',
    keywords: ['dof', 'depth of field', 'bokeh', 'hyperfocal', 'lens'],
    formula: 'H = f² / (N · c) + f',
    inputs: [
      { id: 'focal', label: 'Lens Focal Length', type: 'number', defaultValue: 50, unit: 'mm', halfWidth: true },
      { id: 'fstop', label: 'Aperture (f/)', type: 'number', defaultValue: 2.0, step: 0.1, halfWidth: true },
      { id: 'distM', label: 'Subject Distance', type: 'number', defaultValue: 3.0, unit: 'm', halfWidth: true },
    ],
    relatedIds: ['photography-exposure', 'focal-crop'],
    calculate: (inputs) => {
      const f = num(inputs.focal, 50), N = num(inputs.fstop, 2), dMm = num(inputs.distM, 3) * 1000, c = 0.03;
      const H = (f * f) / (N * c) + f;
      const near = (H * dMm) / (H + (dMm - f));
      const far = dMm < H ? (H * dMm) / (H - (dMm - f)) : Infinity;
      const dof = Number.isFinite(far) ? (far - near) / 1000 : Infinity;
      return {
        primaryLabel: 'Total Depth of Field',
        primaryValue: Number.isFinite(dof) ? `${formatNumber(dof, 3)} m` : '∞ (Past Hyperfocal)',
        breakdown: [
          { label: 'Hyperfocal Distance', value: `${formatNumber(H / 1000, 2)} m`, highlight: true },
          { label: 'Near / Far Focus Limit', value: `${formatNumber(near / 1000, 2)} m – ${Number.isFinite(far) ? formatNumber(far / 1000, 2) + ' m' : '∞'}` },
        ],
      };
    },
  },
  {
    id: 'focal-crop',
    name: 'Lens Crop Factor & Equivalent FOV',
    shortName: 'Crop Factor',
    category: 'media',
    template: 'formula',
    description: 'Convert lens focal length and aperture to 35mm Full-Frame equivalent field of view and depth.',
    keywords: ['crop factor', 'aps-c', 'micro four thirds', 'full frame', 'lens'],
    formula: 'FF Equiv = Focal × CropFactor',
    inputs: [
      { id: 'focal', label: 'Actual Lens Focal Length', type: 'number', defaultValue: 35, unit: 'mm', halfWidth: true },
      { id: 'fstop', label: 'Actual Aperture (f/)', type: 'number', defaultValue: 1.8, step: 0.1, halfWidth: true },
      { id: 'crop', label: 'Sensor Format', type: 'select', defaultValue: '1.5', options: [{ label: 'APS-C Sony/Nikon/Fuji (1.5×)', value: '1.5' }, { label: 'APS-C Canon (1.6×)', value: '1.6' }, { label: 'Micro Four Thirds (2.0×)', value: '2.0' }, { label: '1-Inch Sensor (2.7×)', value: '2.7' }, { label: 'Medium Format GFX (0.79×)', value: '0.79' }] },
    ],
    relatedIds: ['depth-of-field', 'photography-exposure'],
    calculate: (inputs) => {
      const f = num(inputs.focal), ap = num(inputs.fstop), c = num(inputs.crop, 1.5);
      const eqF = f * c;
      const fovDeg = 2 * Math.atan(36 / (2 * eqF)) * (180 / Math.PI);
      return {
        primaryLabel: '35mm Equivalent Focal Length',
        primaryValue: `${formatNumber(eqF, 1)} mm`,
        breakdown: [
          { label: 'Equivalent DoF Aperture', value: `f/${formatNumber(ap * c, 1)}`, highlight: true },
          { label: 'Horizontal Field of View', value: `${formatNumber(fovDeg, 1)}°` },
        ],
      };
    },
  },
  {
    id: 'screen-ppi',
    name: 'Display PPI, Dot Pitch & Retina Distance',
    shortName: 'Screen PPI',
    category: 'media',
    template: 'formula',
    description: 'Compute monitor pixel density (PPI), dot pitch, and Apple Retina acuity viewing distance.',
    keywords: ['ppi', 'monitor', 'retina', '4k', '5k', 'display', 'screen'],
    formula: 'PPI = √(W² + H²) / Diagonal_in',
    inputs: [
      { id: 'w', label: 'Horizontal Pixels', type: 'number', defaultValue: 5120, halfWidth: true },
      { id: 'h', label: 'Vertical Pixels', type: 'number', defaultValue: 2880, halfWidth: true },
      { id: 'diag', label: 'Screen Diagonal', type: 'number', defaultValue: 27, unit: 'in', halfWidth: true },
    ],
    relatedIds: ['aspect-ratio', 'image-dpi'],
    calculate: (inputs) => {
      const ppi = Math.hypot(num(inputs.w), num(inputs.h)) / Math.max(1, num(inputs.diag));
      const retinaIn = 3438 / ppi;
      return {
        primaryLabel: 'Pixel Density (PPI)',
        primaryValue: `${formatNumber(ppi, 1)} PPI`,
        breakdown: [
          { label: 'Retina Distance (Pixels Indistinguishable)', value: `${formatNumber(retinaIn, 1)} in (${formatNumber(retinaIn * 2.54, 0)} cm)`, highlight: true },
          { label: 'Dot Pitch', value: `${formatNumber(25.4 / ppi, 4)} mm` },
        ],
      };
    },
  },
  {
    id: 'creator-rpm',
    name: 'Creator Ad RPM & Video Revenue',
    shortName: 'Creator RPM',
    category: 'media',
    template: 'financial',
    description: 'Forecast monthly and annual creator monetization revenue from views and average RPM.',
    keywords: ['youtube', 'rpm', 'cpm', 'creator', 'adsense', 'views'],
    formula: 'Revenue = (Views / 1000) × RPM',
    inputs: [
      { id: 'views', label: 'Monthly Monetized Views', type: 'number', defaultValue: 250000, halfWidth: true },
      { id: 'rpm', label: 'Average RPM ($ per 1k views)', type: 'number', defaultValue: 6.5, unit: '$', halfWidth: true },
    ],
    relatedIds: ['cpm-cpc-roas', 'podcast-length'],
    calculate: (inputs) => {
      const mo = (num(inputs.views) / 1000) * num(inputs.rpm);
      return {
        primaryLabel: 'Estimated Monthly Revenue',
        primaryValue: formatCurrency(mo),
        breakdown: [{ label: 'Annualized Run-Rate', value: formatCurrency(mo * 12), highlight: true }],
      };
    },
  },
  {
    id: 'podcast-length',
    name: 'Podcast Episode & Script Runtime',
    shortName: 'Podcast Runtime',
    category: 'media',
    template: 'formula',
    description: 'Estimate spoken episode length and MP3 distribution size from script word count.',
    keywords: ['podcast', 'script', 'audio', 'duration', 'episode'],
    formula: 'Minutes = Words / Pace_WPM',
    inputs: [
      { id: 'words', label: 'Script Word Count', type: 'number', defaultValue: 5400, halfWidth: true },
      { id: 'wpm', label: 'Conversational Pace', type: 'number', defaultValue: 150, unit: 'wpm', halfWidth: true },
    ],
    relatedIds: ['reading-time', 'audio-file-size'],
    calculate: (inputs) => {
      const mins = num(inputs.words) / Math.max(60, num(inputs.wpm, 150));
      const mp3Mb = (128000 * mins * 60) / 8 / 1e6;
      return {
        primaryLabel: 'Estimated Episode Runtime',
        primaryValue: `${Math.floor(mins)}m ${Math.round((mins % 1) * 60)}s`,
        breakdown: [{ label: '128 kbps MP3 Hosting Size', value: `${formatNumber(mp3Mb, 1)} MB`, highlight: true }],
      };
    },
  },
  {
    id: 'css-clamp',
    name: 'CSS Fluid Typography clamp() Generator',
    shortName: 'CSS clamp()',
    category: 'media',
    template: 'formula',
    description: 'Generate exact responsive CSS clamp(min, preferred, max) rules between two viewport widths.',
    keywords: ['css', 'clamp', 'fluid typography', 'responsive', 'rem', 'vw'],
    formula: 'clamp(minRem, interceptRem + slopeVw, maxRem)',
    inputs: [
      { id: 'minPx', label: 'Min Font Size', type: 'number', defaultValue: 18, unit: 'px', halfWidth: true },
      { id: 'maxPx', label: 'Max Font Size', type: 'number', defaultValue: 40, unit: 'px', halfWidth: true },
      { id: 'minVw', label: 'Min Viewport Width', type: 'number', defaultValue: 375, unit: 'px', halfWidth: true },
      { id: 'maxVw', label: 'Max Viewport Width', type: 'number', defaultValue: 1440, unit: 'px', halfWidth: true },
    ],
    relatedIds: ['typography-unit-converter', 'color-converter'],
    calculate: (inputs) => {
      const minF = num(inputs.minPx), maxF = num(inputs.maxPx), minW = num(inputs.minVw), maxW = Math.max(minW + 1, num(inputs.maxVw));
      const slope = (maxF - minF) / (maxW - minW);
      const yIntRem = (minF - slope * minW) / 16;
      const vw = slope * 100;
      const css = `clamp(${formatNumber(minF / 16, 3)}rem, ${formatNumber(yIntRem, 3)}rem + ${formatNumber(vw, 3)}vw, ${formatNumber(maxF / 16, 3)}rem)`;
      return {
        primaryLabel: 'Generated CSS Declaration',
        primaryValue: css,
        breakdown: [
          { label: 'Growth Rate', value: `${formatNumber(vw, 3)} vw`, highlight: true },
          { label: 'At 1024px Viewport', value: `${formatNumber(Math.min(maxF, Math.max(minF, minF + slope * (1024 - minW))), 1)} px` },
        ],
      };
    },
  },

  // ===================== ADVANCED & SPECIALIZED TOOLS (12) =====================
  {
    id: 'newton-raphson',
    name: 'Numerical Root Finder (Newton-Raphson)',
    shortName: 'Root Finder',
    category: 'advanced',
    template: 'equation',
    description: 'Iteratively find real roots of any differentiable equation f(x) = 0 from an initial guess x₀.',
    keywords: ['newton', 'raphson', 'root finder', 'numerical', 'solver', 'f(x)=0'],
    formula: 'x_{n+1} = x_n − f(x_n) / f′(x_n)',
    inputs: [
      { id: 'expr', label: 'Equation f(x) = 0', type: 'text', defaultValue: 'x^3 - 2*x - 5' },
      { id: 'x0', label: 'Initial Guess (x₀)', type: 'number', defaultValue: 2.0, halfWidth: true },
    ],
    relatedIds: ['derivative-evaluator', 'graphing-calculator', 'cubic-solver'],
    calculate: (inputs, { precision }) => {
      const expr = str(inputs.expr, 'x^2 - 2');
      let x = num(inputs.x0, 1.5);
      const h = 1e-6;
      let iter = 0;
      for (; iter < 40; iter++) {
        const fx = evaluateFunctionAt(expr, x);
        const fp = evaluateFunctionAt(expr, x + h);
        const fm = evaluateFunctionAt(expr, x - h);
        if (fx === null || fp === null || fm === null) return { primaryLabel: 'Root', primaryValue: 'Error', breakdown: [], error: 'Evaluation failed.' };
        if (Math.abs(fx) < 1e-11) break;
        const d = (fp - fm) / (2 * h);
        if (Math.abs(d) < 1e-12) break;
        x -= fx / d;
      }
      const residual = evaluateFunctionAt(expr, x) ?? 0;
      return {
        primaryLabel: 'Converged Root (x*)',
        primaryValue: formatNumber(x, precision),
        breakdown: [
          { label: 'Residual |f(x*)|', value: Math.abs(residual).toExponential(2), highlight: true },
          { label: 'Iterations Used', value: String(iter) },
        ],
      };
    },
  },
  {
    id: 'snr-decibels',
    name: 'Signal-to-Noise Ratio (SNR in dB)',
    shortName: 'SNR (dB)',
    category: 'advanced',
    template: 'formula',
    description: 'Compute power and amplitude SNR in decibels and equivalent effective bits (ENOB).',
    keywords: ['snr', 'decibels', 'signal', 'noise', 'dsp', 'enob'],
    formula: 'SNR_dB = 10 · log₁₀(P_signal / P_noise)',
    inputs: [
      { id: 'sig', label: 'Signal Power (mW)', type: 'number', defaultValue: 250, halfWidth: true },
      { id: 'noise', label: 'Noise Power (mW)', type: 'number', defaultValue: 0.05, halfWidth: true },
    ],
    relatedIds: ['decibel-addition', 'channel-capacity'],
    calculate: (inputs, { precision }) => {
      const ratio = Math.max(1e-12, num(inputs.sig)) / Math.max(1e-12, num(inputs.noise));
      const db = 10 * Math.log10(ratio);
      const enob = (db - 1.76) / 6.02;
      return {
        primaryLabel: 'Signal-to-Noise Ratio',
        primaryValue: `${formatNumber(db, precision)} dB`,
        breakdown: [
          { label: 'Linear Power Ratio', value: `${formatNumber(ratio, 1)} : 1`, highlight: true },
          { label: 'Effective Number of Bits (ENOB)', value: `${formatNumber(enob, 2)} bits` },
        ],
      };
    },
  },
  {
    id: 'decibel-addition',
    name: 'Acoustic Decibel Level Addition',
    shortName: 'dB Addition',
    category: 'advanced',
    template: 'formula',
    description: 'Logarithmically sum multiple incoherent sound pressure levels (dB SPL).',
    keywords: ['decibel', 'sound', 'spl', 'acoustics', 'noise'],
    formula: 'L_tot = 10 · log₁₀(Σ 10^(Lᵢ / 10))',
    inputs: [{ id: 'levels', label: 'Sound Levels in dB (comma-separated)', type: 'text', defaultValue: '72, 72, 68, 75' }],
    relatedIds: ['snr-decibels', 'doppler-effect'],
    calculate: (inputs) => {
      const vals = parseNumberList(str(inputs.levels));
      if (vals.length === 0) return { primaryLabel: 'Combined Level', primaryValue: 'Invalid', breakdown: [], error: 'Enter dB levels.' };
      const sum = vals.reduce((a, db) => a + Math.pow(10, db / 10), 0);
      const tot = 10 * Math.log10(sum);
      return {
        primaryLabel: 'Combined Sound Pressure Level',
        primaryValue: `${formatNumber(tot, 2)} dB`,
        breakdown: [{ label: 'Increase Over Loudest Source', value: `+${formatNumber(tot - Math.max(...vals), 2)} dB`, highlight: true }],
      };
    },
  },
  {
    id: 'nyquist-sampling',
    name: 'Nyquist Sampling & Aliasing Frequency',
    shortName: 'Nyquist DSP',
    category: 'advanced',
    template: 'formula',
    description: 'Verify Nyquist criterion and calculate aliased fold-back frequency when undersampling.',
    keywords: ['nyquist', 'aliasing', 'sampling', 'dsp', 'adc', 'hz'],
    formula: 'f_nyquist = f_s / 2',
    inputs: [
      { id: 'fMax', label: 'Signal Frequency (f)', type: 'number', defaultValue: 18000, unit: 'Hz', halfWidth: true },
      { id: 'fs', label: 'Sampling Rate (f_s)', type: 'number', defaultValue: 44100, unit: 'Hz', halfWidth: true },
    ],
    relatedIds: ['snr-decibels', 'frequency-converter'],
    calculate: (inputs) => {
      const f = Math.abs(num(inputs.fMax)), fs = Math.max(1, num(inputs.fs));
      const nyq = fs / 2;
      const aliased = Math.abs(f - fs * Math.round(f / fs));
      return {
        primaryLabel: 'Nyquist Frequency Limit',
        primaryValue: `${formatNumber(nyq, 1)} Hz`,
        breakdown: [
          { label: 'Sampling Status', value: f <= nyq ? 'Alias-Free (Valid)' : `Aliased → appears at ${formatNumber(aliased, 1)} Hz`, highlight: true },
          { label: 'Minimum Required Rate (2·f)', value: `${formatNumber(2 * f, 1)} Hz` },
        ],
      };
    },
  },
  {
    id: 'shannon-entropy',
    name: 'Shannon Information Entropy (H)',
    shortName: 'Shannon Entropy',
    category: 'advanced',
    template: 'formula',
    description: 'Calculate Shannon entropy in bits/symbol and compression redundancy for any discrete probability distribution.',
    keywords: ['shannon', 'entropy', 'information theory', 'bits', 'compression'],
    formula: 'H(X) = −Σ pᵢ · log₂(pᵢ)',
    inputs: [{ id: 'probs', label: 'Weights or Probabilities (comma-separated)', type: 'text', defaultValue: '0.5, 0.25, 0.125, 0.125' }],
    relatedIds: ['channel-capacity', 'token-entropy'],
    calculate: (inputs, { precision }) => {
      const raw = parseNumberList(str(inputs.probs)).filter((v) => v > 0);
      if (raw.length === 0) return { primaryLabel: 'Entropy H(X)', primaryValue: 'Invalid', breakdown: [], error: 'Enter positive weights or probabilities.' };
      const sum = raw.reduce((a, b) => a + b, 0);
      const ps = raw.map((v) => v / sum);
      const H = -ps.reduce((a, p) => a + p * Math.log2(p), 0);
      const maxH = Math.log2(ps.length);
      return {
        primaryLabel: 'Shannon Entropy H(X)',
        primaryValue: `${formatNumber(H, precision)} bits/symbol`,
        breakdown: [
          { label: 'Maximum Possible Entropy', value: `${formatNumber(maxH, 4)} bits`, highlight: true },
          { label: 'Normalized Efficiency', value: maxH > 0 ? formatPercent((H / maxH) * 100, 1) : '100%' },
        ],
      };
    },
  },
  {
    id: 'channel-capacity',
    name: 'Shannon-Hartley Channel Capacity',
    shortName: 'Channel Capacity',
    category: 'advanced',
    template: 'formula',
    description: 'Compute theoretical maximum error-free data rate C = B·log₂(1 + SNR) for wireless/RF links.',
    keywords: ['shannon hartley', 'channel capacity', 'rf', 'wireless', 'bandwidth'],
    formula: 'C = B × log₂(1 + SNR_linear)',
    inputs: [
      { id: 'bwMhz', label: 'Channel Bandwidth (B)', type: 'number', defaultValue: 20, unit: 'MHz', halfWidth: true },
      { id: 'snrDb', label: 'Signal-to-Noise Ratio', type: 'number', defaultValue: 25, unit: 'dB', halfWidth: true },
    ],
    relatedIds: ['snr-decibels', 'shannon-entropy'],
    calculate: (inputs) => {
      const B = num(inputs.bwMhz), snrLin = Math.pow(10, num(inputs.snrDb) / 10);
      const capMbps = B * Math.log2(1 + snrLin);
      return {
        primaryLabel: 'Theoretical Max Capacity (C)',
        primaryValue: `${formatNumber(capMbps, 2)} Mbps`,
        breakdown: [{ label: 'Spectral Efficiency', value: `${formatNumber(Math.log2(1 + snrLin), 2)} bits/s/Hz`, highlight: true }],
      };
    },
  },
  {
    id: 'queueing-mm1',
    name: 'Queueing Theory (M/M/1 Server Model)',
    shortName: 'M/M/1 Queue',
    category: 'advanced',
    template: 'formula',
    description: 'Analyze server utilization ρ, average queue length, and Little’s Law latency for systems engineering.',
    keywords: ['queue', 'mm1', 'littles law', 'latency', 'throughput', 'sre'],
    formula: 'ρ = λ/μ,  W = 1 / (μ − λ),  L = λ·W',
    inputs: [
      { id: 'lambda', label: 'Arrival Rate (λ req/sec)', type: 'number', defaultValue: 75, halfWidth: true },
      { id: 'mu', label: 'Service Capacity (μ req/sec)', type: 'number', defaultValue: 100, halfWidth: true },
    ],
    relatedIds: ['reliability-mtbf', 'poisson-distribution'],
    calculate: (inputs) => {
      const lam = num(inputs.lambda), mu = num(inputs.mu);
      if (lam >= mu) return { primaryLabel: 'Queue Stability', primaryValue: 'Unstable (ρ ≥ 1)', breakdown: [], error: 'Arrival rate λ must be strictly less than service rate μ.' };
      const rho = lam / mu;
      const W = 1 / (mu - lam);
      const Wq = rho / (mu - lam);
      const L = lam * W;
      return {
        primaryLabel: 'Server Utilization (ρ)',
        primaryValue: formatPercent(rho * 100, 1),
        breakdown: [
          { label: 'Mean Total Latency (W)', value: `${formatNumber(W * 1000, 2)} ms`, highlight: true },
          { label: 'Mean Queue Wait Time (Wq)', value: `${formatNumber(Wq * 1000, 2)} ms` },
          { label: 'Average Jobs in System (L)', value: formatNumber(L, 2) },
        ],
      };
    },
  },
  {
    id: 'reliability-mtbf',
    name: 'System Reliability, MTBF & SLA Nines',
    shortName: 'MTBF & SLA',
    category: 'advanced',
    template: 'formula',
    description: 'Calculate steady-state availability, annual downtime budget, and exponential survival probability.',
    keywords: ['mtbf', 'mttr', 'sla', 'availability', 'uptime', 'sre', 'nines'],
    formula: 'Availability = MTBF / (MTBF + MTTR)',
    inputs: [
      { id: 'mtbfHrs', label: 'Mean Time Between Failures (MTBF)', type: 'number', defaultValue: 4380, unit: 'hrs', halfWidth: true },
      { id: 'mttrMin', label: 'Mean Time to Repair (MTTR)', type: 'number', defaultValue: 25, unit: 'min', halfWidth: true },
    ],
    relatedIds: ['queueing-mm1', 'big-o-estimator'],
    calculate: (inputs) => {
      const mtbf = Math.max(0.1, num(inputs.mtbfHrs)), mttrHrs = Math.max(0, num(inputs.mttrMin) / 60);
      const avail = mtbf / (mtbf + mttrHrs);
      const downMinsYr = (1 - avail) * 525960;
      const nines = avail < 1 ? -Math.log10(1 - avail) : 9;
      return {
        primaryLabel: 'Steady-State Availability',
        primaryValue: formatPercent(avail * 100, 4),
        breakdown: [
          { label: 'Annual Downtime Budget', value: `${formatNumber(downMinsYr, 1)} min/yr`, highlight: true },
          { label: 'Effective "Nines"', value: `${formatNumber(nines, 2)} nines` },
        ],
      };
    },
  },
  {
    id: 'fourier-harmonic',
    name: 'Square-Wave Fourier Harmonic Sum',
    shortName: 'Fourier Sum',
    category: 'advanced',
    template: 'formula',
    description: 'Evaluate N-harmonic Fourier series synthesis of a unit square wave at phase angle x.',
    keywords: ['fourier', 'harmonics', 'gibbs', 'signal', 'waveform'],
    formula: 'f(x) = (4/π) Σ sin((2k−1)x) / (2k−1)',
    inputs: [
      { id: 'xDeg', label: 'Phase Angle (x)', type: 'number', defaultValue: 45, unit: '°', halfWidth: true },
      { id: 'harmonics', label: 'Number of Odd Harmonics (N)', type: 'number', defaultValue: 10, min: 1, max: 200, step: 1, halfWidth: true },
    ],
    relatedIds: ['taylor-series', 'nyquist-sampling'],
    calculate: (inputs, { precision }) => {
      const rad = (num(inputs.xDeg) * Math.PI) / 180;
      const N = Math.min(200, Math.max(1, Math.floor(num(inputs.harmonics, 10))));
      let sum = 0;
      for (let k = 1; k <= N; k++) {
        const m = 2 * k - 1;
        sum += Math.sin(m * rad) / m;
      }
      const val = (4 / Math.PI) * sum;
      return {
        primaryLabel: `Synthesized Amplitude (${N} harmonics)`,
        primaryValue: formatNumber(val, precision),
        breakdown: [{ label: 'Highest Harmonic Included', value: `${2 * N - 1}f₀`, highlight: true }],
      };
    },
  },
  {
    id: 'numerical-gradient',
    name: '2D Partial Derivatives & Gradient ∇f',
    shortName: 'Gradient ∇f',
    category: 'advanced',
    template: 'formula',
    description: 'Evaluate analytical gradient vector and magnitude for f(x,y) = ax² + bxy + cy² + dx + ey.',
    keywords: ['gradient', 'partial derivative', 'multivariable', 'calculus', 'optimization'],
    formula: '∇f = (2ax + by + d, bx + 2cy + e)',
    inputs: [
      { id: 'a', label: 'a (x²)', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'b', label: 'b (xy)', type: 'number', defaultValue: -1, halfWidth: true },
      { id: 'c', label: 'c (y²)', type: 'number', defaultValue: 3, halfWidth: true },
      { id: 'x', label: 'Point x', type: 'number', defaultValue: 2, halfWidth: true },
      { id: 'y', label: 'Point y', type: 'number', defaultValue: -1, halfWidth: true },
    ],
    relatedIds: ['derivative-evaluator', 'vector-operations'],
    calculate: (inputs, { precision }) => {
      const a = num(inputs.a), b = num(inputs.b), c = num(inputs.c), x = num(inputs.x), y = num(inputs.y);
      const gx = 2 * a * x + b * y;
      const gy = b * x + 2 * c * y;
      const mag = Math.hypot(gx, gy);
      return {
        primaryLabel: 'Gradient Vector ∇f(x, y)',
        primaryValue: `(${formatNumber(gx, 4)}, ${formatNumber(gy, 4)})`,
        breakdown: [
          { label: 'Steepest Ascent Magnitude |∇f|', value: formatNumber(mag, precision), highlight: true },
          { label: 'Surface Value f(x, y)', value: formatNumber(a * x * x + b * x * y + c * y * y, precision) },
        ],
      };
    },
  },
  {
    id: 'pid-step-preview',
    name: 'PID Controller Output Evaluator',
    shortName: 'PID Output',
    category: 'advanced',
    template: 'formula',
    description: 'Calculate immediate Proportional, Integral, and Derivative control effort u(t) for feedback loops.',
    keywords: ['pid', 'control theory', 'robotics', 'feedback', 'servo'],
    formula: 'u(t) = Kp·e + Ki·∫e dt + Kd·(de/dt)',
    inputs: [
      { id: 'kp', label: 'Proportional Gain (Kp)', type: 'number', defaultValue: 2.5, halfWidth: true },
      { id: 'ki', label: 'Integral Gain (Ki)', type: 'number', defaultValue: 0.4, halfWidth: true },
      { id: 'kd', label: 'Derivative Gain (Kd)', type: 'number', defaultValue: 0.8, halfWidth: true },
      { id: 'err', label: 'Current Error (e)', type: 'number', defaultValue: 12, halfWidth: true },
      { id: 'intErr', label: 'Accumulated Error (∫e)', type: 'number', defaultValue: 25, halfWidth: true },
      { id: 'dErr', label: 'Error Rate (de/dt)', type: 'number', defaultValue: -3, halfWidth: true },
    ],
    relatedIds: ['rc-circuit', 'queueing-mm1'],
    calculate: (inputs, { precision }) => {
      const p = num(inputs.kp) * num(inputs.err);
      const i = num(inputs.ki) * num(inputs.intErr);
      const d = num(inputs.kd) * num(inputs.dErr);
      return {
        primaryLabel: 'Total Control Effort u(t)',
        primaryValue: formatNumber(p + i + d, precision),
        breakdown: [
          { label: 'P Term / I Term / D Term', value: `${formatNumber(p, 2)} / ${formatNumber(i, 2)} / ${formatNumber(d, 2)}`, highlight: true },
        ],
      };
    },
  },
  {
    id: 'monte-carlo-pi',
    name: 'Deterministic Halton π Integrator',
    shortName: 'Quasi-MC π',
    category: 'advanced',
    template: 'formula',
    description: 'Estimate π using low-discrepancy Halton (base 2, 3) quasi-Monte Carlo quarter-circle sampling.',
    keywords: ['monte carlo', 'halton', 'pi', 'simulation', 'stochastic'],
    formula: 'π ≈ 4 × (Points inside x² + y² ≤ 1) / N',
    inputs: [{ id: 'samples', label: 'Sample Count N (100 – 25,000)', type: 'number', defaultValue: 5000, min: 100, max: 25000, step: 100 }],
    relatedIds: ['definite-integral', 'circle-calculator'],
    calculate: (inputs, { precision }) => {
      const N = Math.min(25000, Math.max(100, Math.floor(num(inputs.samples, 5000))));
      const halton = (idx: number, base: number) => {
        let f = 1, r = 0, i = idx;
        while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base); }
        return r;
      };
      let inside = 0;
      for (let i = 1; i <= N; i++) {
        const x = halton(i, 2), y = halton(i, 3);
        if (x * x + y * y <= 1) inside++;
      }
      const piEst = (4 * inside) / N;
      return {
        primaryLabel: `Quasi-MC π Estimate (${formatNumber(N, 0)} pts)`,
        primaryValue: formatNumber(piEst, Math.max(precision, 5)),
        breakdown: [
          { label: 'Error vs Exact π', value: `${formatNumber(Math.abs(piEst - Math.PI), 6)}`, highlight: true },
          { label: 'Points Inside Quarter Circle', value: `${inside} / ${N}` },
        ],
      };
    },
  },
];
