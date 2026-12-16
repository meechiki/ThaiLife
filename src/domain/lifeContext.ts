import {schoolPopularity,clubAcceptanceChance} from './popularity.ts';
import {isPersonalContact} from './friendship.ts';
import {rememberNpc} from './dynamicLife.ts';
import {npcFullName} from './thaiNames.ts';
import {receiveNpcAid} from './npcFinance.ts';
import {canDate} from './familyLife.ts';
import {clubSkill,joinSchoolClub,leaveSchoolClub,memberships,offeredClubs,clubFee} from './clubs.ts';
import {scheduleLoad} from './careerLoad.ts';
import {MAX_SKILL_XP,XP_PER_LEVEL,talentMultiplier} from './skills.ts';
import {ACTIVITIES} from '../content/activities.ts';
import type {GameState,RelationshipEdge,PendingEventInstance} from './types.ts';
import {getEffectiveStat,clampStat} from './invariants.ts';
import {getAgeInYears} from './time.ts';
import {hashSeed,nextRng} from './rng.ts';
import {recordLedgerTransaction} from './money.ts';
import {ASSET_OFFERS,acquireAsset} from './assetInventory.ts';
import {householdSpend,isGuardian,householdCanFund} from './family.ts';
export function contextKey(s:GameState,school:boolean){const e=s.player.education.currentEnrollment,j=s.player.employment,g=s.player.govService;return school?(e?'school:'+e.programId+':'+e.enrolledMonth:undefined):j?'work:'+j.careerId+':'+j.startedMonth:g?'gov:'+g.agencyId+':'+g.joinedMonth:undefined;}
function makePerson(s:GameState,id:string,role:RelationshipEdge['contextRole'],context:string,months:number):RelationshipEdge{
 const rnd=(key:string)=>nextRng(hashSeed(s.seed+':'+id+':'+key)).value;
 const gender=rnd('gender')<.5?'FEMALE':'MALE';
 return {personId:id,name:npcFullName(s,id,gender),relation:role==='CLASSMATE'?'FRIEND':'COLLEAGUE',ageMonths:months,alive:true,affinity:35+Math.round(rnd('affinity')*20),memories:[],gender,health:80,contextId:context,contextRole:role,looks:20+Math.round(rnd('looks')*80),smarts:25+Math.round(rnd('smarts')*75),compatibility:Math.round(rnd('compatibility')*100),occupation:role==='TEACHER'?'ครู / อาจารย์':role==='BOSS'?'หัวหน้างาน':role==='CLASSMATE'?'นักเรียน / นักศึกษา':'พนักงาน',savingsSatang:role==='CLASSMATE'?0:Math.round(rnd('savings')*5000000)};
}
export function ensureContextPeople(s:GameState){
 const age=s.simulationMonth-s.player.birthMonth;
 for(const school of [true,false]){
 const k=contextKey(s,school);if(!k||s.social.relationships.some(r=>r.contextId===k))continue;
 for(let i=0;i<5;i++){const role=school?(i===4?'TEACHER':'CLASSMATE'):(i===4?'BOSS':'COWORKER');s.social.relationships.push(makePerson(s,k+':'+i,role,k,i===4?Math.max(300,age+120):Math.max(school?0:216,age+i*3)));}
 }
}
/** Current living workplace contacts only; neutral for legacy saves without contacts. */
export function workplaceReview(s:GameState){
 const key=contextKey(s,false);
 const contacts=key?s.social.relationships.filter(r=>r.alive&&r.contextId===key):[];
 const boss=contacts.filter(r=>r.contextRole==='BOSS'),peers=contacts.filter(r=>r.contextRole==='COWORKER');
 const average=(list:RelationshipEdge[])=>list.length?list.reduce((sum,r)=>sum+r.affinity,0)/list.length:45;
 const bossAffinity=average(boss),peerAffinity=average(peers);
 const modifier=Math.max(-.10,Math.min(.10,(bossAffinity-45)*.0015+(peerAffinity-45)*.0005));
 return {bossAffinity,peerAffinity,modifier,bossCount:boss.length,peerCount:peers.length};
}
/** Relationships influence discretionary reviews, never bypass eligibility. */
export function workplaceReviewChance(s:GameState,chance:number){
 return chance<=0?0:Math.max(.05,Math.min(.95,chance+workplaceReview(s).modifier));
}
/** Ordinary team events use a separate seeded stream and never interrupt time. */
export function workplaceJournal(s:GameState):{title:string;detail:string}|undefined{
 const key=contextKey(s,false),job=s.player.employment??s.player.govService,m=s.simulationMonth;
 if(!key||!job||m-(s.eventCooldowns['workplace.team']??-100)<6)return;
 const contacts=s.social.relationships.filter(r=>r.alive&&r.contextId===key&&r.contextRole==='COWORKER');
 if(!contacts.length)return;
 const draw=nextRng(hashSeed(s.seed+':team:'+key+':'+m));
 if(draw.value>=.15)return;
 const pick=nextRng(draw.nextState),peer=contacts[Math.floor(pick.value*contacts.length)]!;
 const positive=peer.affinity>=45&&job.performanceScore>=60;
 peer.affinity=Math.max(-100,Math.min(100,peer.affinity+(positive?2:-2)));
 const title=positive?'ร่วมมือกับเพื่อนร่วมงาน':'มีความเห็นต่างในทีม';
 const detail=positive?'ทำงานร่วมกับ '+peer.name+' ได้ราบรื่น':'มีความเห็นต่างกับ '+peer.name+' ระหว่างทำงาน';
 s.eventCooldowns['workplace.team']=m;
 rememberNpc(s,peer,'INTERACTION',detail);
 return {title,detail};
}
export function contextPopularity(s:GameState,school:boolean){if(school)return schoolPopularity(s);const k=contextKey(s,school);const p=s.social.relationships.filter(r=>r.alive&&r.contextId===k&&k);return clampStat(getEffectiveStat(s,'appearance')*.25+getEffectiveStat(s,'communication')*.25+(p.length?p.reduce((n,r)=>n+Math.max(0,r.affinity),0)/p.length:40)*.5);}
export function lifeAction(s:GameState,action:string,targetId?:string):{ok:boolean;message:string}{
 if(action==='GIFT_ASSET'){
 const split=targetId?.split('|')??[],r=s.social.relationships.find(x=>x.personId===split[0]&&x.alive&&x.relation!=='PET'),a=s.finance.assets?.find(x=>x.id===split[1]&&x.kind==='VALUABLE');
 if(!r||!a)return {ok:false,message:'ไม่พบผู้รับหรือของขวัญ'};
 (r.gifts??=[]).push({...a});s.finance.assets=s.finance.assets!.filter(x=>x.id!==a.id);r.affinity=Math.min(100,r.affinity+Math.min(12,3+Math.floor(a.valueSatang/50000)));r.memories.unshift('ได้รับ '+a.name);
 s.timeline.unshift({id:'gift-asset-'+s.revision,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'LIFE',title:'ให้ '+a.name+' กับ '+r.name,detail:'โอนทรัพย์สินจากรายการที่ถืออยู่'});return {ok:true,message:'ให้ของขวัญสำเร็จ'};
 }
 if(action==='FAVORITE'){if(!targetId||!ACTIVITIES.some(a=>a.id===targetId))return {ok:false,message:'ไม่พบกิจกรรม'};const list=s.player.favoriteActivities??(s.player.favoriteActivities=[]);const i=list.indexOf(targetId);if(i>=0)list.splice(i,1);else list.push(targetId);return {ok:true,message:i>=0?'เลิกปักหมุด':'ปักหมุดกิจกรรมแล้ว'};}
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),e=s.player.education.currentEnrollment,j=s.player.employment,g=s.player.govService,job=j??g;
 const r=s.social.relationships.find(x=>x.alive&&x.personId===targetId);
 const bad=(message:string)=>({ok:false,message});
 const year=Math.floor((s.simulationMonth-s.player.birthMonth)/12),mark='life-action:'+action+':'+(targetId??'')+':'+(['CLUB_PRACTICE','CLUB','LEAVE_CLUB'].includes(action)?'month-'+s.simulationMonth:year);
 if(s.triggeredUniqueEvents.includes(mark))return bad('ปีนี้ทำรายการนี้แล้ว');
 const p=s.player.stats.primary,delta=(key:'stress'|'happiness'|'health'|'intelligence',n:number)=>{p[key].base=clampStat(p[key].base+n)};
 const pay=(n:number)=>{if(s.finance.cashSatang<n)return false;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:-n,sourceId:action,description:'กิจกรรม '+action,txSeq:95000+s.revision});return true};
 const bond=(n:number)=>{if(r)r.affinity=Math.max(-100,Math.min(100,r.affinity+n));};
 let msg='';
 switch(action){
 case 'SCHOOL_PEOPLE':case 'WORK_PEOPLE':if(action==='SCHOOL_PEOPLE'?!e:!job)return bad('ไม่มีสถานศึกษา/งาน');ensureContextPeople(s);msg='ทำความรู้จักคนในสถานที่ปัจจุบัน';break;
 case 'STUDY':if(!e)return bad('ไม่ได้เรียน');e.gpa=Math.min(4,e.gpa+.15);e.attendance=clampStat(e.attendance+4);delta('stress',4);msg='ตั้งใจเรียน ผลการเรียนดีขึ้น';break;
 case 'SKIP':if(!e)return bad('ไม่ได้เรียน');e.attendance=clampStat(e.attendance-10);e.gpa=Math.max(0,e.gpa-.15);delta('stress',-3);delta('happiness',5);e.popularityBonus=Math.min(15,(e.popularityBonus??0)+3);msg='โดดเรียน · ความสุขและความนิยมเพิ่ม แต่ GPA และการเข้าเรียนลดลง';break;
 case 'CLUB':case 'CLUB_TRIAL':{
 if(action==='CLUB'){const club=offeredClubs(s).find(c=>c.name===targetId);if(!e||!club||memberships(s).some(m=>m.name===targetId))return bad('ชมรมไม่เปิดรับหรือเป็นสมาชิกอยู่แล้ว');if(scheduleLoad(s).total+club.hours>70)return bad('ตารางชีวิตแน่นเกินไป');const fee=clubFee(s,club,true);if(fee>0&&(age<18?!householdCanFund(s,fee):s.finance.cashSatang<fee))return bad('เงินค่าอุปกรณ์ไม่พอ');const draw=nextRng(s.rngStates.npc);s.rngStates.npc=draw.nextState;if(draw.value>=clubAcceptanceChance(schoolPopularity(s))){msg='สมัครชมรม '+club.name+' ไม่ผ่านการคัดเลือก';break;}}
 const result=joinSchoolClub(s,targetId??'',scheduleLoad(s).total,action==='CLUB_TRIAL');if(!result.ok)return result;delta('happiness',action==='CLUB'?4:1);msg=result.message;break;}
 case 'CLUB_PRACTICE':{const member=memberships(s).find(m=>m.name===targetId),skill=clubSkill(targetId);if(!e||!member||!skill)return bad('ต้องเป็นสมาชิกชมรมก่อน');const prev=s.player.skills[skill]??{xp:0,level:0};const xp=Math.min(MAX_SKILL_XP,prev.xp+Math.max(1,Math.round(35*talentMultiplier(s,skill))));s.player.skills[skill]={...prev,xp,level:Math.floor(xp/XP_PER_LEVEL),peakXp:Math.max(prev.peakXp??prev.xp,xp),lastPracticeMonth:s.simulationMonth};delta('happiness',3);delta('stress',2);msg='ฝึกซ้อมกับชมรม '+member.name;break;}
 case 'LEAVE_CLUB':if(!leaveSchoolClub(s,targetId))return bad('ไม่ได้อยู่ชมรม');msg='ออกจากชมรม '+(targetId??'');break;
 case 'COMPETE':{const membership=memberships(s).find(m=>m.name===(targetId??e?.club));if(!e||!membership)return bad('ต้องเข้าชมรมก่อน');e.clubs=memberships(s);const m=e.clubs.find(x=>x.name===membership.name)!;const tier=Math.min(3,m.level),skillId=clubSkill(m.name)??'skill.science',skill=s.player.skills[skillId]?.level??0;const levels=['โรงเรียน','จังหวัด','ประเทศ','นานาชาติ'];if(skill<10+tier*20)return bad('ทักษะยังไม่ถึงเกณฑ์แข่งขันระดับ'+levels[tier]);const chance=nextRng(hashSeed(s.seed+':competition:'+m.name+':'+year)).value;const score=skill*.75+getEffectiveStat(s,'health')*.1+chance*15-tier*5;const result=score>=65?'ชนะเลิศ':score>=45?'ได้รับรางวัล':'เข้าร่วม';if(score>=65)m.level=Math.min(3,tier+1);(s.player.achievements??=[]).push({month:s.simulationMonth,name:'การแข่งขันชมรม'+m.name+' ระดับ'+levels[tier],skillId,result});delta('stress',4);delta('happiness',score>=65?8:2);msg=result+' การแข่งขันชมรม'+m.name+' ระดับ'+levels[tier];break;}
 case 'NURSE':if(!e)return bad('ไม่ได้เรียน');delta('health',3);msg='เข้าห้องพยาบาล';break;
 case 'DROPOUT':if(!e||age<15)return bad('ยังไม่สามารถลาออกจากการศึกษาภาคบังคับ');s.player.education.transcripts.push({programId:e.programId,completedMonth:s.simulationMonth,finalGpa:e.gpa,graduated:false});s.player.education.currentEnrollment=undefined;msg='ลาออกจากสถานศึกษา';break;
 case 'HOURS':{const hours=Number(targetId);if(!j||![32,40,48].includes(hours))return bad('ปรับชั่วโมงงานเอกชนได้เท่านั้น');j.hoursPerWeek=hours;msg='ปรับเวลาทำงาน '+hours+' ชั่วโมงต่อสัปดาห์';break;}
 case 'HR':if(!job||!r||r.contextId!==contextKey(s,false)||!['BOSS','COWORKER'].includes(r.contextRole??''))return bad('ไม่พบเพื่อนร่วมงานปัจจุบัน');if(r.affinity>=45)return bad('ยังไม่มีความขัดแย้งที่ต้องขอคำปรึกษา');bond(3);delta('stress',-5);msg='ขอคำปรึกษาฝ่ายบุคคลเพื่อแก้ความขัดแย้งกับ '+r.name;break;
 case 'RETIRE':if(age<55||!j)return bad('ยังไม่ถึงวัยเกษียณงานเอกชน');s.player.workHistory.push({title:j.careerId,organization:j.companyName,startedMonth:j.startedMonth,endedMonth:s.simulationMonth,endReason:'RETIRED'});s.player.employment=undefined;msg='เกษียณจากงาน';break;
 case 'CAREER_PRACTICE':if(!job)return bad('ไม่มีงาน');job.performanceScore=clampStat(job.performanceScore+5);delta('stress',3);msg='ฝึกทักษะเฉพาะงานและเพิ่มผลงาน';break;
 case 'ALL_TIME':for(const n of s.social.relationships.filter(n=>n.alive&&isPersonalContact(n))){n.affinity=Math.min(100,n.affinity+2);n.memories.unshift('ใช้เวลาร่วมกัน');}delta('happiness',3);msg='ใช้เวลากับคนใกล้ชิด';break;
 case 'PRANK':case 'RUMOR':case 'SPEND_TIME':{
 if(!r||!['FRIEND','COLLEAGUE'].includes(r.relation)||age<6)return bad('กิจกรรมสำหรับคนรู้จักและเพื่อน');
 const roll=nextRng(s.rngStates.npc);s.rngStates.npc=roll.nextState;
 if(action==='SPEND_TIME'){bond(6);delta('happiness',3);msg='ใช้เวลากับ '+r.name;}
 else if(action==='PRANK'){const amused=roll.value<Math.max(.1,Math.min(.85,.35+r.affinity*.005));bond(amused?4:-7);msg=r.name+(amused?' ขำกับมุกแกล้งของคุณ':' ไม่ชอบที่ถูกแกล้ง');}
 else{bond(-10);delta('stress',3);msg='ปล่อยข่าวลือเกี่ยวกับ '+r.name+' ทำให้ความสัมพันธ์แย่ลง';if(job&&r.contextId===contextKey(s,false))job.performanceScore=clampStat(job.performanceScore-3);}
 break;}
 case 'COMPLIMENT':case 'ARGUE':case 'GIFT':case 'GIVE_MONEY':case 'MOVIE':case 'ANNIVERSARY':case 'COUNSEL':case 'ASK_BIKE':{
 if(!r||r.relation==='PET')return bad('ไม่พบคนที่เหมาะสม');
 if(['ANNIVERSARY','COUNSEL'].includes(action)&&!['PARTNER','SPOUSE'].includes(r.relation))return bad('สำหรับคู่รักเท่านั้น');
 if(action==='ASK_BIKE'){if(age<6||age>=18||!isGuardian(r))return bad('ต้องขอผู้ปกครอง');const b=ASSET_OFFERS.find(a=>a.id==='bike')!;if(r.affinity<50||!householdSpend(s,b.priceSatang)){msg='ผู้ปกครองยังไม่อนุญาต';break;}acquireAsset(s,b,'bike-gift-'+s.revision,'GIFT');msg='ได้รับจักรยานจาก '+r.name;break;}
 const costs:Record<string,number>={GIFT:50000,GIVE_MONEY:50000,MOVIE:30000,ANNIVERSARY:80000,COUNSEL:120000};if(costs[action]&&!pay(costs[action]))return bad('เงินไม่พอ');
 if(action==='GIVE_MONEY')receiveNpcAid(s,r.personId,50000);
 bond(action==='ARGUE'?-12:action==='COUNSEL'?9:action==='COMPLIMENT'?4:6);delta('happiness',action==='ARGUE'?-4:3);msg=({COMPLIMENT:'ชมเชย',ARGUE:'ทะเลาะกับ',GIFT:'ให้ของขวัญ',GIVE_MONEY:'ให้เงิน',MOVIE:'ดูหนังกับ',ANNIVERSARY:'ฉลองวันครบรอบกับ',COUNSEL:'ปรึกษาชีวิตคู่กับ'})[action]+' '+r.name;break;}
 default:return bad('ไม่พบกิจกรรม');
 }
 s.triggeredUniqueEvents.push(mark);if(r)rememberNpc(s,r,'INTERACTION',msg);s.timeline.unshift({id:'life-action-'+s.revision,month:s.simulationMonth,ageYears:age,type:'LIFE',title:msg,detail:''});return {ok:true,message:msg};
}
export function socialEncounter(s:GameState,remainingYearTicksAfter:number):PendingEventInstance|undefined{
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),m=s.simulationMonth;
 if(age<15||s.social.relationships.some(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation))||m-(s.eventCooldowns['context.romance']??-100)<36)return;
 const context=contextKey(s,true)??contextKey(s,false)??Object.keys(s.player.routines??{})[0];if(!context)return;
 const roll=nextRng(hashSeed(s.seed+':romance:'+m)).value;if(roll>.015+getEffectiveStat(s,'appearance')*.0007)return;
 const person=makePerson(s,'interest-'+m,'CLASSMATE',context,Math.max(age>=18?216:180,s.simulationMonth-s.player.birthMonth));person.contextRole=undefined;person.occupation=age<18?'นักเรียน':context.startsWith('school:')?'นักศึกษา':'พนักงานทั่วไป';person.affinity=65;if(!canDate(s,person))return;
 s.eventCooldowns['context.romance']=m;
 return {eventInstanceId:'interest-'+m,eventId:'context.romance',triggeredMonth:m,title:'มีคนสนใจคุณ',description:'คุณพบ '+person.name+' จากสถานที่ที่ไปเป็นประจำ และได้รับคำชวนไปทำความรู้จัก',personPreview:person,remainingYearTicksAfter,choices:[{id:'date',label:'ตกลงคบกัน',effects:{meetPerson:{...person,relation:'PARTNER',relationshipStartedMonth:m},logText:'เริ่มคบกับ '+person.name,statDeltas:{happiness:6}}},{id:'friend',label:'ทำความรู้จักกันก่อน',effects:{meetPerson:person,logText:'ได้รู้จัก '+person.name}},{id:'no',label:'ปฏิเสธอย่างสุภาพ',effects:{logText:'ปฏิเสธคำชวน'}}]};
}
