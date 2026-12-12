import type {GameState,GameCommand,RelationshipEdge} from './types.ts';
import {getAgeInYears} from './time.ts';
import {getEffectiveStat} from './invariants.ts';
import {nextRng} from './rng.ts';
import {thbToSatang,recordLedgerTransaction} from './money.ts';
const names=['ต้นกล้า','แพรวา','น้ำฝน','ภูมิ','ฟ้า','กันต์','มิน','พลอย','พีท','ข้าวหอม','ใบเตย','นัท'];
export function sortPeople(people:readonly RelationshipEdge[]){const order:Record<RelationshipEdge['relation'],number>={SPOUSE:0,PARTNER:1,CHILD:2,FATHER:3,MOTHER:4,SIBLING:5,GRANDCHILD:6,PET:7,FRIEND:8,COLLEAGUE:9,EX_PARTNER:10};return [...people].sort((a,b)=>Number(b.alive)-Number(a.alive)||order[a.relation]-order[b.relation]||b.affinity-a.affinity||a.name.localeCompare(b.name));}
export function socialAction(s:GameState,c:Extract<GameCommand,{type:'SOCIAL_ACTION'}>):{ok:boolean;message:string}{
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),list=s.social.relationships;
 const target=list.find(r=>r.personId===c.targetId&&r.alive);
 const roll=()=>{const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;return r.value};
 const add=(relation:RelationshipEdge['relation'],ageMonths:number,name:string,extra:Partial<RelationshipEdge>={})=>{const r:RelationshipEdge={personId:'npc-'+c.commandId,name,relation,ageMonths,affinity:50,memories:[],alive:true,health:80,...extra};list.push(r);return r};
 const partner=list.find(r=>r.alive&&(r.relation==='PARTNER'||r.relation==='SPOUSE'));
 const mark='social:'+c.action+':'+Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 const limit=['MEET','ADOPT','CHILD'].includes(c.action);if(limit&&s.triggeredUniqueEvents.includes(mark))return {ok:false,message:'ปีนี้ทำรายการนี้แล้ว'};
 let msg='';
 switch(c.action){
 case 'MEET':if(age<6)return {ok:false,message:'ยังเด็กเกินไป'};
 if(roll()<.35+getEffectiveStat(s,'appearance')*.005){const n=add('FRIEND',Math.max(0,s.simulationMonth-s.player.birthMonth+Math.floor(roll()*25)-12),names[Math.floor(roll()*names.length)],{gender:roll()<.5?'MALE':'FEMALE',occupation:s.player.education.currentEnrollment?'นักเรียน / นักศึกษา':age>=18?'พนักงานทั่วไป':undefined});msg='ได้รู้จัก '+n.name;}else msg='ยังไม่ได้ทำความรู้จักคนใหม่';break;
 case 'ADOPT':if(age<18)return {ok:false,message:'ผู้ปกครองต้องอนุญาต ระบบนี้เปิดรับเลี้ยงเองเมื่อโตแล้ว'};if(s.finance.cashSatang<thbToSatang(1500))return {ok:false,message:'เงินไม่พอ'};{const dog=c.targetId==='DOG';add('PET',2,dog?'เจ้าตูบ':'เจ้าเหมียว',{species:dog?'DOG':'CAT'});s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:-150000,sourceId:'pet',description:'ค่าอุปกรณ์รับเลี้ยงสัตว์',txSeq:61000+s.revision});msg='รับเลี้ยงสัตว์ตัวใหม่';}break;
 case 'DATE':if(age<15||partner||target?.relation!=='FRIEND'||target.contextRole==='TEACHER'||Math.abs(target.ageMonths-(s.simulationMonth-s.player.birthMonth))>(age<18?24:120)||target.affinity<60)return {ok:false,message:'ยังไม่เหมาะสมที่จะขอคบ'};if(age>=18&&target.ageMonths<216)return {ok:false,message:'คู่รักต้องอยู่ในช่วงวัยที่เหมาะสม'};if(roll()<.4+getEffectiveStat(s,'appearance')*.004){target.relation='PARTNER';target.relationshipStartedMonth=s.simulationMonth;msg='เริ่มคบกับ '+target.name;}else{target.affinity=Math.max(-100,target.affinity-5);msg=target.name+' ยังไม่พร้อมคบ';}break;
 case 'MARRY':if(age<18||target?.relation!=='PARTNER'||target.ageMonths<216||target.affinity<80)return {ok:false,message:'ยังไม่ถึงเงื่อนไขแต่งงาน'};if(s.finance.cashSatang<500000)return {ok:false,message:'เงินจัดงานไม่พอ'};target.relation='SPOUSE';s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-500000,sourceId:target.personId,description:'ค่าแต่งงาน',txSeq:62000+s.revision});msg='แต่งงานกับ '+target.name;break;
 case 'BREAKUP':if(!target||!['PARTNER','SPOUSE'].includes(target.relation))return {ok:false,message:'ไม่พบคู่รัก'};target.relation='EX_PARTNER';target.affinity=Math.max(-100,target.affinity-25);msg='เลิกรากับ '+target.name;break;
 case 'CHILD':if(age<20||age>60||!partner||partner.relation!=='SPOUSE'||partner.affinity<70)return {ok:false,message:'ยังไม่พร้อมวางแผนครอบครัว'};if(s.finance.cashSatang<2000000)return {ok:false,message:'เงินไม่พอสำหรับการรับเลี้ยงเด็ก'};if(roll()>.85){msg='คู่สมรสยังไม่พร้อมรับเลี้ยงลูก';break;}add('CHILD',0,names[Math.floor(roll()*names.length)],{gender:roll()<.5?'MALE':'FEMALE',affinity:80});s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-2000000,sourceId:'child',description:'ค่าเตรียมตัวรับเลี้ยงลูก',txSeq:63000+s.revision});msg='ต้อนรับลูกบุญธรรมเข้าสู่ครอบครัว';break;
 default:return {ok:false,message:'ไม่พบกิจกรรม'};
 }
 if(limit)s.triggeredUniqueEvents.push(mark);
 s.timeline.unshift({id:'social-'+c.commandId,month:s.simulationMonth,ageYears:age,type:'LIFE',title:msg,detail:''});return {ok:true,message:msg};
}
