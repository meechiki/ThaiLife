import { thbToSatang } from '../domain/money.ts';
import type { EducationProgram } from '../domain/types.ts';

export const SKILL_DEFINITIONS: ReadonlyArray<{ id: string; nameTh: string; category: string }> = [
  { id: 'skill.programming', nameTh: 'เขียนโปรแกรม', category: 'เทคโนโลยี' },
  { id: 'skill.ai', nameTh: 'AI และข้อมูล', category: 'เทคโนโลยี' },
  { id: 'skill.cybersecurity', nameTh: 'ความปลอดภัยไซเบอร์', category: 'เทคโนโลยี' },
  { id: 'skill.english', nameTh: 'ภาษาอังกฤษ', category: 'ภาษา' },
  { id: 'skill.accounting', nameTh: 'บัญชีและการเงิน', category: 'การเงิน' },
  { id: 'skill.management', nameTh: 'บริหารคนและองค์กร', category: 'การจัดการ' },
  { id: 'skill.communication', nameTh: 'การสื่อสารและเจรจา', category: 'สังคม' },
  { id: 'skill.law', nameTh: 'กฎหมายและระเบียบ', category: 'วิชาการ' },
  { id: 'skill.science', nameTh: 'วิทยาศาสตร์และวิศวกรรม', category: 'วิชาการ' },
  { id: 'skill.martial', nameTh: 'ศิลปะการต่อสู้/ยุทธวิธี', category: 'กีฬา' },
  { id: 'skill.sports', nameTh: 'กีฬาสากล (ฟุตบอล/ว่ายน้ำ/E-sports)', category: 'กีฬา' },
  { id: 'skill.music', nameTh: 'ดนตรีและการแสดง', category: 'ดนตรีและศิลปะ' },
  { id: 'skill.art', nameTh: 'วาดภาพและออกแบบ', category: 'ดนตรีและศิลปะ' },
];

export const EDUCATION_PROGRAMS: readonly EducationProgram[] = [
  {
    id: 'edu.kindergarten',
    nameTh: 'อนุบาล (โรงเรียนรัฐบาล/เอกชน)',
    level: 'KINDERGARTEN',
    durationMonths: 24,
    monthlyTuitionSatang: thbToSatang(500),
    minAgeYears: 3,
    maxAgeYears: 6,
    requiredDegreeIds: [],
    minIntelligence: 0,
    allowsStudentLoan: false,
  },
  {
    id: 'edu.primary',
    nameTh: 'ประถมศึกษา (ป.1 - ป.6)',
    level: 'PRIMARY',
    durationMonths: 72,
    monthlyTuitionSatang: thbToSatang(400),
    minAgeYears: 6,
    maxAgeYears: 13,
    requiredDegreeIds: [],
    minIntelligence: 0,
    allowsStudentLoan: false,
  },
  {
    id: 'edu.lower_sec',
    nameTh: 'มัธยมศึกษาตอนต้น (ม.1 - ม.3)',
    level: 'LOWER_SEC',
    durationMonths: 36,
    monthlyTuitionSatang: thbToSatang(600),
    minAgeYears: 12,
    maxAgeYears: 18,
    requiredDegreeIds: ['edu.primary'],
    minIntelligence: 15,
    allowsStudentLoan: false,
  },
  {
    id: 'edu.upper_sec',
    nameTh: 'มัธยมศึกษาตอนปลาย (ม.4 - ม.6)',
    level: 'UPPER_SEC',
    durationMonths: 36,
    monthlyTuitionSatang: thbToSatang(800),
    minAgeYears: 15,
    maxAgeYears: 25,
    requiredDegreeIds: ['edu.lower_sec'],
    minIntelligence: 25,
    allowsStudentLoan: true,
  },
  {
    id: 'edu.vocational',
    nameTh: 'อาชีวศึกษา (ปวช. / ปวส.)',
    level: 'VOCATIONAL',
    durationMonths: 36,
    monthlyTuitionSatang: thbToSatang(1_500),
    minAgeYears: 15,
    maxAgeYears: 35,
    requiredDegreeIds: ['edu.lower_sec'],
    minIntelligence: 20,
    allowsStudentLoan: true,
  },
  {
    id: 'edu.bachelor_gov',
    nameTh: 'ปริญญาตรี (มหาวิทยาลัยรัฐ / TCAS)',
    level: 'BACHELOR',
    durationMonths: 48,
    monthlyTuitionSatang: thbToSatang(3_500),
    minAgeYears: 18,
    maxAgeYears: 60,
    requiredDegreeIds: ['edu.upper_sec'],
    minIntelligence: 45,
    allowsStudentLoan: true,
  },
  {
    id: 'edu.bachelor_rajabhat',
    nameTh: 'ปริญญาตรี (ราชภัฏ / ราชมงคล / เอกชน)',
    level: 'BACHELOR',
    durationMonths: 48,
    monthlyTuitionSatang: thbToSatang(4_500),
    minAgeYears: 18,
    maxAgeYears: 65,
    requiredDegreeIds: ['edu.upper_sec'],
    minIntelligence: 30,
    allowsStudentLoan: true,
  },
  {
    id: 'edu.master',
    nameTh: 'ปริญญาโท (บัณฑิตวิทยาลัย)',
    level: 'MASTER',
    durationMonths: 24,
    monthlyTuitionSatang: thbToSatang(7_500),
    minAgeYears: 22,
    maxAgeYears: 70,
    requiredDegreeIds: ['edu.bachelor_gov'],
    minIntelligence: 55,
    allowsStudentLoan: false,
  },
  {
    id: 'edu.doctorate',
    nameTh: 'ปริญญาเอก (ดุษฎีบัณฑิต)',
    level: 'DOCTORATE',
    durationMonths: 36,
    monthlyTuitionSatang: thbToSatang(10_000),
    minAgeYears: 24,
    maxAgeYears: 75,
    requiredDegreeIds: ['edu.master'],
    minIntelligence: 68,
    allowsStudentLoan: false,
  },
];

export function hasEquivalentDegree(completedIds: readonly string[], requiredId: string): boolean {
  if (completedIds.includes(requiredId)) return true;
  // Bachelor equivalent: rajabhat/private counts as bachelor_gov for jobs/master if needed
  if (requiredId === 'edu.bachelor_gov' && completedIds.includes('edu.bachelor_rajabhat')) {
    return true;
  }
  if (requiredId === 'edu.upper_sec' && completedIds.includes('edu.vocational')) {
    return true;
  }
  return false;
}
