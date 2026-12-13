import {currentHouseholdTier} from '../domain/autonomousNpc.ts';
import {businessCostFactor,macroIndex,regionalFactors} from '../domain/macroEconomy.ts';
import {partTimeMonthly,provinceEconomy} from '../domain/economyBalance.ts';
import { BUSINESSES,FREELANCE,PART_TIME,MANAGER_MONTHLY_COST } from '../content/careerExtras.ts';
import { careerExtras,scheduleLoad } from '../domain/careerLoad.ts';
import { clampStat } from '../domain/invariants.ts';
import { formatThb,recordLedgerTransaction,thbToSatang } from '../domain/money.ts';
import { nextRng } from '../domain/rng.ts';
import { getAgeInYears } from '../domain/time.ts';
import type {GameState,DomainEvent} from '../domain/types.ts';
export function freelancePay(s:GameState,id:string){
 const j=FREELANCE.find(j=>j.id===id);if(!j)return 0;
 const level=j.skill?s.player.skills[j.skill]?.level??0:0;
 return thbToSatang(Math.round(j.pay*(1+level/100+careerExtras(s).freelanceReputation/200)*(['code','design','video','translate'].includes(j.id)?1:provinceEconomy(s.player.identity.currentProvinceId).wage)));
}
export function settleCareerMonth(s:GameState,events:DomainEvent[]){
 const e=s.player.careerExtras;
 let extraGross=0, wageGross=0;
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth);
 const load=scheduleLoad(s);
 if(load.overload>0){
  const penalty=Math.min(12,Math.ceil(load.overload/3));
  s.player.stats.primary.stress.base=clampStat(s.player.stats.primary.stress.base+penalty);
  s.player.stats.primary.happiness.base=clampStat(s.player.stats.primary.happiness.base-Math.ceil(penalty/3));
  s.player.health.fatigue=clampStat(s.player.health.fatigue+penalty*2);
  if(load.overload>=15)s.player.stats.primary.health.base=clampStat(s.player.stats.primary.health.base-1);
  if(s.player.education.currentEnrollment){const study=s.player.education.currentEnrollment;study.attendance=clampStat(study.attendance-Math.ceil(penalty/3));if(load.part>0)study.gpa=Math.max(0,study.gpa-Math.min(.08,penalty*.005));}
  const work=s.player.govService??s.player.employment;if(work)work.performanceScore=clampStat(work.performanceScore-penalty);
 }else{
  s.player.stats.primary.stress.base=clampStat(s.player.stats.primary.stress.base-3);
  if(s.player.education.currentEnrollment)s.player.education.currentEnrollment.attendance=Math.min(95,s.player.education.currentEnrollment.attendance+2);
 }
 if(!e)return {extraGross,wageGross};
 let seq=2000;
 const book=(amount:number,id:string,description:string,category:'SALARY'|'FREELANCE'|'BUSINESS')=>{
  s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category,amountSatang:amount,sourceId:id,description,txSeq:seq++});
 };
 const journal=(title:string,detail:string)=>{
  s.timeline=[{id:'career-'+s.simulationMonth+'-'+seq++,month:s.simulationMonth,ageYears:age,type:'CAREER' as const,title,detail},...s.timeline];
  events.push({type:'CAREER',message:title+' · '+detail});
 };
 if(e.internship){
 const i=e.internship;if(!s.player.education.currentEnrollment||s.player.education.currentEnrollment.programId!==i.programId){e.internship=undefined;journal('ยุติการฝึกงาน','ไม่ได้กำลังศึกษา');}else{const pay=thbToSatang(3000);book(pay,'internship','เบี้ยเลี้ยงฝึกงาน','SALARY');extraGross+=pay;wageGross+=pay;i.remainingMonths--;if(i.remainingMonths<=0){e.internshipCompleted=(e.internshipCompleted??0)+1;s.player.workHistory.push({title:'นักศึกษาฝึกงาน',organization:'สถานประกอบการ',startedMonth:i.startedMonth,endedMonth:s.simulationMonth,endReason:'RESIGNED'});e.internship=undefined;journal('ฝึกงานสำเร็จ','ได้รับประสบการณ์ทำงาน');}}}
 if(e.partTime){
  const j=PART_TIME.find(j=>j.id===e.partTime?.jobId);
  if(j&&age>=j.minAge){
   // Both age bands use lawful daytime jobs. Lower earnings are due to fewer hours for minors.
   const amount=partTimeMonthly(s,j);
   book(amount,j.id,'ค่าจ้างพาร์ทไทม์ '+j.name,'SALARY');extraGross+=amount;wageGross+=amount;
   if(age<18&&amount>0){const tier=currentHouseholdTier(s);const share=tier==='VERY_POOR'||tier==='POOR' ? .4 : tier==='WEALTHY'||tier==='TYCOON' ? .2 : .3;const expense=Math.min(amount,Math.round(amount*share));s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'LIVING',amountSatang:-expense,sourceId:'student-work-cost',description:'ค่าอาหาร เดินทาง และของใช้ส่วนตัวระหว่างทำงาน',txSeq:seq++});}
   if(load.overload>=15){
    const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;
    if(r.value<0.08){s.player.workHistory.push({title:'พาร์ทไทม์ '+j.name,organization:j.name,startedMonth:e.partTime.startedMonth,endedMonth:s.simulationMonth,endReason:'LAID_OFF'});e.partTime=undefined;journal('สิ้นสุดงานพาร์ทไทม์','จัดสรรเวลาไม่ไหว');}
   }
  }else e.partTime=undefined;
 }
 if(e.freelance){
  const j=FREELANCE.find(j=>j.id===e.freelance?.jobId);
  if(j){
   const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;
   const good=r.value<Math.max(.35,.95-load.overload*.018);
   if(good){const pay=freelancePay(s,j.id);book(pay,j.id,'ค่าจ้างฟรีแลนซ์ '+j.name,'FREELANCE');extraGross+=pay;e.freelanceCompleted++;e.freelanceReputation=clampStat(e.freelanceReputation+4);journal('ส่งงาน '+j.name+' สำเร็จ','ได้รับ '+formatThb(pay));}
   else{e.freelanceReputation=clampStat(e.freelanceReputation-6);journal('ส่งงาน '+j.name+' ไม่สำเร็จ','ไม่ได้รับค่าจ้าง');}
  }
  if(!e.freelance?.recurring)e.freelance=undefined;
 }
 if(e.business){
 const b=e.business,j=BUSINESSES.find(j=>j.id===b.businessId);
 if(j){
  const r=nextRng(s.rngStates.world);s.rngStates.world=r.nextState;
  const branches=b.branches??1,staff=b.employees??0,stock=b.stock??100,marketing=b.marketing??0;
  const priceFactor=b.priceFactor??1,competition=Math.max(.75,Math.min(1.35,(b.competition??1)*.9+(.8+r.value*.5)*.1));b.competition=competition;
  const demand=Math.max(.25,Math.min(1.5,(.7+r.value*.6)*s.world.economyIndex/100*macroIndex(s,'demand')/100*regionalFactors(s).demand*(1+marketing*.005)/competition/(priceFactor**1.6)));
  const output=Math.min(1.3,(.85+staff*.07))*(1-Math.min(.35,load.overload*.01));
  const units=Math.min(stock,Math.max(0,Math.round(branches*40*demand*output)));const saleFactor=units/Math.max(1,branches*40);b.unitsSold=units;
  const region=provinceEconomy(s.player.identity.currentProvinceId);
  const revenue=thbToSatang(Math.round(j.revenue*branches*priceFactor*saleFactor*macroIndex(s,'goods')/100*Math.min(1.35,.9+region.jobs*.15)));
  const cost=thbToSatang(j.cost*branches*region.cost*businessCostFactor(s)+(staff*12000*region.wage+(b.manager?MANAGER_MONTHLY_COST*region.wage:0))*(s.world.annualEconomy?.wageIndex??100)/100);
  b.balanceSatang=(b.balanceSatang??0)+revenue-cost;b.revenueSatang=revenue;b.costSatang=cost;b.stock=Math.max(0,stock-units);b.marketing=Math.max(0,marketing-2);
  if(b.balanceSatang<0){journal('ปิดกิจการ '+j.name,'เงินหมุนเวียนไม่พอ');book(b.balanceSatang,j.id,'ชำระภาระกิจการ','BUSINESS');e.business=undefined;}
 }else e.business=undefined;
 }
 return {extraGross,wageGross};
}
