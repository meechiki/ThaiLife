import {describe,it,expect} from 'vitest';
import {npcUtilities,npcSupportBonus} from './npcUtility.ts';
import type {RelationshipEdge} from './types.ts';
const npc:RelationshipEdge={personId:'p',name:'P',relation:'MOTHER',ageMonths:400,affinity:80,memories:[],alive:true,personality:'SUPPORTIVE'};
describe('NPC utility',()=>{it('prefers support for supportive guardian',()=>{expect(npcUtilities(npc)[0].intent).toBe('SUPPORT');expect(npcSupportBonus(npc)).toBe(5)});it('ignores deceased NPCs and pets',()=>{expect(npcUtilities({...npc,alive:false})).toEqual([]);expect(npcUtilities({...npc,relation:'PET'})).toEqual([])});it('is deterministic and does not mutate',()=>{const before=JSON.stringify(npc);expect(npcUtilities(npc)).toEqual(npcUtilities(npc));expect(JSON.stringify(npc)).toBe(before)})});
