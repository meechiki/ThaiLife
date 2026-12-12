import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {scheduleLoad} from '../src/domain/careerLoad.ts';
import {settleCareerMonth} from '../src/simulation/careerEconomy.ts';
import {sortCareers} from '../src/domain/careerRecommendations.ts';
import {PRIVATE_CAREERS} from '../src/content/careers.ts';
import type {GameState,CareerAction} from '../src/domain/types.ts';
const create=(age:number)=>createNewHardcoreLife({seed:'career-v3',provinces:THAI_PROVINCES,startingAgeYears:age});
const command=(s:GameState,action:CareerAction,targetId?:string)=>executeCommand(s,{type:'CAREER_ACTION',actorId:s.playerId,commandId:action+s.revision,expectedRevision:s.revision,action,targetId});
describe('career v3',()=>{
 it('prevents underage part time and books wages once a month',()=>{
  expect(command(create(14),'START_PARTTIME','cafe').ok).toBe(false);
  const r=command(create(15),'START_PARTTIME','cafe');expect(r.ok).toBe(true);if(!r.ok)return;
  expect(scheduleLoad(r.state).part).toBe(12);
  expect(command(r.state,'START_PARTTIME','admin').ok).toBe(false);
  const before=r.state.finance.cashSatang;r.state.simulationMonth++;settleCareerMonth(r.state,[]);
  expect(r.state.finance.cashSatang).toBeGreaterThan(before);
 });
 it('uses the same capped youth working hours as the wage calculation',()=>{
   const r=command(create(16),'START_PARTTIME','admin');expect(r.ok).toBe(true);if(r.ok)expect(scheduleLoad(r.state).part).toBe(12);
   const a=command(create(20),'START_PARTTIME','admin');expect(a.ok).toBe(true);if(a.ok)expect(scheduleLoad(a.state).part).toBe(20);
 });
 it('freelance project requires time and cannot be accepted twice',()=>{
  const s=create(20);const r=command(s,'ACCEPT_FREELANCE','dogwalk');expect(r.ok).toBe(true);if(!r.ok)return;
  expect(r.state.finance.cashSatang).toBe(s.finance.cashSatang);expect(command(r.state,'ACCEPT_FREELANCE','petsit').ok).toBe(false);
  r.state.simulationMonth++;settleCareerMonth(r.state,[]);expect(r.state.player.careerExtras?.freelance).toBeUndefined();
 });
 it('major matched careers come before unrelated jobs',()=>{
  const s=create(22);s.player.education.completedDegreeIds=['edu.bachelor_computer_eng'];
  expect(sortCareers(s,PRIVATE_CAREERS)[0].sector).toBe('TECH');
 });
});
