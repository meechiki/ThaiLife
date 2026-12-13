import type {GameState,EventDefinition} from './types.ts';
export function randomEventAllowed(s:GameState){
 const age=Math.floor((s.simulationMonth-s.player.birthMonth)/12),start=s.player.birthMonth+age*12;
 const months=Object.entries(s.eventCooldowns).filter(([id,m])=>id.startsWith('evt.')&&m>=start&&m<=s.simulationMonth).map(([,m])=>m);
 return months.length<(age<6?1:3)&&months.every(m=>s.simulationMonth-m>=2);
}
export function eventWeight(s:GameState,e:EventDefinition){
 const last=s.eventCooldowns[e.id];return Math.max(0,e.weight)*(last===undefined?1.8:Math.min(1.0,.10+(s.simulationMonth-last)/240));
}
export function meaningfulChoice(e:EventDefinition){return e.choices.some(c=>Object.keys(c.effects).some(k=>k!=='logText'&&c.effects[k as keyof typeof c.effects]!==undefined));}

export type EventPriority='IMPORTANT'|'DECISION'|'JOURNAL';
export function eventPriority(id:string):EventPriority{
 if(['evt.dynamic.npc-birthday','evt.dynamic.reunion','evt.dynamic.sport'].includes(id))return 'JOURNAL';
 if(id==='evt.dynamic.funeral'||id==='evt.dynamic.wedding'||id.includes('milestone')||id.startsWith('school.')||id.startsWith('driving')||id.startsWith('evt.special-career-')||id.startsWith('evt.career-milestone-'))return 'IMPORTANT';
 return 'DECISION';
}
