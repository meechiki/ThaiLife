import {CELEBRITY_EVENTS,type CelebrityEventDefinition} from '../content/celebrityEvents.ts';
import {fameSources,fameSummary} from './fame.ts';
import {getEffectiveStat} from './invariants.ts';
import {formatThb,recordLedgerTransaction,thbToSatang} from './money.ts';
import {hashSeed,nextRng,pickWeighted} from './rng.ts';
import {npcFullName} from './thaiNames.ts';
import {getAgeInYears} from './time.ts';
import type {CelebrityContactRole,CelebrityManager,CelebritySponsorOffer,CelebrityState,GameState,PendingEventInstance,RelationshipEdge} from './types.ts';

export const CELEBRITY_MANAGERS:Omit<CelebrityManager,'hiredMonth'|'affinity'>[]=[
 {id:'manager.pim',name:'พิมพ์ชนก วัฒนกิจ',negotiation:58,publicity:72,monthlyFeeSatang:thbToSatang(12000),revenueSharePercent:8},
 {id:'manager.tee',name:'ธีรภัทร แสงทอง',negotiation:78,publicity:60,monthlyFeeSatang:thbToSatang(22000),revenueSharePercent:10},
 {id:'manager.mook',name:'มุกดา ศรีนคร',negotiation:68,publicity:88,monthlyFeeSatang:thbToSatang(35000),revenueSharePercent:12},
 {id:'manager.arin',name:'อรินทร์ เจริญผล',negotiation:90,publicity:92,monthlyFeeSatang:thbToSatang(65000),revenueSharePercent:15}
];
const BRANDS=[['Siam Fresh','อาหารและเครื่องดื่ม'],['Nara Mobile','เทคโนโลยี'],['Mali Skin','ความงาม'],['MoveUp','กีฬา'],['Sabai Home','ของใช้ในบ้าน'],['Thai Journey','ท่องเที่ยว'],['Bright Wear','แฟชั่น'],['Green Day','สิ่งแวดล้อม']] as const;
const clamp=(n:number)=>Math.max(0,Math.min(100,Math.round(n)));

export function ensureCelebrity(s:GameState):CelebrityState{
 return s.player.celebrity??(s.player.celebrity={fame:Math.floor(fameSummary(s).fame),publicImage:50,credibility:50,notoriety:0,engagement:0,lastPublicActivityMonth:s.simulationMonth,sponsorOffers:[],sponsors:[],contactIds:[],eventHistory:[]});
}
export function applyCelebrityDelta(s:GameState,d:NonNullable<import('./types.ts').EventEffect['celebrityDelta']>){
 const c=ensureCelebrity(s);c.fame=clamp(c.fame+(d.fame??0));c.publicImage=clamp(c.publicImage+(d.publicImage??0));c.credibility=clamp(c.credibility+(d.credibility??0));c.notoriety=clamp(c.notoriety+(d.notoriety??0));c.engagement=clamp(c.engagement+(d.engagement??0));
 if(d.managerAffinity&&c.manager)c.manager.affinity=clamp(c.manager.affinity+d.managerAffinity);
 if(d.followers){const account=Object.values(s.player.creator??{}).filter(a=>!a.inactive).sort((a,b)=>b.followers-a.followers)[0];if(account)account.followers=Math.max(0,account.followers+d.followers);}
 if(d.cancelSponsor)for(const contract of c.sponsors.filter(x=>x.active)){contract.active=false;contract.cancelledReason='ยกเลิกจากผลกระทบด้านภาพลักษณ์';}
 c.lastPublicActivityMonth=s.simulationMonth;
}
export function recordCelebrityActivity(s:GameState,d:{fame?:number;publicImage?:number;credibility?:number;notoriety?:number;engagement?:number}){applyCelebrityDelta(s,d);}

function contact(s:GameState,role:CelebrityContactRole,minFame:number,name?:string){
 const c=ensureCelebrity(s),f=fameSummary(s).fame;if(f<minFame||c.contactIds.some(id=>s.social.relationships.some(r=>r.personId===id&&r.celebrityRole===role&&(role!=='MANAGER'||r.name===name))))return;
 const id='celebrity-contact-'+role.toLowerCase()+(role==='MANAGER'&&s.player.celebrity?.manager?'-'+s.player.celebrity.manager.id:''),gender=nextRng(hashSeed(s.seed+':'+id)).value<.5?'FEMALE':'MALE';
 const labels:Record<CelebrityContactRole,string>={MANAGER:'ผู้จัดการส่วนตัว',INDUSTRY_PEER:'เพื่อนร่วมวงการ',FAN:'ตัวแทนแฟนคลับ',JOURNALIST:'นักข่าว',SPONSOR:'ผู้ประสานงานสปอนเซอร์',RIVAL:'คู่แข่งในวงการ'};
 const r:RelationshipEdge={personId:id,name:name??npcFullName(s,id,gender),relation:role==='FAN'?'FRIEND':'COLLEAGUE',ageMonths:Math.max(216,(getAgeInYears(s.simulationMonth,s.player.birthMonth)+(role==='MANAGER'?8:2))*12),alive:true,gender,affinity:role==='RIVAL'?35:60,memories:['รู้จักกันผ่านชื่อเสียงและงานในวงการ'],occupation:labels[role],contextId:'celebrity',friendshipConfirmed:role==='FAN',celebrityRole:role};
 s.social.relationships.push(r);c.contactIds.push(id);
}
export function ensureCelebrityContacts(s:GameState){
 if(fameSummary(s).fame<10)return;contact(s,'FAN',10);contact(s,'INDUSTRY_PEER',18);contact(s,'JOURNALIST',25);contact(s,'RIVAL',30);contact(s,'SPONSOR',35);if(s.player.celebrity?.manager)contact(s,'MANAGER',10,s.player.celebrity.manager.name);
}

function createSponsorOffer(s:GameState):CelebritySponsorOffer|undefined{
 const c=ensureCelebrity(s),{fame,followers}=fameSummary(s);if(fame<15||c.sponsorOffers.length>=3)return;
 const slot=Math.floor(nextRng(hashSeed(s.seed+':sponsor:'+s.simulationMonth)).value*BRANDS.length),[brand,category]=BRANDS[slot];
 if(c.sponsorOffers.some(o=>o.brand===brand)||c.sponsors.some(o=>o.active&&o.brand===brand))return;
 const managerBoost=1+(c.manager?.negotiation??0)/500;
 const payThb=Math.min(500000,Math.round((3000+fame*fame*18+followers*.012)*managerBoost/500)*500);
 return {id:'sponsor-offer-'+s.simulationMonth+'-'+slot,brand,category,monthlyPaySatang:thbToSatang(payThb),durationMonths:3+Math.floor(fame/20),minPublicImage:Math.max(25,45-Math.floor(fame/5)),exclusivity:'ห้ามรับงานแบรนด์หมวด '+category+' ซ้ำระหว่างสัญญา',expiresMonth:s.simulationMonth+3};
}

export function advanceCelebrity(s:GameState){
 const sources=fameSources(s),external=Math.max(sources.careerFame,sources.creatorFame,sources.businessFame,s.player.employment?.specialContract?10:0),existing=s.player.celebrity;
 if(!existing&&external<10)return;
 const c=ensureCelebrity(s);c.fame=clamp(Math.max(c.fame,external));
 const inactive=s.simulationMonth-c.lastPublicActivityMonth;
 if(inactive>=6&&s.simulationMonth%3===0){c.fame=clamp(c.fame-1);c.engagement=clamp(c.engagement-2);if(!s.player.employment?.specialContract)for(const id of Object.keys(s.player.specialFame??{}))s.player.specialFame![id]=clamp((s.player.specialFame![id]??0)-1);}
 if(c.notoriety>0)c.notoriety=clamp(c.notoriety-1);if(s.simulationMonth%6===0)c.publicImage=clamp(c.publicImage+(c.publicImage<50?1:c.publicImage>50?-1:0));
 c.sponsorOffers=c.sponsorOffers.filter(o=>o.expiresMonth>s.simulationMonth);
 c.sponsors=c.sponsors.map(x=>x.active&&x.endMonth<s.simulationMonth?{...x,active:false,cancelledReason:'ครบกำหนดสัญญา'}:x);
 if(c.manager){s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'FREELANCE',amountSatang:-c.manager.monthlyFeeSatang,sourceId:c.manager.id,description:'ค่าผู้จัดการส่วนตัว',txSeq:94000+s.revision});if(c.manager.affinity<=10){const old=c.manager.name;delete c.manager;s.timeline.unshift({id:'manager-left-'+s.simulationMonth,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'CAREER',title:old+' ยุติการเป็นผู้จัดการ',detail:'ความสัมพันธ์ในการทำงานลดลงจนไม่สามารถร่วมงานต่อ'});}}
 for(const contract of c.sponsors.filter(x=>x.active)){
  if(c.publicImage<contract.minPublicImage||c.credibility<20){contract.active=false;contract.cancelledReason='ภาพลักษณ์หรือความน่าเชื่อถือต่ำกว่าเงื่อนไข';continue;}
  const share=c.manager?Math.round(contract.monthlyPaySatang*c.manager.revenueSharePercent/100):0,net=contract.monthlyPaySatang-share;
  s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'FREELANCE',amountSatang:net,sourceId:contract.id,description:'รายได้สปอนเซอร์ '+contract.brand,txSeq:95000+s.revision+c.sponsors.indexOf(contract)});s.finance.taxYearSummary.grossIncomeSatang+=contract.monthlyPaySatang;
  if(contract.endMonth===s.simulationMonth){contract.active=false;contract.cancelledReason='ครบกำหนดสัญญา';}
 }
 if(s.simulationMonth%3===0){const offer=createSponsorOffer(s);if(offer)c.sponsorOffers.push(offer);}
 ensureCelebrityContacts(s);
  for(const r of s.social.relationships.filter(r=>r.alive&&r.celebrityRole)){
   const delta=r.celebrityRole==='FAN'?(c.publicImage>=70?1:c.notoriety>=60?-1:0):r.celebrityRole==='JOURNALIST'?(c.credibility>=70?1:c.credibility<30?-1:0):r.celebrityRole==='SPONSOR'?(c.publicImage>=60?1:c.publicImage<35?-1:0):r.celebrityRole==='RIVAL'?(c.fame>=70?-1:0):0;
   r.affinity=Math.max(-100,Math.min(100,r.affinity+delta));if(r.celebrityRole==='MANAGER'&&c.manager&&r.name===c.manager.name)r.affinity=c.manager.affinity;
  }
}

export function celebrityAction(s:GameState,action:string,targetId?:string){
 const c=ensureCelebrity(s),summary=fameSummary(s);if(summary.fame<10&&action!=='CELEB_FIRE_MANAGER')return {ok:false,message:'ยังไม่มีชื่อเสียงเพียงพอสำหรับเมนูนี้'};
 if(action==='CELEB_HIRE_MANAGER'){
  if(c.manager)return {ok:false,message:'มีผู้จัดการอยู่แล้ว'};const pick=CELEBRITY_MANAGERS.find(x=>x.id===targetId);if(!pick)return {ok:false,message:'ไม่พบผู้จัดการ'};if(s.finance.cashSatang<pick.monthlyFeeSatang)return {ok:false,message:'เงินไม่พอสำหรับค่าจ้างเดือนแรก'};c.manager={...pick,affinity:65,hiredMonth:s.simulationMonth};contact(s,'MANAGER',10,pick.name);return {ok:true,message:'จ้าง '+pick.name+' เป็นผู้จัดการส่วนตัว'};
 }
 if(action==='CELEB_FIRE_MANAGER'){if(!c.manager)return {ok:false,message:'ยังไม่มีผู้จัดการ'};const name=c.manager.name;delete c.manager;return {ok:true,message:'ยุติสัญญาผู้จัดการ '+name};}
 const offer=c.sponsorOffers.find(x=>x.id===targetId);
 if(action==='CELEB_SPONSOR_ACCEPT'){
  if(!offer||offer.expiresMonth<=s.simulationMonth)return {ok:false,message:'ข้อเสนอหมดอายุ'};if(c.publicImage<offer.minPublicImage||c.credibility<20)return {ok:false,message:'ภาพลักษณ์หรือความน่าเชื่อถือต่ำกว่าเงื่อนไข'};if(c.sponsors.filter(x=>x.active).length>=2)return {ok:false,message:'รับสปอนเซอร์พร้อมกันได้สูงสุด 2 สัญญา'};if(c.sponsors.some(x=>x.active&&x.category===offer.category))return {ok:false,message:'ติดเงื่อนไขเอ็กซ์คลูซีฟของหมวดเดียวกัน'};
  c.sponsors.push({...offer,startedMonth:s.simulationMonth,endMonth:s.simulationMonth+offer.durationMonths,active:true});c.sponsorOffers=c.sponsorOffers.filter(x=>x.id!==offer.id);recordCelebrityActivity(s,{fame:1,credibility:1});return {ok:true,message:'รับสัญญา '+offer.brand+' · '+formatThb(offer.monthlyPaySatang)+'/เดือน'};
 }
 if(action==='CELEB_SPONSOR_NEGOTIATE'){
  if(!offer||offer.negotiated||offer.expiresMonth<=s.simulationMonth)return {ok:false,message:'ข้อเสนอนี้ต่อรองแล้วหรือหมดอายุ'};const skill=getEffectiveStat(s,'communication')+(c.manager?.negotiation??0),roll=nextRng(hashSeed(s.seed+':negotiate:'+offer.id)).value;offer.negotiated=true;if(roll<Math.min(.9,.25+skill/220)){offer.monthlyPaySatang=Math.round(offer.monthlyPaySatang*1.15);c.credibility=clamp(c.credibility+1);return {ok:true,message:'ต่อรองสำเร็จ ค่าตอบแทนใหม่ '+formatThb(offer.monthlyPaySatang)+'/เดือน'};}offer.monthlyPaySatang=Math.round(offer.monthlyPaySatang*.95);return {ok:true,message:'แบรนด์ไม่เพิ่มงบและลดข้อเสนอลงเล็กน้อย'};
 }
 if(action==='CELEB_SPONSOR_DECLINE'){if(!offer)return {ok:false,message:'ไม่พบข้อเสนอ'};c.sponsorOffers=c.sponsorOffers.filter(x=>x.id!==offer.id);return {ok:true,message:'ปฏิเสธข้อเสนอจาก '+offer.brand};}
 if(['CELEB_INTERVIEW','CELEB_APOLOGIZE','CELEB_CLARIFY','CELEB_CHARITY','CELEB_PUBLIC_EVENT'].includes(action)){
  if(c.lastCrisisActionMonth===s.simulationMonth)return {ok:false,message:'เดือนนี้ทำกิจกรรมภาพลักษณ์ไปแล้ว'};
  const costs:Record<string,number>={CELEB_CHARITY:thbToSatang(5000+Math.round(summary.fame)*250),CELEB_PUBLIC_EVENT:thbToSatang(3000)};const cost=costs[action]??0;if(cost&&s.finance.cashSatang<cost)return {ok:false,message:'เงินไม่พอสำหรับกิจกรรมนี้'};if(cost)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-cost,sourceId:action,description:'กิจกรรมภาพลักษณ์สาธารณะ',txSeq:96000+s.revision});
  const effects:Record<string,Parameters<typeof recordCelebrityActivity>[1]>={CELEB_INTERVIEW:{fame:2,publicImage:1,credibility:2,engagement:2},CELEB_APOLOGIZE:{fame:-1,publicImage:4,credibility:3,notoriety:-6},CELEB_CLARIFY:{publicImage:2,credibility:4,notoriety:-3},CELEB_CHARITY:{fame:1,publicImage:5,credibility:2,notoriety:-1},CELEB_PUBLIC_EVENT:{fame:2,publicImage:2,engagement:4}};recordCelebrityActivity(s,effects[action]);c.lastCrisisActionMonth=s.simulationMonth;return {ok:true,message:({CELEB_INTERVIEW:'ให้สัมภาษณ์และสื่อสารผลงาน',CELEB_APOLOGIZE:'ออกคำขอโทษต่อสาธารณะ',CELEB_CLARIFY:'ชี้แจงข่าวพร้อมข้อมูล',CELEB_CHARITY:'ร่วมกิจกรรมเพื่อสังคม',CELEB_PUBLIC_EVENT:'ออกงานพบปะสาธารณะ'} as Record<string,string>)[action]};
 }
 return {ok:false,message:'ไม่พบกิจกรรมคนดัง'};
}

function eventEligible(s:GameState,e:CelebrityEventDefinition){const c=ensureCelebrity(s),f=fameSummary(s).fame;if(f<e.minFame)return false;if(e.requiresManager&&!c.manager)return false;if(e.requiresSponsor&&!c.sponsors.some(x=>x.active))return false;if(e.requiresCareer&&!s.player.employment&&!s.player.entertainment)return false;const last=s.eventCooldowns[e.id];return last===undefined||s.simulationMonth-last>=e.cooldownMonths;}
export function celebrityEvent(s:GameState,remainingYearTicksAfter=0):PendingEventInstance|undefined{
 const {fame}=fameSummary(s);if(fame<10)return;const chance=fame<25?.05:fame<45?.10:fame<65?.15:fame<85?.20:.25;
 const roll=nextRng(s.rngStates.event);s.rngStates.event=roll.nextState;if(roll.value>=chance)return;
 const eligible=CELEBRITY_EVENTS.filter(e=>eventEligible(s,e));const picked=pickWeighted(s.rngStates.event,eligible,e=>e.weight);s.rngStates.event=picked.nextState;if(!picked.item)return;
 const e=picked.item;s.eventCooldowns[e.id]=s.simulationMonth;const c=ensureCelebrity(s);c.eventHistory.unshift(e.id);c.eventHistory=c.eventHistory.slice(0,100);
 return {eventInstanceId:'celebrity-'+s.simulationMonth+'-'+e.id,eventId:e.id,triggeredMonth:s.simulationMonth,title:e.title,description:e.description,choices:e.choices,remainingYearTicksAfter};
}
