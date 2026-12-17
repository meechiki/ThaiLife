import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {governmentRecruitmentAction,promotionExamStatus,officerExamStatus} from '../src/domain/govRecruitment.ts';
import {GOV_RANK_TREES} from '../src/content/government.ts';
function fixture(){const s=createNewHardcoreLife({seed:'internal-promotion',provinces:THAI_PROVINCES,startingAgeYears:25});const r=GOV_RANK_TREES['tree.civil_general'][0];s.player.govService={rankTreeId:'tree.civil_general',branch:'CIVIL',track:'CIVIL_GENERAL',agencyId:'test',agencyName:'test',rankIndex:0,rankId:r.id,rankName:r.nameTh,positionTitle:'test',joinedMonth:s.simulationMonth-48,monthsInRank:48,totalServiceMonths:48,baseSalarySatang:r.baseSalarySatang,positionAllowanceSatang:r.allowanceSatang,performanceScore:100,disciplinaryPoints:0};return s;}
describe('internal promotion exam',()=>{
 it('rejects without service or required tenure',()=>{const s=fixture();s.player.govService!.monthsInRank=0;expect(governmentRecruitmentAction(s,'GOV_PROMOTION').ok).toBe(false);s.player.govService=undefined;expect(promotionExamStatus(s).ready).toBe(false);});
 it('records a single attempt and preserves service history',()=>{const s=fixture(),g=s.player.govService!,status=promotionExamStatus(s);expect(status.ready).toBe(true);expect(governmentRecruitmentAction(s,'GOV_PROMOTION').ok).toBe(true);expect(s.triggeredUniqueEvents).toContain(status.marker);expect(g.totalServiceMonths).toBe(48);expect(governmentRecruitmentAction(s,'GOV_PROMOTION').ok).toBe(false);if(g.rankIndex===1){expect(g.monthsInRank).toBe(0);expect(g.baseSalarySatang).toBe(GOV_RANK_TREES['tree.civil_general'][1].baseSalarySatang);}});
});

describe('internal officer exam',()=>{
 it('rejects civil service and insufficient qualifications without consuming an attempt',()=>{const s=fixture();expect(officerExamStatus(s).ready).toBe(false);const g=s.player.govService!;g.branch='MILITARY';g.track='NON_COMMISSIONED';g.rankTreeId='tree.army_nco';g.totalServiceMonths=0;const before=s.triggeredUniqueEvents.length;expect(governmentRecruitmentAction(s,'GOV_OFFICER_EXAM').ok).toBe(false);expect(s.triggeredUniqueEvents.length).toBe(before);});
 it('selects the correct officer ladder for each service',()=>{for(const [nco,officer] of [['army','army'],['navy','navy'],['air','air'],['police','police']]){const s=fixture(),g=s.player.govService!;g.branch=nco==='police'?'POLICE':'MILITARY';g.track='NON_COMMISSIONED';g.rankTreeId='tree.'+nco+'_nco';expect(officerExamStatus(s).treeId).toBe('tree.'+officer+'_officer');}});
});

describe('officer exam outcomes',()=>{
 it('promotes qualified candidates in every service without losing tenure or base pay',()=>{
  for(const service of ['army','navy','air','police']){
   const s=fixture(),g=s.player.govService!;
   g.branch=service==='police'?'POLICE':'MILITARY';g.track='NON_COMMISSIONED';g.rankTreeId='tree.'+service+'_nco';
   s.player.education.completedDegreeIds.push('edu.bachelor_gov');
   for(const stat of [...Object.values(s.player.stats.primary),...Object.values(s.player.stats.secondary)]){stat.base=100;stat.modifier=0;}
   const joined=g.joinedMonth, salary=g.baseSalarySatang,status=officerExamStatus(s);
   expect(status.ready,status.reason).toBe(true);
   expect(governmentRecruitmentAction(s,'GOV_OFFICER_EXAM').ok).toBe(true);
   expect(g.track).toBe('COMMISSIONED');expect(g.rankTreeId).toBe(status.treeId);expect(g.rankId).toBe(status.next!.id);
   expect(g.joinedMonth).toBe(joined);expect(g.totalServiceMonths).toBe(48);expect(g.monthsInRank).toBe(0);
   expect(g.baseSalarySatang).toBeGreaterThanOrEqual(salary);
   expect(s.triggeredUniqueEvents).toContain(status.marker);
   expect(governmentRecruitmentAction(s,'GOV_OFFICER_EXAM').ok).toBe(false);
  }
 });
});
