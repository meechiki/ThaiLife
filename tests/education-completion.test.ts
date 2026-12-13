import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {advanceSingleMonth} from '../src/simulation/monthlyPipeline.ts';
import {academicAction,openIssues} from '../src/domain/academic.ts';
import type {EnrollmentRecord} from '../src/domain/types.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'education-completion',provinces:THAI_PROVINCES,startingAgeYears:41});s.finance.cashSatang=100000000;s.player.education.completedDegreeIds=['edu.upper_sec'];s.player.stats.primary.intelligence.base=100;s.player.stats.primary.discipline.base=100;return s;};
const enroll=(months:number,issue=false):EnrollmentRecord=>({programId:'edu.bachelor_weekend',enrolledMonth:360,monthsCompleted:months,gpa:2.62,attendance:95,usesStudentLoan:false,fundingSource:'SELF',academicIssues:issue?[{id:'issue-2',term:2,kind:'ร',resolved:false}]:[]});
describe('education completion and old saves',()=>{
 it('graduates a funded student on the last scheduled month',()=>{const s=make();s.player.education.currentEnrollment=enroll(47);const n=advanceSingleMonth(s).state;expect(n.player.education.currentEnrollment).toBeUndefined();expect(n.player.education.completedDegreeIds).toContain('edu.bachelor_weekend');});
 it('stops tuition and does not invent new terms for a student waiting for retakes',()=>{const s=make();s.player.education.currentEnrollment=enroll(48,true);const n=advanceSingleMonth(s).state;expect(n.player.education.currentEnrollment?.monthsCompleted).toBe(48);expect(openIssues(n.player.education.currentEnrollment!)).toHaveLength(1);expect(n.finance.ledger.filter(x=>x.category==='EDUCATION'&&x.sourceId==='edu.bachelor_weekend')).toHaveLength(0);});
 it('graduates an old save after its final retake without another tuition charge',()=>{const s=make();s.player.education.currentEnrollment=enroll(48,true);expect(academicAction(s,'RETAKE','issue-2').ok).toBe(true);expect(openIssues(s.player.education.currentEnrollment!)).toHaveLength(0);const n=advanceSingleMonth(s).state;expect(n.player.education.currentEnrollment).toBeUndefined();expect(n.finance.ledger.filter(x=>x.category==='EDUCATION'&&x.sourceId==='edu.bachelor_weekend')).toHaveLength(0);});
 it('allows an adult with family-funded education to switch to self funding',()=>{const s=make();s.player.education.currentEnrollment={...enroll(12),fundingSource:'FAMILY'};expect(academicAction(s,'TUITION_SELF').ok).toBe(true);expect(s.player.education.currentEnrollment.fundingSource).toBe('SELF');});
});