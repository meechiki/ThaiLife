import type {GameState} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const round=(n:number)=>Math.round(n*100)/100;
const pct=(n:number)=>Math.round(n*100)/100||0;
export const annualRegimeLabel={NORMAL:'เศรษฐกิจปกติ',BOOM:'เศรษฐกิจเติบโต',RECESSION:'เศรษฐกิจถดถอย',RECOVERY:'เศรษฐกิจฟื้นตัว'} as const;
// Contemporary baht: relative economic variation, not 40 years of nominal compounding.
export function marketIndex(s:GameState,kind:'wage'|'vehicle'|'property'){const e=s.world.annualEconomy;const n=(kind==='wage'?e?.wageIndex:kind==='vehicle'?e?.vehicleIndex:e?.propertyIndex)??100;return bound(n,kind==='wage'?90:70,kind==='wage'?110:150);}
export function advanceAnnualEconomy(s:GameState){
 const w=s.world,year=Math.floor(s.simulationMonth/12),old=w.annualEconomy;
 if(!old){w.annualEconomy={year,regime:'NORMAL',inflation:1.45,wageIndex:100,vehicleIndex:100,propertyIndex:100};}
 else if(old.year!==year){
  const draw=(key:string)=>nextRng(hashSeed(s.worldId+':annual-economy:'+year+':'+key)).value;
  const r=draw('regime'),weak=w.economyIndex<90;
  const regime=old.regime==='RECESSION'&&r<.6?'RECOVERY':r<(weak?.32:.15)?'RECESSION':r>.78?'BOOM':'NORMAL';
  const inflation=pct(regime==='BOOM'?2.5+draw('inflation')*3:regime==='RECESSION'?-.5+draw('inflation')*2:1+draw('inflation')*2.5);
  const growth=regime==='BOOM'?5:regime==='RECESSION'?-2:regime==='RECOVERY'?3:1;
  const index=(prev:number,delta:number,min:number,max:number)=>round(bound(100+(bound(prev,min,max)-100)*.8+delta,min,max));
  w.annualEconomy={year,regime,inflation,wageIndex:index(old.wageIndex,Math.max(-1,inflation*.35+growth*.5),90,110),vehicleIndex:index(old.vehicleIndex,inflation*.4+growth*.5+(draw('vehicles')-.5)*5,70,150),propertyIndex:index(old.propertyIndex,inflation*.4+growth*.8+(draw('homes')-.5)*4,70,150)};
  w.depositInterestRate=round(bound(1.5+inflation*.25,.25,5))/100;
  w.loanInterestRate=round(bound(6+inflation*.35+(regime==='RECESSION'?-.5:0),3,12))/100;
  w.economyIndex=bound(w.economyIndex+growth*1.5,75,135);
  s.timeline.unshift({id:'annual-economy-'+year,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'FINANCE',title:'ภาพรวมเศรษฐกิจ พ.ศ. '+(2569+year),detail:annualRegimeLabel[regime]+' · เงินเฟ้อ '+inflation+'% · อัตราใหม่สำหรับเงินฝากและสินเชื่อ'});
 }
 const e=w.annualEconomy!;
 e.wageIndex=marketIndex(s,'wage');e.vehicleIndex=marketIndex(s,'vehicle');e.propertyIndex=marketIndex(s,'property');
 // Preserve the legacy index on initialization; converge out-of-band saves gradually.
 // New/in-band worlds retain the contemporary 85–125 range.
 const previousCost=w.costOfLivingIndex;
 if(old || (previousCost>=85 && previousCost<=125)){
  const next=100+(previousCost-100)*.985+e.inflation/12;
  w.costOfLivingIndex=round(bound(next,Math.min(85,previousCost),Math.max(125,previousCost)));
 }
 w.unemploymentRate=bound(.015+(100-w.economyIndex)*.001+(e.regime==='RECESSION'?.012:0),.008,.10);
}
