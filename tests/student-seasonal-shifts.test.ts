import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {PART_TIME} from '../src/content/careerExtras.ts';
import {partTimeHours,partTimeMonthly,partTimeRate} from '../src/domain/economyBalance.ts';
const job=PART_TIME[0];
const make=(age:number,month:number)=>{
 const s=createNewHardcoreLife({seed:'seasonal-shifts',provinces:THAI_PROVINCES});
 s.simulationMonth=age*12+month;s.player.birthMonth=month;
 s.player.education.currentEnrollment={programId:'edu.upper_secondary',enrolledMonth:s.simulationMonth-12,monthsCompleted:12,gpa:3,attendance:90,usesStudentLoan:false};
 return s;
};
describe('student seasonal shifts',()=>{
 it('caps minor shifts in term, exam and holiday months',()=>{
  const shift={hoursPerDay:4,daysPerWeek:3};
  for(const [month,hours] of [[0,10],[1,6],[3,12]]){
   const s=make(16,month);
   expect(partTimeHours(s,job,shift)).toBe(hours);
   expect(partTimeMonthly(s,job,shift)).toBe(Math.round(hours*52/12*partTimeRate(s,job))*100);
  }
 });
 it('respects smaller selected shifts and caps adult students',()=>{
  const s=make(20,1);
  expect(partTimeHours(s,job,{hoursPerDay:8,daysPerWeek:5})).toBe(8);
  expect(partTimeHours(s,job,{hoursPerDay:2,daysPerWeek:2})).toBe(4);
  s.player.education.currentEnrollment=undefined;
  expect(partTimeHours(s,job,{hoursPerDay:8,daysPerWeek:5})).toBe(40);
 });
});
