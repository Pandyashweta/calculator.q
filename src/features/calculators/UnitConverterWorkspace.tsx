import { useEffect, useState } from 'react';
import { ArrowLeftRight, Bookmark, Check, Copy, RotateCcw } from 'lucide-react';
import type { CalculatorDefinition } from '../../types/calculator';
import { formatNumber } from '../../utils/format';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { Button } from '../../components/ui/Primitives';

export function UnitConverterWorkspace({ calculator }: { calculator: CalculatorDefinition }) {
  const units = calculator.units ?? [];
  const { settings, addHistory, saveCalculation, setActiveOutput, showToast } = useWorkspaceStore();

  const [valueStr, setValueStr] = useState(String(calculator.defaultUnitValue ?? 1));
  const [fromId, setFromId] = useState(calculator.defaultFromUnit ?? units[0]?.id ?? '');
  const [toId, setToId] = useState(calculator.defaultToUnit ?? units[1]?.id ?? units[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setValueStr(String(calculator.defaultUnitValue ?? 1));
    setFromId(calculator.defaultFromUnit ?? units[0]?.id ?? '');
    setToId(calculator.defaultToUnit ?? units[1]?.id ?? units[0]?.id ?? '');
  }, [calculator.id]);

  const fromUnit = units.find((u) => u.id === fromId) ?? units[0];
  const toUnit = units.find((u) => u.id === toId) ?? units[1] ?? units[0];
  const numericVal = parseFloat(valueStr);
  const valid = Number.isFinite(numericVal) && Boolean(fromUnit && toUnit);

  const baseVal = valid ? fromUnit.toBase(numericVal) : 0;
  const convertedVal = valid ? toUnit.fromBase(baseVal) : 0;
  const formattedOut = valid ? formatNumber(convertedVal, settings.precision) : '—';

  const unitRate = fromUnit && toUnit ? toUnit.fromBase(fromUnit.toBase(1)) : 1;

  useEffect(() => {
    if (!valid || !fromUnit || !toUnit) return;
    setActiveOutput({
      calculatorId: calculator.id,
      calculatorName: calculator.name,
      output: {
        primaryLabel: `${valueStr} ${fromUnit.symbol} in ${toUnit.label}`,
        primaryValue: `${formattedOut} ${toUnit.symbol}`,
        formulaUsed: `1 ${fromUnit.symbol} = ${formatNumber(unitRate, 6)} ${toUnit.symbol}`,
        breakdown: units.slice(0, 5).map((u) => ({
          label: u.label,
          value: `${formatNumber(u.fromBase(baseVal), settings.precision)} ${u.symbol}`,
        })),
      },
    });
  }, [calculator.id, calculator.name, valueStr, fromId, toId, formattedOut, valid, settings.precision]);

  const swapUnits = () => {
    setFromId(toId);
    setToId(fromId);
  };

  const copyVal = (txt: string, key = 'main') => {
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedId(key);
    showToast(`Copied: ${txt}`);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const handleLog = () => {
    if (!valid || !fromUnit || !toUnit) return;
    addHistory({
      calculatorId: calculator.id,
      calculatorName: calculator.name,
      expression: `${valueStr} ${fromUnit.symbol} → ${toUnit.symbol}`,
      result: `${formattedOut} ${toUnit.symbol}`,
    });
    showToast('Logged to calculation history');
  };

  const handleSave = () => {
    if (!valid || !fromUnit || !toUnit) return;
    saveCalculation({
      title: `${valueStr} ${fromUnit.symbol} = ${formattedOut} ${toUnit.symbol}`,
      calculatorId: calculator.id,
      calculatorName: calculator.name,
      expression: `${valueStr} ${fromUnit.symbol} → ${toUnit.symbol}`,
      result: `${formattedOut} ${toUnit.symbol}`,
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {calculator.name}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{calculator.description}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => copyVal(`${formattedOut} ${toUnit?.symbol ?? ''}`)}>
            {copiedId === 'main' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>Copy</span>
          </Button>
          <Button size="xs" variant="secondary" onClick={handleSave}>
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save</span>
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setValueStr('1')}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* Bidirectional Converter Panel */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-3">
          {/* From Box */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">From</label>
            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="any"
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLog()}
              className="w-full h-11 px-3 rounded-md bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 font-mono text-lg font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 focus:outline-none focus:border-[#E54826]"
            />
          </div>

          {/* Swap Button */}
          <div className="flex justify-center pb-1">
            <button
              type="button"
              onClick={swapUnits}
              title="Swap units"
              aria-label="Swap units"
              className="h-9 w-9 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 flex items-center justify-center text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          {/* To Box */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">To</label>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
            <div className="w-full h-11 px-3 rounded-md bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <span className="font-mono text-lg font-semibold tabular-nums text-[#E54826] truncate">
                {formattedOut}
              </span>
              <span className="text-xs font-mono text-neutral-400 shrink-0">{toUnit?.symbol}</span>
            </div>
          </div>
        </div>

        {/* Conversion Rate Footnote & Log Button */}
        <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-neutral-500 dark:text-neutral-400">
            {fromUnit && toUnit
              ? `1 ${fromUnit.symbol} = ${formatNumber(unitRate, 6)} ${toUnit.symbol}`
              : ''}
          </span>
          <Button size="xs" variant="primary" onClick={handleLog}>
            Record to History
          </Button>
        </div>
      </div>

      {/* Full All-Units Equivalent Reference Table */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
          All Equivalent Units ({units.length})
        </h3>
        <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
          {units.map((u) => {
            const val = valid ? formatNumber(u.fromBase(baseVal), settings.precision) : '—';
            const isTarget = u.id === toId;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => copyVal(`${val} ${u.symbol}`, u.id)}
                className="w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
              >
                <span className="text-xs text-neutral-600 dark:text-neutral-300">
                  {u.label} <span className="text-neutral-400 font-mono">({u.symbol})</span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isTarget
                        ? 'font-semibold text-[#E54826]'
                        : 'font-medium text-neutral-900 dark:text-neutral-100'
                    }`}
                  >
                    {val} {u.symbol}
                  </span>
                  {copiedId === u.id && <Check className="w-3 h-3 text-emerald-600" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
