import { ensureHousehold } from '../domain/family.ts';
import {
  CURRENT_CONTENT_VERSION,
  CURRENT_ENGINE_VERSION,
  CURRENT_SCHEMA_VERSION,
  type GameState,
  type SaveEnvelope,
} from '../domain/types.ts';

const DB_NAME = 'thailife_db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_BACKUPS = 'backups';
export const ACTIVE_SAVE_ID = 'active-hardcore-save';

export async function computeChecksum(snapshot: GameState): Promise<string> {
  const text = JSON.stringify(snapshot);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic FNV-1a 64-bit-like hex if WebCrypto unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x01000193) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SAVES)) {
        db.createObjectStore(STORE_SAVES, { keyPath: 'saveId' });
      }
      if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
        db.createObjectStore(STORE_BACKUPS, { keyPath: 'saveId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('ไม่สามารถเปิดฐานข้อมูล IndexedDB ได้'));
  });
}

export async function buildSaveEnvelope(
  state: GameState,
  saveId = ACTIVE_SAVE_ID
): Promise<SaveEnvelope> {
  const checksum = await computeChecksum(state);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    contentVersion: CURRENT_CONTENT_VERSION,
    engineVersion: CURRENT_ENGINE_VERSION,
    saveId,
    revision: state.revision,
    checksum,
    updatedAtIso: new Date().toISOString(),
    snapshot: state,
  };
}

export async function migrateSaveEnvelope(raw: SaveEnvelope): Promise<SaveEnvelope> {
  if (raw.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(`ไฟล์เซฟเป็นเวอร์ชันใหม่กว่าตัวเกม (schema v${raw.schemaVersion})`);
  }
  const envelope = structuredClone(raw);
  // Future v0 -> v1 migration hook
  if (envelope.schemaVersion === 0) {
    envelope.schemaVersion = 1;
    if (!envelope.snapshot.player.activityCountsThisMonth) {
      envelope.snapshot.player.activityCountsThisMonth = {};
    }
    envelope.checksum = await computeChecksum(envelope.snapshot);
  }
  if (envelope.schemaVersion < 2) {
    ensureHousehold(envelope.snapshot);
    envelope.schemaVersion = 2;
    envelope.checksum = await computeChecksum(envelope.snapshot);
  }
  return envelope;
}

export async function saveGameAtomic(
  state: GameState,
  saveId = ACTIVE_SAVE_ID,
  expectedRevision?:number|null
): Promise<{ ok: true; envelope: SaveEnvelope } | { ok: false; errorTh: string }> {
  try {
    const envelope = await buildSaveEnvelope(state, saveId);
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_SAVES,STORE_BACKUPS], 'readwrite');
      const store=tx.objectStore(STORE_SAVES),req=store.get(saveId);
      req.onsuccess=()=>{const previous=req.result as SaveEnvelope|undefined;if(expectedRevision!==undefined&&(expectedRevision===null?!!previous:previous?.revision!==expectedRevision)){tx.abort();return;}if(previous)tx.objectStore(STORE_BACKUPS).put({...previous,saveId:saveId+'_previous'});store.put(envelope);};
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('บันทึกไม่สำเร็จ'));
      tx.onabort = () => reject(tx.error ?? new Error('เซฟมีการเปลี่ยนแปลงจากแท็บอื่นหรือพื้นที่จัดเก็บไม่พอ'));
    });
    db.close();
    return { ok: true, envelope };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลลงเครื่องได้';
    return { ok: false, errorTh: `บันทึกไม่สำเร็จ: ${msg} (กรุณา Export ไฟล์เซฟสำรองไว้)` };
  }
}

export async function loadGameAtomic(
  saveId = ACTIVE_SAVE_ID
): Promise<{ ok: true; envelope: SaveEnvelope | null } | { ok: false; errorTh: string; hasBackup: boolean }> {
  try {
    const db = await openDatabase();
    const raw = await new Promise<SaveEnvelope | undefined>((resolve, reject) => {
      const tx = db.transaction([STORE_SAVES], 'readonly');
      const req = tx.objectStore(STORE_SAVES).get(saveId);
      req.onsuccess = () => resolve(req.result as SaveEnvelope | undefined);
      req.onerror = () => reject(req.error);
    });

    if (!raw) {
      db.close();
      return { ok: true, envelope: null };
    }

    const expectedChecksum = await computeChecksum(raw.snapshot);
    if (expectedChecksum !== raw.checksum) {
      db.close();
      return {
        ok: false,
        errorTh: 'ตรวจพบไฟล์เซฟเสียหาย (Checksum ไม่ตรงกัน) ไม่สามารถโหลดเซฟที่เสียหายได้',
        hasBackup: false,
      };
    }

    // Backup before migration if needed
    if (raw.schemaVersion < CURRENT_SCHEMA_VERSION) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_BACKUPS], 'readwrite');
        tx.objectStore(STORE_BACKUPS).put({ ...raw, saveId: `${saveId}_backup_v${raw.schemaVersion}` });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const migrated = await migrateSaveEnvelope(raw);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_SAVES], 'readwrite');
        tx.objectStore(STORE_SAVES).put(migrated);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return { ok: true, envelope: migrated };
    }

    db.close();
    return { ok: true, envelope: raw };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการอ่านเซฟ';
    return { ok: false, errorTh: msg, hasBackup: false };
  }
}

export async function clearSaveAtomic(saveId = ACTIVE_SAVE_ID): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_SAVES], 'readwrite');
    tx.objectStore(STORE_SAVES).delete(saveId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
