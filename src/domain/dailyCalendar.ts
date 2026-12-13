import {getCalendarFromSimulationMonth} from './time.ts';
import {hashSeed,nextRng} from './rng.ts';
import type {GameState,RelationshipEdge} from './types.ts';
export interface CalendarOccasion {day:number;id:string;label:string;simulated?:boolean}
const fixed:Record<number,CalendarOccasion[]>={0:[{day:1,id:'newyear',label:'วันปีใหม่'}],1:[{day:14,id:'valentine',label:'วาเลนไทน์'}],3:[{day:13,id:'songkran',label:'สงกรานต์'},{day:14,id:'family',label:'วันครอบครัว'},{day:15,id:'songkran-end',label:'สงกรานต์'}],7:[{day:12,id:'mother',label:'วันแม่'}],11:[{day:5,id:'father',label:'วันพ่อ'},{day:31,id:'nye',label:'ส่งท้ายปี'}]};
export function monthDays(month:number){const c=getCalendarFromSimulationMonth(month);return new Date(Date.UTC(c.buddhistYear-543,c.monthIndex+1,0)).getUTCDate();}
export function firstWeekday(month:number){const c=getCalendarFromSimulationMonth(month);return new Date(Date.UTC(c.buddhistYear-543,c.monthIndex,1)).getUTCDay();}
export function simulatedBirthdayDay(seed:string,personId:string){return 1+Math.floor(nextRng(hashSeed(seed+':birthday-day:'+personId)).value*28);}
export function monthOccasions(month:number):CalendarOccasion[]{
 const c=getCalendarFromSimulationMonth(month),events=(fixed[c.monthIndex]??[]).map(e=>({...e}));
 // Thai lunar calendar rules are not implemented; use a clearly marked full-moon estimate for gameplay.
 if(c.monthIndex===10){const fullMoon=Date.UTC(2000,0,21,4,40),period=29.530588853*86400000,nov=Date.UTC(c.buddhistYear-543,10,1),mid=nov+14*86400000,n=Math.round((mid-fullMoon)/period),estimate=new Date(fullMoon+n*period+7*3600000);events.push({day:Math.max(1,Math.min(monthDays(month),Math.floor((estimate.getTime()-nov)/86400000)+1)),id:'loy',label:'ลอยกระทง (วันจำลอง)',simulated:true});}
 return events.sort((a,b)=>a.day-b.day);
}
export function calendarEntries(s:GameState,month=s.simulationMonth):CalendarOccasion[]{
 const entries=monthOccasions(month),idx=((month%12)+12)%12,birthIdx=((s.player.birthMonth%12)+12)%12;
 if(idx===birthIdx&&month>=s.player.birthMonth)entries.push({day:simulatedBirthdayDay(s.seed,s.playerId),id:'player-birthday',label:'วันเกิดของคุณ (วันจำลอง)',simulated:true});
 const current=s.simulationMonth;
 for(const r of s.social.relationships){if(!r.alive||r.relation==='PET'||r.affinity<50)continue;const birth=current-r.ageMonths;if(month<birth||((birth%12)+12)%12!==idx)continue;entries.push({day:simulatedBirthdayDay(s.seed,r.personId),id:'birthday:'+r.personId,label:'วันเกิด '+r.name+' (วันจำลอง)',simulated:true});}
 return entries.sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id));
}
export function eventCalendarDay(s:GameState,eventId:string,person?:RelationshipEdge){
 if(eventId==='evt.dynamic.birthday')return simulatedBirthdayDay(s.seed,s.playerId);
 if(eventId==='evt.dynamic.npc-birthday'&&person)return simulatedBirthdayDay(s.seed,person.personId);
 if(eventId.startsWith('evt.dynamic.festival.'))return monthOccasions(s.simulationMonth)[0]?.day;
 return undefined;
}
