import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {advanceCore,statDetails} from '../src/domain/coreStats.ts';
import type {RelationshipEdge} from '../src/domain/types.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'confirmed-bonds',provinces:THAI_PROVINCES});s.simulationMonth=s.player.birthMonth+25*12;s.social.relationships=[];return s;};
const edge=(personId:string,relation:RelationshipEdge['relation'],affinity:number,friendshipConfirmed?:boolean):RelationshipEdge=>({personId,name:personId,relation,affinity,friendshipConfirmed,ageMonths:300,memories:[],alive:true});
describe('happiness relationship context',()=>{
 it('excludes unconfirmed contacts but preserves legacy friends and confirmed colleagues',()=>{
 const s=make();s.social.relationships=[edge('legacy','FRIEND',80),edge('new','FRIEND',0,false),edge('work','COLLEAGUE',0),edge('close','COLLEAGUE',60,true)];
 expect(statDetails(s,'happiness').find(x=>x.label==='ความสัมพันธ์')?.value).toBe(70);
 });
 it('does not let unconfirmed contacts change annual happiness',()=>{
 const a=make(),b=make();a.social.relationships=[edge('family','SIBLING',90)];b.social.relationships=[...a.social.relationships,edge('work','COLLEAGUE',0),edge('new','FRIEND',0,false)];
 advanceCore(a);advanceCore(b);expect(b.player.stats.primary.happiness.base).toBe(a.player.stats.primary.happiness.base);
 });
});
