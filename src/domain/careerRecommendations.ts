import {localSalary} from './economyBalance.ts';
import { EDUCATION_PROGRAMS } from '../content/education.ts';
import type {CareerDefinition,GameState} from './types.ts';
export function careerMatchesStudy(s:GameState,c:CareerDefinition):boolean{
 const fields=s.player.education.completedDegreeIds.map(id=>EDUCATION_PROGRAMS.find(p=>p.id===id)?.field);
 const nursing=s.player.education.completedDegreeIds.some(id=>id==='edu.nursing'||id==='edu.military_nursing');
 return (fields.includes('TECH')&&c.sector==='TECH'&&c.primarySkillId!=='skill.science')||(fields.includes('ENGINEERING')&&c.primarySkillId==='skill.science')||(fields.includes('BUSINESS')&&c.sector==='BUSINESS')||(fields.includes('LAW')&&c.primarySkillId==='skill.law')||(fields.includes('EDUCATION')&&c.id==='career.tutor')||(nursing&&c.sector==='HEALTHCARE')||s.player.education.completedDegreeIds.some(id=>c.requiredDegreeIds.includes(id)&&id==='edu.vocational');
}
export function sortCareers(s:GameState,careers:readonly CareerDefinition[]){
 return [...careers].sort((a,b)=>Number(careerMatchesStudy(s,b))-Number(careerMatchesStudy(s,a))||localSalary(s,b.levels[0].monthlySalarySatang)-localSalary(s,a.levels[0].monthlySalarySatang)||a.id.localeCompare(b.id));
}
