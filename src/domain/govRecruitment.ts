import type {GameState,GovExamDefinition} from './types.ts';
import {GOV_EXAMS,governmentOffer,govExamQualified} from '../content/government.ts';
import {getAgeInYears} from './time.ts';
import {getEffectiveStat,clampStat} from './invariants.ts';
import {nextRng,hashSeed} from './rng.ts';
export type GovRoute='ABC'|'BC'|'INTERVIEW'|'UNIT';
export function recruitmentRoute(e:GovExamDefinition):GovRoute{
 if(e.id==='exam.mil.rta_nco')return 'UNIT';
 if(e.id==='exam.civil.nurse')return 'INTERVIEW';
 if(e.branch!=='CIVIL'||['exam.civil.teacher','exam.civil.nacc','exam.civil.courts','exam.civil.dsi_invest','exam.civil.local_admin','exam.civil.local_support','exam.civil.it','exam.civil.cyber'].includes(e.id))return 'BC';
 return 'ABC';
}
export const routeLabel=(e:GovExamDefinition)=>({ABC:'ก.พ. ภาค ก → ภาค ข → ภาค ค',BC:'สอบเฉพาะหน่วย ภาค ข → ภาค ค',INTERVIEW:'คัดเลือกวุฒิ/ใบอนุญาต → สัมภาษณ์ (ไม่สอบข้อเขียน)',UNIT:'สอบเฉพาะหน่วย (รวมข้อเขียน สมรรถภาพ และสัมภาษณ์)'}[recruitmentRoute(e)]);
export function writtenPassed(s:GameState,e:GovExamDefinition){const x=s.player.govExamStage?.[e.id];return !!x?.passed&&x.cycle===Math.floor(s.simulationMonth/12);}
export function recruitmentReady(s:GameState,e:GovExamDefinition){const r=recruitmentRoute(e);return (r!=='ABC'||!!s.player.govGeneralPassed)&&(!['ABC','BC'].includes(r)||writtenPassed(s,e));}
export function governmentRecruitmentAction(s:GameState,action:string,id?:string){const bad=(message:string)=>({ok:false,message}),ok=(message:string)=>({ok:true,message});const age=getAgeInYears(s.simulationMonth,s.player.birthMonth);if(age<18||s.player.govService)return bad('ยังไม่สามารถสมัครสอบได้');const cycle=Math.floor(s.simulationMonth/12),intel=getEffectiveStat(s,'intelligence'),disc=getEffectiveStat(s,'discipline'),law=s.player.skills['skill.law']?.level??0;let marker='',score=0,passed=false,title='';
 if(action==='GOV_GENERAL'){if(s.player.govGeneralPassed)return bad('ผ่านภาค ก แล้ว');marker='gov-general:'+cycle;if(s.triggeredUniqueEvents.includes(marker))return bad('ปีนี้สอบภาค ก แล้ว');score=Math.round(intel*.5+disc*.2+law*.15+(s.player.skills['skill.english']?.level??0)*.1+nextRng(hashSeed(s.seed+':'+marker)).value*20);passed=score>=60;if(passed)s.player.govGeneralPassed=true;title=passed?'สอบผ่าน ภาค ก':'สอบไม่ผ่าน ภาค ก';}
 else if(action==='GOV_WRITTEN'){const def=GOV_EXAMS.find(e=>e.id===id),e=def&&governmentOffer(s,def);if(!e||!['ABC','BC'].includes(recruitmentRoute(e)))return bad('ไม่มีรอบสอบข้อเขียนนี้');if(recruitmentRoute(e)==='ABC'&&!s.player.govGeneralPassed)return bad('ต้องสอบผ่านภาค ก ก่อน');if(age<e.minAgeYears||age>e.maxAgeYears||!govExamQualified(s,e)||intel<e.minIntelligence||getEffectiveStat(s,'fitness')<e.minFitness)return bad('คุณสมบัติไม่ถึงเกณฑ์');marker='gov-written:'+e.id+':'+cycle;if(s.triggeredUniqueEvents.includes(marker))return bad('ปีนี้สอบข้อเขียนตำแหน่งนี้แล้ว');const skill=e.requiredField==='TECH'?'skill.programming':e.requiredField==='BUSINESS'?'skill.accounting':e.requiredField==='ENGINEERING'||e.requiredField==='SCIENCE'?'skill.science':e.requiredField==='EDUCATION'?'skill.study':'skill.law';score=Math.round(intel*.5+disc*.2+(s.player.skills[skill]?.level??0)*.2+nextRng(hashSeed(s.seed+':'+marker)).value*20);passed=score>=Math.max(50,e.minIntelligence);(s.player.govExamStage??={})[e.id]={cycle,passed,score};title=(passed?'สอบผ่าน ภาค ข':'สอบไม่ผ่าน ภาค ข')+' · '+e.positionTitle;}
 else return bad('ไม่พบสนามสอบ');s.triggeredUniqueEvents.push(marker);s.player.stats.primary.happiness.base=clampStat(s.player.stats.primary.happiness.base+(passed?3:-2));s.timeline.unshift({id:marker,month:s.simulationMonth,ageYears:age,type:'GOVERNMENT',title,detail:'คะแนน '+score+' · '+(passed?'ผ่านเกณฑ์':'ยังไม่ผ่านเกณฑ์')});return ok(title);}
