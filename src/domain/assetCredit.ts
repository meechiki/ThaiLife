import {partTimeMonthly} from './economyBalance.ts';
import type {GameState} from './types.ts';
import {findAssetOffer,acquireAsset} from './assetInventory.ts';
import {getAgeInYears} from './time.ts';
import {recordLedgerTransaction} from './money.ts';
import {PART_TIME} from '../content/careerExtras.ts';
export function monthlyStableIncome(s:GameState){const p=s.player;const j=PART_TIME.find(x=>x.id===p.careerExtras?.partTime?.jobId);return (p.employment?.monthlySalarySatang??0)+(p.govService?p.govService.baseSalarySatang+p.govService.positionAllowanceSatang:0)+(j?partTimeMonthly(s,j):0);}
export function creditTerms(kind:string){
 if(['HOUSE','CONDO'].includes(kind))return {months:[60,120,240,360],rate:.055,minDown:10,defaultMonths:240};
 if(kind==='LAND')return {months:[60,120,240],rate:.055,minDown:20,defaultMonths:240};
 if(kind==='CAR')return {months:[12,36,60,84],rate:.07,minDown:10,defaultMonths:60};
 if(kind==='MOTORCYCLE')return {months:[12,24,36,48],rate:.07,minDown:10,defaultMonths:36};
 if(kind==='BOAT')return {months:[12,36,60,120],rate:.08,minDown:20,defaultMonths:60};
 if(['PLANE','HELICOPTER'].includes(kind))return {months:[60,120,240],rate:.08,minDown:30,defaultMonths:120};
 return {months:[3,6,12,24,36],rate:.12,minDown:10,defaultMonths:12};
}
export function creditQuote(s:GameState,id:string){
 const [offerId,downRaw,monthsRaw,...rest]=id.split('|');
 const a=findAssetOffer(s,offerId);if(!a||a.priceSatang<1000000||rest.length)return null;
 const terms=creditTerms(a.kind),months=monthsRaw===undefined?terms.defaultMonths:Number(monthsRaw),percent=downRaw===undefined?Math.max(20,terms.minDown):Number(downRaw);
 if(!terms.months.includes(months)||!Number.isInteger(percent)||percent<terms.minDown||percent>90)return null;
 const rate=Math.max(.02,terms.rate+(s.world.loanInterestRate-.06)),down=Math.ceil(a.priceSatang*percent/100),principal=a.priceSatang-down,r=rate/12,payment=Math.ceil(principal*r/(1-(1+r)**(-months)));
 const income=monthlyStableIncome(s),debt=s.finance.loans.filter(l=>l.principalRemainingSatang>0).reduce((n,l)=>n+l.monthlyPaymentSatang,0);
 const reasons:string[]=[];
 if(getAgeInYears(s.simulationMonth,s.player.birthMonth)<Math.max(20,a.minAge))reasons.push('ต้องมีอายุอย่างน้อย '+Math.max(20,a.minAge)+' ปี');
 if(s.finance.cashSatang<down)reasons.push('เงินสดไม่พอสำหรับเงินดาวน์');
 if(income<=0)reasons.push('ยังไม่มีรายได้ประจำที่ระบบใช้ประเมิน');
 else if(debt+payment>income*.4)reasons.push('ยอดผ่อนรวมเกิน 40% ของรายได้ประจำ');
 if(s.finance.loans.some(l=>l.missedPayments>=3&&l.principalRemainingSatang>0))reasons.push('มีสินเชื่อค้างชำระตั้งแต่ 3 งวด');
 return {offer:a,down,principal,payment,rate,months,eligible:reasons.length===0,reasons,percent,total:down+payment*months};
}
export function financeAsset(s:GameState,id:string){
 const q=creditQuote(s,id);if(!q?.eligible)return null;
 const a=acquireAsset(s,q.offer,'financed-'+s.revision+'-'+q.offer.id,'PURCHASE');
 s.finance.loans.push({id:'loan-'+a.id,type:'PERSONAL_LOAN',principalRemainingSatang:q.principal,annualInterestRate:q.rate,monthlyPaymentSatang:q.payment,inGracePeriod:false,missedPayments:0,consecutiveMissed:0,collateralAssetId:a.id});
 s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:-q.down,sourceId:a.id,description:'เงินดาวน์ '+a.name,txSeq:71000+s.revision});return a;
}
export function maintainAssets(s:GameState){let seq=8300;for(const a of s.finance.assets??[]){const vehicle=['CAR','MOTORCYCLE','BICYCLE','BOAT','PLANE','HELICOPTER'].includes(a.kind);const property=['HOUSE','CONDO'].includes(a.kind);if(!vehicle&&!property)continue;const cost=Math.max(1,Math.round(a.valueSatang*(vehicle?.0015:.0004)));a.condition=Math.max(0,(a.condition??100)-(s.finance.cashSatang>=cost?.15:1));if(vehicle)a.mileage=(a.mileage??0)+(a.kind==='CAR'?850:a.kind==='MOTORCYCLE'?400:100);if(s.finance.cashSatang>=cost)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:-cost,sourceId:a.id,description:'บำรุงรักษา '+a.name,txSeq:seq++});}}
