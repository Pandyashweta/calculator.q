import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Calculator, CornerDownLeft, Search, Star } from 'lucide-react';
import { CATEGORY_MAP, POPULAR_CALCULATOR_IDS, getCalculatorById, searchCalculators } from '../../registry';
import { evaluateUniversalExpression } from '../../engines/mathEngine';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { Kbd } from '../ui/Primitives';
import { cn } from '../../utils/cn';

export function CommandSearchModal() {
  const {
    commandSearchOpen,
    setCommandSearchOpen,
    openCalculator,
    settings,
    addHistory,
    favorites,
    showToast,
  } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandSearchOpen) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandSearchOpen]);

  if (!commandSearchOpen) return null;

  const evalRes = evaluateUniversalExpression(query, settings.angleMode, settings.precision);
  const results = query.trim()
    ? searchCalculators(query, 14)
    : POPULAR_CALCULATOR_IDS.map((id) => getCalculatorById(id)).filter((c): c is NonNullable<typeof c> => Boolean(c));

  const handleSelect = (idx: number) => {
    const calc = results[idx];
    if (calc) {
      openCalculator(calc.id);
      setCommandSearchOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandSearchOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (evalRes.valid && results.length === 0) {
        addHistory({
          calculatorId: 'universal',
          calculatorName: 'Command Palette Eval',
          expression: query.trim(),
          result: evalRes.formatted,
        });
        navigator.clipboard?.writeText(evalRes.formatted).catch(() => {});
        showToast(`Copied: ${evalRes.formatted}`);
        setCommandSearchOpen(false);
      } else if (results[selectedIdx]) {
        handleSelect(selectedIdx);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[11vh] px-4 bg-black/35 dark:bg-black/65 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCommandSearchOpen(false);
      }}
    >
      <div className="w-full max-w-xl rounded-lg bg-white dark:bg-[#171717] border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 px-3.5 h-12 border-b border-neutral-200/80 dark:border-neutral-800">
          <Search className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search 284 calculators or type math (e.g. 15% of 8500, 100 USD to INR)..."
            className="w-full bg-transparent text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>

        {/* Instant Inline Math Evaluation Result */}
        {evalRes.valid && (
          <div className="px-3.5 py-2.5 bg-[#FAFAFA] dark:bg-[#1D1D1D] border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-neutral-400">Instant Expression Result</div>
              <div className="font-mono text-base font-semibold tabular-nums text-[#E54826] truncate">
                = {evalRes.formatted}
              </div>
              {evalRes.explanation && (
                <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 truncate">
                  {evalRes.explanation}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                addHistory({
                  calculatorId: 'universal',
                  calculatorName: 'Command Palette',
                  expression: query.trim(),
                  result: evalRes.formatted,
                });
                navigator.clipboard?.writeText(evalRes.formatted).catch(() => {});
                showToast(`Copied: ${evalRes.formatted}`);
                setCommandSearchOpen(false);
              }}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#E54826] text-white hover:bg-[#CE3B1B] shrink-0 cursor-pointer"
            >
              Copy & Log
            </button>
          </div>
        )}

        {/* Calculator Search Results */}
        <div className="max-h-[52vh] overflow-y-auto py-1.5">
          <div className="px-3.5 py-1 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
            {query.trim() ? `Matching Calculators (${results.length})` : 'Popular Calculators'}
          </div>
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-neutral-400">
              No calculators matched "{query}". Try keywords like "emi", "matrix", "subnet", "bmi", or "ohm".
            </div>
          ) : (
            results.map((calc, idx) => {
              const cat = CATEGORY_MAP[calc.category];
              const isFav = favorites.includes(calc.id);
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={calc.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => handleSelect(idx)}
                  className={cn(
                    'w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-neutral-100 dark:bg-neutral-800/90'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                      style={{ backgroundColor: cat?.dotColor ?? '#737373' }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-900 dark:text-neutral-100 truncate">
                        <span>{calc.name}</span>
                        {isFav && <Star className="w-3 h-3 fill-[#E54826] text-[#E54826] shrink-0" />}
                      </div>
                      <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 truncate">
                        {cat?.name} · {calc.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && <ArrowRight className="w-3.5 h-3.5 text-[#E54826] shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-3.5 py-2 border-t border-neutral-200/80 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#141414] flex items-center justify-between text-[11px] text-neutral-400">
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
            <span className="inline-flex items-center gap-1"><CornerDownLeft className="w-3 h-3" /> open</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Calculator className="w-3 h-3" /> 284 tools indexed
          </span>
        </div>
      </div>
    </div>
  );
}
