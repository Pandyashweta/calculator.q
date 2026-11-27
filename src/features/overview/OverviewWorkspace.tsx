import React, { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Copy,
  FlaskConical,
  Search,
  Sigma,
  Star,
  Terminal,
} from 'lucide-react';
import {
  ALL_CALCULATORS,
  CALCULATORS_BY_CATEGORY,
  CATEGORIES,
  CATEGORY_MAP,
  POPULAR_CALCULATOR_IDS,
  getCalculatorById,
  searchCalculators,
} from '../../registry';
import { UNIVERSAL_EXAMPLES, evaluateUniversalExpression } from '../../engines/mathEngine';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { formatRelativeTime } from '../../utils/format';
import { Button } from '../../components/ui/Primitives';

export function OverviewWorkspace() {
  const {
    settings,
    favorites,
    recentIds,
    history,
    openCalculator,
    setView,
    addHistory,
    showToast,
  } = useWorkspaceStore();

  const [expr, setExpr] = useState('15% of 8500');
  const [catalogFilter, setCatalogFilter] = useState('');

  const evalRes = evaluateUniversalExpression(expr, settings.angleMode, settings.precision);
  const filteredCalcs = catalogFilter.trim() ? searchCalculators(catalogFilter, 18) : [];

  const handleExprSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalRes.valid) return;
    addHistory({
      calculatorId: 'universal',
      calculatorName: 'Universal Expression',
      expression: expr.trim(),
      result: evalRes.formatted,
    });
    navigator.clipboard?.writeText(evalRes.formatted).catch(() => {});
    showToast(`Result copied & logged: ${evalRes.formatted}`);
  };

  const quickTools = [
    { id: 'standard-calculator', label: 'Standard', desc: 'Arithmetic & memory keypad', icon: Calculator },
    { id: 'scientific-calculator', label: 'Scientific', desc: 'Trig, logs & constants', icon: FlaskConical },
    { id: 'graphing-calculator', label: '2D Graphing', desc: 'Interactive function plots', icon: Sigma },
    { id: 'programmer-calculator', label: 'Programmer', desc: 'HEX/BIN & 32-bit logic', icon: Terminal },
  ];

  const frequentCalcs = (recentIds.length > 0 ? recentIds : POPULAR_CALCULATOR_IDS)
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .slice(0, 6);

  const favoriteCalcs = favorites
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .slice(0, 6);

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      {/* Welcome Heading + Core Universal Expression Bar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
              Universal Workspace
            </h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {ALL_CALCULATORS.length} precision calculators across {CATEGORIES.length} domains. Evaluate immediately or open any specialized tool.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView({ type: 'universal' })}
            className="text-xs font-medium text-[#E54826] hover:underline cursor-pointer"
          >
            Open multi-line workbench →
          </button>
        </div>

        {/* Universal Expression Bar */}
        <form
          onSubmit={handleExprSubmit}
          className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#161616] p-3.5 space-y-2.5 focus-within:border-neutral-400 dark:focus-within:border-neutral-600 transition-colors"
        >
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder="Try: 250 * 1.18, sin(45 deg), 15% of 8500, 100 USD to INR, log(1000), 2^10"
              aria-label="Universal expression input"
              className="flex-1 min-w-0 bg-transparent font-mono text-base sm:text-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />
            {evalRes.valid && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-base sm:text-lg font-semibold tabular-nums text-[#E54826]">
                  = {evalRes.formatted}
                </span>
                <Button type="submit" size="xs" variant="secondary" title="Copy & log result">
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200/70 dark:border-neutral-800/80">
            <div className="flex flex-wrap items-center gap-1.5">
              {UNIVERSAL_EXAMPLES.slice(0, 6).map((ex) => (
                <button
                  key={ex.expr}
                  type="button"
                  onClick={() => setExpr(ex.expr)}
                  className="px-2 py-0.5 rounded text-[11px] font-mono bg-white dark:bg-[#1E1E1E] border border-neutral-200/80 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600 cursor-pointer"
                >
                  {ex.expr}
                </button>
              ))}
            </div>
            {evalRes.suggestedCalculatorIds.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-neutral-400">Open tool:</span>
                {evalRes.suggestedCalculatorIds.slice(0, 2).map((id) => {
                  const c = getCalculatorById(id);
                  if (!c) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => openCalculator(id)}
                      className="text-[#E54826] hover:underline font-medium cursor-pointer"
                    >
                      {c.shortName ?? c.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </form>
      </section>

      {/* Quick Launch Core Instruments */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {quickTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => openCalculator(tool.id)}
              className="p-3.5 rounded-lg bg-white dark:bg-[#151515] border border-neutral-200/85 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 text-[#E54826]" />
                <ArrowRight className="w-3.5 h-3.5 text-neutral-300 dark:text-neutral-700 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors" />
              </div>
              <div className="mt-2.5 font-display text-[13.5px] font-semibold text-neutral-900 dark:text-neutral-100">
                {tool.label}
              </div>
              <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                {tool.desc}
              </div>
            </button>
          );
        })}
      </section>

      {/* Inline Catalogue Filter */}
      <section className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={catalogFilter}
            onChange={(e) => setCatalogFilter(e.target.value)}
            placeholder="Filter all 284 calculators by name, formula, or keyword (e.g. mortgage, cidr, molarity, ohm, bmi)..."
            className="w-full h-9 pl-9 pr-3 rounded-md bg-white dark:bg-[#161616] border border-neutral-200 dark:border-neutral-800 text-[13px] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
          />
        </div>

        {catalogFilter.trim() && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filteredCalcs.length === 0 ? (
              <p className="col-span-full py-6 text-center text-xs text-neutral-400">
                No calculators matched "{catalogFilter}".
              </p>
            ) : (
              filteredCalcs.map((c) => {
                const cat = CATEGORY_MAP[c.category];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCalculator(c.id)}
                    className="p-3 rounded-md bg-white dark:bg-[#151515] border border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-neutral-900 dark:text-neutral-100">
                      <span
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: cat?.dotColor }}
                      />
                      <span className="truncate">{c.name}</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-1">
                      {cat?.shortName} · {c.description}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* Two-Column Split: Frequently Used + Favorites */}
      {!catalogFilter.trim() && (
        <>
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Frequently Used / Recent Tools */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Frequently Used & Recent Tools
              </h3>
              <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 bg-white dark:bg-[#141414]">
                {frequentCalcs.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCalculator(c.id)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-neutral-900 dark:text-neutral-100 truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate">
                        {CATEGORY_MAP[c.category]?.name}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-300 dark:text-neutral-600 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Favorites */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Favorite Calculators
                </h3>
                <button
                  type="button"
                  onClick={() => setView({ type: 'favorites' })}
                  className="text-[11px] text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                >
                  View all ({favorites.length})
                </button>
              </div>
              <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 bg-white dark:bg-[#141414]">
                {favoriteCalcs.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-neutral-400">
                    Star any calculator to pin it here.
                  </div>
                ) : (
                  favoriteCalcs.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openCalculator(c.id)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Star className="w-3.5 h-3.5 fill-[#E54826] text-[#E54826] shrink-0" />
                        <span className="text-[13px] font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {c.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-400 shrink-0">
                        {CATEGORY_MAP[c.category]?.shortName}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* Recent Calculations Table (if user has logged entries) */}
          {history.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Recent Calculations
                </h3>
                <button
                  type="button"
                  onClick={() => setView({ type: 'history' })}
                  className="text-[11px] text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Full history →
                </button>
              </div>
              <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 bg-white dark:bg-[#141414]">
                {history.slice(0, 5).map((h) => (
                  <div key={h.id} className="px-4 py-2 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="text-neutral-400 shrink-0">{h.calculatorName}</span>
                      <span className="font-mono text-neutral-600 dark:text-neutral-300 truncate">
                        {h.expression}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                        = {h.result}
                      </span>
                      <span className="text-[11px] text-neutral-400 w-14 text-right">
                        {formatRelativeTime(h.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* All 20 Categories Directory */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                All Calculator Categories ({CATEGORIES.length})
              </h3>
              <span className="text-[11px] font-mono text-neutral-400">
                {ALL_CALCULATORS.length} tools available
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {CATEGORIES.map((cat) => {
                const count = CALCULATORS_BY_CATEGORY[cat.id]?.length ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setView({ type: 'category', categoryId: cat.id })}
                    className="p-3.5 rounded-lg bg-white dark:bg-[#151515] border border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                          style={{ backgroundColor: cat.dotColor }}
                        />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-neutral-400 shrink-0">
                        {count}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-1.5 leading-relaxed">
                      {cat.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
