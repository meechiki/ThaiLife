import type {GameState,PendingEventInstance,EventChoice} from './types.ts';
import {assetOffers,acquireAsset} from './assetInventory.ts';
import {householdSpend,householdCanFund,isGuardian,ensureHousehold} from './family.ts';
import {getAgeInYears} from './time.ts';
import {hashSeed,nextRng} from './rng.ts';
import {recordLedgerTransaction,formatThb} from './money.ts';
type Driver='driver_car'|'driver_motorcycle';
export const isDrivingLicense=(id?:string):id is Driver=>id==='driver_car'||id==='driver_motorcycle';
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const cost=(id:Driver)=>id==='driver_car'?50000:30000;
const name=(id:Driver)=>id==='driver_car'?'รถยนต์':'มอเตอร์ไซค์';
const roll=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':driving:'+key)).value;
const owned=(s:GameState,id:Driver)=>!!s.player.licenses?.some(x=>x===id||x==='driver');
const key=(id:Driver)=>'driving-attempt:'+id+':';
export function drivingCooldown(s:GameState,id:Driver){const months=s.triggeredUniqueEvents.filter(x=>x.startsWith(key(id))).map(x=>Number(x.slice(key(id).length))).filter(Number.isFinite);const latest=Math.max(-Infinity,...months);return Math.max(0,latest+3-s.simulationMonth);}
const questions=[
 {q:'เมื่อพบสัญญาณไฟแดงต้องทำอย่างไร?',a:['หยุดรถก่อนเส้นหยุด','เร่งผ่านถ้าไม่มีรถ','บีบแตรแล้วไปต่อ'],correct:0,why:'ไฟแดงต้องหยุดก่อนเส้นหยุด'},
 {q:'เมื่อพบป้ายหยุด ต้องทำอย่างไร?',a:['ชะลอแล้วผ่านทันที','หยุดรถและตรวจความปลอดภัยก่อนผ่าน','เปิดไฟฉุกเฉินแล้วผ่าน'],correct:1,why:'ป้ายหยุดกำหนดให้หยุดรถก่อนเดินทางต่อ'},
 {q:'ผู้ขับขี่และผู้ซ้อนท้ายมอเตอร์ไซค์ควรสวมอะไร?',a:['หมวกแก๊ป','เฉพาะผู้ขับสวมหมวกกันน็อก','หมวกนิรภัยทั้งผู้ขับและผู้ซ้อน'],correct:2,why:'ทั้งผู้ขับขี่และผู้ซ้อนต้องสวมหมวกนิรภัย'},
 {q:'ก่อนเปลี่ยนช่องทางเดินรถ ควรทำอย่างไร?',a:['ให้สัญญาณและตรวจว่าปลอดภัย','เปลี่ยนทันทีโดยไม่ต้องดู','ใช้แตรแทนไฟเลี้ยวเสมอ'],correct:0,why:'ต้องให้สัญญาณและตรวจความปลอดภัยก่อนเปลี่ยนช่องทาง'},
 {q:'เมื่อรถพยาบาลฉุกเฉินเปิดสัญญาณขอทาง ควรทำอย่างไร?',a:['ขับตามเพื่อให้ไปเร็ว','หลีกทางเมื่อทำได้อย่างปลอดภัย','เพิ่มความเร็วแข่งขัน'],correct:1,why:'ให้ทางรถฉุกเฉินอย่างปลอดภัย'},
 {q:'ขณะขับรถ การถือโทรศัพท์คุยด้วยมือทำได้หรือไม่?',a:['ทำได้หากขับช้า','ทำได้เฉพาะกลางคืน','ไม่ควรถือโทรศัพท์ขณะขับรถ'],correct:2,why:'ห้ามใช้โทรศัพท์แบบถือหรือจับขณะขับรถ'},
];
function event(s:GameState,id:string,title:string,description:string,choices:EventChoice[]):PendingEventInstance{return {eventInstanceId:'driving-'+s.simulationMonth+'-'+id,eventId:'driving:'+id,triggeredMonth:s.simulationMonth,title,description,choices};}
const choice=(id:string,label:string):EventChoice=>({id,label,effects:{logText:label}});
function examEvent(s:GameState,id:Driver,family:boolean,stage:string){const n=Math.floor(roll(s,id+':question:'+s.simulationMonth)*questions.length);const q=questions[n];return event(s,'exam:'+id+':'+(family?'family':'self')+':'+stage+':'+n,'สอบใบขับขี่'+name(id),q.q+' (แบบทดสอบย่อในเกม 1 ข้อ)',q.a.map((a,i)=>choice(String(i),a)));}
export function beginDrivingExam(s:GameState,id:Driver,family=false,stage='self'):{ok:boolean;message:string;next?:PendingEventInstance}{
 if(age(s)<(id==='driver_car'?18:15)||owned(s,id))return {ok:false,message:'อายุไม่ถึงเกณฑ์หรือมีใบขับขี่แล้ว'};
 if(drivingCooldown(s,id)>0)return {ok:false,message:'รอสอบใหม่อีก '+drivingCooldown(s,id)+' เดือน'};
 if(family){if(!s.social.relationships.some(isGuardian)||!householdSpend(s,cost(id)))return {ok:false,message:'ผู้ปกครองไม่สามารถจ่ายค่าสอบได้'};}
 else {if(s.finance.cashSatang<cost(id))return {ok:false,message:'เงินค่าสอบไม่พอ'};s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EDUCATION',amountSatang:-cost(id),sourceId:id,description:'ค่าสอบใบขับขี่ (จ่ายเอง)',txSeq:99200+s.revision});}
 s.triggeredUniqueEvents.push(key(id)+s.simulationMonth);
 const next=examEvent(s,id,family,stage);return {ok:true,message:(family?'ผู้ปกครองออกค่าสอบ ':'จ่ายค่าสอบเอง ')+formatThb(cost(id)),next};
}
function budget(s:GameState){const h=ensureHousehold(s),dependents=s.social.relationships.filter(r=>r.alive&&['SIBLING','CHILD'].includes(r.relation)&&r.ageMonths<216).length;const reserve=h.monthlyExpensesSatang*3+Math.min(h.debtSatang,h.monthlyIncomeSatang*6)+dependents*300000;return Math.max(0,Math.min(h.cashSatang-reserve,h.cashSatang*.45,Math.max(0,h.monthlyIncomeSatang-h.monthlyExpensesSatang)*18));}
function candidates(s:GameState,id:Driver){return assetOffers(s).filter(a=>a.kind===(id==='driver_car'?'CAR':'MOTORCYCLE')&&a.priceSatang<=budget(s)&&(age(s)>=18||(a.engineCc!==undefined&&a.engineCc<=110))).sort((a,b)=>a.priceSatang-b.priceSatang);}
function gift(s:GameState,id:Driver,stage:string){const pool=candidates(s,id);if(!pool.length||roll(s,stage+':gift:'+id)>=.8)return undefined;const a=pool[Math.floor(roll(s,stage+':model:'+id)*pool.length)];return event(s,'gift:'+id+':'+a.id,'ผู้ปกครองเสนอรถให้','ครอบครัวเสนอ '+a.name+' ราคา '+formatThb(a.priceSatang)+' จะรับไหม?', [choice('accept','รับด้วยความขอบคุณ'),choice('negotiate','ขอเปลี่ยนคัน'),choice('decline','ไม่รับ')]);}
export function drivingMilestone(s:GameState,remainingYearTicksAfter?:number){const a=age(s);if(a!==15&&a!==18)return undefined;const h=ensureHousehold(s);const parent=s.social.relationships.filter(isGuardian).sort((x,y)=>y.affinity-x.affinity)[0];for(const id of (a===15?['driver_motorcycle']:['driver_car','driver_motorcycle']) as Driver[]){const mark='driving-invite:'+a+':'+id;if(s.triggeredUniqueEvents.includes(mark))continue;s.triggeredUniqueEvents.push(mark);if(owned(s,id)||!parent||!householdCanFund(s,cost(id))||h.monthlyIncomeSatang<=h.monthlyExpensesSatang||drivingCooldown(s,id)>0)continue;const p=Math.max(.05,Math.min(.9,.35+parent.affinity/200+(parent.personality==='SUPPORTIVE'?.15:0)));if(roll(s,mark)>=p)continue;return {...event(s,'invite:'+id+':'+a,'สอบใบขับขี่'+name(id)+'ไหม?',parent.name+' เสนอออกค่าสอบให้ '+formatThb(cost(id)),[choice('yes','ไปสอบ'),choice('later','ขอเตรียมตัวก่อน'),choice('no','ไม่สนใจตอนนี้')]),remainingYearTicksAfter};}return undefined;}
export function resolveDrivingEvent(s:GameState,p:PendingEventInstance,c:string):{message:string;next?:PendingEventInstance}|undefined{
 if(!p.eventId.startsWith('driving:'))return undefined;
 const [,kind,raw,...extra]=p.eventId.split(':');if(!isDrivingLicense(raw))return {message:'ไม่พบประเภทใบขับขี่'};const id=raw;
 if(kind==='invite'){if(c!=='yes')return {message:'ยังไม่สอบใบขับขี่'+name(id)};const res=beginDrivingExam(s,id,true,extra[0]);return {message:res.message,next:res.next};}
 if(kind==='exam'){const q=questions[Number(extra[2])];if(!q)return {message:'ไม่พบคำถาม'};const correct=String(q.correct)===c;if(!correct)return {message:'สอบไม่ผ่าน — '+q.why+' · สอบใหม่หลัง 3 เดือนด้วยเงินตัวเอง'};if(!owned(s,id))(s.player.licenses??=[]).push(id);return {message:'สอบผ่านใบขับขี่'+name(id)+' — '+q.why,next:extra[0]==='family'?gift(s,id,extra[1]):undefined};}
 if(kind==='gift'||kind==='negotiate'){
 const original=assetOffers(s).find(x=>x.id===extra[0]);const parent=s.social.relationships.filter(isGuardian).sort((x,y)=>y.affinity-x.affinity)[0];if(c==='decline')return {message:'ปฏิเสธรถอย่างสุภาพ'};
 if(kind==='gift'&&c==='negotiate'&&original){const options=candidates(s,id).filter(x=>x.id!==original.id).sort((x,y)=>Math.abs(x.priceSatang-original.priceSatang)-Math.abs(y.priceSatang-original.priceSatang)).slice(0,5);return {message:'ขอเปลี่ยนรุ่น',next:event(s,'negotiate:'+id+':'+original.id,'ขอเปลี่ยนรถ','เลือกรุ่นที่ครอบครัวจ่ายไหว',[...options.map(x=>choice(x.id,x.name+' · '+formatThb(x.priceSatang))),choice('accept','รับคันเดิม'),choice('decline','ไม่รับ')])};}
 const a=c==='accept'?original:candidates(s,id).find(x=>x.id===c);if(!a||!parent||!candidates(s,id).some(x=>x.id===a.id))return {message:'ครอบครัวไม่สามารถซื้อรถคันนี้ได้'};
 if(c!=='accept'&&original&&a.priceSatang>original.priceSatang&&roll(s,'negotiation:'+p.eventInstanceId+':'+a.id)>.65){parent.affinity=Math.max(-100,parent.affinity-3);return {message:'ผู้ปกครองยังไม่อนุมัติรุ่นนี้',next:event(s,'gift:'+id+':'+original.id,'ข้อเสนอเดิม','ครอบครัวยังเสนอรถคันเดิมให้',[choice('accept','รับคันเดิม'),choice('decline','ไม่รับ')])};}
 if(!householdSpend(s,a.priceSatang))return {message:'เงินครอบครัวไม่พอ'};acquireAsset(s,a,'parent-gift-'+p.eventInstanceId,'GIFT');parent.affinity=Math.min(100,parent.affinity+3);s.player.stats.primary.happiness.base=Math.min(100,s.player.stats.primary.happiness.base+4);parent.memories.unshift('ซื้อ '+a.name+' ให้ลูก');return {message:'ได้รับ '+a.name+' จากผู้ปกครอง (ไม่หักเงินผู้เล่น)'};
 }
 return {message:'จบเหตุการณ์ใบขับขี่'};
}
