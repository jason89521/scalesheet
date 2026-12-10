import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Sheet } from '../types/sheet';
import { createStellaSampleSheet } from './sampleSheet';

interface ScaleSheetDB extends DBSchema {
  sheets: {
    key: string;
    value: Sheet;
    indexes: { 'by-updated': number };
  };
  meta: {
    key: string;
    value: { key: string; initialized: boolean; sampleVersion?: number };
  };
}

const DB_NAME = 'scalesheet-db';
const DB_VERSION = 1;
const SAMPLE_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<ScaleSheetDB>> | null = null;

function getDB(): Promise<IDBPDatabase<ScaleSheetDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ScaleSheetDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sheets')) {
          const store = db.createObjectStore('sheets', { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function initializeAndListSheets(): Promise<Sheet[]> {
  const db = await getDB();
  const seeded = await db.get('meta', 'seeded');

  if (!seeded || (seeded.sampleVersion ?? 1) < SAMPLE_VERSION) {
    const sample = createStellaSampleSheet();
    const tx = db.transaction(['sheets', 'meta'], 'readwrite');
    if (!seeded) {
      await tx.objectStore('sheets').put(sample);
    } else {
      const existingSample = await tx.objectStore('sheets').get(sample.id);
      if (existingSample) {
        await tx.objectStore('sheets').put(sample);
      }
    }
    await tx.objectStore('meta').put({
      key: 'seeded',
      initialized: true,
      sampleVersion: SAMPLE_VERSION,
    });
    await tx.done;
  }

  return listSheets();
}

export async function listSheets(): Promise<Sheet[]> {
  const db = await getDB();
  const sheets = await db.getAllFromIndex('sheets', 'by-updated');
  return sheets.reverse(); // most recently updated first
}

export async function saveSheet(sheet: Sheet): Promise<Sheet> {
  const db = await getDB();
  const updated: Sheet = { ...sheet, updatedAt: Date.now() };
  await db.put('sheets', updated);
  return updated;
}

export async function deleteSheet(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('sheets', id);
}
