import type {GameState,GameCommand} from './types.ts';
import {getAgeInYears} from './time.ts';
import {getEffectiveStat} from './invariants.ts';
import {nextRng,hashSeed} from './rng.ts';
import {recordLedgerTransaction} from './money.ts';
export const PLATFORMS=['tiktok','facebook','instagram'] as const;
export function creatorAction(s:GameState,c:Extract<GameCommand,{type:'CREATOR_ACTION'}>){
 const age=getAgeInYears(s.simulationMonth,s.player.birthMonth);
 if(age<13||!(PLATFORMS as readonly string[]).includes(c.platform))return {ok:false,message:'อายุหรือแพลตฟอร์มไม่ถูกต้อง'};
 const accounts=s.player.creator??(s.player.creator={});const year=Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 if(c.action==='CREATE'){if(accounts[c.platform])return {ok:false,message:'มีบัญชีอยู่แล้ว'};accounts[c.platform]={followers:0,posts:0,lastPostYear:-1,incomeSatang:0};return {ok:true,message:'สร้างบัญชีสำเร็จ'};}
 if(c.action!=='POST')return {ok:false,message:'คำสั่งไม่ถูกต้อง'};
 const a=accounts[c.platform];if(!a)return {ok:false,message:'ยังไม่มีบัญชี'};if(a.lastPostYear===year)return {ok:false,message:'ปีนี้โพสต์ไปแล้ว'};
 const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;const gained=Math.floor((10+getEffectiveStat(s,'appearance')+getEffectiveStat(s,'communication'))*(.2+r.value*2));a.followers+=gained;a.posts++;a.lastPostYear=year;
 s.timeline.unshift({id:'creator-'+c.commandId,month:s.simulationMonth,ageYears:age,type:'LIFE',title:'โพสต์บน '+c.platform,detail:'ผู้ติดตามเพิ่ม '+gained+' คน'});return {ok:true,message:'ผู้ติดตามเพิ่ม '+gained+' คน'};
}
export function advanceCreator(s:GameState){let seq=8900;for(const [id,a] of Object.entries(s.player.creator??{})){const r=nextRng(hashSeed(s.seed+':creator:'+id+':'+s.simulationMonth)).value;const active=Math.floor((s.simulationMonth-s.player.birthMonth)/12)-a.lastPostYear<=1;a.followers=Math.max(0,Math.round(a.followers*(active?1+r*.015:1-r*.025)));if(a.followers>=1000&&getAgeInYears(s.simulationMonth,s.player.birthMonth)>=18&&active){const income=Math.round(a.followers*(.5+r));a.incomeSatang+=income;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'FREELANCE',amountSatang:income,sourceId:id,description:'รายได้ครีเอเตอร์',txSeq:seq++});}}}
