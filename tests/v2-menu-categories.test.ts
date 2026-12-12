import {describe,it,expect} from 'vitest';
import {belongsTo} from '../src/ui/components/PeopleHub.tsx';
import type {RelationshipEdge} from '../src/domain/types.ts';
const person:RelationshipEdge={personId:'test',name:'test',relation:'FATHER',ageMonths:400,affinity:70,memories:[],alive:true};
describe('relationship categories',()=>{
 it('separates living relatives from deceased records',()=>{
 expect(belongsTo(person,'father')).toBe(true);
 expect(belongsTo(person,'dead')).toBe(false);
 expect(belongsTo({...person,alive:false},'father')).toBe(false);
 expect(belongsTo({...person,alive:false},'dead')).toBe(true);
 });
 it('recognizes spouse, child, grandchild and ex-partner',()=>{
 expect(belongsTo({...person,relation:'SPOUSE'},'partner')).toBe(true);
 expect(belongsTo({...person,relation:'CHILD'},'child')).toBe(true);
 expect(belongsTo({...person,relation:'GRANDCHILD'},'grandchild')).toBe(true);
 expect(belongsTo({...person,relation:'EX_PARTNER'},'ex')).toBe(true);
 });
});
