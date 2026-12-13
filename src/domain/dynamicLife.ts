import {eventCalendarDay} from './dailyCalendar.ts';
import {ensureNpcDimensions,addNpcHistory} from './npcSociety.ts';
import type {GameState,RelationshipEdge,NpcTrait,NpcMemory,PendingEventInstance,EventChoice} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears,lifeCalendar,npcBirthdays} from './time.ts';
import {thbToSatang,formatThb,recordLedgerTransaction} from './money.ts';
import {ensureNpcFinance,receiveNpcAid} from './npcFinance.ts';
import {randomEventAllowed} from './eventPacing.ts';
const traits:NpcTrait[]=['SAVER','SPENDER','AMBITIOUS','SOCIABLE','CAUTIOUS'];
export const traitLabels:Record<NpcTrait,string>={SAVER:'ประหยัด',SPENDER:'ชอบใช้จ่าย',AMBITIOUS:'ทะเยอทะยาน',SOCIABLE:'ชอบเข้าสังคม',CAUTIOUS:'รอบคอบ'};
const draw=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':dynamic-life:'+key)).value;
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const clamp=(v:number)=>Math.max(0,Math.min(100,Math.round(v)));
const cash=(r:RelationshipEdge)=>Math.max(0,r.savingsSatang??0);
const parent=(r:RelationshipEdge)=>r.relation==='FATHER'||r.relation==='MOTHER'||r.caregiver===true;
export function ensureNpcTrait(s:GameState,r:RelationshipEdge):NpcTrait{
 return r.lifeTrait??=(r.personality==='FRUGAL'?'SAVER':r.personality==='STRICT'?'CAUTIOUS':r.personality==='SUPPORTIVE'?'SOCIABLE':traits[Math.floor(draw(s,r.personId+':trait')*traits.length)]);
}
export function rememberNpc(s:GameState,r:RelationshipEdge,kind:NpcMemory['kind'],text:string,delta=0){
 r.trust=clamp((r.trust??60)+delta);
 r.lifeMemories=[{month:s.simulationMonth,kind,text},...(r.lifeMemories??[])].slice(0,24);
 r.memories=[text,...r.memories].slice(0,20);
 addNpcHistory(s,r,['HELP','LOAN','REPAY','DEFAULT'].includes(kind)?'FINANCE':'SOCIAL',text);
}
const log=(s:GameState,r:RelationshipEdge,key:string,title:string,detail:string)=>s.timeline.unshift({id:'dynamic-'+s.simulationMonth+'-'+r.personId+'-'+key,month:s.simulationMonth,ageYears:age(s),type:'LIFE',title,detail});
export function loanOutstanding(r:RelationshipEdge){return r.personalFinance?.playerLoan?.principalSatang??0;}
export function totalNpcReceivables(s:GameState){return s.social.relationships.reduce((n,r)=>n+loanOutstanding(r),0);}
export function lendToNpc(s:GameState,id:string,amount:number){
 const r=s.social.relationships.find(x=>x.personId===id&&x.alive);
 if(!r||age(s)<18||r.ageMonths<216||parent(r)||!Number.isSafeInteger(amount)||amount<=0||amount>thbToSatang(5000)||s.finance.cashSatang<amount)return false;
 const f=ensureNpcFinance(s,r);if(f.playerLoan?.principalSatang||f.debtSatang<amount)return false;
 f.playerLoan={principalSatang:amount,originalSatang:amount,issuedMonth:s.simulationMonth,dueMonth:s.simulationMonth+3,status:'ACTIVE'};
 receiveNpcAid(s,id,amount);
 s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-amount,sourceId:id,description:'ให้ '+r.name+' ยืมเงิน (ไม่คิดดอกเบี้ย)',txSeq:110000+s.revision});
 rememberNpc(s,r,'LOAN','คุณให้ยืมเงิน '+formatThb(amount),4);return true;
}
export function settleNpcPlayerLoans(s:GameState){
 for(const [i,r] of s.social.relationships.entries()){
  const l=r.personalFinance?.playerLoan;if(!l||l.principalSatang<=0||!r.alive||s.simulationMonth<l.dueMonth||l.lastPaymentMonth===s.simulationMonth)continue;
  l.lastPaymentMonth=s.simulationMonth;
  const f=r.personalFinance!,trait=ensureNpcTrait(s,r),reserve=Math.max(thbToSatang(1000),Math.round(f.monthlyExpensesSatang*(trait==='CAUTIOUS'?1:.5)));
  const amount=Math.min(l.principalSatang,Math.max(0,cash(r)-reserve));
  if(amount>0){r.savingsSatang=cash(r)-amount;l.principalSatang-=amount;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:amount,sourceId:r.personId,description:r.name+' คืนเงินยืม',txSeq:111000+i});log(s,r,'repay',r.name+' คืนเงินยืม',formatThb(amount));}
  if(l.principalSatang===0){l.status='PAID';rememberNpc(s,r,'REPAY',s.simulationMonth>l.dueMonth?'คืนเงินยืมครบหลังเกินกำหนด':'คืนเงินยืมครบตามสัญญา',8);r.affinity=Math.min(100,r.affinity+4);}
  else if(l.status!=='OVERDUE'){l.status='OVERDUE';rememberNpc(s,r,'DEFAULT','ผิดนัดคืนเงินยืม',-12);r.affinity=Math.max(-100,r.affinity-5);log(s,r,'overdue',r.name+' ยังคืนเงินไม่ครบ','ยอดค้าง '+formatThb(l.principalSatang)+' · จะพยายามคืนเมื่อมีเงิน');}
 }
}
export function closeDeceasedNpcLoan(s:GameState,r:RelationshipEdge){
 const l=r.personalFinance?.playerLoan;if(!l||!l.principalSatang)return;
 // Settle from available personal cash only; no double-count of estate or household money.
 const paid=Math.min(l.principalSatang,cash(r));r.savingsSatang=cash(r)-paid;l.principalSatang-=paid;
 if(paid)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:paid,sourceId:r.personId,description:'รับคืนเงินยืมจากเงินสดของ '+r.name,txSeq:112000+s.social.relationships.indexOf(r)});
 const lost=l.principalSatang;l.principalSatang=0;l.status=lost?'WRITTEN_OFF':'PAID';
 if(lost)log(s,r,'writeoff','ตัดยอดเงินยืมของ '+r.name,'ผู้กู้เสียชีวิต · เงินที่ไม่ได้คืน '+formatThb(lost)+' (กฎจำลอง)');
}
export function giveNpcBirthdayGift(s:GameState,id:string,amount:number,fromHousehold=false){
 const r=s.social.relationships.find(x=>x.personId===id&&x.alive);
 if(!r||!Number.isSafeInteger(amount)||amount<=0||amount>thbToSatang(3000))return false;
 if(fromHousehold){const h=s.social.household;if(!parent(r)||!h||h.cashSatang<amount)return false;h.cashSatang-=amount;}
 else {if(cash(r)<amount)return false;r.savingsSatang=cash(r)-amount;}
 s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ALLOWANCE',amountSatang:amount,sourceId:id,description:'ของขวัญวันเกิดจาก '+r.name,txSeq:113000+s.revision});
 rememberNpc(s,r,'CELEBRATION','มอบของขวัญวันเกิด '+formatThb(amount),3);return true;
}
export function npcLoanRequest(s:GameState,remainingYearTicksAfter?:number):PendingEventInstance|undefined{
 if(age(s)<18||s.simulationMonth%3!==0||!randomEventAllowed(s)||s.simulationMonth-(s.eventCooldowns['evt.dynamic.loan']??-100)<12||draw(s,'loan:'+s.simulationMonth)>.35)return;
 const candidates=s.social.relationships.filter(r=>r.alive&&r.ageMonths>=216&&r.affinity>=65&&(r.trust??60)>=40&&!parent(r)&&r.personalFinance&&r.personalFinance.debtSatang>=thbToSatang(1000)&&cash(r)<thbToSatang(1000)&&!loanOutstanding(r)&&s.simulationMonth-(r.personalFinance.lastHelpMonth??-100)>=24).sort((a,b)=>a.personId.localeCompare(b.personId));
 const r=candidates.find(x=>draw(s,x.personId+':ask:'+s.simulationMonth)<((ensureNpcTrait(s,x)==='CAUTIOUS'?.35:.8)*(.75+ensureNpcDimensions(s,x).honesty/200)));if(!r)return;
 const amount=Math.min(thbToSatang(5000),r.personalFinance!.debtSatang);if(s.finance.cashSatang<amount)return;
 const key='evt.dynamic.loan';s.eventCooldowns[key]=s.simulationMonth;r.personalFinance!.lastHelpMonth=s.simulationMonth;
 return {eventId:key,eventInstanceId:key+'-'+s.simulationMonth,triggeredMonth:s.simulationMonth,title:r.name+' ขอยืมเงิน',description:'มีค่าใช้จ่ายค้าง '+formatThb(r.personalFinance!.debtSatang)+' และขอยืม '+formatThb(amount)+' · กำหนดคืนใน 3 เดือน ไม่คิดดอกเบี้ย',remainingYearTicksAfter,choices:[{id:'lend',label:'ให้ยืม '+formatThb(amount),minCashSatang:amount,effects:{npcLoan:{personId:r.personId,amountSatang:amount},relationshipChange:{personId:r.personId,delta:3},logText:'ให้ '+r.name+' ยืมเงิน'}},{id:'gift',label:'ให้โดยไม่ต้องคืน',minCashSatang:amount,effects:{cashDeltaSatang:-amount,npcAid:{personId:r.personId,amountSatang:amount},relationshipChange:{personId:r.personId,delta:5},npcMemory:{personId:r.personId,kind:'HELP',text:'คุณช่วยเงินโดยไม่ขอคืน',trustDelta:7},logText:'ช่วยเหลือ '+r.name}},{id:'decline',label:'ยังไม่สะดวก',effects:{npcMemory:{personId:r.personId,kind:'DECLINE',text:'คุณไม่สะดวกให้ยืมเงิน'},logText:'ปฏิเสธอย่างสุภาพ'}}]};
}
function event(s:GameState,key:string,title:string,description:string,choices:EventChoice[],remainingYearTicksAfter?:number):PendingEventInstance{
 s.eventCooldowns[key]=s.simulationMonth;const person=s.social.relationships.find(r=>r.personId===choices[0]?.effects.relationshipChange?.personId);const calendarDay=eventCalendarDay(s,key,person);return {eventId:key,eventInstanceId:key+'-'+s.simulationMonth,triggeredMonth:s.simulationMonth,title,description:calendarDay?description+' · วันที่ '+calendarDay+' ของเดือน':description,calendarDay,choices,remainingYearTicksAfter};
}
export function dynamicLifeEvent(s:GameState,remainingYearTicksAfter?:number):PendingEventInstance|undefined{
 if(age(s)<3||!randomEventAllowed(s))return;
 const cal=lifeCalendar(s.simulationMonth,s.player.birthMonth),a=age(s),m=s.simulationMonth,year=Math.floor(m/12);
 const close=s.social.relationships.filter(r=>r.alive&&r.relation!=='PET'&&r.affinity>=50).sort((x,y)=>y.affinity-x.affinity||x.personId.localeCompare(y.personId));
 const bond=(r:RelationshipEdge,kind:NpcMemory['kind'],text:string,delta=4)=>({relationshipChange:{personId:r.personId,delta},npcMemory:{personId:r.personId,kind,text,trustDelta:delta},statDeltas:{happiness:2},logText:text});
 const skip:EventChoice={id:'skip',label:'ไม่เข้าร่วมครั้งนี้',effects:{logText:'ไม่ได้เข้าร่วม'}};
 const loan=npcLoanRequest(s,remainingYearTicksAfter);if(loan)return loan;
 // Only actual deaths this month produce funeral invitations.
 const dead=s.social.relationships.find(r=>!r.alive&&r.relation!=='PET'&&r.affinity>=50&&s.timeline.some(t=>t.id==='npc-death-'+r.personId&&t.month===m));
 if(dead)return event(s,'evt.dynamic.funeral','งานศพของ '+dead.name,'ครอบครัวจัดงานเพื่อระลึกถึงผู้เสียชีวิต',[{id:'attend',label:'ไปร่วมงาน',effects:{statDeltas:{happiness:-1},logText:'ไปร่วมงานและระลึกถึง '+dead.name}},skip],remainingYearTicksAfter);
 const wedding=close.find(r=>r.familyPartnerSince===m&&r.familyPartnerId&&s.timeline.some(t=>t.month===m&&t.title.includes('แต่งงาน')&&t.title.includes(r.name)));
 if(wedding)return event(s,'evt.dynamic.wedding','งานแต่งงานของ '+wedding.name,'ได้รับคำเชิญจากสมาชิกครอบครัว',[{id:'attend',label:'ไปร่วมแสดงความยินดี',effects:bond(wedding,'CELEBRATION','ร่วมยินดีในงานแต่งงานของ '+wedding.name)},skip],remainingYearTicksAfter);
 if(cal.birthday&&a>=6&&close.length){
  const donors=close.filter(x=>x.ageMonths>=216&&x.affinity>=65);const r=donors[Math.floor(draw(s,'birthday-donor:'+year)*donors.length)];const milestone=[6,10,15,18,20,25,30,40,50,60,70,80,90,100].includes(a);const last=s.eventCooldowns['evt.dynamic.birthday']??-100;if(r&&s.simulationMonth-last>=24&&draw(s,'birthday:'+year)<(milestone?.75:.24)){
   const household=parent(r),budget=household?Math.max(0,(s.social.household?.cashSatang??0)-(s.social.household?.monthlyExpensesSatang??0)*2):Math.max(0,cash(r)-(r.personalFinance?.monthlyExpensesSatang??thbToSatang(8000))*2);
   const scale=ensureNpcTrait(s,r)==='SAVER'?.025:.05;const giftRoll=draw(s,'birthday-gift:'+r.personId+':'+year);const cap=Math.min(thbToSatang(a<18?1000:1500),Math.floor(budget*scale/5000)*5000);const amount=giftRoll<(milestone?.6:.35)&&cap>=10000?Math.max(5000,Math.floor(cap*(.15+draw(s,'birthday-amount:'+year)*.85)/5000)*5000):0;const plan=['กินข้าวด้วยกัน','อวยพรและใช้เวลาด้วยกัน','ฉลองเล็ก ๆ ที่บ้าน','โทรมาอวยพร'][Math.floor(draw(s,'birthday-plan:'+year)*4)];
   return event(s,'evt.dynamic.birthday','สุขสันต์วันเกิด!','วันนี้เป็นเดือนเกิดของคุณ อายุ '+a+' ปี · '+r.name+' '+plan,[{id:'celebrate',label:amount>=5000?'รับคำอวยพรและของขวัญ '+formatThb(amount):'รับคำอวยพร',effects:{...bond(r,'CELEBRATION','ฉลองวันเกิดด้วยกัน'),...(amount>=5000?{npcGift:{personId:r.personId,amountSatang:amount,fromHousehold:household}}:{})}},skip],remainingYearTicksAfter);
  }
 }
 const sick=close.find(r=>r.personalFinance?.illness&&r.affinity>=65);
 if(sick&&draw(s,'visit:'+m)<.25)return event(s,'evt.dynamic.visit','ไปเยี่ยม '+sick.name,sick.name+' กำลังเจ็บป่วยตามข้อมูลสุขภาพในเซฟ',[{id:'visit',label:'ไปเยี่ยมและให้กำลังใจ',effects:bond(sick,'VISIT','ไปเยี่ยมตอนเจ็บป่วย',5)},skip],remainingYearTicksAfter);
 const birthdays=npcBirthdays(close).filter(r=>r.affinity>=60);
 if(birthdays.length&&draw(s,'npc-birthday:'+m)<.30){const r=birthdays[0];const cost=thbToSatang(a>=18?300:0);const choices:EventChoice[]=[{id:'wish',label:'อวยพรวันเกิด (ฟรี)',effects:bond(r,'CELEBRATION','อวยพรวันเกิด '+r.name)}];if(cost&&s.finance.cashSatang>=cost)choices.push({id:'gift',label:'ให้เงินเป็นของขวัญ '+formatThb(cost),minCashSatang:cost,effects:{...bond(r,'CELEBRATION','ให้ของขวัญวันเกิด '+r.name,6),cashDeltaSatang:-cost,npcAid:{personId:r.personId,amountSatang:cost}}});return event(s,'evt.dynamic.npc-birthday','วันเกิด '+r.name,'อายุครบ '+Math.floor(r.ageMonths/12)+' ปี',[...choices,skip],remainingYearTicksAfter);}
 const relative=close.find(r=>['SIBLING','RELATIVE','CHILD'].includes(r.relation)&&r.ageMonths>=216);
 if(relative&&m%12===5&&draw(s,'reunion:'+year)<.4)return event(s,'evt.dynamic.reunion','งานรวมญาติ',relative.name+' ชวนมาพบครอบครัว',[{id:'join',label:'ไปร่วมงาน',effects:bond(relative,'VISIT','ไปร่วมงานรวมญาติ',5)},skip],remainingYearTicksAfter);
 const novice=close.find(r=>r.ageMonths>=240&&r.ageMonths<480&&['SIBLING','RELATIVE','FRIEND'].includes(r.relation)&&!s.triggeredUniqueEvents.includes('npc-ordination:'+r.personId)&&draw(s,r.personId+':ordination-interest')<.15);
 if(novice&&m%12===6&&draw(s,'ordination:'+year)<.3){s.triggeredUniqueEvents.push('npc-ordination:'+novice.personId);return event(s,'evt.dynamic.ordination','งานบวชของ '+novice.name,novice.name+' ตัดสินใจบวชด้วยตนเองและชวนไปร่วมงาน (เหตุการณ์จำลอง)',[{id:'attend',label:'ไปร่วมแสดงความยินดี',effects:bond(novice,'CELEBRATION','ร่วมงานบวชของ '+novice.name)},skip],remainingYearTicksAfter);}
 const friend=close.find(r=>r.relation==='FRIEND'&&r.lifeTrait==='SOCIABLE'&&Math.abs(r.ageMonths-(m-s.player.birthMonth))<120);
 if(friend&&a>=6&&draw(s,'sport:'+m)<.1)return event(s,'evt.dynamic.sport',friend.name+' ชวนออกกำลังกาย','ชวนทำกิจกรรมเบา ๆ ด้วยกัน',[{id:'join',label:'ไปด้วย (ฟรี)',effects:{...bond(friend,'VISIT','ออกกำลังกายกับ '+friend.name),statDeltas:{happiness:3,fitness:1}}},skip],remainingYearTicksAfter);
 const festivals:Record<number,string>={0:'ปีใหม่',1:'วาเลนไทน์',3:'สงกรานต์',7:'วันแม่',10:'ลอยกระทง (เดือนจำลอง)',11:'วันพ่อ'};
 const festival=festivals[cal.monthIndex];if(!festival||draw(s,'festival:'+m)>.55)return;
 const r=close.find(x=>cal.monthIndex===1?['PARTNER','SPOUSE'].includes(x.relation):cal.monthIndex===7?x.relation==='MOTHER':cal.monthIndex===11?x.relation==='FATHER':parent(x)||x.relation==='SIBLING'||x.relation==='RELATIVE');
 if(!r)return;
 const trait=ensureNpcTrait(s,r),cost=thbToSatang(a<18?0:trait==='SPENDER'?500:trait==='SAVER'?150:300);
 const choices:EventChoice[]=[{id:'join',label:'ใช้เวลาด้วยกัน (ฟรี)',effects:bond(r,'CELEBRATION','ร่วมฉลอง'+festival+'กับ '+r.name)}];
 if(cost&&s.finance.cashSatang>=cost)choices.push({id:'outing',label:'จัดกิจกรรม '+formatThb(cost),minCashSatang:cost,effects:{...bond(r,'CELEBRATION','จัดกิจกรรม'+festival+'กับ '+r.name,6),cashDeltaSatang:-cost}});
 return event(s,'evt.dynamic.festival.'+cal.monthIndex,festival,r.name+' ชวนใช้เวลาร่วมกัน',[...choices,skip],remainingYearTicksAfter);
}
