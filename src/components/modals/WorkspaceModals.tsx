import { ALL_CALCULATORS, CATEGORIES } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { Button, Kbd, ModalDialog } from '../ui/Primitives';

export function WorkspaceModals() {
  const {
    settings,
    updateSettings,
    clearHistory,
    settingsModalOpen,
    setSettingsModalOpen,
    shortcutsModalOpen,
    setShortcutsModalOpen,
    helpModalOpen,
    setHelpModalOpen,
    aboutModalOpen,
    setAboutModalOpen,
  } = useWorkspaceStore();

  return (
    <>
      {/* Settings Dialog */}
      <ModalDialog
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        title="Workspace Settings"
        subtitle="Preferences are saved locally in your browser via IndexedDB."
      >
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <div className="font-medium text-neutral-900 dark:text-neutral-100">Appearance Theme</div>
              <div className="text-xs text-neutral-500">Switch between clean light and dark desktop mode</div>
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateSettings({ theme: t })}
                  className={`px-3 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                    settings.theme === t
                      ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <div className="font-medium text-neutral-900 dark:text-neutral-100">Default Angle Mode</div>
              <div className="text-xs text-neutral-500">Used for trigonometric calculations in Scientific & Universal modes</div>
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800">
              {(['DEG', 'RAD'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateSettings({ angleMode: m })}
                  className={`px-3 py-1 rounded text-xs font-mono font-medium cursor-pointer ${
                    settings.angleMode === m
                      ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <div className="font-medium text-neutral-900 dark:text-neutral-100">Numeric Precision</div>
              <div className="text-xs text-neutral-500">Maximum decimal places displayed for floating results</div>
            </div>
            <select
              value={settings.precision}
              onChange={(e) => updateSettings({ precision: Number(e.target.value) })}
              className="h-8 px-2.5 rounded-md bg-white dark:bg-[#1E1E1E] border border-neutral-200 dark:border-neutral-700 text-xs font-mono text-neutral-900 dark:text-neutral-100"
            >
              {[2, 3, 4, 6, 8, 10].map((n) => (
                <option key={n} value={n}>{n} decimals</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <div className="font-medium text-neutral-900 dark:text-neutral-100">Clear Local History</div>
              <div className="text-xs text-neutral-500">Remove all saved calculation history entries from IndexedDB</div>
            </div>
            <Button variant="danger" size="xs" onClick={clearHistory}>
              Clear History
            </Button>
          </div>
        </div>
      </ModalDialog>

      {/* Keyboard Shortcuts Dialog */}
      <ModalDialog
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
        title="Keyboard Shortcuts"
        subtitle="Navigate and compute without lifting your hands from the keyboard."
      >
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
          {[
            { action: 'Open Global Calculator Search / Command Palette', keys: ['Ctrl', 'K'] },
            { action: 'Collapse or expand Left Navigation Sidebar', keys: ['['] },
            { action: 'Collapse or expand Right Contextual Panel', keys: [']'] },
            { action: 'Toggle Light / Dark Theme', keys: ['D'] },
            { action: 'Jump to Overview Workspace', keys: ['G', 'H'] },
            { action: 'Open Keyboard Shortcuts Reference', keys: ['?'] },
            { action: 'Standard / Scientific Keypad: Digits & Operators', keys: ['0-9', '+', '-', '*', '/'] },
            { action: 'Evaluate Current Expression', keys: ['Enter'] },
            { action: 'Clear Display / Close Dialog', keys: ['Esc'] },
          ].map((item) => (
            <div key={item.action} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-neutral-700 dark:text-neutral-300">{item.action}</span>
              <span className="flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </ModalDialog>

      {/* Help Dialog */}
      <ModalDialog
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Quick Guide & Expression Syntax"
        subtitle="Tips for using the Universal Expression Bar and specialized workspaces."
      >
        <div className="space-y-4 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
          <div>
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-1.5">Universal Expression Examples</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[11.5px]">
              {[
                '250 * 1.18',
                'sqrt(144) + 2^10',
                'sin(45 deg)',
                '15% of 8500',
                '100 USD to INR',
                '50 km to miles',
                '72 F to C',
                'log(1000)',
              ].map((ex) => (
                <div key={ex} className="px-2.5 py-1.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                  {ex}
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-1">Side-by-Side Split Mode</h3>
            <p>
              When viewing any calculator on desktop screens, click <strong>Split</strong> in the top bar to open a second independent calculator alongside it.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-1">Local Offline Persistence</h3>
            <p>
              History, Favorites, Saved Calculations, and precision settings are persisted locally in IndexedDB so your workspace remains available offline.
            </p>
          </div>
        </div>
      </ModalDialog>

      {/* About Dialog */}
      <ModalDialog
        open={aboutModalOpen}
        onClose={() => setAboutModalOpen(false)}
        title="About CalcuDesk"
        subtitle="Universal Desktop Calculation Workspace"
      >
        <div className="space-y-3 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
          <p>
            CalcuDesk unifies <strong>{ALL_CALCULATORS.length} real, formula-driven calculators</strong> across{' '}
            <strong>{CATEGORIES.length} specialized disciplines</strong> into a calm, distraction-free desktop workspace.
          </p>
          <p>
            All expressions are parsed safely using <strong>math.js</strong> and <strong>Decimal.js</strong> without JavaScript <code className="font-mono">eval()</code>. Calculations run entirely client-side for zero latency and offline reliability.
          </p>
        </div>
      </ModalDialog>
    </>
  );
}
