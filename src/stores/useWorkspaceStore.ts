import { create } from 'zustand';
import type {
  AppSettings,
  CalculationOutput,
  CategoryId,
  HistoryEntry,
  SavedCalculation,
  WorkspaceView,
} from '../types/calculator';
import {
  clearHistoryDB,
  deleteHistoryEntryDB,
  deleteSavedCalculationDB,
  loadPersistedData,
  persistHistoryEntry,
  persistPreference,
  persistSavedCalculation,
} from '../services/db';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  angleMode: 'DEG',
  precision: 6,
  thousandsSeparator: true,
  scientificThreshold: 1e12,
  compactMode: false,
};

interface WorkspaceState {
  hydrated: boolean;
  view: WorkspaceView;
  openTabs: string[];
  splitCalculatorId: string | null;
  leftSidebarCollapsed: boolean;
  rightPanelCollapsed: boolean;
  mobileMenuOpen: boolean;
  mobileContextOpen: boolean;
  expandedCategories: CategoryId[];

  // Modals
  commandSearchOpen: boolean;
  settingsModalOpen: boolean;
  shortcutsModalOpen: boolean;
  helpModalOpen: boolean;
  aboutModalOpen: boolean;

  // User Data
  settings: AppSettings;
  history: HistoryEntry[];
  saved: SavedCalculation[];
  favorites: string[];
  recentIds: string[];

  // Live Active Output for Contextual Right Panel
  activeOutput: {
    calculatorId: string;
    calculatorName: string;
    output: CalculationOutput;
    inputs?: Record<string, string | number | boolean>;
  } | null;

  // Toast feedback
  toastMessage: string | null;

  // Actions
  hydrate: () => Promise<void>;
  setView: (view: WorkspaceView) => void;
  openCalculator: (calculatorId: string) => void;
  openInSplit: (calculatorId: string | null) => void;
  closeTab: (calculatorId: string) => void;
  toggleLeftSidebar: () => void;
  toggleRightPanel: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setMobileContextOpen: (open: boolean) => void;
  toggleCategoryExpanded: (categoryId: CategoryId) => void;
  setCommandSearchOpen: (open: boolean) => void;
  setSettingsModalOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  setHelpModalOpen: (open: boolean) => void;
  setAboutModalOpen: (open: boolean) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  toggleTheme: () => void;
  addHistory: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;
  toggleFavorite: (calculatorId: string) => void;
  saveCalculation: (item: Omit<SavedCalculation, 'id' | 'createdAt'>) => void;
  deleteSaved: (id: string) => void;
  setActiveOutput: (
    data: {
      calculatorId: string;
      calculatorName: string;
      output: CalculationOutput;
      inputs?: Record<string, string | number | boolean>;
    } | null
  ) => void;
  showToast: (msg: string) => void;
}

function applyThemeToDOM(theme: 'light' | 'dark') {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  hydrated: false,
  view: { type: 'overview' },
  openTabs: ['standard-calculator', 'scientific-calculator', 'loan-emi'],
  splitCalculatorId: null,
  leftSidebarCollapsed: false,
  rightPanelCollapsed: false,
  mobileMenuOpen: false,
  mobileContextOpen: false,
  expandedCategories: ['basic', 'scientific', 'finance'],

  commandSearchOpen: false,
  settingsModalOpen: false,
  shortcutsModalOpen: false,
  helpModalOpen: false,
  aboutModalOpen: false,

  settings: DEFAULT_SETTINGS,
  history: [],
  saved: [],
  favorites: ['standard-calculator', 'scientific-calculator', 'loan-emi', 'percentage-calculator', 'length-converter'],
  recentIds: ['standard-calculator', 'scientific-calculator', 'loan-emi', 'compound-interest', 'bmi-calculator'],

  activeOutput: null,
  toastMessage: null,

  hydrate: async () => {
    const data = await loadPersistedData();
    const mergedSettings: AppSettings = { ...DEFAULT_SETTINGS, ...data.settings };
    applyThemeToDOM(mergedSettings.theme);
    set({
      hydrated: true,
      history: data.history,
      saved: data.saved,
      favorites: data.favorites,
      recentIds: data.recentIds,
      settings: mergedSettings,
    });
  },

  setView: (view) =>
    set({
      view,
      mobileMenuOpen: false,
    }),

  openCalculator: (calculatorId) => {
    const { openTabs, recentIds } = get();
    const nextTabs = openTabs.includes(calculatorId)
      ? openTabs
      : [...openTabs.slice(-5), calculatorId];
    const nextRecent = [calculatorId, ...recentIds.filter((id) => id !== calculatorId)].slice(0, 12);
    persistPreference('recentIds', nextRecent);
    set({
      view: { type: 'calculator', calculatorId },
      openTabs: nextTabs,
      recentIds: nextRecent,
      mobileMenuOpen: false,
    });
  },

  openInSplit: (calculatorId) => set({ splitCalculatorId: calculatorId }),

  closeTab: (calculatorId) => {
    const { openTabs, view, splitCalculatorId } = get();
    const nextTabs = openTabs.filter((id) => id !== calculatorId);
    const nextSplit = splitCalculatorId === calculatorId ? null : splitCalculatorId;
    let nextView = view;
    if (view.type === 'calculator' && view.calculatorId === calculatorId) {
      nextView = nextTabs.length > 0
        ? { type: 'calculator', calculatorId: nextTabs[nextTabs.length - 1] }
        : { type: 'overview' };
    }
    set({ openTabs: nextTabs, view: nextView, splitCalculatorId: nextSplit });
  },

  toggleLeftSidebar: () => set((s) => ({ leftSidebarCollapsed: !s.leftSidebarCollapsed })),
  toggleRightPanel: () => set((s) => ({ rightPanelCollapsed: !s.rightPanelCollapsed })),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setMobileContextOpen: (open) => set({ mobileContextOpen: open }),

  toggleCategoryExpanded: (categoryId) =>
    set((s) => ({
      expandedCategories: s.expandedCategories.includes(categoryId)
        ? s.expandedCategories.filter((c) => c !== categoryId)
        : [...s.expandedCategories, categoryId],
    })),

  setCommandSearchOpen: (open) => set({ commandSearchOpen: open }),
  setSettingsModalOpen: (open) => set({ settingsModalOpen: open }),
  setShortcutsModalOpen: (open) => set({ shortcutsModalOpen: open }),
  setHelpModalOpen: (open) => set({ helpModalOpen: open }),
  setAboutModalOpen: (open) => set({ aboutModalOpen: open }),

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    applyThemeToDOM(next.theme);
    persistPreference('settings', next);
    set({ settings: next });
  },

  toggleTheme: () => {
    const nextTheme = get().settings.theme === 'light' ? 'dark' : 'light';
    get().updateSettings({ theme: nextTheme });
  },

  addHistory: (entry) => {
    const fullEntry: HistoryEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
    };
    const next = [fullEntry, ...get().history].slice(0, 250);
    persistHistoryEntry(fullEntry);
    set({ history: next });
  },

  removeHistory: (id) => {
    deleteHistoryEntryDB(id);
    set((s) => ({ history: s.history.filter((h) => h.id !== id) }));
  },

  clearHistory: () => {
    clearHistoryDB();
    set({ history: [] });
    get().showToast('Calculation history cleared');
  },

  toggleFavorite: (calculatorId) => {
    const { favorites } = get();
    const exists = favorites.includes(calculatorId);
    const next = exists
      ? favorites.filter((id) => id !== calculatorId)
      : [calculatorId, ...favorites];
    persistPreference('favorites', next);
    set({ favorites: next });
    get().showToast(exists ? 'Removed from favorites' : 'Added to favorites');
  },

  saveCalculation: (item) => {
    const record: SavedCalculation = {
      ...item,
      id: `save-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    persistSavedCalculation(record);
    set((s) => ({ saved: [record, ...s.saved] }));
    get().showToast('Calculation saved');
  },

  deleteSaved: (id) => {
    deleteSavedCalculationDB(id);
    set((s) => ({ saved: s.saved.filter((item) => item.id !== id) }));
    get().showToast('Saved calculation deleted');
  },

  setActiveOutput: (data) => set({ activeOutput: data }),

  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 2400);
  },
}));
