import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {assetOffers,PROPERTY} from '../src/domain/assetInventory.ts';
describe('expanded housing market',()=>{
 it('preserves existing offers and adds affordable and family options with unique stable IDs',()=>{
  const s=createNewHardcoreLife({seed:'housing-v18',provinces:THAI_PROVINCES});
  const offers=assetOffers(s).filter(a=>PROPERTY.includes(a.kind));
  const ids=offers.map(a=>a.id);
  expect(new Set(ids).size).toBe(ids.length);
  for(const suffix of ['budget-home','studio','villa','penthouse','mansion','studio-used','town-used','condo-two','garden-house','home-office','land-small','land-large']){
   expect(ids.some(id=>id.endsWith(':'+suffix))).toBe(true);
  }
  expect(assetOffers(s).filter(a=>PROPERTY.includes(a.kind)).map(a=>a.id)).toEqual(ids);
 });
});
