import {it,expect} from 'vitest';
import {localizeJournalDetail} from './journalText.ts';
it('localizes legacy birth text',()=>expect(localizeJournalDetail('เกิดที่จังหวัดเชียงราย ฐานะครอบครัวระดับ LOW_INCOME (Realistic)')).toBe('เกิดที่จังหวัดเชียงราย ในครอบครัวที่มีรายได้น้อย'));
it('preserves other text',()=>expect(localizeJournalDetail('ไปโรงเรียน')).toBe('ไปโรงเรียน'));
