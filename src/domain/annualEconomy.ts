import type {GameState} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const round=(n:number)=>Math.round(n*100)/100;
const pct=(n:number)=>Math.round(n*100)/100||0;
export const annualRegimeLabel={NORMAL:'เศรษฐกิจปกติ',BOOM:'เศรษฐกิจเติบโต',RECESSION:'เศรษฐกิจถดถอย',RECOVERY:'เศรษฐกิจฟื้นตัว'} as const;
export function marketIndex(s:GameState,kind:'wage'|'vehicle'|'property'){const e=s.world.annualEconomy;return (kind==='wage'?e?.wageIndex:kind==='vehicle'?e?.vehicleIndex:e?.propertyIndex)??100;}
export function advanceAnnualEconomy(s:GameState){
 const w=s.world,year=Math.floor(s.simulationMonth/12),old=w.annualEconomy;
 if(!old){w.annualEconomy={year,regime:'NORMAL',inflation:1.45,wageIndex:100,vehicleIndex:100,propertyIndex:100};}
 else if(old.year!==year){
  const draw=(key:string)=>nextRng(hashSeed(s.worldId+':annual-economy:'+year+':'+key)).value;
  const r=draw('regime'),weak=w.economyIndex<90;
  const regime=old.regime==='RECESSION'&&r<.6?'RECOVERY':r<(weak?.32:.15)?'RECESSION':r>.78?'BOOM':'NORMAL';
  const inflation=pct(regime==='BOOM'?2.5+draw('inflation')*3:regime==='RECESSION'?-.5+draw('inflation')*2:1+draw('inflation')*2.5);
  const growth=regime==='BOOM'?5:regime==='RECESSION'?-2:regime==='RECOVERY'?3:1;
  const index=(prev:number,delta:number)=>round(bound(prev*(1+delta/100),65,5000));
  w.annualEconomy={year,regime,inflation,wageIndex:index(old.wageIndex,Math.max(-1,inflation*.9+growth*.5)),vehicleIndex:index(old.vehicleIndex,inflation+growth*.5+(draw('vehicles')-.5)*5),propertyIndex:index(old.propertyIndex,inflation+growth*.8+(draw('homes')-.5)*4)};
  w.depositInterestRate=round(bound(1.5+inflation*.25,.25,5))/100;
  w.loanInterestRate=round(bound(6+inflation*.35+(regime==='RECESSION'?-.5:0),3,12))/100;
  w.economyIndex=bound(w.economyIndex+growth*1.5,75,135);
  s.timeline.unshift({id:'annual-economy-'+year,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'FINANCE',title:'ภาพรวมเศรษฐกิจ พ.ศ. '+(2569+year),detail:annualRegimeLabel[regime]+' · เงินเฟ้อ '+inflation+'% · อัตราใหม่สำหรับเงินฝากและสินเชื่อ'});
 }
 const e=w.annualEconomy!;
 w.costOfLivingIndex=round(bound(w.costOfLivingIndex*Math.pow(1+e.inflation/100,1/12),70,5000));
 w.unemploymentRate=bound(.015+(100-w.economyIndex)*.001+(e.regime==='RECESSION'?.012:0),.008,.10);
}
