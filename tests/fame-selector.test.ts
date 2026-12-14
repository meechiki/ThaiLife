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

import {creatorRecentlyActive,monthlyCreatorFollowers} from '../src/domain/creator.ts';
describe('creator inactivity',()=>{
 it('uses exact months',()=>{const a={posts:1,lastPostYear:20,lastPostMonth:240};expect(creatorRecentlyActive(a,246,0)).toBe(true);expect(creatorRecentlyActive(a,247,0)).toBe(false);});
 it('preserves legacy window',()=>expect(creatorRecentlyActive({posts:1,lastPostYear:20},252,0)).toBe(true));
 it('decays small accounts without negative counts',()=>{expect(monthlyCreatorFollowers(1,false,0)).toBe(0);expect(monthlyCreatorFollowers(0,false,1)).toBe(0);});
 it('reduces social fame',()=>{const followers=monthlyCreatorFollowers(5000000,false,.5);expect(fameSummary(state({creator:{x:{followers}}})).fame).toBeLessThan(100);expect(monthlyCreatorFollowers(1000,true,1)).toBe(1015);});
});
