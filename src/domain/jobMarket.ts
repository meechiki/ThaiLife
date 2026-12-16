import type {GameState,CareerDefinition} from './types.ts';
import {activeEmployers,employerName,employerStatus} from './macroEconomy.ts';
import {localOpenings,localSalary,provinceEconomy} from './economyBalance.ts';
import {hasEquivalentDegree} from '../content/education.ts';
import {hashSeed,nextRng} from './rng.ts';
export const isStateCareer=(c:CareerDefinition)=>c.id.startsWith('career.state_');
const stateNames:Record<string,string>={"career.state_mea":"การไฟฟ้านครหลวง","career.state_pea":"การไฟฟ้าส่วนภูมิภาค","career.state_egat":"การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย","career.state_mwa":"การประปานครหลวง","career.state_pwa":"การประปาส่วนภูมิภาค","career.state_srt":"การรถไฟแห่งประเทศไทย","career.state_bmta":"องค์การขนส่งมวลชนกรุงเทพ","career.state_gsb":"ธนาคารออมสิน","career.state_baac":"ธนาคารเพื่อการเกษตรและสหกรณ์การเกษตร","career.state_post":"ไปรษณีย์ไทย","career.state_mea_it":"การไฟฟ้านครหลวง","career.state_pea_it":"การไฟฟ้าส่วนภูมิภาค","career.state_post_it":"ไปรษณีย์ไทย"};
const variants=['กิจการขนาดเล็ก','บริษัทขนาดกลาง','บริษัทขนาดใหญ่','องค์กรขนาดใหญ่ / ข้ามชาติ'];
export function firmSize(id:string){return id.startsWith('statefirm:')?'รัฐวิสาหกิจ':variants[Number(id.split(':').at(-1))]??'บริษัท';}
export function firmSalary(s:GameState,base:number,id?:string){const factor=id?.startsWith('statefirm:')?1:( [.9,1,1.1,1.23][Number(id?.split(':').at(-1))]??1);if(id?.startsWith('statefirm:'))return base;const floor=s.player.identity.currentProvinceId==='prov.bkk'?1200000:1020000;return Math.max(floor,Math.round(localSalary(s,base)*factor/10000)*10000);}
export function careerExperience(s:GameState,c:CareerDefinition){const past=s.player.workHistory.filter(h=>h.careerId===c.id||!h.careerId&&(h.title===c.id||c.levels.some(l=>l.title===h.title))).reduce((n,h)=>n+Math.max(0,h.endedMonth-h.startedMonth),0);const e=s.player.employment;return Math.max(past,e?.careerId===c.id?e.priorExperienceMonths??0:0)+(e?.careerId===c.id?Math.max(0,s.simulationMonth-e.startedMonth):0);}
export function levelEligible(s:GameState,c:CareerDefinition,i:number){const l=c.levels[i];return !!l&&careerExperience(s,c)>=l.minExperienceMonths&&(s.player.skills[c.primarySkillId]?.level??0)>=Math.max(l.minSkillLevel,c.minSkillLevel)&&(!l.requiredDegreeId||hasEquivalentDegree(s.player.education.completedDegreeIds,l.requiredDegreeId));}
export function jobListings(s:GameState,c:CareerDefinition){const n=localOpenings(s,c);if(n===0)return [];const province=provinceEconomy(s.player.identity.currentProvinceId).name;const ids=isStateCareer(c)?['statefirm:'+c.id]:activeEmployers(s,c.sector);const draw=(id:string)=>nextRng(hashSeed(s.seed+':listing:'+c.id+':'+s.simulationMonth+':'+id)).value;return [...ids].sort((a,b)=>draw(a)-draw(b)).slice(0,Math.min(n,ids.length)).flatMap(id=>{const levels=c.levels.map((_,i)=>i).filter(i=>i===0||draw(id+':'+i)<.42);return levels.map(levelIndex=>({id,levelIndex,name:stateNames[c.id]??employerName(id,c.sector,province),size:firmSize(id),salary:firmSalary(s,c.levels[levelIndex].monthlySalarySatang,id),profit:employerStatus(s,id).profitMargin,eligible:levelEligible(s,c,levelIndex)}));});}

/** Salary band ceiling; existing cash and signed special contracts are never rewritten. */
export function salaryCeiling(s:GameState,c:CareerDefinition,level:number,employerId?:string){return Math.round(firmSalary(s,c.levels[level]?.monthlySalarySatang??c.levels[0].monthlySalarySatang,employerId)*1.35/100)*100;}
export function canRequestRaise(s:GameState){const e=s.player.employment;return !!e&&!e.specialContract&&s.simulationMonth-e.startedMonth>=12&&(e.lastRaiseMonth===undefined||s.simulationMonth-e.lastRaiseMonth>=12);}

/** Game tuning: negotiation rewards performance and tenure, not repeated clicks. */
export function raiseOffer(performance:number,tenureMonths:number,currentPay:number,cap:number){
 const rate=performance>=90?.06:performance>=80?.04:performance>=70?.02:0;
 const proposedPay=Math.max(currentPay,Math.min(cap,Math.round(currentPay*(1+rate)/100)*100));
 const chance=proposedPay>currentPay?Math.min(.85,.35+(performance-70)*.012+Math.min(36,Math.max(0,tenureMonths-12))*.005):0;
 return {proposedPay,chance};
}
