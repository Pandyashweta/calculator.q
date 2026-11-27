import { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { UNIVERSAL_EXAMPLES, evaluateUniversalExpression } from '../../engines/mathEngine';
import { getCalculatorById } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { exportAsFile } from '../../utils/format';
import { Button } from '../../components/ui/Primitives';

interface PadLine {
  id: string;
  expr: string;
}

export function UniversalWorkspace() {
  const { settings, addHistory, saveCalculation, openCalculator, setActiveOutput, showToast } =
    useWorkspaceStore();

  const [lines, setLines] = useState<PadLine[]>([
    { id: '1', expr: '250 * 1.18' },
    { id: '2', expr: '15% of 8500' },
    { id: '3', expr: 'sin(45 deg)' },
    { id: '4', expr: '100 USD to INR' },
    { id: '5', expr: 'sqrt(144) + 2^10' },
  ]);

  const evaluated = lines.map((line) => ({
    ...line,
    res: evaluateUniversalExpression(line.expr, settings.angleMode, settings.precision),
  }));

  const lastValid = [...evaluated].reverse().find((l) => l.res.valid);

  useEffect(() => {
    if (!lastValid) return;
    setActiveOutput({
      calculatorId: 'universal',
      calculatorName: 'Universal Calculator',
      output: {
        primaryLabel: `Latest Expression (${lastValid.expr})`,
        primaryValue: lastValid.res.formatted,
        formulaUsed: lastValid.expr,
        breakdown: evaluated
          .filter((e) => e.res.valid)
          .slice(0, 5)
          .map((e) => ({ label: e.expr, value: e.res.formatted })),
      },
    });
  }, [lines, settings.angleMode, settings.precision]);

  const updateLine = (id: string, expr: string) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, expr } : l)));
  };

  const addLine = (initial = '') => {
    setLines((prev) => [...prev, { id: String(Date.now() + Math.random()), expr: initial }]);
  };

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : [{ id: '1', expr: '' }]));
  };

  const copyResult = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(`Copied: ${text}`);
  };

  const handleExportTxt = () => {
    const content = evaluated
      .filter((l) => l.expr.trim())
      .map((l) => `${l.expr}  =>  ${l.res.valid ? l.res.formatted : 'Invalid'}`)
      .join('\n');
    exportAsFile('calcudesk-universal-sheet.txt', content);
    showToast('Exported calculation sheet');
  };

  const suggestedIds = Array.from(
    new Set(evaluated.flatMap((e) => e.res.suggestedCalculatorIds))
  ).slice(0, 4);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Universal Expression Workbench
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Type arithmetic, trigonometry, natural percentages, unit conversions, or currencies line by line.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => addLine('')}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Line</span>
          </Button>
          <Button size="xs" variant="secondary" onClick={handleExportTxt}>
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </Button>
        </div>
      </div>

      {/* Multi-line Interactive Expression Sheet */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
        {evaluated.map((row, idx) => (
          <div key={row.id} className="group px-4 py-2.5 flex items-center gap-3 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40">
            <span className="w-5 text-[11px] font-mono text-neutral-300 dark:text-neutral-700 select-none">
              {idx + 1}
            </span>
            <input
              type="text"
              value={row.expr}
              onChange={(e) => updateLine(row.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (row.res.valid) {
                    addHistory({
                      calculatorId: 'universal',
                      calculatorName: 'Universal Workbench',
                      expression: row.expr,
                      result: row.res.formatted,
                    });
                  }
                  if (idx === evaluated.length - 1) addLine('');
                }
              }}
              placeholder="Enter expression (e.g. 15% of 8500, log(1000), 100 USD to INR)"
              className="flex-1 min-w-0 bg-transparent font-mono text-[13.5px] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />
            <div className="flex items-center gap-2 shrink-0">
              {row.res.valid ? (
                <button
                  type="button"
                  onClick={() => copyResult(row.res.formatted)}
                  title="Click to copy"
                  className="font-mono text-[13.5px] font-semibold tabular-nums text-[#E54826] hover:underline cursor-pointer"
                >
                  = {row.res.formatted}
                </button>
              ) : row.expr.trim() ? (
                <span className="text-[11px] text-neutral-400 font-mono">…</span>
              ) : null}

              {row.res.valid && (
                <button
                  type="button"
                  onClick={() =>
                    saveCalculation({
                      title: `${row.expr} = ${row.res.formatted}`,
                      calculatorId: 'universal',
                      calculatorName: 'Universal Workbench',
                      expression: row.expr,
                      result: row.res.formatted,
                    })
                  }
                  title="Save line"
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer transition-opacity"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => removeLine(row.id)}
                title="Remove line"
                className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-red-600 cursor-pointer transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Try Example Chips */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          Insert Example Expression
        </div>
        <div className="flex flex-wrap gap-1.5">
          {UNIVERSAL_EXAMPLES.map((ex) => (
            <button
              key={ex.expr}
              type="button"
              onClick={() => addLine(ex.expr)}
              className="px-2.5 py-1.5 rounded-md text-xs bg-[#FAFAFA] dark:bg-[#1A1A1A] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-700 dark:text-neutral-300 font-mono cursor-pointer transition-colors"
            >
              {ex.expr}
            </button>
          ))}
        </div>
      </div>

      {/* Smart Suggested Dedicated Calculators */}
      {suggestedIds.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Suggested Dedicated Calculators for Your Expressions
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {suggestedIds.map((id) => {
              const calc = getCalculatorById(id);
              if (!calc) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => openCalculator(id)}
                  className="p-3 rounded-md bg-white dark:bg-[#151515] border border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 flex items-center justify-between gap-2 text-left cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {calc.name}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate">{calc.description}</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#E54826] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
