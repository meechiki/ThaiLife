import {routineMonthlyCost} from '../domain/economyBalance.ts';
import type {GameState,PendingEventInstance,EventChoice} from '../domain/types.ts';
import {ACTIVITIES} from '../content/activities.ts';
import {householdCanFund,isGuardian} from '../domain/family.ts';
import {getAgeInYears} from '../domain/time.ts';
import {hashSeed,nextRng} from '../domain/rng.ts';
import {thbToSatang} from '../domain/money.ts';
export const PARENT_HOBBY_IDS=['act.play_music','act.judo','act.science','act.singing','act.draw_art','act.exercise'] as const;
export function parentHobbyOfferAllowed(s:GameState){
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),m=s.simulationMonth;
 return age>=6&&age<18&&m-(s.eventCooldowns['core.parent_hobby']??-100)>=48&&s.social.relationships.some(isGuardian)&&!Object.values(s.player.routines??{}).some(r=>r.familyPaid&&r.days>0&&PARENT_HOBBY_IDS.some(id=>id===r.activityId))&&nextRng(hashSeed(s.seed+':hobby-offer:'+m)).value<.012;
}
export function coreLifeEvent(s:GameState,remainingYearTicksAfter:number):PendingEventInstance|undefined{
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),m=s.simulationMonth;
 const make=(id:string,title:string,description:string,choices:EventChoice[]):PendingEventInstance=>{s.eventCooldowns[id]=m;return {eventInstanceId:id+'-'+m,eventId:id,triggeredMonth:m,title,description,choices,remainingYearTicksAfter};};
 if(age>=18&&s.finance.cashSatang< -thbToSatang(12000)&&m-(s.eventCooldowns['core.financial']??-100)>=12){
  const choices:EventChoice[]=[{id:'reduce',label:'ลดระดับค่าครองชีพ',effects:{financialRelief:'FRUGAL',logText:'เลือกใช้ชีวิตประหยัดขึ้น'}},{id:'accept',label:'ยอมรับภาระหนี้และหาทางแก้ต่อ',effects:{financialRelief:'ACCEPT',logText:'ยังมีหนี้ค้างชำระ'}}];
  if(s.finance.bankDepositSatang>0)choices.unshift({id:'bank',label:'ถอนเงินฝากมาชำระภาระ',effects:{financialRelief:'BANK',logText:'ถอนเงินฝากมาชำระภาระ'}});
  if(s.social.relationships.some(isGuardian)&&(s.social.household?.cashSatang??0)>0)choices.unshift({id:'family',label:'ขอความช่วยเหลือจากครอบครัว',effects:{financialRelief:'FAMILY',logText:'ขอความช่วยเหลือจากครอบครัว'}});
  return make('core.financial','เงินไม่พอใช้','ค่าใช้จ่ายค้างสะสมและส่งผลต่อชีวิต คุณจะจัดการอย่างไร?',choices);
 }
 if(parentHobbyOfferAllowed(s)){
  const parent=s.social.relationships.filter(isGuardian)[0];
  const options=PARENT_HOBBY_IDS;
  const eligible=options.map(id=>ACTIVITIES.find(a=>a.id===id)).filter(a=>a&&age>=a.minAgeYears&&age<=a.maxAgeYears&&!s.player.routines?.[a.id]&&householdCanFund(s,routineMonthlyCost(s,a,1)));
  if(eligible.length){
   const preferred=eligible[Math.floor(nextRng(hashSeed(s.seed+':hobby-preference:'+parent.personId)).value*eligible.length)]!;
   const choices:EventChoice[]=[{id:'accept',label:'ตกลงเรียน '+preferred.nameTh,effects:{routineOffer:preferred.id,logText:'ตกลงทำกิจกรรมที่ผู้ปกครองเสนอ'}}];
   for(const a of eligible.filter(a=>a?.id!==preferred.id).slice(0,2)){if(a)choices.push({id:a.id,label:'ขอเรียน '+a.nameTh+' แทน',effects:{routineOffer:a.id,logText:'เสนอเรียนกิจกรรมอื่น'}});}
   choices.push({id:'decline',label:'ปฏิเสธอย่างสุภาพ',effects:{logText:'ยังไม่อยากเรียนกิจกรรมเพิ่มเติม'}});
   return make('core.parent_hobby',parent.name+' อยากให้เรียนงานอดิเรก','ผู้ปกครองเสนอให้เรียน '+preferred.nameTh+' ทุกสัปดาห์ และพร้อมช่วยค่าใช้จ่ายตามฐานะ',choices);
  }
 }
 return undefined;
}
