import { Plus, X } from 'lucide-react';
import { getCalculatorById } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { cn } from '../../utils/cn';

export function OpenTabsBar() {
  const { view, openTabs, openCalculator, closeTab, setCommandSearchOpen } = useWorkspaceStore();

  if (openTabs.length === 0) return null;

  return (
    <div className="h-9 shrink-0 bg-[#FAFAFA] dark:bg-[#141414] border-b border-neutral-200/80 dark:border-neutral-800/90 px-2 flex items-center gap-1 overflow-x-auto">
      {openTabs.map((id) => {
        const calc = getCalculatorById(id);
        if (!calc) return null;
        const active = view.type === 'calculator' && view.calculatorId === id;
        return (
          <div
            key={id}
            className={cn(
              'group inline-flex items-center gap-1.5 h-7 pl-2.5 pr-1.5 rounded-md text-xs transition-colors shrink-0 border',
              active
                ? 'bg-white dark:bg-[#1E1E1E] border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 font-medium'
                : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60 hover:text-neutral-800 dark:hover:text-neutral-200'
            )}
          >
            <button
              type="button"
              onClick={() => openCalculator(id)}
              className="whitespace-nowrap cursor-pointer"
            >
              {calc.shortName ?? calc.name}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(id);
              }}
              aria-label={`Close ${calc.name} tab`}
              className="p-0.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-700 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => setCommandSearchOpen(true)}
        title="Open another calculator (Ctrl+K)"
        aria-label="Open another calculator"
        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 shrink-0 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
