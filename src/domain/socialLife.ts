import {socialPopularity,popularityBoost} from './popularity.ts';
import {isPeer,mayAskDate,requestKey} from './friendship.ts';
import {rememberNpc} from './dynamicLife.ts';
import {npcFullName} from './thaiNames.ts';
import {canDate} from './familyLife.ts';
import {PET_OFFERS,PET_SPECIES} from './pets.ts';
import {householdCanFund,householdSpend,isGuardian} from './family.ts';
import type {GameState,GameCommand,RelationshipEdge} from './types.ts';
import {getAgeInYears} from './time.ts';
import {getEffectiveStat} from './invariants.ts';
import {nextRng} from './rng.ts';
import {thbToSatang,recordLedgerTransaction} from './money.ts';
export function sortPeople(people:readonly RelationshipEdge[]){const order:Record<RelationshipEdge['relation'],number>={SPOUSE:0,PARTNER:1,CHILD:2,FATHER:3,MOTHER:4,SIBLING:5,GRANDCHILD:6,PET:7,FRIEND:8,COLLEAGUE:9,EX_PARTNER:10,RELATIVE:7};return [...people].sort((a,b)=>Number(b.alive)-Number(a.alive)||order[a.relation]-order[b.relation]||b.affinity-a.affinity||a.name.localeCompare(b.name));}
export function socialAction(s:GameState,c:Extract<GameCommand,{type:'SOCIAL_ACTION'}>):{ok:boolean;message:string}{
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),list=s.social.relationships;
 const target=list.find(r=>r.personId===c.targetId&&r.alive);
 const roll=()=>{const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;return r.value};
 const add=(relation:RelationshipEdge['relation'],ageMonths:number,name:string,extra:Partial<RelationshipEdge>={})=>{const r:RelationshipEdge={personId:'npc-'+c.commandId,name:relation==='PET'?name:npcFullName(s,'npc-'+c.commandId,extra.gender,relation==='CHILD'?s.player.identity.lastName:undefined),relation,ageMonths,affinity:50,memories:[],alive:true,health:80,...extra};list.push(r);return r};
 const partner=list.find(r=>r.alive&&(r.relation==='PARTNER'||r.relation==='SPOUSE'));
 const mark='social:'+c.action+':'+Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 const limit=['MEET','ADOPT','CHILD'].includes(c.action);if(limit&&s.triggeredUniqueEvents.includes(mark))return {ok:false,message:'ปีนี้ทำรายการนี้แล้ว'};
 let msg='';
 switch(c.action){
 case 'MEET':if(age<6)return {ok:false,message:'ยังเด็กเกินไป'};
 if(roll()<.35+getEffectiveStat(s,'appearance')*.005){const n=add('FRIEND',Math.max(0,s.simulationMonth-s.player.birthMonth+Math.floor(roll()*25)-12),(roll(),''),{gender:roll()<.5?'MALE':'FEMALE',occupation:s.player.education.currentEnrollment?'นักเรียน / นักศึกษา':age>=18?'พนักงานทั่วไป':undefined});msg='ได้รู้จัก '+n.name+' (ยังไม่ได้เป็นเพื่อน)';}else msg='ยังไม่ได้ทำความรู้จักคนใหม่';break;
 case 'ADOPT':{
 const offer=PET_OFFERS.find(o=>o.id===c.targetId);if(!offer||age<6)return {ok:false,message:'ไม่พบสัตว์ที่รับเลี้ยงได้'};
 const cost=thbToSatang(offer.cost);
 if(age<18){if(!list.some(r=>isGuardian(r)&&r.affinity>=55)||!householdCanFund(s,cost+thbToSatang(PET_SPECIES[offer.species].monthly)))return {ok:false,message:'ผู้ปกครองยังไม่อนุญาตหรือค่าเลี้ยงดูไม่พอ'};if(!householdSpend(s,cost))return {ok:false,message:'ครอบครัวมีเงินไม่พอ'};}
 else{if(s.finance.cashSatang<cost)return {ok:false,message:'เงินไม่พอ'};s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:-cost,sourceId:'pet',description:'ค่าแรกเข้าและอุปกรณ์ '+offer.breed,txSeq:61000+s.revision});}
 const n=add('PET',2,['มะลิ','โมจิ','ส้มจี๊ด','ถุงเงิน','เจ้าตัวเล็ก'][Math.floor(roll()*5)],{species:offer.species,breed:offer.breed,petTraining:0,health:90});
 msg=(age<18?'ผู้ปกครองอนุญาตให้เลี้ยง ':offer.source==='ศูนย์รับเลี้ยง'?'รับเลี้ยง ':'ซื้อ ')+n.name+' ('+offer.breed+') จาก'+offer.source;break;}
 case 'BEFRIEND':{
 if(age<6||!target||!isPeer(target)||target.friendshipConfirmed)return {ok:false,message:'ไม่พบคนที่สามารถขอเป็นเพื่อนได้'};
 const key=requestKey(c.action,target);if(s.eventCooldowns[key]===s.simulationMonth)return {ok:false,message:'เดือนนี้ชวนไปแล้ว'};
 s.eventCooldowns[key]=s.simulationMonth;
 const probability=Math.max(.08,Math.min(.94,.22+target.affinity*.006+getEffectiveStat(s,'communication')*.002+popularityBoost(socialPopularity(s,target))));
 if(roll()<probability){target.friendshipConfirmed=true;target.relation='FRIEND';target.affinity=Math.min(100,target.affinity+8);msg=target.name+' ตกลงเป็นเพื่อนกับคุณ';}
 else{msg=target.name+' ปฏิเสธคำขอเป็นเพื่อน';}rememberNpc(s,target,'INTERACTION',msg);break;}
 case 'DATE':{
 if(!target||!mayAskDate(s,target))return {ok:false,message:'ไม่สามารถชวนคนนี้คบได้ตามช่วงวัยหรือสถานะของผู้เล่น'};
 const key=requestKey(c.action,target);if(s.eventCooldowns[key]===s.simulationMonth)return {ok:false,message:'เดือนนี้ชวนไปแล้ว'};
 s.eventCooldowns[key]=s.simulationMonth;
 const compatible=canDate(s,target)&&!target.familyPartnerId&&Math.abs(target.ageMonths-(s.simulationMonth-s.player.birthMonth))<=(age<18?24:240);
 const probability=Math.max(.03,Math.min(.92,.08+target.affinity*.006+getEffectiveStat(s,'appearance')*.002+(target.compatibility??50)*.001+popularityBoost(socialPopularity(s,target))));
 if(compatible&&roll()<probability){target.relation='PARTNER';target.relationshipStartedMonth=s.simulationMonth;target.affinity=Math.min(100,target.affinity+8);msg=target.name+' ตกลงคบกับคุณ';}
 else{target.affinity=Math.max(-100,target.affinity-3);msg=target.name+' ปฏิเสธคำขอคบ';}
 rememberNpc(s,target,'INTERACTION',msg);break;}
 case 'MARRY':if(age<18||target?.relation!=='PARTNER'||target.ageMonths<216||target.affinity<80)return {ok:false,message:'ยังไม่ถึงเงื่อนไขแต่งงาน'};if(s.finance.cashSatang<500000)return {ok:false,message:'เงินจัดงานไม่พอ'};target.relation='SPOUSE';s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-500000,sourceId:target.personId,description:'ค่าแต่งงาน',txSeq:62000+s.revision});msg='แต่งงานกับ '+target.name;break;
 case 'BREAKUP':if(!target||!['PARTNER','SPOUSE'].includes(target.relation))return {ok:false,message:'ไม่พบคู่รัก'};target.relation='EX_PARTNER';target.cohabiting=false;target.affinity=Math.max(-100,target.affinity-25);msg='เลิกรากับ '+target.name;break;
 case 'CHILD':if(age<20||age>60||!partner||partner.relation!=='SPOUSE'||partner.affinity<70)return {ok:false,message:'ยังไม่พร้อมวางแผนครอบครัว'};if(s.finance.cashSatang<2000000)return {ok:false,message:'เงินไม่พอสำหรับการรับเลี้ยงเด็ก'};if(roll()>.85){msg='คู่สมรสยังไม่พร้อมรับเลี้ยงลูก';break;}add('CHILD',0,(roll(),''),{gender:roll()<.5?'MALE':'FEMALE',affinity:80,parentId:partner.personId,custody:'PLAYER'});s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-2000000,sourceId:'child',description:'ค่าเตรียมตัวรับเลี้ยงลูก',txSeq:63000+s.revision});msg='ต้อนรับลูกบุญธรรมเข้าสู่ครอบครัว';break;
 default:return {ok:false,message:'ไม่พบกิจกรรม'};
 }
 if(limit)s.triggeredUniqueEvents.push(mark);
 s.timeline.unshift({id:'social-'+c.commandId,month:s.simulationMonth,ageYears:age,type:'LIFE',title:msg,detail:''});return {ok:true,message:msg};
}
