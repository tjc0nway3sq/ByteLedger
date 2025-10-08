import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { 
  NormalizedTransaction, 
  FifoLot, 
  Disposal, 
  TaxYearSummary,
  PriceCacheEntry,
  ImportSource,
  Settings
} from '@shared/schema';

interface ByteLedgerDB extends DBSchema {
  transactions: {
    key: string; // id (composite: txHash-logIndex)
    value: NormalizedTransaction;
    indexes: {
      'by-timestamp': number;
      'by-asset': string;
      'by-classification': string;
    };
  };
  lots: {
    key: string;
    value: FifoLot;
    indexes: {
      'by-asset': string;
    };
  };
  disposals: {
    key: string;
    value: Disposal;
    indexes: {
      'by-date': number;
      'by-asset': string;
    };
  };
  taxYearSummaries: {
    key: string; // taxYear
    value: TaxYearSummary;
  };
  priceCache: {
    key: string; // asset_date_hour
    value: PriceCacheEntry;
  };
  importSources: {
    key: string;
    value: ImportSource;
  };
  settings: {
    key: 'user-settings';
    value: Settings;
  };
}

let dbInstance: IDBPDatabase<ByteLedgerDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<ByteLedgerDB>> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await openDB<ByteLedgerDB>('ByteLedgerDB', 2, {
    upgrade(db, oldVersion) {
      // Transactions store
      if (!db.objectStoreNames.contains('transactions')) {
        const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
        txStore.createIndex('by-timestamp', 'timestamp');
        txStore.createIndex('by-asset', 'assetSymbol');
        txStore.createIndex('by-classification', 'classification');
      } else if (oldVersion < 2) {
        // Migration: recreate transactions store with new keyPath
        db.deleteObjectStore('transactions');
        const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
        txStore.createIndex('by-timestamp', 'timestamp');
        txStore.createIndex('by-asset', 'assetSymbol');
        txStore.createIndex('by-classification', 'classification');
      }

      // Lots store
      if (!db.objectStoreNames.contains('lots')) {
        const lotsStore = db.createObjectStore('lots', { keyPath: 'id' });
        lotsStore.createIndex('by-asset', 'assetSymbol');
      }

      // Disposals store
      if (!db.objectStoreNames.contains('disposals')) {
        const disposalsStore = db.createObjectStore('disposals', { keyPath: 'id' });
        disposalsStore.createIndex('by-date', 'disposalDate');
        disposalsStore.createIndex('by-asset', 'assetSymbol');
      }

      // Tax year summaries store
      if (!db.objectStoreNames.contains('taxYearSummaries')) {
        db.createObjectStore('taxYearSummaries', { keyPath: 'taxYear' });
      }

      // Price cache store
      if (!db.objectStoreNames.contains('priceCache')) {
        db.createObjectStore('priceCache', { keyPath: 'key' });
      }

      // Import sources store
      if (!db.objectStoreNames.contains('importSources')) {
        db.createObjectStore('importSources', { keyPath: 'id' });
      }

      // Settings store
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
    },
  });

  return dbInstance;
}

// Transaction operations
export async function saveTransactions(transactions: NormalizedTransaction[]) {
  const db = await getDB();
  const tx = db.transaction('transactions', 'readwrite');
  await Promise.all(transactions.map(t => tx.store.put(t)));
  await tx.done;
}

export async function getAllTransactions(): Promise<NormalizedTransaction[]> {
  const db = await getDB();
  return db.getAll('transactions');
}

export async function getTransactionsByAsset(asset: string): Promise<NormalizedTransaction[]> {
  const db = await getDB();
  return db.getAllFromIndex('transactions', 'by-asset', asset);
}

// Settings operations
export async function getSettings(): Promise<Settings | undefined> {
  const db = await getDB();
  const settings = await db.get('settings', 'user-settings');
  return settings;
}

export async function saveSettings(settings: Settings) {
  const db = await getDB();
  await db.put('settings', { ...settings, id: 'user-settings' } as any);
}

// Price cache operations
export async function getCachedPrice(key: string): Promise<PriceCacheEntry | undefined> {
  const db = await getDB();
  return db.get('priceCache', key);
}

export async function saveCachedPrice(entry: PriceCacheEntry) {
  const db = await getDB();
  await db.put('priceCache', entry);
}

// Lot operations
export async function saveLots(lots: FifoLot[]) {
  const db = await getDB();
  const tx = db.transaction('lots', 'readwrite');
  await Promise.all(lots.map(lot => tx.store.put(lot)));
  await tx.done;
}

export async function getAllLots(): Promise<FifoLot[]> {
  const db = await getDB();
  return db.getAll('lots');
}

// Disposal operations
export async function saveDisposals(disposals: Disposal[]) {
  const db = await getDB();
  const tx = db.transaction('disposals', 'readwrite');
  await Promise.all(disposals.map(d => tx.store.put(d)));
  await tx.done;
}

export async function getAllDisposals(): Promise<Disposal[]> {
  const db = await getDB();
  return db.getAll('disposals');
}

// Tax year summary operations
export async function saveTaxYearSummaries(summaries: TaxYearSummary[]) {
  const db = await getDB();
  const tx = db.transaction('taxYearSummaries', 'readwrite');
  await Promise.all(summaries.map(s => tx.store.put(s)));
  await tx.done;
}

export async function getAllTaxYearSummaries(): Promise<TaxYearSummary[]> {
  const db = await getDB();
  return db.getAll('taxYearSummaries');
}

// Import source operations
export async function saveImportSource(source: ImportSource) {
  const db = await getDB();
  await db.put('importSources', source);
}

export async function getAllImportSources(): Promise<ImportSource[]> {
  const db = await getDB();
  return db.getAll('importSources');
}

// Clear all data
export async function clearAllData() {
  const db = await getDB();
  const stores = ['transactions', 'lots', 'disposals', 'taxYearSummaries', 'priceCache', 'importSources'];
  await Promise.all(stores.map(store => db.clear(store as any)));
}

// Export all data as JSON snapshot
export async function exportSnapshot() {
  const db = await getDB();
  const data = {
    transactions: await db.getAll('transactions'),
    lots: await db.getAll('lots'),
    disposals: await db.getAll('disposals'),
    taxYearSummaries: await db.getAll('taxYearSummaries'),
    priceCache: await db.getAll('priceCache'),
    importSources: await db.getAll('importSources'),
    settings: await db.get('settings', 'user-settings'),
    exportedAt: Date.now(),
  };
  return data;
}

// Import data from JSON snapshot
export async function importSnapshot(data: any) {
  const db = await getDB();
  
  if (data.transactions) await saveTransactions(data.transactions);
  if (data.lots) await saveLots(data.lots);
  if (data.disposals) await saveDisposals(data.disposals);
  if (data.taxYearSummaries) await saveTaxYearSummaries(data.taxYearSummaries);
  if (data.priceCache) {
    const tx = db.transaction('priceCache', 'readwrite');
    await Promise.all(data.priceCache.map((p: PriceCacheEntry) => tx.store.put(p)));
    await tx.done;
  }
  if (data.importSources) {
    const tx = db.transaction('importSources', 'readwrite');
    await Promise.all(data.importSources.map((s: ImportSource) => tx.store.put(s)));
    await tx.done;
  }
  if (data.settings) await saveSettings(data.settings);
}
