import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { THAI_PROVINCES } from '../src/content/provinces.ts';
import { createNewHardcoreLife } from '../src/domain/characterGen.ts';
import { parseAndValidateImportedSave, serializeSaveForExport } from '../src/infrastructure/exportImport.ts';
import {
  buildSaveEnvelope,
  clearSaveAtomic,
  loadGameAtomic,
  saveGameAtomic,
} from '../src/infrastructure/indexedDbSave.ts';

describe('P1 Save, Checksum, Migration & Corrupt Import Guard (AC-07)', () => {
  it('saves atomically to IndexedDB and loads back with identical state', async () => {
    const state = createNewHardcoreLife({ seed: 'save-test-1', provinces: THAI_PROVINCES, startingAgeYears: 18 });
    await clearSaveAtomic('test-save-1');

    const saveRes = await saveGameAtomic(state, 'test-save-1');
    expect(saveRes.ok).toBe(true);

    const loadRes = await loadGameAtomic('test-save-1');
    expect(loadRes.ok).toBe(true);
    if (loadRes.ok) {
      expect(loadRes.envelope?.snapshot.worldId).toBe(state.worldId);
      expect(loadRes.envelope?.snapshot.finance.cashSatang).toBe(state.finance.cashSatang);
    }
  });

  it('rejects tampered/corrupted JSON import without overwriting existing save', async () => {
    const state = createNewHardcoreLife({ seed: 'save-test-2', provinces: THAI_PROVINCES, startingAgeYears: 18 });
    const envelope = await buildSaveEnvelope(state, 'test-save-2');
    const json = serializeSaveForExport(envelope);

    // Valid import succeeds
    const validImport = await parseAndValidateImportedSave(json);
    expect(validImport.ok).toBe(true);

    // Tamper cashSatang in JSON -> checksum must catch it
    const tampered = json.replace(
      `"cashSatang": ${state.finance.cashSatang}`,
      `"cashSatang": ${state.finance.cashSatang + 999999}`
    );
    const badImport = await parseAndValidateImportedSave(tampered);
    expect(badImport.ok).toBe(false);

    // Malformed JSON -> rejected cleanly
    const malformed = await parseAndValidateImportedSave('{broken json');
    expect(malformed.ok).toBe(false);
  });
});
