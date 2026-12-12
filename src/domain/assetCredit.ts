import {partTimeMonthly} from './economyBalance.ts';
import type {GameState} from './types.ts';
import {ASSET_OFFERS,acquireAsset} from './assetInventory.ts';
import {getAgeInYears} from './time.ts';
import {recordLedgerTransaction} from './money.ts';
import {PART_TIME} from '../content/careerExtras.ts';
export function monthlyStableIncome(s:GameState){const p=s.player;const j=PART_TIME.find(x=>x.id===p.careerExtras?.partTime?.jobId);return (p.employment?.monthlySalarySatang??0)+(p.govService?p.govService.baseSalarySatang+p.govService.positionAllowanceSatang:0)+(j?partTimeMonthly(s,j):0);}
export function creditQuote(s:GameState,id:string){
 const a=ASSET_OFFERS.find(x=>x.id===id);if(!a||!['HOUSE','CONDO','LAND','CAR','MOTORCYCLE'].includes(a.kind))return null;
 const property=['HOUSE','CONDO','LAND'].includes(a.kind),months=property?240:60,rate=property?.055:.07,down=Math.ceil(a.priceSatang*.2),principal=a.priceSatang-down,r=rate/12,payment=Math.ceil(principal*r/(1-(1+r)**(-months)));
 const income=monthlyStableIncome(s),debt=s.finance.loans.filter(l=>l.principalRemainingSatang>0).reduce((n,l)=>n+l.monthlyPaymentSatang,0);
 const eligible=getAgeInYears(s.simulationMonth,s.player.birthMonth)>=20&&s.finance.cashSatang>=down&&income>0&&debt+payment<=income*.4&&!s.finance.loans.some(l=>l.missedPayments>=3&&l.principalRemainingSatang>0);
 return {offer:a,down,principal,payment,rate,months,eligible};
}
export function financeAsset(s:GameState,id:string){
 const q=creditQuote(s,id);if(!q?.eligible)return null;
 const a=acquireAsset(s,q.offer,'financed-'+s.revision+'-'+id,'PURCHASE');
 s.finance.loans.push({id:'loan-'+a.id,type:'PERSONAL_LOAN',principalRemainingSatang:q.principal,annualInterestRate:q.rate,monthlyPaymentSatang:q.payment,inGracePeriod:false,missedPayments:0,consecutiveMissed:0,collateralAssetId:a.id});
 s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:-q.down,sourceId:a.id,description:'เงินดาวน์ '+a.name,txSeq:71000+s.revision});return a;
}
export function maintainAssets(s:GameState){let seq=8300;for(const a of s.finance.assets??[]){const vehicle=['CAR','MOTORCYCLE','BICYCLE','BOAT','PLANE','HELICOPTER'].includes(a.kind);const property=['HOUSE','CONDO'].includes(a.kind);if(!vehicle&&!property)continue;const cost=Math.max(1,Math.round(a.valueSatang*(vehicle?.0015:.0004)));a.condition=Math.max(0,(a.condition??100)-(s.finance.cashSatang>=cost?.15:1));if(vehicle)a.mileage=(a.mileage??0)+(a.kind==='CAR'?850:a.kind==='MOTORCYCLE'?400:100);if(s.finance.cashSatang>=cost)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:-cost,sourceId:a.id,description:'บำรุงรักษา '+a.name,txSeq:seq++});}}
