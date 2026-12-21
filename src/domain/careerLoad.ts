import {lifestylePersonalHours} from './lifestyle.ts';
import {routineMinutes,partTimeHours} from './economyBalance.ts';
import {clubHours} from './clubs.ts';
import {transportHours} from './worldLife.ts';
import {routineHours} from './coreStats.ts';
import { getAgeInYears } from './time.ts';
import { EDUCATION_PROGRAMS } from '../content/education.ts';
import { PART_TIME,FREELANCE,BUSINESSES } from '../content/careerExtras.ts';
import type { GameState,CareerExtras } from './types.ts';
export function careerExtras(s:GameState):CareerExtras {return s.player.careerExtras??{freelanceCompleted:0,freelanceReputation:50};}
export function scheduleLoad(s:GameState){
 const e=careerExtras(s), program=EDUCATION_PROGRAMS.find(p=>p.id===s.player.education.currentEnrollment?.programId);
 const study=program?(program.studyHoursPerWeek??(program.level==='KINDERGARTEN'?20:program.level==='PRIMARY'?25:['LOWER_SEC','UPPER_SEC','VOCATIONAL','HIGHER_VOCATIONAL'].includes(program.level)?35:30)):0;
 const main=s.player.employment?(s.player.employment.hoursPerWeek??40):s.player.govService?40:0;
 const partJob=PART_TIME.find(p=>p.id===e.partTime?.jobId);
 const part=partJob?partTimeHours(s,partJob):0;
 const freelance=FREELANCE.find(p=>p.id===e.freelance?.jobId)?.hours??0;
 const business=BUSINESSES.find(p=>p.id===e.business?.businessId)?.hours??0;
 const businessHours=e.business?Math.max(3,Math.ceil(business*(e.business.branches??1)*(e.business.manager?.35:1)/(1+(e.business.employees??0)*.2))):0;
 const internship=e.internship?20:0;
 const commute=Math.round(((study?3:0)+(main?5:0)+(part?2:0))*transportHours(s)*10)/10;
 const training=routineHours(s)+clubHours(s);
 const total=study+main+part+freelance+businessHours+commute+training+internship;
 const sleep=7*(getAgeInYears(s.simulationMonth,s.player.birthMonth)<6?11:getAgeInYears(s.simulationMonth,s.player.birthMonth)<18?9:8),personal=lifestylePersonalHours(s),freeHours=Math.max(0,168-sleep-personal-total);
 return {sleep,personal,freeHours,study,main,part,freelance,business:businessHours,training,commute,internship,total,ratio:Math.min(1,total/70),overload:Math.max(0,total-55),label:total>=70?'หนักเกินไป':total>=56?'ตารางแน่น':total>=42?'ค่อนข้างยุ่ง':total>=21?'สมดุล':'ว่างมาก'};
}

/** Simplified game allowance, not Thai labour-law entitlement. */
export function paidLeave(s:GameState){const year=Math.floor(s.simulationMonth/12),record=s.player.careerExtras?.paidLeave;const used=record?.year===year?record.daysUsed:0;return {year,used,remaining:Math.max(0,12-used),allowance:12};}

/** Preview a replacement routine without changing the current save. */
export function previewRoutineBudget(s:GameState,id:string,days:number,minutes:number){
 const load=scheduleLoad(s),old=s.player.routines?.[id];
 const previous=old?old.days*routineMinutes(old.activityId,old.minutes)/60:0;
 const total=load.total-previous+days*routineMinutes(id,minutes)/60;
 const remaining=168-load.sleep-load.personal-total;
 return {freeHours:Math.max(0,remaining),overflow:Math.max(0,-remaining)};
}
