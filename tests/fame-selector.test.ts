import {describe,it,expect} from 'vitest';
import {fameSummary} from '../src/domain/fame.ts';
import type {GameState} from '../src/domain/types.ts';
const state=(player:unknown)=>({player} as GameState);
describe('shared fame selector',()=>{
 it('supports old saves',()=>expect(fameSummary(state({})).fame).toBe(0));
 it('recognizes a special contract',()=>expect(fameSummary(state({employment:{specialContract:{}}})).fame).toBe(10));
 it('uses active followers only and caps fame',()=>{expect(fameSummary(state({creator:{x:{followers:5000000,inactive:true}}})).fame).toBe(0);expect(fameSummary(state({creator:{x:{followers:9000000}}})).fame).toBe(100);});
 it('does not mutate the save',()=>{const s=state({specialFame:{sport:45}});const before=JSON.stringify(s);expect(fameSummary(s).tier).toBe('คนดังระดับประเทศ');expect(JSON.stringify(s)).toBe(before);});
});
