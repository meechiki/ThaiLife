import {describe,it,expect} from 'vitest';
import {PRIVATE_CAREERS,specialCareer} from '../src/content/careers.ts';
import {GOV_EXAMS,GOV_RANK_TREES,governmentOffer,govExamQualified} from '../src/content/government.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
describe('career catalog and recruitment',()=>{
 it('separates special careers and expands ordinary jobs without duplicate IDs',()=>{expect(PRIVATE_CAREERS.filter(c=>!specialCareer(c)).length).toBeGreaterThan(35);expect(new Set(PRIVATE_CAREERS.map(c=>c.id)).size).toBe(PRIVATE_CAREERS.length);expect(specialCareer(PRIVATE_CAREERS.find(c=>c.id==='career.actor')!)).toBe(true);expect(specialCareer(PRIVATE_CAREERS.find(c=>c.id==='career.athlete_judo')!)).toBe(true);});
 it('rotates vacancies deterministically and permits all-degree positions',()=>{const s=createNewHardcoreLife({seed:'recruitment',provinces:THAI_PROVINCES,startingAgeYears:22});expect(GOV_EXAMS.length).toBeGreaterThan(35);const e=GOV_EXAMS.find(e=>e.id==='exam.civil.customs')!;s.player.education.completedDegreeIds=['edu.bachelor_private_business'];expect(govExamQualified(s,e)).toBe(true);expect(govExamQualified(s,GOV_EXAMS.find(e=>e.id==='exam.civil.teacher')!)).toBe(false);const start=s.simulationMonth;let n=0;for(let i=0;i<12;i++){s.simulationMonth=start+i;const a=governmentOffer(s,e);expect(a).toEqual(governmentOffer(s,e));if(a)n++;}expect(n).toBe(3);expect(GOV_RANK_TREES['tree.teacher'][0].nameTh).toBe('ครูผู้ช่วย');});
});