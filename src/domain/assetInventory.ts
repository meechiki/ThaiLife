import {provinceEconomy} from './economyBalance.ts';
import type {GameState,AssetKind,OwnedAsset} from './types.ts';
import {thbToSatang,recordLedgerTransaction} from './money.ts';
import {hashSeed,nextRng} from './rng.ts';
export interface AssetOffer{id:string;kind:AssetKind;name:string;detail:string;icon:string;priceSatang:number;minAge:number;provinceId?:string;condition?:number;mileage?:number}
const o=(id:string,kind:AssetKind,name:string,detail:string,icon:string,baht:number,minAge:number):AssetOffer=>({id,kind,name,detail,icon,priceSatang:thbToSatang(baht),minAge});
export const ASSET_OFFERS:readonly AssetOffer[]=[
o('house-bkk','HOUSE','บ้านเดี่ยว','กรุงเทพมหานคร · 3 ห้องนอน','🏠',5000000,20),o('townhouse','HOUSE','ทาวน์โฮม','นนทบุรี · 2 ห้องนอน','🏠',2200000,20),o('condo','CONDO','คอนโด','กรุงเทพมหานคร · 30 ตร.ม.','🏢',1800000,20),o('land','LAND','ที่ดิน 10 ไร่','ประจวบคีรีขันธ์','🌳',500000,20),o('land-cm','LAND','ที่ดิน 1 ไร่','เชียงใหม่','🌳',850000,20),
o('car','CAR','รถยนต์ Eco Car','รถใหม่','🚗',520000,18),o('sedan','CAR','รถยนต์ Sedan','รถใหม่','🚘',850000,18),o('motorbike','MOTORCYCLE','มอเตอร์ไซค์ 125 cc','รถใหม่','🏍️',48000,18),o('bike','BICYCLE','จักรยาน','รถทั่วไป','🚲',2500,6),o('boat','BOAT','เรือยนต์','พิเศษ','🚤',1200000,20),o('plane','PLANE','เครื่องบินส่วนตัว','พิเศษ','✈️',85000000,20),o('helicopter','HELICOPTER','เฮลิคอปเตอร์','พิเศษ','🚁',45000000,20),
o('ring','VALUABLE','แหวน','เครื่องประดับ','💍',1000,6),o('necklace','VALUABLE','สร้อย','เครื่องประดับ','📿',200,6),o('ring-small','VALUABLE','แหวน','เครื่องประดับ','💍',50,6),o('watch','VALUABLE','นาฬิกา','เครื่องประดับ','⌚',3200,6),o('gold-necklace','VALUABLE','สร้อยทอง','เครื่องประดับ','📿',45000,18)];
export function assetOffers(s:GameState):AssetOffer[]{
 const id=s.player.identity.currentProvinceId,e=provinceEconomy(id),scale=id==='prov.bkk'?1.8:id==='prov.phuket'?1.65:Math.max(.55,e.cost*e.cost);
 const local=(key:string,kind:AssetKind,name:string,detail:string,icon:string,base:number)=>({...o('local:'+id+':'+key,kind,name,e.name+' · '+detail,icon,Math.round(base*scale/10000)*10000,20),provinceId:id});
 return [...ASSET_OFFERS.filter(x=>!PROPERTY.includes(x.kind)),local('house','HOUSE','บ้านเดี่ยว','3 ห้องนอน','🏠',2200000),local('town','HOUSE','ทาวน์โฮม','2 ห้องนอน','🏘️',1300000),local('condo','CONDO','คอนโด','30 ตร.ม.','🏢',950000),local('land','LAND','ที่ดิน 1 ไร่','ที่ดินเปล่า','🌳',450000),{...o('used-car','CAR','รถยนต์มือสอง','อายุ 6 ปี · 90,000 กม.','🚗',220000,18),condition:74,mileage:90000},{...o('used-bike','MOTORCYCLE','มอเตอร์ไซค์มือสอง','อายุ 4 ปี · 24,000 กม.','🏍️',23000,18),condition:75,mileage:24000}];
}
export function findAssetOffer(s:GameState,id:string){return assetOffers(s).find(x=>x.id===id)??ASSET_OFFERS.find(x=>x.id===id&&!PROPERTY.includes(x.kind));}
export const SPECIAL:readonly AssetKind[]=['BOAT','PLANE','HELICOPTER'];
export const GENERAL:readonly AssetKind[]=['CAR','MOTORCYCLE','BICYCLE'];
export const PROPERTY:readonly AssetKind[]=['HOUSE','CONDO','LAND'];
export function sortedAssets(s:GameState,kinds:readonly AssetKind[]){return (s.finance.assets??[]).filter(a=>kinds.includes(a.kind)).slice().sort((a,b)=>b.valueSatang-a.valueSatang||a.id.localeCompare(b.id));}
export function acquireAsset(s:GameState,a:AssetOffer,id:string,source:OwnedAsset['source']){const item:OwnedAsset={id,offerId:a.id,kind:a.kind,name:a.name,detail:a.detail,icon:a.icon,valueSatang:a.priceSatang,acquiredMonth:s.simulationMonth,...(a.provinceId?{provinceId:a.provinceId}:{}),condition:a.condition??100,mileage:a.mileage??0,modelYear:2569+Math.floor(s.simulationMonth/12)-(a.id==='used-car'?6:a.id==='used-bike'?4:0),source};(s.finance.assets??=[]).push(item);return item;}
export const MARKET=[{id:'TTC',name:'Thai Tech',type:'stocks',price:4250,vol:.12,yield:.025},{id:'SFC',name:'สยามอาหาร',type:'stocks',price:2800,vol:.07,yield:.04},{id:'PWR',name:'พลังงานไทย',type:'stocks',price:5600,vol:.09,yield:.05},{id:'MED',name:'สุขภาพไทย',type:'stocks',price:3600,vol:.065,yield:.025},{id:'RTL',name:'สยามค้าปลีก',type:'stocks',price:1900,vol:.08,yield:.03},{id:'LOG',name:'ไทยโลจิสติกส์',type:'stocks',price:2200,vol:.1,yield:.025},{id:'FIN',name:'ธนาคารร่มไทร',type:'stocks',price:7800,vol:.07,yield:.045},{id:'HOM',name:'บ้านทิพย์',type:'stocks',price:1250,vol:.13,yield:.035},{id:'THC',name:'ThaiCoin',type:'crypto',price:8000,vol:.35,yield:0},{id:'DGC',name:'Digital Gold Coin',type:'crypto',price:25000,vol:.28,yield:0},{id:'INDEX',name:'กองทุนดัชนีไทย',type:'funds',price:1000,vol:.06,yield:.015},{id:'BOND',name:'พันธบัตรจำลอง',type:'bonds',price:100000,vol:.006,yield:.025},{id:'GOLD',name:'ทองคำจำลอง',type:'gold',price:4500000,vol:.05,yield:0}] as const;
export function marketPrice(s:GameState,id:string){return s.finance.market?.[id]?.price??MARKET.find(x=>x.id===id)?.price??0;}
export function assetTotal(s:GameState){return (s.finance.assets??[]).reduce((n,a)=>n+a.valueSatang,0)+MARKET.reduce((n,a)=>n+marketPrice(s,a.id)*(s.finance.holdings?.[a.id]??0),0);}
export function advanceAssets(s:GameState){
 for(const a of s.finance.assets??[]){const growth=a.kind==='LAND'?.002:PROPERTY.includes(a.kind)?.001:a.kind==='VALUABLE'?(a.offerId==='gold-necklace'?.001:-.001):-.008;a.valueSatang=Math.max(1,Math.round(a.valueSatang*(1+growth)));}
 const market=s.finance.market??(s.finance.market={});let seq=8100;
 for(const a of MARKET){
 const prev=market[a.id]??{price:a.price,history:[a.price]};const random=nextRng(hashSeed(s.seed+':market:'+a.id+':'+s.simulationMonth)).value;
 if(prev.bankrupt)continue;
 const stock=a.type==='stocks';let revenue=prev.revenueSatang??Math.round(a.price*1200000),profit=prev.profitSatang??Math.round(revenue*.12),debt=prev.debtSatang??Math.round(revenue*.5),equity=prev.equitySatang??Math.round(revenue*.8),distress=prev.distressMonths??0,news=prev.news??'ผลประกอบการอยู่ในช่วงปกติ',shock=0;
 if(stock&&s.simulationMonth%3===0){
 const r=nextRng(hashSeed(s.seed+':earnings:'+a.id+':'+s.simulationMonth)).value;
 const growth=(s.world.economyIndex-100)/350+(r-.5)*.28;revenue=Math.max(1000000,Math.round(revenue*(1+growth)));
 const margin=.09+(r-.5)*.32-debt/Math.max(revenue,1)*.035;
 profit=Math.round(revenue*margin);equity=Math.max(0,equity+profit);
 debt=Math.max(0,debt+Math.round(profit<0?-profit: -Math.min(debt,profit*.25)));
 distress=profit<0?distress+3:Math.max(0,distress-3);
 news=profit<0?'รายงานไตรมาสขาดทุนและภาระหนี้เพิ่ม':growth>.08?'ยอดขายเติบโตและกำไรดีขึ้น':'ประกาศงบไตรมาสล่าสุด';
 shock=Math.max(-.25,Math.min(.18,growth*.5+(margin-.08)*.6));
 }
 const bankrupt=stock&&distress>=12&&debt>equity*1.6&&random<.25;
 const price=bankrupt?0:Math.max(1,Math.round(prev.price*(1+.003+(s.world.economyIndex-100)/2000+(random-.5)*2*a.vol+shock)));
 market[a.id]={price,history:[...prev.history,price].slice(-120),...(stock?{revenueSatang:revenue,profitSatang:profit,debtSatang:debt,equitySatang:equity,distressMonths:distress,news:bankrupt?'บริษัทล้มละลายและถูกเพิกถอน':news,bankrupt}:{})};
 const units=s.finance.holdings?.[a.id]??0;
 if(bankrupt&&units>0){s.timeline.unshift({id:'market-bankrupt-'+a.id+'-'+s.simulationMonth,month:s.simulationMonth,ageYears:Math.floor((s.simulationMonth-s.player.birthMonth)/12),type:'FINANCE',title:a.name+' ถูกเพิกถอน',detail:'หุ้นที่ถืออยู่สูญเสียมูลค่า'});continue;}
 const dividend=Math.round(units*price*a.yield/12*(stock&&profit<=0?0:1));
 if(dividend>0)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:dividend,sourceId:a.id,description:'ผลตอบแทน '+a.name,txSeq:seq++});
 }
}
