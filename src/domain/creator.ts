import {fameSummary} from './fame.ts';
import type {GameState,GameCommand} from './types.ts';
import {getAgeInYears} from './time.ts';
import {getEffectiveStat} from './invariants.ts';
import {nextRng,hashSeed} from './rng.ts';
import {recordLedgerTransaction} from './money.ts';
export const PLATFORMS=['tiktok','facebook','instagram','youtube','twitch','podcast','soundcloud','x'] as const;
export const CREATOR_TOPICS={LIFE:'ชีวิตประจำวัน',TECH:'เทคโนโลยี',SPORT:'กีฬา',ART:'ศิลปะ',DANCE:'เต้น',MUSIC:'ดนตรี',GAME:'เกม',REVIEW:'รีวิว',STORY:'เล่าเรื่อง',EDUCATION:'ให้ความรู้'} as const;
export const CREATOR_FORMATS:Record<string,readonly (keyof typeof CREATOR_TOPICS)[]>={facebook:['LIFE','STORY','REVIEW','SPORT','TECH','ART'],instagram:['LIFE','ART','DANCE','MUSIC','REVIEW'],tiktok:['DANCE','LIFE','MUSIC','GAME','REVIEW','EDUCATION'],youtube:['GAME','TECH','EDUCATION','STORY','REVIEW','MUSIC','SPORT'],twitch:['GAME','STORY','MUSIC','SPORT'],podcast:['STORY','TECH','EDUCATION','LIFE'],soundcloud:['MUSIC','ART'],x:['LIFE','STORY','TECH','SPORT','ART']};
export function creatorAction(s:GameState,c:Extract<GameCommand,{type:'CREATOR_ACTION'}>){
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),month=s.simulationMonth;
 if(age<13||!(PLATFORMS as readonly string[]).includes(c.platform))return {ok:false,message:'อายุหรือแพลตฟอร์มไม่ถูกต้อง'};
 const accounts=s.player.creator??(s.player.creator={});const year=Math.floor((month-s.player.birthMonth)/12);
 const a=accounts[c.platform];
 if(c.action==='CREATE'){if(a&&!a.inactive)return {ok:false,message:'มีบัญชีอยู่แล้ว'};if(a){if(a.lastStatusMonth===month)return {ok:false,message:'เปิดบัญชีอีกครั้งได้เดือนถัดไป'};a.inactive=false;a.lastStatusMonth=month;a.lastResult='เปิดบัญชีอีกครั้งสำเร็จ';}else accounts[c.platform]={followers:0,posts:0,lastPostYear:-1,incomeSatang:0,lastResult:'สร้างบัญชีสำเร็จ'};return {ok:true,message:a?'เปิดบัญชีอีกครั้งสำเร็จ':'สร้างบัญชีสำเร็จ'};}
 if(!a||a.inactive)return {ok:false,message:'ยังไม่มีบัญชีที่เปิดใช้งาน'};
 const result=(message:string)=>{a.lastResult=message;return {ok:true,message};};
 if(c.action==='DEACTIVATE'){a.inactive=true;a.lastStatusMonth=month;delete a.sponsorUntil;return result('ปิดบัญชีชั่วคราว รายได้และสปอนเซอร์หยุดทำงาน');}
 if(c.action==='VERIFY'){if(a.verified||a.followers<10000||(a.reputation??50)<60)return {ok:false,message:'ต้องมีผู้ติดตาม 10,000 คนและชื่อเสียงบัญชีอย่างน้อย 60'};a.verified=true;return result('บัญชีได้รับเครื่องหมายยืนยันแล้ว');}
 if(c.action==='SPONSOR'){if(age<18||a.followers<5000||(a.sponsorUntil??0)>month)return {ok:false,message:'ยังไม่ผ่านเกณฑ์สปอนเซอร์'};a.sponsorUntil=month+6;return result('รับสัญญาสปอนเซอร์ 6 เดือน รายได้เข้ารายเดือนเมื่อบัญชีมีความเคลื่อนไหว');}
 if(c.action==='REPLY'){if(a.lastReplyMonth===month)return {ok:false,message:'เดือนนี้โต้ตอบไปแล้ว'};const [target,strategy]=String(c.topic??'').split('|');if(!['นักร้อง','นักแสดง','นักกีฬา','ครีเอเตอร์'].includes(target)||!['PRAISE','QUESTION','JOKE'].includes(strategy))return {ok:false,message:'ตัวเลือกไม่ถูกต้อง'};const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;a.lastReplyMonth=month;const skill=strategy==='PRAISE'?'communication':strategy==='QUESTION'?'intelligence':'creativity';const chance=.05+getEffectiveStat(s,skill)*.001+(a.verified ? .04 : 0);if(r.value<chance){const gained=Math.max(5,Math.round(20+a.followers*.015));a.followers+=gained;a.reputation=Math.min(100,(a.reputation??50)+2);return result(target+' จำลองตอบกลับคุณ! ผู้ติดตามเพิ่ม '+gained+' คน');}return result('ยังไม่มีการตอบกลับจาก'+target+'จำลอง');}
 if(c.action!=='POST')return {ok:false,message:'คำสั่งไม่ถูกต้อง'};
 if(a.lastPostMonth===month)return {ok:false,message:'เดือนนี้โพสต์ไปแล้ว'};
 const topics:Record<string,string>={LIFE:'communication',TECH:'technicalSkill',SPORT:'fitness',ART:'creativity',DANCE:'fitness',MUSIC:'creativity',GAME:'technicalSkill',REVIEW:'communication',STORY:'communication',EDUCATION:'technicalSkill'};
 const topic=c.topic??'LIFE';if(!topics[topic])return {ok:false,message:'ไม่พบประเภทเนื้อหา'};a.topic=topic;
 const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;const viral=r.value>.985,backlash=r.value<.025;const quality=getEffectiveStat(s,topics[topic] as 'communication'|'technicalSkill'|'fitness'|'creativity');const fit=(CREATOR_FORMATS[c.platform] as readonly string[]).includes(topic)?1.15:.85;const fameBoost=1+fameSummary(s).fame/100;const gained=backlash?-Math.floor(a.followers*.06):Math.floor((10+quality+getEffectiveStat(s,'communication'))*(.2+r.value*2)*(viral?12:1)*fit*(a.verified?1.1:1)*fameBoost);a.followers=Math.max(0,a.followers+gained);a.posts++;a.lastPostYear=year;a.lastPostMonth=month;a.reputation=Math.max(0,Math.min(100,(a.reputation??50)+(backlash?-10:viral?6:1)));
 const message=(viral?'โพสต์เป็นไวรัล! ':backlash?'กระแสตอบรับไม่ดี · ':'')+(gained<0?'ผู้ติดตามลดลง ':'ผู้ติดตามเพิ่ม ')+Math.abs(gained)+' คน';
 s.timeline.unshift({id:'creator-'+c.commandId,month,ageYears:age,type:'LIFE',title:'โพสต์บน '+c.platform,detail:message});return result(message);
}
export function creatorRecentlyActive(a:{posts:number;lastPostYear:number;lastPostMonth?:number},month:number,birthMonth:number){
 return a.posts>0&&(a.lastPostMonth===undefined?Math.floor((month-birthMonth)/12)-a.lastPostYear<=1:month-a.lastPostMonth>=0&&month-a.lastPostMonth<=6);
}
export function monthlyCreatorFollowers(followers:number,active:boolean,r:number){
 return active?Math.round(followers*(1+r*.015)):Math.max(0,followers-Math.max(1,Math.ceil(followers*(.005+r*.02))));
}
export function advanceCreator(s:GameState){let seq=8900;for(const [id,a] of Object.entries(s.player.creator??{})){if(a.inactive)continue;const r=nextRng(hashSeed(s.seed+':creator:'+id+':'+s.simulationMonth)).value;const active=creatorRecentlyActive(a,s.simulationMonth,s.player.birthMonth);a.followers=monthlyCreatorFollowers(a.followers,active,r);if(a.followers>=1000&&getAgeInYears(s.simulationMonth,s.player.birthMonth)>=18&&active){const income=Math.round(a.followers*(2+r*5)+((a.sponsorUntil??0)>s.simulationMonth?Math.min(3000000,a.followers*20):0));a.incomeSatang+=income;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'FREELANCE',amountSatang:income,sourceId:id,description:'รายได้ครีเอเตอร์',txSeq:seq++});}}}
