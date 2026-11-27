import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Download,
  RotateCcw,
} from 'lucide-react';
import type { CalculatorDefinition } from '../../types/calculator';
import { CATEGORY_MAP, getCalculatorById } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { exportAsFile } from '../../utils/format';
import { Button } from '../../components/ui/Primitives';
import { cn } from '../../utils/cn';

function GeometryDiagram({ id }: { id: string }) {
  const stroke = 'currentColor';
  if (id === 'circle-calculator' || id === 'arc-sector') {
    return (
      <svg viewBox="0 0 120 90" className="w-28 h-20 text-neutral-400 dark:text-neutral-500 shrink-0">
        <circle cx="60" cy="45" r="34" fill="none" stroke={stroke} strokeWidth="1.5" />
        <line x1="60" y1="45" x2="94" y2="45" stroke="#E54826" strokeWidth="1.5" />
        <circle cx="60" cy="45" r="2.2" fill="#E54826" />
        <text x="74" y="40" fontSize="10" fill="#E54826" className="font-mono">r</text>
      </svg>
    );
  }
  if (id === 'right-triangle' || id === 'triangle-solver') {
    return (
      <svg viewBox="0 0 120 90" className="w-28 h-20 text-neutral-400 dark:text-neutral-500 shrink-0">
        <polygon points="22,74 98,74 22,18" fill="none" stroke={stroke} strokeWidth="1.5" />
        <line x1="22" y1="18" x2="98" y2="74" stroke="#E54826" strokeWidth="1.7" />
        <rect x="22" y="64" width="10" height="10" fill="none" stroke={stroke} strokeWidth="1" />
        <text x="11" y="48" fontSize="10" fill={stroke} className="font-mono">a</text>
        <text x="58" y="85" fontSize="10" fill={stroke} className="font-mono">b</text>
        <text x="64" y="42" fontSize="10" fill="#E54826" className="font-mono">c</text>
      </svg>
    );
  }
  if (id === 'rectangle-square' || id === 'rectangular-prism') {
    return (
      <svg viewBox="0 0 120 90" className="w-28 h-20 text-neutral-400 dark:text-neutral-500 shrink-0">
        <rect x="20" y="20" width="80" height="50" fill="none" stroke={stroke} strokeWidth="1.5" />
        <line x1="20" y1="70" x2="100" y2="20" stroke="#E54826" strokeWidth="1.2" strokeDasharray="3 3" />
        <text x="56" y="83" fontSize="10" fill={stroke} className="font-mono">w</text>
        <text x="8" y="48" fontSize="10" fill={stroke} className="font-mono">h</text>
      </svg>
    );
  }
  if (id === 'cylinder-calculator' || id === 'cone-calculator' || id === 'sphere-calculator') {
    return (
      <svg viewBox="0 0 120 90" className="w-28 h-20 text-neutral-400 dark:text-neutral-500 shrink-0">
        <ellipse cx="60" cy="22" rx="28" ry="8" fill="none" stroke={stroke} strokeWidth="1.5" />
        <line x1="32" y1="22" x2="32" y2="68" stroke={stroke} strokeWidth="1.5" />
        <line x1="88" y1="22" x2="88" y2="68" stroke={stroke} strokeWidth="1.5" />
        <ellipse cx="60" cy="68" rx="28" ry="8" fill="none" stroke={stroke} strokeWidth="1.5" />
        <line x1="60" y1="22" x2="60" y2="68" stroke="#E54826" strokeWidth="1.2" strokeDasharray="3 2" />
      </svg>
    );
  }
  return null;
}

export function StructuredCalculatorWorkspace({
  calculator,
  isSecondarySplit = false,
}: {
  calculator: CalculatorDefinition;
  isSecondarySplit?: boolean;
}) {
  const { settings, addHistory, saveCalculation, setActiveOutput, openCalculator, showToast } =
    useWorkspaceStore();

  const buildDefaults = () => {
    const init: Record<string, string | number | boolean> = {};
    (calculator.inputs ?? []).forEach((f) => {
      init[f.id] = f.defaultValue;
    });
    return init;
  };

  const [values, setValues] = useState<Record<string, string | number | boolean>>(buildDefaults);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setValues(buildDefaults());
  }, [calculator.id]);

  const output = useMemo(() => {
    if (!calculator.calculate) {
      return {
        primaryLabel: 'Result',
        primaryValue: '—',
        breakdown: [],
      };
    }
    return calculator.calculate(values, {
      angleMode: settings.angleMode,
      precision: settings.precision,
    });
  }, [calculator, values, settings.angleMode, settings.precision]);

  useEffect(() => {
    if (isSecondarySplit) return;
    setActiveOutput({
      calculatorId: calculator.id,
      calculatorName: calculator.name,
      output,
      inputs: values,
    });
  }, [isSecondarySplit, calculator.id, calculator.name, output, values, setActiveOutput]);

  const handleFieldChange = (id: string, val: string | number | boolean) => {
    setValues((prev) => ({ ...prev, [id]: val }));
  };

  const handleReset = () => {
    setValues(buildDefaults());
    showToast('Inputs reset to defaults');
  };

  const summarizeInputs = () =>
    (calculator.inputs ?? [])
      .slice(0, 4)
      .map((f) => `${f.label.split(' ')[0]}=${values[f.id]}${f.unit ?? ''}`)
      .join(', ');

  const handleCalculateLog = () => {
    if (output.error) {
      showToast(output.error);
      return;
    }
    addHistory({
      calculatorId: calculator.id,
      calculatorName: calculator.name,
      expression: summarizeInputs(),
      result: output.primaryValue,
      inputs: values,
      details: output.breakdown,
    });
    showToast('Result recorded to history');
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(output.primaryValue).catch(() => {});
    setCopied(true);
    showToast(`Copied: ${output.primaryValue}`);
    setTimeout(() => setCopied(false), 1400);
  };

  const handleSave = () => {
    saveCalculation({
      title: `${calculator.name}: ${output.primaryValue}`,
      calculatorId: calculator.id,
      calculatorName: calculator.name,
      expression: summarizeInputs(),
      result: output.primaryValue,
      inputs: values,
      breakdown: output.breakdown,
    });
  };

  const handleExport = () => {
    const payload = {
      calculator: calculator.name,
      category: CATEGORY_MAP[calculator.category]?.name ?? calculator.category,
      exportedAt: new Date().toISOString(),
      inputs: values,
      primaryResult: {
        label: output.primaryLabel,
        value: output.primaryValue,
      },
      breakdown: output.breakdown,
      formula: calculator.formula ?? output.formulaUsed,
    };
    exportAsFile(
      `${calculator.id}-result.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    showToast('Exported calculation JSON');
  };

  const relatedCalcs = (calculator.relatedIds ?? [])
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className={cn('mx-auto space-y-6', isSecondarySplit ? 'max-w-full' : 'max-w-3xl')}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-neutral-400 dark:text-neutral-500">
            <span>{CATEGORY_MAP[calculator.category]?.name}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{calculator.template} tool</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {calculator.name}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-2xl leading-relaxed">
            {calculator.description}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button size="xs" variant="secondary" onClick={handleCopy}>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          <Button size="xs" variant="secondary" onClick={handleSave}>
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save</span>
          </Button>
          <Button size="xs" variant="secondary" onClick={handleExport} title="Export JSON">
            <Download className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Presets Row (Interactive buttons) */}
      {calculator.presets && calculator.presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-neutral-400 mr-1">Presets:</span>
          {calculator.presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setValues((prev) => ({ ...prev, ...preset.values }))}
              className="px-2.5 py-1 rounded-md text-xs bg-neutral-100 dark:bg-[#1C1C1C] text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Input Container */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] p-5 space-y-4">
        {calculator.template === 'equation' && calculator.formula && (
          <div className="px-3 py-2 rounded-md bg-white dark:bg-[#1A1A1A] border border-neutral-200/80 dark:border-neutral-800 font-mono text-xs text-neutral-700 dark:text-neutral-300">
            {calculator.formula}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {(calculator.inputs ?? []).map((field) => {
            const val = values[field.id] ?? field.defaultValue;
            const colSpan = field.halfWidth ? 'sm:col-span-1' : 'sm:col-span-2';
            return (
              <div key={field.id} className={cn('space-y-1', colSpan)}>
                <label
                  htmlFor={`${calculator.id}-${field.id}`}
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  {field.label}
                </label>

                {field.type === 'select' ? (
                  <select
                    id={`${calculator.id}-${field.id}`}
                    value={String(val)}
                    onChange={(e) => handleFieldChange(field.id, e.target.value)}
                    className="w-full h-9 px-2.5 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 text-[13px] text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-[#E54826]"
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    id={`${calculator.id}-${field.id}`}
                    rows={3}
                    value={String(val)}
                    placeholder={field.placeholder}
                    onChange={(e) => handleFieldChange(field.id, e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 font-mono text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-[#E54826]"
                  />
                ) : (
                  <div className="relative flex items-center">
                    <input
                      id={`${calculator.id}-${field.id}`}
                      type={field.type === 'number' ? 'number' : field.type}
                      step={field.step ?? 'any'}
                      min={field.min}
                      max={field.max}
                      placeholder={field.placeholder}
                      value={String(val)}
                      onChange={(e) =>
                        handleFieldChange(
                          field.id,
                          field.type === 'number' ? e.target.value : e.target.value
                        )
                      }
                      onKeyDown={(e) => e.key === 'Enter' && handleCalculateLog()}
                      className={cn(
                        'w-full h-9 px-3 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 font-mono text-[13px] tabular-nums text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-[#E54826]',
                        field.unit && 'pr-12'
                      )}
                    />
                    {field.unit && (
                      <span className="absolute right-2.5 text-[11px] font-mono text-neutral-400 pointer-events-none">
                        {field.unit}
                      </span>
                    )}
                  </div>
                )}

                {field.helpText && (
                  <p className="text-[11px] text-neutral-400 dark:text-neutral-500">{field.helpText}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Calculate & Reset Actions */}
        <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800/80 flex items-center justify-between gap-2">
          <Button size="sm" variant="ghost" onClick={handleReset}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </Button>
          <Button size="sm" variant="primary" onClick={handleCalculateLog}>
            <span>Calculate & Log</span>
          </Button>
        </div>
      </div>

      {/* Primary Result Box */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] overflow-hidden">
        {output.error ? (
          <div className="p-5 text-xs text-red-600 dark:text-red-400">{output.error}</div>
        ) : (
          <>
            <div className="p-5 flex items-center justify-between gap-4 border-b border-neutral-100 dark:border-neutral-800/90">
              <div className="min-w-0">
                <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {output.primaryLabel}
                </div>
                <div className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950 dark:text-neutral-50 break-words">
                  {output.primaryValue}
                </div>
                {output.secondaryText && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    {output.secondaryText}
                  </p>
                )}
              </div>

              {calculator.template === 'geometry' && <GeometryDiagram id={calculator.id} />}
            </div>

            {/* Proportional Visual Breakdown Bar (Financial & Composition) */}
            {output.chartSegments && output.chartSegments.length > 1 && (
              <div className="px-5 py-3.5 bg-[#FAFAFA] dark:bg-[#181818] border-b border-neutral-100 dark:border-neutral-800/90 space-y-2">
                <div className="h-2.5 w-full rounded-sm overflow-hidden flex bg-neutral-200/70 dark:bg-neutral-800">
                  {(() => {
                    const total = output.chartSegments.reduce((s, seg) => s + Math.max(0, seg.value), 0) || 1;
                    return output.chartSegments.map((seg) => (
                      <div
                        key={seg.label}
                        style={{
                          width: `${(Math.max(0, seg.value) / total) * 100}%`,
                          backgroundColor: seg.color,
                        }}
                      />
                    ));
                  })()}
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
                  {(() => {
                    const total = output.chartSegments.reduce((s, seg) => s + Math.max(0, seg.value), 0) || 1;
                    return output.chartSegments.map((seg) => (
                      <span key={seg.label} className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: seg.color }} />
                        <span>{seg.label}</span>
                        <span className="font-mono text-neutral-400">
                          ({Math.round((seg.value / total) * 100)}%)
                        </span>
                      </span>
                    ));
                  })()}
                </div>
              </div>
            )}

            {/* Breakdown Metrics Table */}
            {output.breakdown.length > 0 && (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {output.breakdown.map((item) => (
                  <div
                    key={item.label}
                    className="px-5 py-2.5 flex items-baseline justify-between gap-4 text-[13px]"
                  >
                    <span className="text-neutral-500 dark:text-neutral-400">{item.label}</span>
                    <span
                      className={cn(
                        'font-mono tabular-nums text-right',
                        item.highlight
                          ? 'font-semibold text-neutral-950 dark:text-neutral-50'
                          : 'font-medium text-neutral-800 dark:text-neutral-200'
                      )}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Formula & Step-by-Step Explanation */}
      {(calculator.formula || (output.steps && output.steps.length > 0)) && (
        <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] p-4 space-y-3">
          {calculator.formula && (
            <div>
              <div className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                Formula Reference
              </div>
              <div className="mt-1 font-mono text-xs text-neutral-800 dark:text-neutral-200">
                {calculator.formula}
              </div>
            </div>
          )}

          {output.steps && output.steps.length > 0 && (
            <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800/80">
              <div className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500 mb-1.5">
                Step-by-Step Breakdown
              </div>
              <ol className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300 font-mono">
                {output.steps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-neutral-400 select-none">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Related Calculators */}
      {!isSecondarySplit && relatedCalcs.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Related Calculators
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {relatedCalcs.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => openCalculator(rel.id)}
                className="p-3 rounded-md bg-white dark:bg-[#151515] border border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-900 dark:text-neutral-100">
                  <span className="truncate">{rel.name}</span>
                  <ArrowRight className="w-3 h-3 text-neutral-400 group-hover:text-[#E54826] shrink-0" />
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-1">
                  {rel.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
