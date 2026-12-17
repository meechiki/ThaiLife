import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {governmentRecruitmentAction,promotionExamStatus} from '../src/domain/govRecruitment.ts';
import {GOV_RANK_TREES} from '../src/content/government.ts';
function fixture(){const s=createNewHardcoreLife({seed:'internal-promotion',provinces:THAI_PROVINCES,startingAgeYears:25});const r=GOV_RANK_TREES['tree.civil_general'][0];s.player.govService={rankTreeId:'tree.civil_general',branch:'CIVIL',track:'CIVIL_GENERAL',agencyId:'test',agencyName:'test',rankIndex:0,rankId:r.id,rankName:r.nameTh,positionTitle:'test',joinedMonth:s.simulationMonth-48,monthsInRank:48,totalServiceMonths:48,baseSalarySatang:r.baseSalarySatang,positionAllowanceSatang:r.allowanceSatang,performanceScore:100,disciplinaryPoints:0};return s;}
describe('internal promotion exam',()=>{
 it('rejects without service or required tenure',()=>{const s=fixture();s.player.govService!.monthsInRank=0;expect(governmentRecruitmentAction(s,'GOV_PROMOTION').ok).toBe(false);s.player.govService=undefined;expect(promotionExamStatus(s).ready).toBe(false);});
 it('records a single attempt and preserves service history',()=>{const s=fixture(),g=s.player.govService!,status=promotionExamStatus(s);expect(status.ready).toBe(true);expect(governmentRecruitmentAction(s,'GOV_PROMOTION').ok).toBe(true);expect(s.triggeredUniqueEvents).toContain(status.marker);expect(g.totalServiceMonths).toBe(48);expect(governmentRecruitmentAction(s,'GOV_PROMOTION').ok).toBe(false);if(g.rankIndex===1){expect(g.monthsInRank).toBe(0);expect(g.baseSalarySatang).toBe(GOV_RANK_TREES['tree.civil_general'][1].baseSalarySatang);}});
});
