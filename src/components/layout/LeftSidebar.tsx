import React, { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Clock,
  Equal,
  HelpCircle,
  Home,
  Info,
  Keyboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Star,
  TerminalSquare,
  X,
} from 'lucide-react';
import { CATEGORIES, CALCULATORS_BY_CATEGORY } from '../../registry';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { evaluateUniversalExpression } from '../../engines/mathEngine';
import { cn } from '../../utils/cn';
import { CategoryIcon } from '../ui/CategoryIcon';

export function LeftSidebar() {
  const {
    view,
    setView,
    openCalculator,
    leftSidebarCollapsed,
    toggleLeftSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    expandedCategories,
    toggleCategoryExpanded,
    favorites,
    saved,
    history,
    settings,
    addHistory,
    setSettingsModalOpen,
    setShortcutsModalOpen,
    setHelpModalOpen,
    setAboutModalOpen,
  } = useWorkspaceStore();

  const [quickExpr, setQuickExpr] = useState('250 * 1.18');
  const quickEval = evaluateUniversalExpression(quickExpr, settings.angleMode, settings.precision);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickEval.valid) {
      addHistory({
        calculatorId: 'universal',
        calculatorName: 'Quick Sidebar Eval',
        expression: quickExpr.trim(),
        result: quickEval.formatted,
      });
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Home, count: undefined, active: view.type === 'overview', onClick: () => setView({ type: 'overview' }) },
    { id: 'universal', label: 'Universal Calculator', icon: TerminalSquare, count: undefined, active: view.type === 'universal', onClick: () => setView({ type: 'universal' }) },
    { id: 'history', label: 'History', icon: Clock, count: history.length || undefined, active: view.type === 'history', onClick: () => setView({ type: 'history' }) },
    { id: 'favorites', label: 'Favorites', icon: Star, count: favorites.length || undefined, active: view.type === 'favorites', onClick: () => setView({ type: 'favorites' }) },
    { id: 'saved', label: 'Saved Calculations', icon: Bookmark, count: saved.length || undefined, active: view.type === 'saved', onClick: () => setView({ type: 'saved' }) },
  ];

  const sidebarContent = (isMobileDrawer = false) => {
    const collapsed = !isMobileDrawer && leftSidebarCollapsed;

    return (
      <aside
        className={cn(
          'flex flex-col h-full bg-[#FAFAFA] dark:bg-[#151515] border-r border-neutral-200/80 dark:border-neutral-800/90 select-none transition-[width] duration-150',
          collapsed ? 'w-[54px]' : 'w-[252px]'
        )}
      >
        {/* Top Brand + Collapse Row */}
        <div className={cn('h-12 flex items-center shrink-0 border-b border-neutral-200/70 dark:border-neutral-800/80 px-3', collapsed ? 'justify-center' : 'justify-between')}>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setView({ type: 'overview' })}
              className="flex items-center gap-2 text-left cursor-pointer group"
            >
              <span className="w-5 h-5 rounded-[4px] bg-[#E54826] text-white flex items-center justify-center font-mono text-[11px] font-semibold">
                =
              </span>
              <span className="font-display font-semibold text-[14px] tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                CalcuDesk
              </span>
            </button>
          )}
          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleLeftSidebar}
              title={collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 cursor-pointer"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Mini Inline Quick-Eval Pad (Echoes the reference screenshot's top mini calendar widget) */}
        {!collapsed && (
          <div className="px-3 py-3 border-b border-neutral-200/70 dark:border-neutral-800/80 shrink-0">
            <form onSubmit={handleQuickSubmit} className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-400 dark:text-neutral-500">
                <span>Quick Scratchpad</span>
                <span className="font-mono">{settings.angleMode}</span>
              </div>
              <div className="flex items-center gap-1 bg-white dark:bg-[#1D1D1D] border border-neutral-200 dark:border-neutral-800 rounded-md px-2 py-1 focus-within:border-neutral-400 dark:focus-within:border-neutral-600">
                <input
                  type="text"
                  value={quickExpr}
                  onChange={(e) => setQuickExpr(e.target.value)}
                  placeholder="250 * 1.18"
                  aria-label="Quick scratchpad expression"
                  className="w-full bg-transparent text-xs font-mono text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                />
                <button
                  type="submit"
                  title="Log result to history"
                  className="w-5 h-5 shrink-0 rounded-[4px] bg-[#E54826] text-white flex items-center justify-center hover:bg-[#CE3B1B] cursor-pointer"
                >
                  <Equal className="w-3 h-3" />
                </button>
              </div>
              <div className="flex items-center justify-between px-0.5 h-4">
                <span className="text-[11px] text-neutral-400 dark:text-neutral-500">Result</span>
                <span className="text-xs font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100 truncate max-w-[155px]">
                  {quickEval.valid ? quickEval.formatted : '—'}
                </span>
              </div>
            </form>
          </div>
        )}

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
          {/* Workspace Section */}
          <div>
            {!collapsed && (
              <div className="px-2 pb-1 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                Workspace
              </div>
            )}
            <nav className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'w-full flex items-center rounded-md text-[13px] transition-colors duration-100 cursor-pointer',
                      collapsed ? 'justify-center h-8 px-0' : 'justify-between px-2 py-1.5',
                      item.active
                        ? 'bg-neutral-200/75 dark:bg-neutral-800 text-neutral-950 dark:text-neutral-50 font-medium'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/45 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-neutral-100'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className={cn('w-3.5 h-3.5 shrink-0', item.active ? 'text-[#E54826]' : 'text-neutral-400 dark:text-neutral-500')} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && item.count !== undefined && (
                      <span className="text-[11px] font-mono tabular-nums text-neutral-400 dark:text-neutral-500">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-neutral-200/70 dark:border-neutral-800/80" />

          {/* Categories Section */}
          <div>
            {!collapsed && (
              <div className="px-2 pb-1 flex items-center justify-between text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                <span>Calculator Categories</span>
                <span className="font-mono tabular-nums">20</span>
              </div>
            )}
            <div className="space-y-0.5">
              {CATEGORIES.map((cat) => {
                const calcs = CALCULATORS_BY_CATEGORY[cat.id] ?? [];
                const isExpanded = expandedCategories.includes(cat.id);
                const isCatActive = view.type === 'category' && view.categoryId === cat.id;

                return (
                  <div key={cat.id}>
                    <div
                      className={cn(
                        'group flex items-center rounded-md transition-colors duration-100',
                        collapsed ? 'justify-center h-8' : 'px-1.5 py-1',
                        isCatActive
                          ? 'bg-neutral-200/75 dark:bg-neutral-800 text-neutral-950 dark:text-neutral-50 font-medium'
                          : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/45 dark:hover:bg-neutral-800/60'
                      )}
                    >
                      {!collapsed && (
                        <button
                          type="button"
                          onClick={() => toggleCategoryExpanded(cat.id)}
                          aria-label={isExpanded ? `Collapse ${cat.name}` : `Expand ${cat.name}`}
                          className="p-0.5 mr-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                        >
                          {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setView({ type: 'category', categoryId: cat.id })}
                        title={collapsed ? `${cat.name} (${calcs.length})` : undefined}
                        className={cn(
                          'flex-1 flex items-center min-w-0 text-left cursor-pointer',
                          collapsed ? 'justify-center' : 'justify-between gap-1.5'
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {collapsed ? (
                            <CategoryIcon name={cat.icon} className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                          ) : (
                            <>
                              <span
                                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                                style={{ backgroundColor: cat.dotColor }}
                              />
                              <span className="text-[13px] truncate">{cat.name}</span>
                            </>
                          )}
                        </span>
                        {!collapsed && (
                          <span className="text-[11px] font-mono tabular-nums text-neutral-400 dark:text-neutral-500 shrink-0">
                            {calcs.length}
                          </span>
                        )}
                      </button>
                    </div>

                    {!collapsed && isExpanded && (
                      <div className="ml-5 pl-2.5 mt-0.5 mb-1.5 border-l border-neutral-200/80 dark:border-neutral-800 space-y-0.5">
                        {calcs.map((calc) => {
                          const isActive = view.type === 'calculator' && view.calculatorId === calc.id;
                          return (
                            <button
                              key={calc.id}
                              type="button"
                              onClick={() => openCalculator(calc.id)}
                              className={cn(
                                'w-full text-left px-2 py-1 rounded text-[12px] truncate transition-colors cursor-pointer block',
                                isActive
                                  ? 'bg-[#E54826]/10 text-[#E54826] font-medium'
                                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/40 dark:hover:bg-neutral-800/50'
                              )}
                            >
                              {calc.shortName ?? calc.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Utility Links */}
        <div className="p-2 border-t border-neutral-200/70 dark:border-neutral-800/80 shrink-0 space-y-0.5">
          {[
            { label: 'Settings', icon: Settings, onClick: () => setSettingsModalOpen(true) },
            { label: 'Keyboard Shortcuts', icon: Keyboard, onClick: () => setShortcutsModalOpen(true) },
            { label: 'Help', icon: HelpCircle, onClick: () => setHelpModalOpen(true) },
            { label: 'About', icon: Info, onClick: () => setAboutModalOpen(true) },
          ].map((u) => {
            const Icon = u.icon;
            return (
              <button
                key={u.label}
                type="button"
                onClick={u.onClick}
                title={collapsed ? u.label : undefined}
                className={cn(
                  'w-full flex items-center rounded-md text-[12.5px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer',
                  collapsed ? 'justify-center h-8' : 'gap-2 px-2 py-1.5'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {!collapsed && <span className="truncate">{u.label}</span>}
              </button>
            );
          })}
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:block h-full shrink-0">{sidebarContent(false)}</div>

      {/* Mobile/Tablet Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-black/35 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="h-full shadow-2xl">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
