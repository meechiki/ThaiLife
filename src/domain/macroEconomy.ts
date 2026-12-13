import type {GameState,CareerDefinition} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {THAI_PROVINCES} from '../content/provinces.ts';
import {getAgeInYears} from './time.ts';
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
const round=(x:number)=>Math.round(x*100)/100;
const draw=(s:GameState,key:string)=>nextRng(hashSeed(s.worldId+':macro:'+key)).value;
type Macro=NonNullable<GameState['world']['macroEconomy']>;
type Index='fuel'|'utility'|'goods'|'service'|'demand';
export function macroIndex(s:GameState,k:Index){const e=s.world.macroEconomy;return (k==='fuel'?e?.fuelIndex:k==='utility'?e?.utilityIndex:k==='goods'?e?.goodsIndex:k==='service'?e?.serviceIndex:e?.demandIndex)??100;}
export function indexedCost(s:GameState,base:number,k:Index){return Math.max(0,Math.round(base*macroIndex(s,k)/100));}
function journal(s:GameState,id:string,title:string,detail:string){s.timeline.unshift({id,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'FINANCE',title,detail});}
export function advanceMacroEconomy(s:GameState){
 const year=Math.floor(s.simulationMonth/12),old=s.world.macroEconomy,e=s.world.annualEconomy;
 if(!old){const base=s.world.costOfLivingIndex;const first:Macro={year,fuelIndex:100,utilityIndex:100,goodsIndex:base,serviceIndex:base,demandIndex:100,history:[],employers:{},regionalShock:null};first.history=[{year,inflation:e?.inflation??1.45,fuelIndex:100,utilityIndex:100,goodsIndex:base,demandIndex:100}];s.world.macroEconomy=first;return;}
 for(const k of ['fuelIndex','utilityIndex','goodsIndex','serviceIndex'] as const)old[k]=clamp(old[k],70,150);
 if(old.year===year)return;
 const r=e?.regime??'NORMAL',inflation=e?.inflation??1.45,shock=draw(s,year+':energy')<.12?10:0;
 const idx=(v:number,p:number)=>round(clamp(100+(clamp(v,70,150)-100)*.8+p,70,150));
 const fuelIndex=idx(old.fuelIndex,inflation+(draw(s,year+':fuel')-.5)*18+shock);
 const utilityIndex=idx(old.utilityIndex,inflation+(fuelIndex/old.fuelIndex-1)*25);
 const goodsIndex=idx(old.goodsIndex,inflation+(fuelIndex/old.fuelIndex-1)*15);
 const serviceIndex=idx(old.serviceIndex,inflation+(utilityIndex/old.utilityIndex-1)*10);
 const demandIndex=round(clamp((r==='BOOM'?112:r==='RECESSION'?82:r==='RECOVERY'?105:100)+(draw(s,year+':demand')-.5)*10,65,130));
 const regionalShock=draw(s,year+':region')<.35?{provinceId:THAI_PROVINCES[Math.floor(draw(s,year+':province')*THAI_PROVINCES.length)].id,kind:(draw(s,year+':kind')<.5?'FLOOD':'SLOWDOWN') as 'FLOOD'|'SLOWDOWN',year}:null;
 s.world.macroEconomy={year,fuelIndex,utilityIndex,goodsIndex,serviceIndex,demandIndex,regionalShock,employers:{...old.employers},history:[...old.history,{year,inflation,fuelIndex,utilityIndex,goodsIndex,demandIndex}].slice(-40)};
 for(const id of Object.keys(old.employers))employerStatus(s,id,true);
 journal(s,'macro-'+year,'ราคาพลังงานและสินค้าเปลี่ยนแปลง','เชื้อเพลิง '+fuelIndex+' · สาธารณูปโภค '+utilityIndex+' · สินค้า '+goodsIndex+' (ดัชนีฐาน 100)');
 if(regionalShock?.provinceId===s.player.identity.currentProvinceId)journal(s,'region-'+year,'เศรษฐกิจจังหวัดได้รับผลกระทบ',regionalShock.kind==='FLOOD'?'น้ำท่วมจำลอง กระทบค่าขนส่งและการจ้างงาน':'ธุรกิจในพื้นที่ชะลอตัว');
}
export function regionalFactors(s:GameState,provinceId=s.player.identity.currentProvinceId){const shock=s.world.macroEconomy?.regionalShock;if(shock?.provinceId!==provinceId)return {jobs:1,cost:1,demand:1};return shock.kind==='FLOOD'?{jobs:.8,cost:1.12,demand:.85}:{jobs:.75,cost:1,demand:.82};}
export function employerStatus(s:GameState,id:string,persist=false){
 const m=s.world.macroEconomy,year=Math.floor(s.simulationMonth/12),old=m?.employers[id];if(old?.year===year)return old;
 const r=s.world.annualEconomy?.regime,margin=round(clamp((r==='BOOM'?.15:r==='RECESSION'?.025:.09)+(draw(s,id+':margin:'+year)-.5)*.24,-.2,.4));
 const active=id.startsWith('statefirm:')?true:old?.active===false?draw(s,id+':reopen:'+year)<.45:draw(s,id+':closure:'+year)>(r==='RECESSION'?.12:.025);
 const status={active,year,profitMargin:margin};if(m&&persist)m.employers[id]=status;return status;
}
export function employerIds(s:GameState,sector:CareerDefinition['sector'],province=s.player.identity.currentProvinceId){return Array.from({length:4},(_,i)=>'firm:'+province+':'+sector+':'+i);}
export function activeEmployers(s:GameState,sector:CareerDefinition['sector']){return employerIds(s,sector).filter(id=>employerStatus(s,id).active);}
export function chooseEmployer(s:GameState,sector:CareerDefinition['sector']){const ids=activeEmployers(s,sector);const id=ids[Math.floor(draw(s,'hire:'+sector+':'+s.simulationMonth)*ids.length)];if(id)employerStatus(s,id,true);return id;}
export function employerName(id:string,sector:string,provinceName:string){const i=Number(id.split(':').at(-1)??0),prefix:Record<string,string[]>={TECH:['สยามดิจิทัล','นวัตกรรมเน็กซ์','ออโรร่าเทค','เอเชียซิสเต็มส์'],BUSINESS:['ธาราบิสซิเนส','ก้าวหน้ากรุ๊ป','นครไฟแนนซ์','โอเรียนท์โฮลดิ้ง'],HEALTHCARE:['คลินิกสุขใจ','โรงพยาบาลธารา','โรงพยาบาลเวชสยาม','ศูนย์การแพทย์นานาชาติ'],SERVICE:['บ้านบริการ','เมืองยิ้ม','พรีเมียร์เซอร์วิส','เอเชียฮอสพิทาลิตี้'],CREATIVE:['พิกเซลสตูดิโอ','มูนไลต์มีเดีย','สยามครีเอทีฟ','ออโรร่าโปรดักชัน'],GENERAL:['กิจการชุมชน','สยามพาณิชย์','นครอินดัสทรี','เอเชียซัพพลาย']};return (prefix[sector]?.[i]??'บริษัท '+sector+' '+(i+1))+' · '+provinceName;}
export function employerBonus(s:GameState){const emp=s.player.employment;if(!emp||!emp.employerId||s.simulationMonth%12!==11||s.simulationMonth-emp.startedMonth<6)return 0;const year=Math.floor(s.simulationMonth/12);if(emp.lastBonusYear===year)return 0;emp.lastBonusYear=year;const firm=employerStatus(s,emp.employerId,true);if(!firm.active||firm.profitMargin<=.03||emp.performanceScore<60)return 0;return Math.round(emp.monthlySalarySatang*clamp(firm.profitMargin*5,.1,1.5)*emp.performanceScore/100);}
export function householdExpenseQuote(s:GameState){const h=s.social.household;if(!h)return 0;const base=h.baseExpensesSatang??Math.round(h.monthlyExpensesSatang/Math.max(.01,s.world.costOfLivingIndex/100));return Math.round(base*(s.world.costOfLivingIndex/100*.75+macroIndex(s,'utility')/100*.15+macroIndex(s,'fuel')/100*.1));}
export function businessCostFactor(s:GameState){return (macroIndex(s,'goods')*.55+macroIndex(s,'utility')*.2+macroIndex(s,'fuel')*.15+macroIndex(s,'service')*.1)/100*regionalFactors(s).cost;}
