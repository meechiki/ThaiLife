import { verifyStateInvariants } from '../domain/invariants.ts';
import { CURRENT_SCHEMA_VERSION, type SaveEnvelope } from '../domain/types.ts';
import { computeChecksum, migrateSaveEnvelope } from './indexedDbSave.ts';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB limit

export function serializeSaveForExport(envelope: SaveEnvelope): string {
  return JSON.stringify(envelope, null, 2);
}

export async function parseAndValidateImportedSave(
  rawJson: string
): Promise<{ ok: true; envelope: SaveEnvelope } | { ok: false; errorTh: string }> {
  if (new TextEncoder().encode(rawJson).byteLength > MAX_IMPORT_BYTES) {
    return { ok: false, errorTh: 'ไฟล์เซฟมีขนาดใหญ่เกินกำหนด (เกิน 5 MB)' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, errorTh: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง ไม่สามารถนำเข้าได้' };
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('snapshot' in parsed) ||
    !('checksum' in parsed) ||
    !('schemaVersion' in parsed)
  ) {
    return { ok: false, errorTh: 'โครงสร้างไฟล์เซฟไม่ครบถ้วน' };
  }

  const envelope = parsed as SaveEnvelope;
  if (typeof envelope.schemaVersion !== 'number' || envelope.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return { ok: false, errorTh: `เวอร์ชันไฟล์เซฟ (v${String(envelope.schemaVersion)}) ไม่รองรับ` };
  }

  if(!envelope.snapshot||typeof envelope.snapshot!=='object'||!envelope.snapshot.player||!envelope.snapshot.finance||!envelope.snapshot.social||!Array.isArray(envelope.snapshot.timeline))return {ok:false,errorTh:'ข้อมูลตัวละครหรือโครงสร้างเซฟไม่ครบ'};
  try {
  const expectedChecksum = await computeChecksum(envelope.snapshot);
  if (expectedChecksum !== envelope.checksum) {
    return { ok: false, errorTh: 'Checksum ของไฟล์เซฟไม่ตรงกัน (ไฟล์อาจถูกแก้ไขหรือเสียหาย)' };
  }

  const invErrors = verifyStateInvariants(envelope.snapshot);
  if (invErrors.length > 0) {
    return { ok: false, errorTh: `ข้อมูลภายในเซฟไม่ถูกต้อง: ${invErrors[0]}` };
  }

  const migrated = await migrateSaveEnvelope(envelope);
  return { ok: true, envelope: migrated };
  }catch{return {ok:false,errorTh:'ข้อมูลภายในไฟล์เซฟไม่ถูกต้อง'};}
}
