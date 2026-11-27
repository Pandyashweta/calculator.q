import { X } from 'lucide-react';
import { ALL_CALCULATORS, getCalculatorById } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { StandardScientificKeypad } from './StandardScientificKeypad';
import { UnitConverterWorkspace } from './UnitConverterWorkspace';
import { ProgrammerWorkspace } from './ProgrammerWorkspace';
import { GraphingWorkspace } from './GraphingWorkspace';
import { StructuredCalculatorWorkspace } from './StructuredCalculatorWorkspace';

function SingleCalculatorRenderer({
  calculatorId,
  isSecondarySplit = false,
}: {
  calculatorId: string;
  isSecondarySplit?: boolean;
}) {
  const calc = getCalculatorById(calculatorId);
  if (!calc) {
    return (
      <div className="py-16 text-center text-sm text-neutral-500">
        Calculator not found in registry.
      </div>
    );
  }

  if (calc.template === 'standard') {
    return <StandardScientificKeypad mode="standard" calculatorId={calc.id} />;
  }
  if (calc.template === 'scientific') {
    return <StandardScientificKeypad mode="scientific" calculatorId={calc.id} />;
  }
  if (calc.template === 'converter') {
    return <UnitConverterWorkspace calculator={calc} />;
  }
  if (calc.template === 'programmer') {
    return <ProgrammerWorkspace />;
  }
  if (calc.template === 'graphing') {
    return <GraphingWorkspace />;
  }
  return <StructuredCalculatorWorkspace calculator={calc} isSecondarySplit={isSecondarySplit} />;
}

export function CalculatorRouter({ calculatorId }: { calculatorId: string }) {
  const { splitCalculatorId, openInSplit } = useWorkspaceStore();

  if (!splitCalculatorId) {
    return <SingleCalculatorRenderer calculatorId={calculatorId} />;
  }

  return (
    <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6 items-start">
      <div className="min-w-0">
        <SingleCalculatorRenderer calculatorId={calculatorId} />
      </div>

      <div className="min-w-0 2xl:border-l border-neutral-200/80 dark:border-neutral-800 2xl:pl-6 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium text-neutral-400 shrink-0">Side Panel:</span>
            <select
              value={splitCalculatorId}
              onChange={(e) => openInSplit(e.target.value)}
              className="h-7 px-2 rounded bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-neutral-100 max-w-[240px]"
            >
              {ALL_CALCULATORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => openInSplit(null)}
            title="Close split panel"
            className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <SingleCalculatorRenderer calculatorId={splitCalculatorId} isSecondarySplit />
      </div>
    </div>
  );
}
