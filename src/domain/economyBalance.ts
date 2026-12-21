import {activeEmployers,regionalFactors,macroIndex,indexedCost} from './macroEconomy.ts';
import {marketIndex} from './annualEconomy.ts';
import {currentHouseholdTier} from './autonomousNpc.ts';
import type {GameState,ActivityDefinition,CareerDefinition} from './types.ts';
import {getProvinceById} from '../content/provinces.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
import {thbToSatang} from './money.ts';
import {PART_TIME} from '../content/careerExtras.ts';
import {ownsInstrumentFor} from './instrumentPractice.ts';
// Fictional balance coefficients, not official provincial wage statistics.
const HUBS:Record<string,[number,number]>={'prov.bkk':[1.18,2.5],'prov.nonthaburi':[1.10,1.65],'prov.samutprakan':[1.12,1.8],'prov.pathumthani':[1.10,1.65],'prov.chonburi':[1.13,1.9],'prov.rayong':[1.14,1.8],'prov.chiangmai':[1.02,1.35],'prov.phuket':[1.12,1.6],'prov.khonkaen':[1,1.2],'prov.nakhonratchasima':[1,1.2],'prov.songkhla':[1.02,1.25]};
export function provinceEconomy(id:string){const p=getProvinceById(id);const [wage,jobs]=HUBS[id]??[Math.max(.84,Math.min(1.04,.92+(p.costMultiplier-.9)*.55)),Math.max(.48,Math.min(1.15,.65+(p.costMultiplier-.85)*2))];return {name:p.nameTh,cost:p.costMultiplier,wage,jobs};}
export function localSalary(s:GameState,base:number){return Math.round(base*provinceEconomy(s.player.identity.currentProvinceId).wage*marketIndex(s,'wage')/100/10000)*10000;}
export function localOpenings(s:GameState,c:CareerDefinition){const e=provinceEconomy(s.player.identity.currentProvinceId);const specialized=c.sector==='TECH'&&e.jobs<1?.7:1;const expected=c.openingsPerYear/12*e.jobs*specialized*(activeEmployers(s,c.sector).length/4)*regionalFactors(s).jobs*Math.max(.5,Math.min(1.25,s.world.economyIndex/100));const roll=nextRng(hashSeed(s.seed+':vacancy:'+s.player.identity.currentProvinceId+':'+c.id+':'+s.simulationMonth)).value;return Math.floor(expected)+(roll<expected%1?1:0);}
export function partTimeRate(s:GameState,j:(typeof PART_TIME)[number]){return Math.max(40,Math.min(55,Math.round(j.rate*provinceEconomy(s.player.identity.currentProvinceId).wage)));}
export function partTimeHours(s:GameState,j:(typeof PART_TIME)[number],shift?:{hoursPerDay:number;daysPerWeek:number}){const active=s.player.careerExtras?.partTime,age=getAgeInYears(s.simulationMonth,s.player.birthMonth);const selected=shift??(active?.jobId===j.id&&active.hoursPerDay&&active.daysPerWeek?{hoursPerDay:active.hoursPerDay,daysPerWeek:active.daysPerWeek}:undefined);const requested=selected?selected.hoursPerDay*selected.daysPerWeek:j.hours;const month=((s.simulationMonth%12)+12)%12;const vacation=[2,3,9].includes(month),exam=[1,8].includes(month);const studying=!!s.player.education.currentEnrollment;const cap=age<18?(studying?(vacation?12:exam?6:10):12):(studying?(vacation?20:exam?8:16):40);return Math.min(cap,requested);}
export function validPartTimeShift(age:number,h:number,d:number){return Number.isInteger(h)&&Number.isInteger(d)&&h>=2&&h<=(age<18?4:8)&&d>=1&&d<=6&&h*d<=(age<18?12:40);}
export function partTimeMonthly(s:GameState,j:(typeof PART_TIME)[number],shift?:{hoursPerDay:number;daysPerWeek:number}){return thbToSatang(Math.round(partTimeHours(s,j,shift)*52/12*partTimeRate(s,j)));}
// Price per purchase/session differs from recurring consumables or membership.
const PACKAGE:Record<string,number>={'act.sunscreen':250,'act.skincare':350,'act.weights':800,'act.judo':1800,'act.boxing':2200,'act.muaythai':2400,'act.taekwondo':1800,'act.swimming':1000,'act.yoga':1200,'act.pilates':2200,'act.play_music':1800,'act.drums':1800,'act.bass':1800,'act.piano':2400,'act.violin':2400,'act.cooking':650};
export const careRoutine=(id:string)=>id==='act.sunscreen'||id==='act.skincare';
export function routineMinutes(id:string,minutes:number){return id==='act.sunscreen'?5:id==='act.skincare'?10:minutes;}
export function routineMonthlyCost(s:GameState,a:ActivityDefinition,days:number){if(days<=0||a.costSatang===0||ownsInstrumentFor(s,a.id))return 0;
 if(careRoutine(a.id))return indexedCost(s,thbToSatang(Math.round(PACKAGE[a.id]*(.4+.6*Math.min(days,7)/7))),'goods');
 const cost=provinceEconomy(s.player.identity.currentProvinceId).cost;
 const cap=PACKAGE[a.id]??Math.max(400,a.costSatang/100*6);
 return Math.round(Math.min(a.costSatang*days*4,thbToSatang(cap))*cost*macroIndex(s,'service')/100/100)*100;
}
const POCKET:Record<GameState['player']['identity']['wealthTier'],number[]>={VERY_POOR:[150,300,500],POOR:[300,600,1000],LOW_INCOME:[500,900,1500],MIDDLE:[800,1500,2500],WEALTHY:[1500,3000,4500],TYCOON:[2500,4500,8000]};
// Incremental work expenses paid by minors, based on current household resources.
export function studentWorkCost(s:GameState,grossSatang:number){const age=getAgeInYears(s.simulationMonth,s.player.birthMonth);if(age<15||age>=18||grossSatang<=0)return 0;const tier=currentHouseholdTier(s);const share=tier==='VERY_POOR'||tier==='POOR'?.4:tier==='WEALTHY'||tier==='TYCOON'?.2:.3;return Math.min(grossSatang,Math.round(grossSatang*share));}
export function childPocket(s:GameState){const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),h=s.social.household;if(age<6||age>=18||!h)return 0;
 const cap=age<=12?20:POCKET[currentHouseholdTier(s)][age<15?1:2];const surplus=Math.max(0,h.monthlyIncomeSatang-h.monthlyExpensesSatang);
 return Math.min(thbToSatang(cap),Math.round(surplus*.06),h.cashSatang);
}
export function extraPocketLimit(s:GameState){const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),h=s.social.household;if(!h)return 0;const surplus=Math.max(0,h.monthlyIncomeSatang-h.monthlyExpensesSatang);if(age<18)return Math.min(thbToSatang(age<=12?20:age<15?200:400),Math.round(childPocket(s)*.35),h.cashSatang);return Math.min(thbToSatang(1500),Math.round(surplus*.03),h.cashSatang);}
