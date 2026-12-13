import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {parentHobbyOfferAllowed} from '../src/simulation/coreEvents.ts';

describe('parent hobby offer pacing',()=>{
 const make=()=>{const s=createNewHardcoreLife({seed:'parent-hobby-test',provinces:THAI_PROVINCES});s.simulationMonth=s.player.birthMonth+120;return s;};
 it('keeps offers rare and deterministic across seeds',()=>{const s=make();let count=0;for(let i=0;i<3000;i++){s.seed='hobby-probability-'+i;if(parentHobbyOfferAllowed(s))count++;}expect(count).toBeGreaterThan(3);expect(count).toBeLessThan(45);});
 it('never repeats after a previous offer and respects any active hobby routine',()=>{const s=make();let found=false;for(let i=0;i<3000;i++){s.seed='hobby-eligible-'+i;if(parentHobbyOfferAllowed(s)){found=true;break;}}expect(found).toBe(true);s.eventCooldowns['core.parent_hobby']=s.simulationMonth-47;expect(parentHobbyOfferAllowed(s)).toBe(false);s.eventCooldowns['core.parent_hobby']=s.simulationMonth-96;expect(parentHobbyOfferAllowed(s)).toBe(false);delete s.eventCooldowns['core.parent_hobby'];expect(parentHobbyOfferAllowed(s)).toBe(true);s.player.routines={'act.judo':{activityId:'act.judo',days:1,minutes:60,familyPaid:false,startedMonth:s.simulationMonth}};expect(parentHobbyOfferAllowed(s)).toBe(false);s.player.routines['act.judo'].days=0;expect(parentHobbyOfferAllowed(s)).toBe(true);});
 it('does not offer hobbies outside childhood',()=>{const s=make();for(const age of [5,18]){s.simulationMonth=s.player.birthMonth+age*12;for(let i=0;i<100;i++){s.seed='hobby-age-'+i;expect(parentHobbyOfferAllowed(s)).toBe(false);}}});
});
