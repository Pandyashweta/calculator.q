import {
  Columns2,
  Menu,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Star,
  Sun,
} from 'lucide-react';
import { CATEGORY_MAP, getCalculatorById } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { Kbd } from '../ui/Primitives';
import { cn } from '../../utils/cn';

export function TopBar() {
  const {
    view,
    settings,
    toggleTheme,
    updateSettings,
    rightPanelCollapsed,
    toggleRightPanel,
    setMobileMenuOpen,
    setMobileContextOpen,
    setCommandSearchOpen,
    setSettingsModalOpen,
    favorites,
    toggleFavorite,
    splitCalculatorId,
    openInSplit,
  } = useWorkspaceStore();

  const currentCalc = view.type === 'calculator' ? getCalculatorById(view.calculatorId) : undefined;
  const currentCategory =
    view.type === 'category'
      ? CATEGORY_MAP[view.categoryId]
      : currentCalc
        ? CATEGORY_MAP[currentCalc.category]
        : undefined;

  const isFav = currentCalc ? favorites.includes(currentCalc.id) : false;

  const getHeaderTitle = () => {
    if (view.type === 'overview') return 'Overview';
    if (view.type === 'universal') return 'Universal Calculator';
    if (view.type === 'history') return 'Calculation History';
    if (view.type === 'favorites') return 'Favorites';
    if (view.type === 'saved') return 'Saved Calculations';
    if (view.type === 'category') return CATEGORY_MAP[view.categoryId]?.name ?? 'Category';
    return currentCalc?.name ?? 'Calculator';
  };

  return (
    <header className="h-12 shrink-0 bg-white dark:bg-[#111111] border-b border-neutral-200/80 dark:border-neutral-800/90 px-3 sm:px-4 flex items-center justify-between gap-3">
      {/* Left: Mobile Menu + Breadcrumb Title */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 min-w-0 text-[13.5px]">
          {currentCategory && view.type === 'calculator' && (
            <>
              <span className="hidden sm:inline text-neutral-400 dark:text-neutral-500 whitespace-nowrap">
                {currentCategory.shortName}
              </span>
              <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700">/</span>
            </>
          )}
          <h1 className="font-display font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {getHeaderTitle()}
          </h1>
          {currentCalc && (
            <button
              type="button"
              onClick={() => toggleFavorite(currentCalc.id)}
              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
              className="p-1 rounded text-neutral-400 hover:text-[#E54826] cursor-pointer shrink-0"
            >
              <Star className={cn('w-3.5 h-3.5', isFav && 'fill-[#E54826] text-[#E54826]')} />
            </button>
          )}
        </div>
      </div>

      {/* Center: Global Search Trigger (Ctrl + K) */}
      <button
        type="button"
        onClick={() => setCommandSearchOpen(true)}
        className="hidden md:flex items-center justify-between gap-4 w-full max-w-[340px] h-8 px-2.5 rounded-md bg-neutral-100/80 dark:bg-[#1B1B1B] border border-neutral-200/80 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 text-xs truncate">
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Search 284 calculators or evaluate...</span>
        </span>
        <span className="flex items-center gap-0.5 shrink-0">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      {/* Right: Compact Desktop View Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setCommandSearchOpen(true)}
          aria-label="Global search"
          className="md:hidden p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Angle Mode Toggle */}
        <div className="hidden sm:flex items-center p-0.5 rounded-md bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200/80 dark:border-neutral-800">
          {(['DEG', 'RAD'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => updateSettings({ angleMode: mode })}
              className={cn(
                'px-2 py-0.5 text-[11px] font-mono font-medium rounded-[4px] transition-colors cursor-pointer whitespace-nowrap',
                settings.angleMode === mode
                  ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-50 shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
              )}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Side-by-Side Split Panel Toggle */}
        {view.type === 'calculator' && (
          <button
            type="button"
            onClick={() =>
              openInSplit(
                splitCalculatorId
                  ? null
                  : view.calculatorId === 'standard-calculator'
                    ? 'length-converter'
                    : 'standard-calculator'
              )
            }
            title={splitCalculatorId ? 'Close split view' : 'Open side-by-side calculator'}
            className={cn(
              'hidden xl:inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-xs border transition-colors cursor-pointer whitespace-nowrap',
              splitCalculatorId
                ? 'bg-[#E54826]/10 border-[#E54826]/40 text-[#E54826]'
                : 'bg-white dark:bg-[#1B1B1B] border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
            )}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Split</span>
          </button>
        )}

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          title={settings.theme === 'light' ? 'Switch to dark mode (D)' : 'Switch to light mode (D)'}
          aria-label="Toggle theme"
          className="p-1.5 rounded-md text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
        >
          {settings.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={() => setSettingsModalOpen(true)}
          title="Calculator settings"
          aria-label="Calculator settings"
          className="p-1.5 rounded-md text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Right Panel Toggle */}
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth < 1280) {
              setMobileContextOpen(true);
            } else {
              toggleRightPanel();
            }
          }}
          title="Toggle contextual panel (])"
          aria-label="Toggle contextual panel"
          className="p-1.5 rounded-md text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
        >
          {rightPanelCollapsed ? <PanelRightOpen className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
