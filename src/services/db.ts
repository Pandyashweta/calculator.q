import Dexie, { type Table } from 'dexie';
import type { HistoryEntry, SavedCalculation, AppSettings } from '../types/calculator';

export interface PreferenceRecord {
  key: string;
  value: unknown;
}

class CalcuDeskDB extends Dexie {
  history!: Table<HistoryEntry, string>;
  saved!: Table<SavedCalculation, string>;
  preferences!: Table<PreferenceRecord, string>;

  constructor() {
    super('CalcuDeskDB');
    this.version(1).stores({
      history: 'id, calculatorId, timestamp',
      saved: 'id, calculatorId, createdAt',
      preferences: 'key',
    });
  }
}

export const db = new CalcuDeskDB();

const LS_PREFIX = 'calcudesk_v1_';

export async function loadPersistedData(): Promise<{
  history: HistoryEntry[];
  saved: SavedCalculation[];
  favorites: string[];
  recentIds: string[];
  settings: Partial<AppSettings>;
}> {
  try {
    const [history, saved, favRec, recentRec, settingsRec] = await Promise.all([
      db.history.orderBy('timestamp').reverse().limit(250).toArray(),
      db.saved.orderBy('createdAt').reverse().toArray(),
      db.preferences.get('favorites'),
      db.preferences.get('recentIds'),
      db.preferences.get('settings'),
    ]);
    return {
      history,
      saved,
      favorites: (favRec?.value as string[]) ?? ['standard-calculator', 'scientific-calculator', 'loan-emi', 'percentage-calculator', 'length-converter'],
      recentIds: (recentRec?.value as string[]) ?? ['standard-calculator', 'scientific-calculator', 'loan-emi', 'compound-interest', 'unit-converter-length'],
      settings: (settingsRec?.value as Partial<AppSettings>) ?? {},
    };
  } catch {
    // Fallback to localStorage if IndexedDB is blocked
    try {
      const raw = localStorage.getItem(`${LS_PREFIX}state`);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      history: [],
      saved: [],
      favorites: ['standard-calculator', 'scientific-calculator', 'loan-emi', 'percentage-calculator', 'length-converter'],
      recentIds: ['standard-calculator', 'scientific-calculator', 'loan-emi', 'compound-interest'],
      settings: {},
    };
  }
}

export async function persistHistoryEntry(entry: HistoryEntry): Promise<void> {
  try {
    await db.history.put(entry);
  } catch {
    // ignore fallback
  }
}

export async function deleteHistoryEntryDB(id: string): Promise<void> {
  try {
    await db.history.delete(id);
  } catch {
    // ignore
  }
}

export async function clearHistoryDB(): Promise<void> {
  try {
    await db.history.clear();
  } catch {
    // ignore
  }
}

export async function persistSavedCalculation(item: SavedCalculation): Promise<void> {
  try {
    await db.saved.put(item);
  } catch {
    // ignore
  }
}

export async function deleteSavedCalculationDB(id: string): Promise<void> {
  try {
    await db.saved.delete(id);
  } catch {
    // ignore
  }
}

export async function persistPreference(key: string, value: unknown): Promise<void> {
  try {
    await db.preferences.put({ key, value });
  } catch {
    try {
      localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // ignore
    }
  }
}
