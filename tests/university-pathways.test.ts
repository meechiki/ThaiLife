import {describe,it,expect} from 'vitest';
import {EDUCATION_PROGRAMS,hasEquivalentDegree,universityType,selectableUniversity,internationalCareerBonus,educationTermTuition} from '../src/content/education.ts';
import {requiresAdmission,universityPortfolio} from '../src/domain/academic.ts';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import type {GameState} from '../src/domain/types.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'university-pathways',provinces:THAI_PROVINCES,startingAgeYears:22});s.player.education.currentEnrollment=undefined;s.player.education.completedDegreeIds=['edu.upper_sec'];s.player.stats.primary.intelligence.base=0;s.player.stats.primary.intelligence.modifier=0;s.finance.cashSatang=10000000;s.finance.ledger=[];return s;};
const enroll=(s:GameState,id:string)=>executeCommand(s,{type:'ENROLL_EDUCATION',actorId:s.playerId,expectedRevision:s.revision,commandId:'enroll-'+id,programId:id,useStudentLoan:false,fundingSource:'SELF'});
describe('university pathways',()=>{
 it('prices standard secondary and selectable university programs per six-month semester',()=>{
  const term=(id:string)=>educationTermTuition(EDUCATION_PROGRAMS.find(p=>p.id===id)!)/100;
  expect(term('edu.lower_sec')).toBe(2400);expect(term('edu.upper_sec')).toBe(3000);
  expect(term('edu.lower_private')).toBe(24000);expect(term('edu.upper_private')).toBe(36000);
  expect(term('edu.lower_intl')).toBe(300000);expect(term('edu.upper_intl')).toBe(360000);
  for(const p of EDUCATION_PROGRAMS.filter(selectableUniversity)){const fee=educationTermTuition(p)/100,kind=universityType(p);expect(Number.isSafeInteger(p.monthlyTuitionSatang)).toBe(true);if(p.id==='edu.medicine'){expect(fee).toBe(30000);continue;}if(p.id==='edu.medicine_private'){expect(fee).toBe(300000);continue;}if(kind==='PUBLIC'){expect(fee).toBeGreaterThanOrEqual(19000);expect(fee).toBeLessThan(20000);}else if(kind==='PRIVATE'){expect(fee).toBeGreaterThanOrEqual(30000);expect(fee).toBeLessThanOrEqual(40000);}else expect(fee).toBeGreaterThanOrEqual(300000);}
 });
 it('offers majors at all three levels and institution types',()=>{for(const level of ['BACHELOR','MASTER','DOCTORATE'])for(const kind of ['PUBLIC','PRIVATE','INTERNATIONAL'])expect(EDUCATION_PROGRAMS.filter(p=>selectableUniversity(p)&&p.level===level&&universityType(p)===kind).length).toBeGreaterThan(10);});
 it('requires public selection but admits private and international with funds and prior qualification',()=>{const s=make();expect(enroll(s,'edu.bachelor_computer_eng').ok).toBe(false);expect(enroll(s,'edu.bachelor_private_computer_eng').ok).toBe(true);expect(enroll(s,'edu.bachelor_international_computer_eng').ok).toBe(true);s.finance.cashSatang=0;expect(enroll(s,'edu.bachelor_private_computer_eng').ok).toBe(false);});
 it('keeps degree equivalence and international graduate bonus',()=>{const id='edu.master_international_computer_eng';expect(hasEquivalentDegree([id],'edu.master')).toBe(true);expect(internationalCareerBonus([id])).toBe(10);expect(internationalCareerBonus(['edu.master'])).toBe(0);expect(requiresAdmission(EDUCATION_PROGRAMS.find(p=>p.id==='edu.master_public_computer_eng')!)).toBe(true);});
 it('counts achievements from earlier ages in a capped portfolio',()=>{const s=make();s.player.achievements=[];const before=universityPortfolio(s);s.player.achievements.push({month:s.player.birthMonth+120,name:'แข่งขัน',skillId:'skill.programming',result:'ชนะ'});expect(universityPortfolio(s)).toBeGreaterThan(before);});
});
