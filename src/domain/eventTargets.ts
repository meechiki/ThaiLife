import type {GameState,EventDefinition,PendingEventInstance,RelationshipEdge} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {contextKey} from './lifeContext.ts';
const roles:Record<NonNullable<EventDefinition['targetRole']>,RelationshipEdge['relation'][]>={
 PARENT:['FATHER','MOTHER'],FRIEND:['FRIEND'],PARTNER:['PARTNER','SPOUSE'],CHILD:['CHILD'],PET:['PET'],BOSS:['COLLEAGUE'],TEACHER:['COLLEAGUE'],COWORKER:['COLLEAGUE']};
export function eventTarget(s:GameState,e:EventDefinition){
 if(!e.targetRole)return undefined;
 const role=e.targetRole;
 const candidates=s.social.relationships.filter(r=>r.alive&&roles[role].includes(r.relation)&&
 (role==='CHILD'?r.ageMonths<216:role==='BOSS'||role==='COWORKER'||role==='TEACHER'?r.contextRole===role&&r.contextId===contextKey(s,role==='TEACHER'):true)).sort((a,b)=>a.personId.localeCompare(b.personId));
 if(!candidates.length)return undefined;
 return candidates[Math.floor(nextRng(hashSeed(s.seed+':target:'+e.id+':'+s.simulationMonth)).value*candidates.length)];
}
export function materializeEvent(s:GameState,e:EventDefinition,remainingYearTicksAfter:number):PendingEventInstance{
 const target=eventTarget(s,e),name=target?.name??'คนใกล้ชิด',replace=(v:string)=>v.replaceAll('{คน}',name);
 return {eventInstanceId:'evti-'+s.simulationMonth+'-'+e.id,eventId:e.id,triggeredMonth:s.simulationMonth,title:replace(e.title),description:replace(e.description),remainingYearTicksAfter,
 choices:e.choices.map(c=>({...c,label:replace(c.label),effects:{...c.effects,logText:replace(c.effects.logText),...(target?{relationshipChange:{personId:target.personId,delta:c.effects.targetAffinity??0}}:{})}}))};
}
