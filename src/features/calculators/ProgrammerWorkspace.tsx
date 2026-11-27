import { useEffect, useState } from 'react';
import { Bookmark, Copy, RotateCcw } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { Button } from '../../components/ui/Primitives';
import { cn } from '../../utils/cn';

export function ProgrammerWorkspace() {
  const { addHistory, saveCalculation, setActiveOutput, showToast } = useWorkspaceStore();
  const [val, setVal] = useState<number>(255);
  const [operandB, setOperandB] = useState<number>(15);
  const [error, setError] = useState<string | null>(null);

  const unsigned = val >>> 0;
  const hexStr = unsigned.toString(16).toUpperCase();
  const decStr = String(unsigned);
  const octStr = unsigned.toString(8);
  const binStr = unsigned.toString(2).padStart(32, '0');

  useEffect(() => {
    setActiveOutput({
      calculatorId: 'programmer-calculator',
      calculatorName: 'Programmer Base & Bitwise',
      output: {
        primaryLabel: 'Hexadecimal (HEX)',
        primaryValue: `0x${hexStr}`,
        formulaUsed: `DEC ${decStr} · OCT 0o${octStr}`,
        breakdown: [
          { label: 'Decimal (Unsigned 32-bit)', value: decStr },
          { label: 'Signed 32-bit Int', value: String(val | 0) },
          { label: 'Octal (OCT)', value: `0o${octStr}` },
          { label: 'Set Bits (Popcount)', value: String(binStr.split('1').length - 1) },
        ],
      },
    });
  }, [unsigned, hexStr, decStr, octStr, binStr, val, setActiveOutput]);

  const parseBase = (raw: string, radix: number) => {
    const cleaned = raw.trim().replace(/^0[xob]/i, '').replace(/[\s_]/g, '');
    if (!cleaned) {
      setVal(0);
      setError(null);
      return;
    }
    const validRe =
      radix === 16 ? /^[0-9a-fA-F]+$/ : radix === 10 ? /^-?\d+$/ : radix === 8 ? /^[0-7]+$/ : /^[01]+$/;
    if (!validRe.test(cleaned)) {
      setError(`Invalid base-${radix} character`);
      return;
    }
    const parsed = parseInt(cleaned, radix);
    if (Number.isFinite(parsed)) {
      setVal(parsed >>> 0);
      setError(null);
    }
  };

  const toggleBit = (bitIndex: number) => {
    setVal((prev) => ((prev >>> 0) ^ (1 << bitIndex)) >>> 0);
  };

  const applyBitwise = (op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'SHL' | 'SHR') => {
    let next = unsigned;
    if (op === 'AND') next = (unsigned & (operandB >>> 0)) >>> 0;
    if (op === 'OR') next = (unsigned | (operandB >>> 0)) >>> 0;
    if (op === 'XOR') next = (unsigned ^ (operandB >>> 0)) >>> 0;
    if (op === 'NOT') next = (~unsigned) >>> 0;
    if (op === 'SHL') next = (unsigned << 1) >>> 0;
    if (op === 'SHR') next = unsigned >>> 1;
    setVal(next);
    addHistory({
      calculatorId: 'programmer-calculator',
      calculatorName: 'Programmer Calculator',
      expression: op === 'NOT' ? `~0x${hexStr}` : `0x${hexStr} ${op} ${op.startsWith('SH') ? '1' : '0x' + (operandB >>> 0).toString(16).toUpperCase()}`,
      result: `0x${next.toString(16).toUpperCase()} (${next})`,
    });
  };

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(`Copied: ${text}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Programmer Base & Bitwise Calculator
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Synchronized 32-bit HEX, DEC, OCT, and BIN conversion with interactive bit toggling and bitwise logic.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              saveCalculation({
                title: `0x${hexStr} (DEC ${decStr})`,
                calculatorId: 'programmer-calculator',
                calculatorName: 'Programmer Calculator',
                expression: `BIN ${binStr.slice(-16)}`,
                result: `0x${hexStr} / ${decStr}`,
              })
            }
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save</span>
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setVal(0)}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="px-3 py-2 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Synchronized Base Inputs */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200/80 dark:divide-neutral-800 overflow-hidden bg-white dark:bg-[#141414]">
        {[
          { label: 'HEX', radix: 16, prefix: '0x', value: hexStr },
          { label: 'DEC', radix: 10, prefix: '', value: decStr },
          { label: 'OCT', radix: 8, prefix: '0o', value: octStr },
          { label: 'BIN', radix: 2, prefix: '0b', value: unsigned.toString(2) },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-10 text-xs font-mono font-semibold text-[#E54826] shrink-0">
              {row.label}
            </span>
            <input
              type="text"
              value={row.value}
              onChange={(e) => parseBase(e.target.value, row.radix)}
              className="flex-1 bg-transparent font-mono text-sm tabular-nums text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => copyText(`${row.prefix}${row.value}`)}
              className="p-1.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              title={`Copy ${row.label}`}
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Bitwise Operations Toolbar */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Mask / Operand B (DEC):
            </label>
            <input
              type="number"
              value={operandB}
              onChange={(e) => setOperandB(parseInt(e.target.value || '0', 10) || 0)}
              className="w-28 h-8 px-2.5 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-700 font-mono text-xs text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR'] as const).map((op) => (
              <Button key={op} size="xs" variant="secondary" onClick={() => applyBitwise(op)} className="font-mono">
                {op === 'SHL' ? '<< 1' : op === 'SHR' ? '>> 1' : op}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive 32-Bit Toggle Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            Interactive 32-Bit Register (Click any bit to toggle)
          </span>
          <span className="font-mono text-neutral-400">Signed: {val | 0}</span>
        </div>

        <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[7, 6, 5, 4, 3, 2, 1, 0].map((nibble) => {
            const hiBit = nibble * 4 + 3;
            return (
              <div key={nibble} className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 px-0.5">
                  <span>{hiBit}</span>
                  <span>{hiBit - 3}</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[3, 2, 1, 0].map((offset) => {
                    const bitIdx = nibble * 4 + offset;
                    const isSet = ((unsigned >>> bitIdx) & 1) === 1;
                    return (
                      <button
                        key={bitIdx}
                        type="button"
                        onClick={() => toggleBit(bitIdx)}
                        className={cn(
                          'h-8 rounded font-mono text-xs font-semibold transition-colors cursor-pointer border',
                          isSet
                            ? 'bg-[#E54826] text-white border-[#E54826]'
                            : 'bg-white dark:bg-[#1C1C1C] text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                        )}
                      >
                        {isSet ? '1' : '0'}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
