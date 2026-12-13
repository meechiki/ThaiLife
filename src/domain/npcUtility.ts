import type {RelationshipEdge} from './types.ts';
export type NpcIntent='CONNECT'|'SUPPORT'|'ADVICE'|'SPACE'|'RECONCILE';
/** Pure utility scoring; no external API, no mutation, deterministic ties. */
export function npcUtilities(n:RelationshipEdge):{intent:NpcIntent;score:number}[]{
 if(!n.alive||n.relation==='PET')return [];
 const bond=Math.max(0,Math.min(100,(n.affinity+100)/2));
 const health=Math.max(0,Math.min(100,n.health??80));
 const scores:{intent:NpcIntent;score:number}[]=[
 {intent:'CONNECT',score:bond*.7+(n.personality==='KIND'?15:0)},
 {intent:'SUPPORT',score:bond*.6+(n.personality==='SUPPORTIVE'?25:0)},
 {intent:'ADVICE',score:bond*.45+(n.personality==='STRICT'?30:0)},
 {intent:'SPACE',score:(100-health)*.5+(n.personality==='BUSY'?45:0)},
 {intent:'RECONCILE',score:n.affinity<0?35+Math.abs(n.affinity)*.4:0}
 ];
 return scores.sort((a,b)=>b.score-a.score);
}
export function npcSupportBonus(n:RelationshipEdge){const intent=npcUtilities(n)[0]?.intent;return intent==='SUPPORT'?5:intent==='SPACE'?-5:0;}
