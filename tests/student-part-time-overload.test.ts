import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {settleCareerMonth} from '../src/simulation/careerEconomy.ts';
import {scheduleLoad} from '../src/domain/careerLoad.ts';
const make=(part:boolean,gpa=3)=>{
 const s=createNewHardcoreLife({seed:'student-overload-port',provinces:THAI_PROVINCES});
 s.simulationMonth=s.player.birthMonth+20*12;
 s.player.education.currentEnrollment={programId:'edu.upper_secondary',enrolledMonth:s.simulationMonth-12,monthsCompleted:12,gpa,attendance:90,usesStudentLoan:false};
 s.player.careerExtras={freelanceCompleted:0,freelanceReputation:50,business:{businessId:'restaurant',branches:3,employees:0,startedMonth:s.simulationMonth,balanceSatang:100000000},...(part?{partTime:{jobId:'admin',startedMonth:s.simulationMonth}}:{})} as NonNullable<typeof s.player.careerExtras>;
 return s;
};
describe('student part-time overload',()=>{
 it('reduces GPA only when a student has part-time hours and overload',()=>{
 const s=make(true),control=make(false);expect(scheduleLoad(s).overload).toBeGreaterThan(0);expect(scheduleLoad(control).overload).toBeGreaterThan(0);
 settleCareerMonth(s,[]);settleCareerMonth(control,[]);
 expect(s.player.education.currentEnrollment!.gpa).toBeLessThan(3);expect(control.player.education.currentEnrollment!.gpa).toBe(3);
 });
 it('never lowers GPA below zero',()=>{const s=make(true,.001);settleCareerMonth(s,[]);expect(s.player.education.currentEnrollment!.gpa).toBe(0);});
});
