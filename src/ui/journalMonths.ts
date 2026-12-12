import type {GameState,TimelineEntry} from '../domain/types.ts';
import {getAgeInMonths,getAgeInYears,formatThaiDate} from '../domain/time.ts';
export type JournalMonth={from:number;to:number;entries:TimelineEntry[];current:boolean};
export function journalYears(s:GameState):{age:number;months:JournalMonth[]}[]{
 const now=s.simulationMonth,birth=s.player.birthMonth;
 const start=Math.max(birth,s.timeline.reduce((min,t)=>Math.min(min,t.month),now));
 const entries=new Map<number,TimelineEntry[]>();
 for(const item of [...s.timeline].reverse()){const list=entries.get(item.month)??[];list.push(item);entries.set(item.month,list);}
 const years:{age:number;months:JournalMonth[]}[]=[];
 for(let m=start;m<=now;m++){
  const age=getAgeInYears(m,birth),current=m===now,events=entries.get(m)??[];
  let y=years[years.length-1];if(!y||y.age!==age){y={age,months:[]};years.push(y);}
  const last=y.months[y.months.length-1];
  if(!events.length&&!current&&last&&!last.entries.length&&!last.current){last.to=m;}
  else y.months.push({from:m,to:m,entries:events,current});
 }
 return years;
}
export function exactAge(month:number,birth:number){const age=getAgeInMonths(month,birth);return Math.floor(age/12)+' ปี'+(age%12?' '+age%12+' เดือน':'');}
export function monthLabel(m:JournalMonth,birth:number){return m.from===m.to?'อายุ '+exactAge(m.from,birth)+' · '+formatThaiDate(m.from):'อายุ '+exactAge(m.from,birth)+' – '+exactAge(m.to,birth);}
