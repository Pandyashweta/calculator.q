import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Search,
  Star,
  X,
} from 'lucide-react';
import { getCalculatorById, searchCalculators } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { formatRelativeTime } from '../../utils/format';
import { Kbd } from '../ui/Primitives';
import { cn } from '../../utils/cn';

const MATH_CONSTANTS = [
  { symbol: 'π', name: 'Pi', value: '3.141592653589793' },
  { symbol: 'e', name: 'Euler’s Number', value: '2.718281828459045' },
  { symbol: 'φ', name: 'Golden Ratio', value: '1.618033988749895' },
  { symbol: 'c', name: 'Speed of Light (m/s)', value: '299792458' },
  { symbol: 'g', name: 'Std Gravity (m/s²)', value: '9.80665' },
  { symbol: 'Nₐ', name: 'Avogadro Constant', value: '6.02214076e23' },
];

export function RightContextPanel() {
  const {
    view,
    rightPanelCollapsed,
    mobileContextOpen,
    setMobileContextOpen,
    activeOutput,
    history,
    favorites,
    settings,
    updateSettings,
    openCalculator,
    saveCalculation,
    showToast,
    setShortcutsModalOpen,
  } = useWorkspaceStore();

  const [quickQuery, setQuickQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentCalc = view.type === 'calculator' ? getCalculatorById(view.calculatorId) : undefined;
  const quickMatches = quickQuery.trim() ? searchCalculators(quickQuery, 6) : [];

  const copyValue = (val: string, tag = 'primary') => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedId(tag);
    showToast(`Copied: ${val}`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleQuickSave = () => {
    if (!activeOutput) return;
    saveCalculation({
      title: `${activeOutput.calculatorName} — ${activeOutput.output.primaryValue}`,
      calculatorId: activeOutput.calculatorId,
      calculatorName: activeOutput.calculatorName,
      expression: activeOutput.output.formulaUsed ?? activeOutput.output.primaryLabel,
      result: activeOutput.output.primaryValue,
      inputs: activeOutput.inputs,
      breakdown: activeOutput.output.breakdown,
    });
  };

  const relatedCalcs = (currentCalc?.relatedIds ?? [])
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const favCalcs = favorites
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .slice(0, 5);

  const isSciOrStd =
    currentCalc?.id === 'scientific-calculator' || currentCalc?.id === 'standard-calculator';

  const panelBody = (isDrawer = false) => (
    <aside className="flex flex-col h-full w-[288px] bg-[#FCFCFC] dark:bg-[#141414] border-l border-neutral-200/80 dark:border-neutral-800/90 text-[13px]">
      {/* Top Inline Quick Jump Search (Matches Calendar Screenshot Right Top Search) */}
      <div className="h-12 px-3 flex items-center gap-2 border-b border-neutral-200/70 dark:border-neutral-800/80 shrink-0">
        <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          placeholder="Search calculators..."
          aria-label="Quick search calculators"
          className="w-full bg-transparent text-[13px] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
        />
        {quickQuery && (
          <button
            type="button"
            onClick={() => setQuickQuery('')}
            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        {isDrawer && (
          <button
            type="button"
            onClick={() => setMobileContextOpen(false)}
            className="p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
            aria-label="Close contextual panel"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live Quick Search Results Dropdown */}
      {quickQuery.trim() && (
        <div className="p-2 border-b border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#191919] space-y-0.5">
          {quickMatches.length === 0 ? (
            <p className="px-2 py-2 text-xs text-neutral-400">No matching calculators</p>
          ) : (
            quickMatches.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  openCalculator(c.id);
                  setQuickQuery('');
                  if (isDrawer) setMobileContextOpen(false);
                }}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded text-left text-xs text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <span className="truncate font-medium">{c.name}</span>
                <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0 ml-2" />
              </button>
            ))
          )}
        </div>
      )}

      {/* Scrollable Contextual Sections */}
      <div className="flex-1 overflow-y-auto divide-y divide-neutral-200/75 dark:divide-neutral-800/80">
        {/* Section 1: Contextual Active Calculation Summary */}
        <section className="p-4 space-y-3">
          {currentCalc && activeOutput && activeOutput.calculatorId === currentCalc.id ? (
            <>
              <div>
                <div className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                  {activeOutput.output.primaryLabel}
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 break-words">
                  {activeOutput.output.primaryValue}
                </div>
                {activeOutput.output.secondaryText && (
                  <p className="text-[11.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {activeOutput.output.secondaryText}
                  </p>
                )}
              </div>

              {/* Financial Proportional Split Bar if chartSegments present */}
              {activeOutput.output.chartSegments && activeOutput.output.chartSegments.length > 1 && (
                <div className="space-y-1.5 pt-1">
                  <div className="h-2 w-full rounded-sm overflow-hidden flex bg-neutral-100 dark:bg-neutral-800">
                    {(() => {
                      const total = activeOutput.output.chartSegments.reduce((s, seg) => s + Math.max(0, seg.value), 0) || 1;
                      return activeOutput.output.chartSegments.map((seg) => (
                        <div
                          key={seg.label}
                          style={{
                            width: `${(Math.max(0, seg.value) / total) * 100}%`,
                            backgroundColor: seg.color,
                          }}
                          title={`${seg.label}: ${Math.round((seg.value / total) * 100)}%`}
                        />
                      ));
                    })()}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {activeOutput.output.chartSegments.map((seg) => (
                      <span key={seg.label} className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-[2px]" style={{ backgroundColor: seg.color }} />
                        <span>{seg.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Breakdown Items */}
              {activeOutput.output.breakdown.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {activeOutput.output.breakdown.slice(0, 4).map((item) => (
                    <div key={item.label} className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-neutral-500 dark:text-neutral-400 truncate">{item.label}</span>
                      <span className="font-mono tabular-nums font-medium text-neutral-900 dark:text-neutral-100 text-right shrink-0">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Calendar-reference styled action buttons with keycap hints */}
              <div className="space-y-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => copyValue(activeOutput.output.primaryValue)}
                  className="w-full h-8 px-2.5 rounded-md bg-white dark:bg-[#1B1B1B] border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center justify-between text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    {copiedId === 'primary' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-neutral-400" />}
                    <span>{copiedId === 'primary' ? 'Copied to clipboard' : 'Copy result'}</span>
                  </span>
                  <Kbd>C</Kbd>
                </button>
                <button
                  type="button"
                  onClick={handleQuickSave}
                  className="w-full h-8 px-2.5 rounded-md bg-white dark:bg-[#1B1B1B] border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center justify-between text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Save calculation</span>
                  </span>
                  <Kbd>S</Kbd>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <div className="text-[13px] font-semibold text-neutral-900 dark:text-neutral-100">
                {currentCalc ? currentCalc.name : 'Workspace Ready'}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {currentCalc
                  ? currentCalc.description
                  : 'Select any of 284 tools or evaluate expressions directly in the Universal Workspace.'}
              </p>
            </div>
          )}
        </section>

        {/* Section 2: Scientific / Precision Controls & Constants (when in scientific/standard or overview) */}
        {(isSciOrStd || view.type === 'overview' || view.type === 'universal') && (
          <section className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Precision & Constants
              </h3>
              <span className="text-[11px] font-mono text-neutral-400">
                {settings.precision} dec · {settings.angleMode}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">Decimal Places</span>
              <div className="flex items-center gap-1">
                {[2, 4, 6, 8].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => updateSettings({ precision: p })}
                    className={cn(
                      'w-6 h-6 rounded text-[11px] font-mono cursor-pointer transition-colors',
                      settings.precision === p
                        ? 'bg-[#E54826] text-white font-medium'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              {MATH_CONSTANTS.map((c) => (
                <button
                  key={c.symbol}
                  type="button"
                  onClick={() => copyValue(c.value, c.symbol)}
                  className="w-full flex items-center justify-between px-2 py-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800/80 text-xs transition-colors cursor-pointer group"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-5 font-mono font-semibold text-[#E54826] text-left">{c.symbol}</span>
                    <span className="text-neutral-600 dark:text-neutral-400 truncate">{c.name}</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-neutral-400 group-hover:text-neutral-800 dark:group-hover:text-neutral-200">
                    {copiedId === c.symbol ? 'Copied' : c.value.slice(0, 8)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Section 3: Recent Calculations */}
        <section className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Recent Calculations
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-neutral-400">
              {history.length}
            </span>
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-neutral-400 dark:text-neutral-500">
              Your evaluated calculations will appear here automatically.
            </p>
          ) : (
            <div className="space-y-1.5">
              {history.slice(0, 6).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => copyValue(entry.result, entry.id)}
                  className="w-full text-left p-2 rounded-md bg-white dark:bg-[#191919] border border-neutral-200/70 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400 dark:text-neutral-500">
                    <span className="truncate">{entry.calculatorName}</span>
                    <span className="shrink-0">{formatRelativeTime(entry.timestamp)}</span>
                  </div>
                  <div className="text-[11.5px] font-mono text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                    {entry.expression}
                  </div>
                  <div className="text-xs font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                    = {entry.result}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Related Calculators or Favorites */}
        <section className="p-4 space-y-2">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {relatedCalcs.length > 0 ? 'Related Calculators' : 'Favorite Tools'}
          </h3>
          <div className="space-y-0.5">
            {(relatedCalcs.length > 0 ? relatedCalcs : favCalcs).map((calc) => (
              <button
                key={calc.id}
                type="button"
                onClick={() => {
                  openCalculator(calc.id);
                  if (isDrawer) setMobileContextOpen(false);
                }}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Star className="w-3 h-3 text-neutral-400 shrink-0" />
                  <span className="truncate">{calc.name}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Section 5: Useful Shortcuts (Echoes Calendar Reference Screenshot Bottom Right) */}
        <section className="p-4 space-y-2">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Useful shortcuts
          </h3>
          <div className="space-y-1.5 text-xs">
            {[
              { label: 'Command search', keys: ['Ctrl', 'K'] },
              { label: 'Toggle left sidebar', keys: ['['] },
              { label: 'Toggle context panel', keys: [']'] },
              { label: 'Switch dark / light', keys: ['D'] },
              { label: 'All keyboard shortcuts', keys: ['?'], action: () => setShortcutsModalOpen(true) },
            ].map((row) => (
              <div
                key={row.label}
                onClick={row.action}
                className={cn(
                  'flex items-center justify-between gap-2 text-neutral-500 dark:text-neutral-400',
                  row.action && 'hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer'
                )}
              >
                <span>{row.label}</span>
                <span className="flex items-center gap-1">
                  {row.keys.map((k) => (
                    <Kbd key={k}>{k}</Kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );

  return (
    <>
      {!rightPanelCollapsed && (
        <div className="hidden xl:block h-full shrink-0">{panelBody(false)}</div>
      )}

      {mobileContextOpen && (
        <div
          className="fixed inset-0 z-40 xl:hidden flex justify-end bg-black/35 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileContextOpen(false);
          }}
        >
          <div className="h-full shadow-2xl">{panelBody(true)}</div>
        </div>
      )}
    </>
  );
}
