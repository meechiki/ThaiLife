import { hashSeed, nextRng } from './rng.ts';
import type { GameState } from './types.ts';
export const MAX_SKILL_XP=5000;
export const XP_PER_LEVEL=50;
export function skillProgress(xp:number):number {return Math.max(0,Math.min(1,xp/MAX_SKILL_XP));}
// Deterministic aptitude fixed for each life; does not consume simulation RNG or need migration.
export function skillTalent(state:GameState,skillId:string):number {
 const individual=nextRng(hashSeed(state.seed+':talent:'+skillId)).value;
 const innate=Math.max(0,Math.min(100,state.player.stats.hidden.naturalTalent))/100;
 return individual*0.8+innate*0.2;
}
export function talentMultiplier(state:GameState,skillId:string):number {return 0.7+skillTalent(state,skillId)*0.8;}
export function discoveryText(state:GameState,skillId:string,name:string):string {
 const t=skillTalent(state,skillId);
 return t>=0.75?'ฉันลอง '+name+' ครั้งแรก รู้สึกว่าถนัดและเรียนรู้ได้เป็นธรรมชาติ':t>=0.45?'ฉันลอง '+name+' ครั้งแรก รู้สึกสนุกและอยากฝึกต่อ':'ฉันลอง '+name+' ครั้งแรก ยังไม่ค่อยเข้ามือ แต่คิดว่าน่าจะพัฒนาได้ด้วยการฝึกฝน';
}
