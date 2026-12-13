import type { WealthTier } from '../domain/types.ts';
const labels: Record<WealthTier,string> = { VERY_POOR:'ยากจนมาก', POOR:'ยากจน', LOW_INCOME:'รายได้น้อย', MIDDLE:'ปานกลาง', WEALTHY:'ร่ำรวย', TYCOON:'มหาเศรษฐี' };
export function localizeJournalDetail(detail: string): string {
  return detail.replace(/ฐานะครอบครัวระดับ\s+(VERY_POOR|POOR|LOW_INCOME|MIDDLE|WEALTHY|TYCOON)(?:\s*\(Realistic\))?/g, (_, tier: WealthTier) => 'ในครอบครัว' + (tier === 'LOW_INCOME' ? 'ที่มีรายได้น้อย' : 'ฐานะ' + labels[tier]));
}
