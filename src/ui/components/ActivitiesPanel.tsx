import { useState } from 'react';
import { ACTIVITIES, activityEffectMultiplier, isActivityHardLimited } from '../../content/activities.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { ActivityDefinition, GameState } from '../../domain/types.ts';
import { SkillIcon,skillName } from './SkillProgress.tsx';
interface ActivitiesPanelProps {state:GameState;busy?:boolean;initialGroup?:string;onApplyActivity:(activityId:string)=>void}
const groups=[{id:'LEARN',name:'เรียนและทักษะ',icon:'📚',categories:['EDUCATION','SKILL']},{id:'SPORTS',name:'กีฬา',icon:'⚽',categories:['SPORTS']},{id:'MUSIC',name:'ดนตรี',icon:'🎵',categories:['MUSIC_ART']},{id:'ART',name:'ศิลปะและพักผ่อน',icon:'🎨',categories:['MUSIC_ART']},{id:'WORK',name:'งานเสริม',icon:'💼',categories:['WORK']},{id:'HEALTH',name:'สุขภาพ',icon:'♥',categories:['HEALTH']},{id:'SOCIAL',name:'สังคม',icon:'🤝',categories:['SOCIAL','LEISURE']}] as const;
const musicIds=['skill.drums','skill.guitar','skill.bass','skill.singing','skill.piano','skill.violin'];
const order=(a:ActivityDefinition)=>musicIds.indexOf(a.skillXp?.skillId??'');
const simpleIcons:Record<string,string>={'act.rest':'🛏️','act.clinic':'🏥','act.part_time':'💼','act.socialize':'💬','act.volunteer':'🤝','act.watch_movie':'🎬'};
export function ActivitiesPanel({state,onApplyActivity,busy=false,initialGroup}:ActivitiesPanelProps){
 const [group,setGroup]=useState<string|null>(initialGroup??null);
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const selected=groups.find(g=>g.id===group);
 const injured=state.player.health.conditions.some(c=>c.blocksPhysicalActivities);
 const available=ACTIVITIES.filter(a=>a.category!=='WORK'&&age>=a.minAgeYears&&age<=a.maxAgeYears);
 const matches=(a:ActivityDefinition,g:typeof groups[number])=>g.id==='MUSIC'?musicIds.includes(a.skillXp?.skillId??''):g.id==='ART'?a.category==='MUSIC_ART'&&!musicIds.includes(a.skillXp?.skillId??''):(g.categories as readonly string[]).includes(a.category);
 const items=selected?available.filter(a=>matches(a,selected)).sort((a,b)=>selected.id==='MUSIC'?order(a)-order(b):0):[];
 return <section className="pixel-card p-3 sm:p-4 space-y-3">
 {selected?<><div className="flex items-center gap-3"><button className="pixel-btn px-3" onClick={()=>setGroup(null)}>‹ กลับ</button><h2 className="font-bold">{selected.name}</h2></div><div className="activity-grid">{items.map(a=>{
 const count=state.player.activityCountsThisMonth[a.id]??0;
 const multiplier=activityEffectMultiplier(a,count);
 const limited=multiplier===0&&isActivityHardLimited(a);
 const noMoney=multiplier>0&&state.finance.cashSatang<a.costSatang;
 const blocked=busy||state.phase!=='ACTIVE'||limited||noMoney||Boolean(a.blocksWhenInjured&&injured);
 const reason=limited?'ครบเดือนนี้':noMoney?'เงินไม่พอ':a.blocksWhenInjured&&injured?'บาดเจ็บ':'';
 const name=a.skillXp?skillName(a.skillXp.skillId):a.nameTh;
 return <button key={a.id} className="activity-tile" disabled={blocked} onClick={()=>onApplyActivity(a.id)} aria-label={name} title={reason||name}>
 {a.skillXp?<SkillIcon id={a.skillXp.skillId}/>:<span className="skill-icon" aria-hidden="true">{simpleIcons[a.id]??'✦'}</span>}<span className="font-semibold text-sm">{name}</span>{reason?<span className="text-xs text-[var(--danger)]">{reason}</span>:multiplier>0&&a.costSatang>0?<span className="text-xs text-[var(--text-muted)]">{formatThb(a.costSatang)}</span>:null}</button>;
 })}</div>{items.length===0&&<p className="text-sm">ยังไม่มีกิจกรรมในช่วงวัยนี้</p>}</>:<><h2 className="font-bold">กิจกรรม</h2><div className="activity-grid">{groups.filter(g=>available.some(a=>matches(a,g))).map(g=><button key={g.id} className="activity-tile" onClick={()=>setGroup(g.id)}><span className="skill-icon" aria-hidden="true">{g.icon}</span><span className="font-semibold text-sm">{g.name}</span></button>)}</div></>}
 </section>;
}
