import {ensureNpcDimensions} from './npcSociety.ts';
import {randomEventAllowed} from './eventPacing.ts';
import {householdContributions} from './npcFinance.ts';
import type {GameState,RelationshipEdge,PendingEventInstance,WealthTier} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
import {recordLedgerTransaction,formatThb,thbToSatang} from './money.ts';
import {marketIndex} from './annualEconomy.ts';
const draw=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':npc-life:'+key)).value;
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const guardian=(r:RelationshipEdge)=>r.alive&&['FATHER','MOTHER'].includes(r.relation);
const log=(s:GameState,key:string,title:string,detail:string)=>{s.timeline.unshift({id:'npc-life-'+s.simulationMonth+'-'+key,month:s.simulationMonth,ageYears:age(s),type:'LIFE',title,detail});};
function memory(r:RelationshipEdge,message:string){r.memories=[message,...r.memories].slice(0,20);}
const careers=['พนักงานบริษัท','ช่างเทคนิค','ค้าขาย','เจ้าหน้าที่บริการ','พนักงานสำนักงาน','งานอิสระ'];
export const tierLabels:Record<WealthTier,string>={VERY_POOR:'ขัดสนมาก',POOR:'รายได้น้อย',LOW_INCOME:'พอประคองตัว',MIDDLE:'ปานกลาง',WEALTHY:'ฐานะดี',TYCOON:'มั่งคั่ง'};
export function currentHouseholdTier(s:GameState):WealthTier{
 const h=s.social.household;if(!h)return s.player.identity.wealthTier;
 const income=h.monthlyIncomeSatang/100,expense=h.monthlyExpensesSatang/100,net=(h.cashSatang-h.debtSatang)/100,price=Math.max(.7,s.world.costOfLivingIndex/100);
 if(income<expense&&net<0)return 'VERY_POOR';
 if(income<18000*price&&net<30000*price)return 'POOR';
 if(income>=350000*price&&net>=1000000*price)return 'TYCOON';
 if(income>=120000*price&&net>=250000*price)return 'WEALTHY';
 if(income>=50000*price||net>=200000*price)return 'MIDDLE';
 return 'LOW_INCOME';
}
function careerEvent(s:GameState,r:RelationshipEdge,action:string,detail:string){memory(r,action);log(s,r.personId+'-career',r.name+' '+action,detail);}
function enterWork(s:GameState,r:RelationshipEdge){const life=r.autonomousLife??={};const k=r.personId+':job:'+s.simulationMonth;const base=life.previousIncomeSatang??thbToSatang(12000+Math.round(draw(s,k+':salary')*16000));r.monthlyIncomeSatang=Math.max(600000,Math.round(base*(.85+draw(s,k+':raise')*.3)*(life.previousIncomeSatang?1:marketIndex(s,'wage')/100)/100)*100);r.occupation=careers[Math.floor(draw(s,k+':type')*careers.length)];life.employment='EMPLOYED';life.jobChangedMonth=s.simulationMonth;careerEvent(s,r,'เริ่มงานใหม่',r.occupation+' · '+formatThb(r.monthlyIncomeSatang)+'/เดือน');}
function work(s:GameState,r:RelationshipEdge,years:number){
 const life=r.autonomousLife??={};const income=r.monthlyIncomeSatang??0;
 if(years>=60){if(life.employment!=='RETIRED'){const crossed=r.ageMonths===720;life.employment='RETIRED';life.jobChangedMonth=s.simulationMonth;if(crossed)r.monthlyIncomeSatang=Math.round(income*.35);r.occupation='เกษียณ';if(crossed)careerEvent(s,r,'เกษียณจากการทำงาน','รายได้หลังเกษียณ '+formatThb(r.monthlyIncomeSatang??0)+'/เดือน (จำลอง)');}return;}
 if(!life.employment){life.employment=income>0?'EMPLOYED':'UNEMPLOYED';life.jobChangedMonth=s.simulationMonth;}
 const k=r.personId+':'+s.simulationMonth,dimensions=ensureNpcDimensions(s,r);
 if(life.employment==='UNEMPLOYED'){
  const wait=s.simulationMonth-(life.jobChangedMonth??s.simulationMonth);if(wait>=3&&draw(s,k+':hire')<Math.max(.05,.24-s.world.unemploymentRate*2+(dimensions.diligence-50)*.001))enterWork(s,r);
  return;
 }
 if(life.employment!=='EMPLOYED'||r.ageMonths%12!==0)return;
 const risk=Math.max(.01,Math.min(.28,.025+s.world.unemploymentRate*1.3+(s.world.annualEconomy?.regime==='RECESSION'?.06:0)-(dimensions.responsibility-50)*.0005));
 const x=draw(s,k+':career');
 if(x<risk){life.previousIncomeSatang=income;life.employment='UNEMPLOYED';life.jobChangedMonth=s.simulationMonth;r.monthlyIncomeSatang=0;r.occupation='ว่างงาน';careerEvent(s,r,'ตกงาน','รายได้หยุดลงและกำลังหางานใหม่');return;}
 const raise=Math.max(0,(s.world.annualEconomy?.inflation??0)*.8/100);if(x> .9-dimensions.diligence*.0008){r.monthlyIncomeSatang=Math.round(income*(1+raise+.05+draw(s,k+':promotion')*.12)/100)*100;careerEvent(s,r,'ได้รับการขึ้นเงินเดือน',formatThb(r.monthlyIncomeSatang)+'/เดือน');}else if(raise>0)r.monthlyIncomeSatang=Math.round(income*(1+raise)/100)*100;
}
export function advanceAutonomousNpc(s:GameState,r:RelationshipEdge){
 if(!r.alive||r.relation==='PET')return;
 const years=Math.floor(r.ageMonths/12);
 if(guardian(r)){work(s,r,years);return;}
 if(r.relation==='CHILD'){if(r.childPath&&(r.childPath==='WORK'||years>=(r.childPath==='VOCATIONAL'?20:22)))work(s,r,years);return;}
 if(!['SIBLING','FRIEND','RELATIVE','GRANDCHILD','PARTNER','SPOUSE','EX_PARTNER','COLLEAGUE'].includes(r.relation))return;
 const life=r.autonomousLife??={};
 if(years<18){r.educationStage=years<3?'วัยเด็ก':years<6?'อนุบาล':years<12?'ประถมศึกษา':years<15?'มัธยมต้น':'มัธยมปลาย / ปวช.';if(r.relation!=='FRIEND')r.occupation=r.educationStage;return;}
 if(!life.educationPath){const x=draw(s,r.personId+':path');life.educationPath=(r.monthlyIncomeSatang??0)>0||years>=23||r.contextRole==='TEACHER'||r.contextRole==='BOSS'||r.contextRole==='COWORKER'?'WORK':x<.45?'UNIVERSITY':x<.75?'VOCATIONAL':'WORK';if(r.ageMonths===216){memory(r,'เลือกเส้นทางการศึกษาและอาชีพ');log(s,r.personId+'-path',r.name+' เลือกเส้นทางชีวิต',life.educationPath==='UNIVERSITY'?'เรียนมหาวิทยาลัย':life.educationPath==='VOCATIONAL'?'เรียนสายอาชีพ':'เริ่มทำงาน');}}
 const working=life.educationPath==='WORK'||years>=(life.educationPath==='VOCATIONAL'?20:22);
 if(!working){r.occupation=life.educationPath==='UNIVERSITY'?'นักศึกษามหาวิทยาลัย':'นักเรียนสายอาชีพ';r.monthlyIncomeSatang=0;return;}
 if(!life.employment&&(r.monthlyIncomeSatang??0)===0&&years<60){const prior=r.occupation;enterWork(s,r);if(r.contextRole==='TEACHER'||r.contextRole==='BOSS'||r.contextRole==='COWORKER')r.occupation=prior??r.occupation;}else work(s,r,years);
 if(r.relation==='SIBLING'&&r.ageMonths%12===0&&years>=22&&years<=60){const k=r.personId+':'+s.simulationMonth;
  if(!life.married&&draw(s,k+':marriage')<.10){life.married=true;memory(r,'แต่งงาน');log(s,r.personId+'-marriage',r.name+' แต่งงาน','เริ่มต้นครอบครัวของตัวเอง');}
  else if(life.married&&years<45&&(life.children??0)<3&&draw(s,k+':children')<.12){life.children=(life.children??0)+1;memory(r,'มีลูก');log(s,r.personId+'-child',r.name+' มีลูก','มีลูกแล้ว '+life.children+' คน');}
 }
}
export function advanceParentRelationship(s:GameState){
 const parents=s.social.relationships.filter(guardian);if(parents.length<2)return;
 const rel=s.social.parentRelationship??={status:'TOGETHER',changedMonth:s.simulationMonth};
 if(s.simulationMonth%12!==0||s.simulationMonth-rel.changedMonth<12)return;
 const h=s.social.household,stress=h&&h.monthlyIncomeSatang<h.monthlyExpensesSatang?.07:0;
 const x=draw(s,'parents:'+Math.floor(s.simulationMonth/12));
 if(rel.status==='TOGETHER'&&x<.025+stress){rel.status='SEPARATED';rel.changedMonth=s.simulationMonth;for(const p of parents)memory(p,'พ่อแม่แยกทางกัน');log(s,'parents-separate','พ่อแม่แยกทางกัน','รายได้ที่นำมาช่วยครอบครัวลดลง (จำลอง)');s.player.stats.primary.happiness.base=Math.max(0,s.player.stats.primary.happiness.base-5);}
 else if(rel.status==='SEPARATED'&&x<.12&&parents.every(p=>!p.familyPartnerId||parents.some(q=>q.personId===p.familyPartnerId))){rel.status='TOGETHER';rel.changedMonth=s.simulationMonth;for(const p of parents)memory(p,'พ่อแม่กลับมาอยู่ด้วยกัน');log(s,'parents-reconcile','พ่อแม่กลับมาอยู่ด้วยกัน','ครอบครัวกลับมาช่วยค่าใช้จ่ายร่วมกัน');}
}
export function familyIncome(s:GameState){return Object.values(householdContributions(s)).reduce((sum,v)=>sum+v,0);}
export function repayHouseholdDebt(s:GameState){const h=s.social.household;if(!h||h.debtSatang<=0)return;const surplus=Math.max(0,h.monthlyIncomeSatang-h.monthlyExpensesSatang),reserve=h.monthlyExpensesSatang*2;const pay=Math.min(h.debtSatang,Math.max(0,h.cashSatang-reserve),Math.floor(surplus*.15));if(pay>0){h.cashSatang-=pay;h.debtSatang-=pay;}}
export function annualFamilyGift(s:GameState){
 const a=age(s),h=s.social.household;if(a<6||a>22||!h||s.simulationMonth%12!==0)return;
 const parents=s.social.relationships.filter(guardian).sort((x,y)=>y.affinity-x.affinity),p=parents[0];if(!p||p.affinity<40)return;
 const spare=Math.min(h.cashSatang-h.monthlyExpensesSatang*3,Math.floor((h.monthlyIncomeSatang-h.monthlyExpensesSatang)*.04));
 const year=Math.floor(s.simulationMonth/12);if(s.simulationMonth-(s.eventCooldowns['family.newyear-gift']??-100)<24||draw(s,'gift:'+year)>.35)return;const amount=Math.floor(Math.min(thbToSatang(1500),spare)*(.2+draw(s,'gift-amount:'+year)*.8)/5000)*5000;if(amount<5000)return;s.eventCooldowns['family.newyear-gift']=s.simulationMonth;
 h.cashSatang-=amount;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ALLOWANCE',amountSatang:amount,sourceId:p.personId,description:'ของขวัญปีใหม่จากครอบครัว',txSeq:9060});memory(p,'ให้เงินของขวัญปีใหม่');log(s,'newyear-gift',p.name+' ให้ของขวัญปีใหม่',formatThb(amount));
}
export function npcInvitation(s:GameState,remainingYearTicksAfter?:number):PendingEventInstance|undefined{
 const a=age(s);if(a<6||s.simulationMonth%3!==0||!randomEventAllowed(s))return undefined;
 const year=Math.floor(s.simulationMonth/12),key='npc-invite:'+year;
 if(s.triggeredUniqueEvents.includes(key)||draw(s,'invite:'+s.simulationMonth)>.16)return undefined;
 const friends=s.social.relationships.filter(r=>r.alive&&r.relation==='FRIEND'&&r.affinity>=50&&Math.abs(r.ageMonths-(s.simulationMonth-s.player.birthMonth))<120).sort((x,y)=>x.personId.localeCompare(y.personId));
 if(!friends.length)return undefined;
 const friend=friends[Math.floor(draw(s,'friend:'+s.simulationMonth)*friends.length)];const cost=a<13?0:thbToSatang(a<18?80:250);
 if(s.finance.cashSatang<cost)return undefined;
 s.triggeredUniqueEvents.push(key);s.eventCooldowns['evt.npc.friend_invite']=s.simulationMonth;return {eventId:'npc-life.friend_invite',eventInstanceId:key,triggeredMonth:s.simulationMonth,title:friend.name+' ชวนไปเที่ยว',description:(a<13?'ชวนไปเล่นด้วยกัน':'ชวนออกไปกินข้าวและใช้เวลาร่วมกัน')+(cost?' · ค่าใช้จ่าย '+formatThb(cost):' · ฟรี'),remainingYearTicksAfter,choices:[{id:'join',label:'ไปด้วย',minCashSatang:cost,effects:{cashDeltaSatang:cost?-cost:0,statDeltas:{happiness:3},relationshipChange:{personId:friend.personId,delta:4},logText:'ไปเที่ยวกับ '+friend.name}},{id:'decline',label:'ไม่สะดวกครั้งนี้',effects:{logText:'ปฏิเสธคำชวนของ '+friend.name+' อย่างสุภาพ'}}]};
}
