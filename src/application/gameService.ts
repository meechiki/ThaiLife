import { THAI_PROVINCES } from '../content/provinces.ts';
import { createNewHardcoreLife, type LifeCustomization } from '../domain/characterGen.ts';
import type { CommandResult, GameCommand, GameState } from '../domain/types.ts';
import { parseAndValidateImportedSave, serializeSaveForExport } from '../infrastructure/exportImport.ts';
import {
  ACTIVE_SAVE_ID,
  buildSaveEnvelope,
  clearSaveAtomic,
  loadGameAtomic,
  saveGameAtomic,
} from '../infrastructure/indexedDbSave.ts';
import { executeCommand } from '../simulation/commandHandler.ts';

export async function dispatchAndAutosave(
  currentState: GameState,
  command: GameCommand,
  readOnlyTab = false
): Promise<{ result: CommandResult; saveWarning?: string }> {
  if (readOnlyTab) {
    return {
      result: {
        ok: false,
        errorCode: 'INVALID_STATE',
        messageTh: 'ตรวจพบการเปิดเกมซ้อนหลายแท็บ แท็บนี้ถูกล็อกเป็นโหมดอ่านอย่างเดียวเพื่อป้องกันเซฟทับกัน',
      },
    };
  }

  const result = executeCommand(currentState, command);
  if (!result.ok) {
    return { result };
  }

  const saveRes = await saveGameAtomic(result.state, ACTIVE_SAVE_ID,currentState.revision);
  if (!saveRes.ok) {
    return { result, saveWarning: saveRes.errorTh };
  }

  return { result };
}

export async function startNewHardcoreLifeAndSave(seed: string, startingAgeYears = 0, customization?:LifeCustomization, expectedRevision?:number|null): Promise<GameState> {
  const newState = createNewHardcoreLife({
    seed,
    provinces: THAI_PROVINCES,
    startingAgeYears,
    customization,
  });
  const saved=await saveGameAtomic(newState, ACTIVE_SAVE_ID,expectedRevision);
  if(!saved.ok)throw new Error(saved.errorTh);
  return newState;
}

export async function exportCurrentSaveJson(state: GameState): Promise<string> {
  const envelope = await buildSaveEnvelope(state, ACTIVE_SAVE_ID);
  return serializeSaveForExport(envelope);
}

export async function importSaveJsonSafely(
  rawJson: string
): Promise<{ ok: true; state: GameState } | { ok: false; errorTh: string }> {
  const parsed = await parseAndValidateImportedSave(rawJson);
  if (!parsed.ok) return parsed;

  const saveRes = await saveGameAtomic(parsed.envelope.snapshot, ACTIVE_SAVE_ID);
  if (!saveRes.ok) {
    return { ok: false, errorTh: saveRes.errorTh };
  }
  return { ok: true, state: parsed.envelope.snapshot };
}

export { clearSaveAtomic, loadGameAtomic };
