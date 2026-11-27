import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Check, Copy, Delete, RotateCcw } from 'lucide-react';
import { evaluateUniversalExpression } from '../../engines/mathEngine';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { cn } from '../../utils/cn';
import { Button } from '../../components/ui/Primitives';

interface Props {
  mode: 'standard' | 'scientific';
  calculatorId: string;
}

export function StandardScientificKeypad({ mode, calculatorId }: Props) {
  const { settings, updateSettings, addHistory, saveCalculation, setActiveOutput, showToast } =
    useWorkspaceStore();

  const [expr, setExpr] = useState('');
  const [prevExpr, setPrevExpr] = useState('');
  const [result, setResult] = useState('0');
  const [memory, setMemory] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [secondFn, setSecondFn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tape, setTape] = useState<Array<{ expr: string; result: string }>>([]);

  // Live preview evaluation
  const liveEval = expr.trim()
    ? evaluateUniversalExpression(expr, settings.angleMode, settings.precision)
    : null;

  useEffect(() => {
    setActiveOutput({
      calculatorId,
      calculatorName: mode === 'scientific' ? 'Scientific Calculator' : 'Standard Calculator',
      output: {
        primaryLabel: prevExpr ? `Result (${prevExpr})` : 'Current Value',
        primaryValue: result,
        formulaUsed: prevExpr || expr || '0',
        breakdown: [
          { label: 'Angle Mode', value: settings.angleMode },
          { label: 'Memory Register', value: hasMemory ? String(memory) : 'Empty' },
          { label: 'Precision', value: `${settings.precision} decimals` },
        ],
      },
    });
  }, [calculatorId, mode, result, prevExpr, expr, settings.angleMode, settings.precision, memory, hasMemory, setActiveOutput]);

  const append = useCallback((token: string) => {
    setExpr((curr) => curr + token);
  }, []);

  const clearAll = useCallback(() => {
    setExpr('');
    setPrevExpr('');
    setResult('0');
  }, []);

  const backspace = useCallback(() => {
    setExpr((curr) => curr.slice(0, -1));
  }, []);

  const evaluateNow = useCallback(() => {
    const target = expr.trim();
    if (!target) return;
    const ev = evaluateUniversalExpression(target, settings.angleMode, settings.precision);
    if (ev.valid) {
      setPrevExpr(target);
      setResult(ev.formatted);
      setExpr(ev.rawValue !== undefined ? String(ev.rawValue) : ev.formatted.replace(/,/g, ''));
      setTape((t) => [{ expr: target, result: ev.formatted }, ...t].slice(0, 12));
      addHistory({
        calculatorId,
        calculatorName: mode === 'scientific' ? 'Scientific Calculator' : 'Standard Calculator',
        expression: target,
        result: ev.formatted,
      });
    } else {
      showToast(ev.error ?? 'Invalid mathematical expression');
    }
  }, [expr, settings.angleMode, settings.precision, addHistory, calculatorId, mode, showToast]);

  const currentNumeric = () => {
    if (liveEval?.valid && liveEval.rawValue !== undefined) return liveEval.rawValue;
    const parsed = parseFloat(result.replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  };

  // Keyboard support when no text input is focused
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (/^[0-9.()+\-*/^%]$/.test(e.key)) {
        e.preventDefault();
        append(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        evaluateNow();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        clearAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [append, evaluateNow, backspace, clearAll]);

  const handleCopy = () => {
    const val = liveEval?.valid ? liveEval.formatted : result;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopied(true);
    showToast(`Copied: ${val}`);
    setTimeout(() => setCopied(false), 1400);
  };

  const handleSave = () => {
    saveCalculation({
      title: `${mode === 'scientific' ? 'Scientific' : 'Standard'}: ${prevExpr || expr || result}`,
      calculatorId,
      calculatorName: mode === 'scientific' ? 'Scientific Calculator' : 'Standard Calculator',
      expression: prevExpr || expr || result,
      result: liveEval?.valid ? liveEval.formatted : result,
    });
  };

  const keyBase =
    'h-12 rounded-md font-medium text-[14px] transition-colors duration-100 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E54826]/40';
  const keyNum =
    'bg-white dark:bg-[#1B1B1B] text-neutral-900 dark:text-neutral-100 border border-neutral-200/90 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 font-mono text-[15px]';
  const keyOp =
    'bg-neutral-100/90 dark:bg-[#222222] text-neutral-800 dark:text-neutral-200 border border-neutral-200/70 dark:border-neutral-800 hover:bg-neutral-200/70 dark:hover:bg-neutral-700/80 font-mono';
  const keySci =
    'h-10 rounded-md text-xs font-mono bg-[#FAFAFA] dark:bg-[#181818] text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer';

  const sciButtons: Array<{ label: string; insert: string }> = secondFn
    ? [
        { label: 'sin⁻¹', insert: 'asin(' },
        { label: 'cos⁻¹', insert: 'acos(' },
        { label: 'tan⁻¹', insert: 'atan(' },
        { label: '10ˣ', insert: '10^(' },
        { label: 'eˣ', insert: 'exp(' },
        { label: 'x³', insert: '^3' },
        { label: '∛x', insert: 'cbrt(' },
        { label: 'log₂', insert: 'log2(' },
        { label: 'sinh', insert: 'sinh(' },
        { label: 'cosh', insert: 'cosh(' },
      ]
    : [
        { label: 'sin', insert: 'sin(' },
        { label: 'cos', insert: 'cos(' },
        { label: 'tan', insert: 'tan(' },
        { label: 'log', insert: 'log(' },
        { label: 'ln', insert: 'ln(' },
        { label: 'x²', insert: '^2' },
        { label: '√x', insert: 'sqrt(' },
        { label: 'xʸ', insert: '^' },
        { label: 'n!', insert: '!' },
        { label: 'abs', insert: 'abs(' },
      ];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {mode === 'scientific' ? 'Scientific Calculator' : 'Standard Calculator'}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {mode === 'scientific'
              ? 'Full keyboard support with trigonometry, logarithms, powers, constants, and memory registers.'
              : 'Desktop arithmetic keypad with keyboard typing, live expression preview, and memory registers.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={handleCopy}>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          <Button size="xs" variant="secondary" onClick={handleSave}>
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save</span>
          </Button>
          <Button size="xs" variant="ghost" onClick={clearAll}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* Main Calculator Frame */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] overflow-hidden">
        {/* Display Screen */}
        <div className="bg-white dark:bg-[#111111] px-5 py-4 border-b border-neutral-200/80 dark:border-neutral-800 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
            <span className="truncate max-w-[70%]">{prevExpr ? `${prevExpr} =` : 'Ready'}</span>
            <div className="flex items-center gap-2 shrink-0">
              {hasMemory && <span className="text-[#E54826] font-medium">M = {memory}</span>}
              {mode === 'scientific' && (
                <button
                  type="button"
                  onClick={() => updateSettings({ angleMode: settings.angleMode === 'DEG' ? 'RAD' : 'DEG' })}
                  className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
                >
                  {settings.angleMode}
                </button>
              )}
            </div>
          </div>

          {/* Direct Editable Expression Line */}
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                evaluateNow();
              }
            }}
            placeholder="0"
            aria-label="Calculator expression"
            className="w-full bg-transparent text-right font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 placeholder:text-neutral-300 dark:placeholder:text-neutral-700 focus:outline-none"
          />

          {/* Live Sub-Preview */}
          <div className="h-5 flex items-center justify-end font-mono text-sm tabular-nums text-neutral-400 dark:text-neutral-500">
            {liveEval?.valid ? `= ${liveEval.formatted}` : result !== '0' ? `= ${result}` : ''}
          </div>
        </div>

        {/* Memory Bar */}
        <div className="px-3 py-2 border-b border-neutral-200/70 dark:border-neutral-800/80 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            {[
              { label: 'MC', action: () => { setMemory(0); setHasMemory(false); } },
              { label: 'MR', action: () => hasMemory && append(String(memory)) },
              { label: 'M+', action: () => { setMemory((m) => m + currentNumeric()); setHasMemory(true); } },
              { label: 'M−', action: () => { setMemory((m) => m - currentNumeric()); setHasMemory(true); } },
              { label: 'MS', action: () => { setMemory(currentNumeric()); setHasMemory(true); } },
            ].map((mBtn) => (
              <button
                key={mBtn.label}
                type="button"
                onClick={mBtn.action}
                className="h-7 px-2.5 rounded text-[11px] font-mono font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
              >
                {mBtn.label}
              </button>
            ))}
          </div>

          {mode === 'scientific' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSecondFn((v) => !v)}
                className={cn(
                  'h-7 px-2.5 rounded text-[11px] font-mono font-medium cursor-pointer transition-colors',
                  secondFn
                    ? 'bg-[#E54826] text-white'
                    : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                )}
              >
                2nd
              </button>
              <button type="button" onClick={() => append('pi')} className="h-7 px-2 rounded text-xs font-mono text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 cursor-pointer">
                π
              </button>
              <button type="button" onClick={() => append('e')} className="h-7 px-2 rounded text-xs font-mono text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 cursor-pointer">
                e
              </button>
              <button type="button" onClick={() => append('e+')} className="h-7 px-2 rounded text-[11px] font-mono text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 cursor-pointer">
                EXP
              </button>
            </div>
          )}
        </div>

        {/* Scientific Function Rows */}
        {mode === 'scientific' && (
          <div className="px-3 pt-3 grid grid-cols-5 gap-1.5">
            {sciButtons.map((b) => (
              <button key={b.label} type="button" onClick={() => append(b.insert)} className={keySci}>
                {b.label}
              </button>
            ))}
          </div>
        )}

        {/* Primary 4-Column Keypad */}
        <div className="p-3 grid grid-cols-4 gap-1.5">
          <button type="button" onClick={clearAll} className={cn(keyBase, keyOp, 'text-[#E54826] dark:text-[#F06444]')}>
            AC
          </button>
          <button type="button" onClick={() => append('(')} className={cn(keyBase, keyOp)}>
            (
          </button>
          <button type="button" onClick={() => append(')')} className={cn(keyBase, keyOp)}>
            )
          </button>
          <button type="button" onClick={() => append('/')} className={cn(keyBase, keyOp)}>
            ÷
          </button>

          {['7', '8', '9'].map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className={cn(keyBase, keyNum)}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => append('*')} className={cn(keyBase, keyOp)}>
            ×
          </button>

          {['4', '5', '6'].map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className={cn(keyBase, keyNum)}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => append('-')} className={cn(keyBase, keyOp)}>
            −
          </button>

          {['1', '2', '3'].map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className={cn(keyBase, keyNum)}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => append('+')} className={cn(keyBase, keyOp)}>
            +
          </button>

          <button type="button" onClick={() => append('%')} className={cn(keyBase, keyOp)}>
            %
          </button>
          <button type="button" onClick={() => append('0')} className={cn(keyBase, keyNum)}>
            0
          </button>
          <button type="button" onClick={() => append('.')} className={cn(keyBase, keyNum)}>
            .
          </button>
          <button
            type="button"
            onClick={evaluateNow}
            className={cn(keyBase, 'bg-[#E54826] hover:bg-[#CE3B1B] text-white font-mono text-lg')}
          >
            =
          </button>
        </div>

        {/* Utility Bottom Strip */}
        <div className="px-3 pb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpr((c) => (c.startsWith('-') ? c.slice(1) : c ? `-(${c})` : '-'))}
            className="h-8 px-3 rounded-md text-xs font-mono text-neutral-600 dark:text-neutral-300 bg-white dark:bg-[#1B1B1B] border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
          >
            +/− Negate
          </button>
          <button
            type="button"
            onClick={backspace}
            className="h-8 px-3 rounded-md text-xs font-mono inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 bg-white dark:bg-[#1B1B1B] border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Delete className="w-3.5 h-3.5" />
            <span>Backspace</span>
          </button>
        </div>
      </div>

      {/* Session Calculation Tape */}
      {tape.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Session Tape</h3>
            <button
              type="button"
              onClick={() => setTape([])}
              className="text-xs text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            >
              Clear tape
            </button>
          </div>
          <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {tape.map((row, idx) => (
              <button
                key={`${row.expr}-${idx}`}
                type="button"
                onClick={() => setExpr(row.expr)}
                className="w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
              >
                <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {row.expr}
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 shrink-0">
                  = {row.result}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
