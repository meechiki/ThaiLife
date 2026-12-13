import {macroIndex} from './macroEconomy.ts';
import {marketIndex} from './annualEconomy.ts';
import {provinceEconomy} from './economyBalance.ts';
import type {GameState,AssetKind,OwnedAsset} from './types.ts';
import {thbToSatang,recordLedgerTransaction} from './money.ts';
import {hashSeed,nextRng} from './rng.ts';
import {VEHICLE_CATALOG} from '../content/vehicleCatalog.ts';
export interface AssetOffer{id:string;kind:AssetKind;name:string;detail:string;icon:string;priceSatang:number;minAge:number;provinceId?:string;condition?:number;mileage?:number;sourceUrl?:string;priceAsOf?:string;brand?:string;engineCc?:number}
const o=(id:string,kind:AssetKind,name:string,detail:string,icon:string,baht:number,minAge:number):AssetOffer=>({id,kind,name,detail,icon,priceSatang:thbToSatang(baht),minAge});
export const ASSET_OFFERS:readonly AssetOffer[]=[
o('house-bkk','HOUSE','บ้านเดี่ยว','กรุงเทพมหานคร · 3 ห้องนอน','🏠',5000000,20),o('townhouse','HOUSE','ทาวน์โฮม','นนทบุรี · 2 ห้องนอน','🏠',2200000,20),o('condo','CONDO','คอนโด','กรุงเทพมหานคร · 30 ตร.ม.','🏢',1800000,20),o('land','LAND','ที่ดิน 10 ไร่','ประจวบคีรีขันธ์','🌳',500000,20),o('land-cm','LAND','ที่ดิน 1 ไร่','เชียงใหม่','🌳',850000,20),
...VEHICLE_CATALOG.map(v=>({...o(v.id,'CAR',v.brand+' '+v.model,'รถใหม่ · รุ่นปี '+v.year,'🚗',v.baht,18),sourceUrl:v.source,priceAsOf:'13 ธ.ค. 2569',brand:v.brand})),o('motorbike','MOTORCYCLE','Yamaha FINN','รถใหม่ · รุ่นปี 2026','🏍️',46300,18),o('bike','BICYCLE','จักรยาน','รถทั่วไป','🚲',2500,6),o('boat','BOAT','เรือยนต์','พิเศษ','🚤',1200000,20),o('plane','PLANE','เครื่องบินส่วนตัว','พิเศษ','✈️',85000000,20),o('helicopter','HELICOPTER','เฮลิคอปเตอร์','พิเศษ','🚁',45000000,20),
o('ring','VALUABLE','แหวน','เครื่องประดับ','💍',1000,6),o('necklace','VALUABLE','สร้อย','เครื่องประดับ','📿',200,6),o('ring-small','VALUABLE','แหวน','เครื่องประดับ','💍',50,6),o('watch','VALUABLE','นาฬิกา','เครื่องประดับ','⌚',3200,6),o('gold-necklace','VALUABLE','สร้อยทอง','เครื่องประดับ','📿',45000,18),
 {...o('instrument-guitar-f310','VALUABLE','Yamaha F310 กีตาร์โปร่ง','อุปกรณ์ดนตรี · กีตาร์','🎸',4850,6),sourceUrl:'https://th.yamaha.com/th/musical-instruments/guitars-basses-amps/products/acoustic-guitars/f-fx/lineup.html',priceAsOf:'13 ธ.ค. 2569'},
 {...o('instrument-bass-trbx174','VALUABLE','Yamaha TRBX174 เบสไฟฟ้า','อุปกรณ์ดนตรี · เบส','🎸',9200,6),sourceUrl:'https://th.yamaha.com/th/musical-instruments/guitars-basses-amps/products/electric-basses/trbx/lineup.html',priceAsOf:'13 ธ.ค. 2569'},
 {...o('instrument-drums-dtx452k','VALUABLE','Yamaha DTX452K กลองไฟฟ้า','อุปกรณ์ดนตรี · กลอง','🥁',33000,6),sourceUrl:'https://th.yamaha.com/th/musical-instruments/drums/explore/dtx402-series-products.html',priceAsOf:'13 ธ.ค. 2569'},
 {...o('instrument-keyboard-psr-e383','VALUABLE','Yamaha PSR-E383 คีย์บอร์ด','อุปกรณ์ดนตรี · เปียโน/คีย์บอร์ด','🎹',12000,6),sourceUrl:'https://th.yamaha.com/en/musical-instruments/keyboards/products/portable-keyboards/psr-e383/',priceAsOf:'13 ธ.ค. 2569'},
 {...o('instrument-piano-p145','VALUABLE','Yamaha P-145 เปียโนดิจิทัล','อุปกรณ์ดนตรี · เปียโน/คีย์บอร์ด','🎹',21900,6),sourceUrl:'https://th.yamaha.com/th/musical-instruments/pianos/products/p-series/p-145/',priceAsOf:'13 ธ.ค. 2569'},
 {...o('instrument-violin-v3ska','VALUABLE','Yamaha V3SKA ไวโอลิน','อุปกรณ์ดนตรี · ไวโอลิน','🎻',19000,6),sourceUrl:'https://th.yamaha.com/th/musical-instruments/strings/products/acoustic-strings/',priceAsOf:'13 ธ.ค. 2569'}];
const PROJECT_HOMES:readonly AssetOffer[]=[
 {...o('ap-pleno-ratchaphruek','HOUSE','AP PLENO ราชพฤกษ์–นครอินทร์','ทาวน์โฮม · นนทบุรี · ราคาเริ่มต้น','🏘️',3290000,20),provinceId:'prov.nonthaburi',sourceUrl:'https://www.apthai.com/th/townhome',priceAsOf:'13 ธ.ค. 2569'},
 {...o('ap-pleno-krungthep-kreetha','HOUSE','AP PLENO พระราม 9–กรุงเทพกรีฑา 3','ทาวน์โฮม · กรุงเทพมหานคร · ราคาเริ่มต้น','🏘️',3890000,20),provinceId:'prov.bkk',sourceUrl:'https://www.apthai.com/th/townhome/zone-page/townhome-rama9',priceAsOf:'13 ธ.ค. 2569'},
 {...o('ap-centro-tiwanon','HOUSE','AP CENTRO ติวานนท์–งามวงศ์วาน','บ้านเดี่ยว · นนทบุรี · ราคาเริ่มต้น','🏠',10900000,20),provinceId:'prov.nonthaburi',sourceUrl:'https://www.apthai.com/th/single-detached-house',priceAsOf:'13 ธ.ค. 2569'},
 {...o('ap-goodday-bangmod','CONDO','AP GOOD DAY More บางมด','คอนโด · กรุงเทพมหานคร · ราคาเริ่มต้น','🏢',2190000,20),provinceId:'prov.bkk',sourceUrl:'https://www.apthai.com/th/news/pr/2h-2026-business-plan',priceAsOf:'13 ธ.ค. 2569'},
];
const VERIFIED_MOTORCYCLES:readonly AssetOffer[]=[
 {...ASSET_OFFERS.find(x=>x.id==='motorbike')!,brand:'Yamaha',engineCc:115,sourceUrl:'https://www.yamaha-motor.co.th/commuter/finn-2026/overview',priceAsOf:'13 ธ.ค. 2569'},
 {...o('yamaha-nmax','MOTORCYCLE','Yamaha NMAX Standard','รถใหม่ · รุ่นปี 2026','🏍️',98500,18),brand:'Yamaha',engineCc:155,sourceUrl:'https://www.yamaha-motor.co.th/commuter/nmax-2026/overview',priceAsOf:'13 ธ.ค. 2569'},
];
const EXTRA_VEHICLES:readonly AssetOffer[]=[
 {...o('btwin-riverside500','BICYCLE','BTWIN Riverside 500 20 นิ้ว','จักรยานเด็ก','🚲',5500,6),brand:'BTWIN',sourceUrl:'https://www.decathlon.co.th/en-TH/p/20-riverside-500-cnfr-btwin-8942410.html',priceAsOf:'13 ธ.ค. 2569'},
 {...o('rockrider-riverside500','BICYCLE','Rockrider Riverside 500','จักรยานไฮบริด','🚲',10000,12),brand:'Rockrider',sourceUrl:'https://www.decathlon.co.th/p/8941685.html',priceAsOf:'13 ธ.ค. 2569'},
 {...o('yamaha-ar190','BOAT','Yamaha AR190','ราคา US $42,999 × 35 บาท/USD (เรทจำลอง ไม่รวมภาษีนำเข้า)','🚤',1504965,20),brand:'Yamaha',sourceUrl:'https://www.delamomotorsports.com/showroom/specs/2026/yamaha/ar190',priceAsOf:'รุ่นปี 2569'},
 {...o('searay-spx190','BOAT','Sea Ray SPX 190','ราคา US $69,600 × 35 บาท/USD (เรทจำลอง ไม่รวมภาษีนำเข้า)','🚤',2436000,20),brand:'Sea Ray',sourceUrl:'https://www.searay.com/eu/en/boat-configurator.SPX190',priceAsOf:'รุ่นปี 2570'},
 {...o('robinson-r22','HELICOPTER','Robinson R22 Beta II','ราคา US $375,000 × 35 บาท/USD (เรทจำลอง ไม่รวมภาษีนำเข้า)','🚁',13125000,20),brand:'Robinson',sourceUrl:'https://www.robinsonheli.com/api/files/2039/rhc-r22-pricelist-1-january-2025.pdf',priceAsOf:'1 ม.ค. 2568'},
 {...o('cirrus-sr22','PLANE','Cirrus SR22','ราคา US $931,900 × 35 บาท/USD (เรทจำลอง ไม่รวมภาษีนำเข้า)','✈️',32616500,20),brand:'Cirrus',sourceUrl:'https://cirrusaircraft.com/wp-content/uploads/2024/01/International_SR22_PriceList_2026.pdf',priceAsOf:'รุ่นปี 2569'},
 {...o('honda-wave110','MOTORCYCLE','Honda Wave110','รถใหม่ · ล้อซี่ลวด สตาร์ทเท้า','🏍️',39000,18),brand:'Honda',engineCc:109.5,sourceUrl:'https://autotest.asia/thailand/motorbikes/honda-wave-110i',priceAsOf:'รุ่นปี 2569'},
 {...o('honda-wave110-used','MOTORCYCLE','Honda Wave110 มือสอง','ราคาประเมินในเกม · รถมือสอง','🏍️',22000,18),brand:'Honda',engineCc:109.5,condition:76,mileage:24000},
 {...o('mg4-d','CAR','MG MG4 D','รถใหม่ · รุ่นปี 2026','🚗',669900,18),brand:'MG',sourceUrl:'https://onlinebooking.mgcars.com/showroom',priceAsOf:'13 ธ.ค. 2569'},
 {...o('ford-ranger-xl','CAR','Ford Ranger XL','ราคาเริ่มต้น · รุ่นปี 2026','🚗',779000,18),brand:'Ford',sourceUrl:'https://www.ford.co.th/trucks/ford-ranger/xl/',priceAsOf:'13 ธ.ค. 2569'},
 {...o('nissan-almera-e','CAR','Nissan Almera E CVT','รถใหม่ · รุ่นปี 2026','🚗',573000,18),brand:'Nissan',sourceUrl:'https://www.nissan.co.th/news/nissan-almera-26my-arrives-with-euro-6-emission-standard.html',priceAsOf:'รุ่นปี 2569'},
 {...o('nissan-almera-v','CAR','Nissan Almera V CVT','รถใหม่ · รุ่นปี 2026','🚗',669000,18),brand:'Nissan',sourceUrl:'https://www.nissan.co.th/news/nissan-almera-26my-arrives-with-euro-6-emission-standard.html',priceAsOf:'รุ่นปี 2569'},
 {...o('suzuki-swift-gl','CAR','Suzuki Swift GL','ราคาอ้างอิงปี 2025','🚗',567000,18),brand:'Suzuki',sourceUrl:'https://www.suzuki.co.th/news/articles/news-205',priceAsOf:'ก.พ. 2568'},
 {...o('tesla-model-y','CAR','Tesla Model Y','ราคาหน้าเลือกซื้อ ณ วันที่ตรวจ','🚗',1719000,18),brand:'Tesla',sourceUrl:'https://www.tesla.com/th_th/modely/design?redirect=no&referral=petr686133',priceAsOf:'13 ธ.ค. 2569'},
];
const ALWAYS=new Set(['car','sedan','motorbike','bike','boat','plane','helicopter','used-car','used-bike','yamaha-nmax','honda-wave110','honda-wave110-used']);
const isVehicle=(a:AssetOffer)=>['CAR','MOTORCYCLE','BICYCLE','BOAT','PLANE','HELICOPTER'].includes(a.kind);
export function annualVehicleStock(s:GameState,offers:readonly AssetOffer[]){const year=Math.floor(s.simulationMonth/12);return offers.filter(a=>!isVehicle(a)||ALWAYS.has(a.id)||nextRng(hashSeed(s.seed+':vehicle-stock:'+year+':'+a.id)).value<.65);}
export function vehicleBrand(a:AssetOffer){return a.brand??(isVehicle(a)?'ทั่วไป':'');}
export function vehicleEngineCc(id:string){return [...EXTRA_VEHICLES,...VERIFIED_MOTORCYCLES].find(a=>a.id===id)?.engineCc;}
export function assetOffers(s:GameState):AssetOffer[]{
 const id=s.player.identity.currentProvinceId,e=provinceEconomy(id),scale=id==='prov.bkk'?1.8:id==='prov.phuket'?1.65:Math.max(.55,e.cost*e.cost);
 const local=(key:string,kind:AssetKind,name:string,detail:string,icon:string,base:number)=>({...o('local:'+id+':'+key,kind,name,e.name+' · '+detail,icon,Math.round(base*scale/10000)*10000,20),provinceId:id});
 return annualVehicleStock(s,[...ASSET_OFFERS.filter(x=>!PROPERTY.includes(x.kind)&&x.id!=='motorbike'),...VERIFIED_MOTORCYCLES,...EXTRA_VEHICLES,...PROJECT_HOMES,local('house','HOUSE','บ้านเดี่ยวจำลอง','3 ห้องนอน · ประเมินตามจังหวัด','🏠',2200000),local('town','HOUSE','ทาวน์โฮมจำลอง','2 ห้องนอน · ประเมินตามจังหวัด','🏘️',1300000),local('condo','CONDO','คอนโดจำลอง','30 ตร.ม. · ประเมินตามจังหวัด','🏢',950000),local('land','LAND','ที่ดินจำลอง','1 ไร่ · ประเมินตามจังหวัด','🌳',450000),local('studio-used','CONDO','คอนโดสตูดิโอมือสอง','22 ตร.ม. · สภาพพอใช้','🏢',420000),local('condo-used','CONDO','คอนโดมือสอง','28 ตร.ม. · 1 ห้องนอน','🏢',680000),local('condo-one','CONDO','คอนโด 1 ห้องนอน','38 ตร.ม.','🏢',1450000),local('condo-two','CONDO','คอนโด 2 ห้องนอน','65 ตร.ม.','🏢',2600000),local('condo-luxury','CONDO','คอนโดหรู','100 ตร.ม. · 2 ห้องนอน','🏢',6500000),local('penthouse','CONDO','เพนต์เฮาส์','220 ตร.ม. · 4 ห้องนอน','🏢',18000000),local('small-house','HOUSE','บ้านชั้นเดียวขนาดเล็ก','2 ห้องนอน · 45 ตร.ว.','🏠',850000),local('town-used','HOUSE','ทาวน์เฮาส์มือสอง','2 ห้องนอน · 16 ตร.ว.','🏘️',750000),local('twin','HOUSE','บ้านแฝด','3 ห้องนอน · 35 ตร.ว.','🏘️',1850000),local('town-large','HOUSE','ทาวน์โฮม 3 ชั้น','4 ห้องนอน · 24 ตร.ว.','🏘️',2900000),local('family-house','HOUSE','บ้านเดี่ยว 2 ชั้น','4 ห้องนอน · 70 ตร.ว.','🏠',4200000),local('garden-house','HOUSE','บ้านสวน','3 ห้องนอน · ที่ดิน 1 ไร่','🏡',3500000),local('home-office','HOUSE','โฮมออฟฟิศ','3 ชั้น · พื้นที่ทำงาน','🏘️',4800000),local('villa','HOUSE','พูลวิลล่า','4 ห้องนอน · สระว่ายน้ำ','🏡',9500000),local('mansion','HOUSE','คฤหาสน์','6 ห้องนอน · ที่ดิน 2 ไร่','🏡',28000000),local('estate','HOUSE','คฤหาสน์ระดับพรีเมียม','8 ห้องนอน · ที่ดิน 5 ไร่','🏡',75000000),local('land-small','LAND','ที่ดิน 50 ตารางวา','สำหรับสร้างที่อยู่อาศัย','🌳',85000),local('land-large','LAND','ที่ดิน 5 ไร่','แปลงขนาดใหญ่','🌳',2000000),{...o('used-car','CAR','รถยนต์มือสองจำลอง','อายุ 6 ปี · 90,000 กม. · ราคาประเมิน','🚗',220000,18),condition:74,mileage:90000},{...o('used-bike','MOTORCYCLE','มอเตอร์ไซค์มือสองจำลอง','อายุ 4 ปี · 24,000 กม. · ราคาประเมิน','🏍️',23000,18),condition:75,mileage:24000}]).map(a=>{const index=isVehicle(a)?marketIndex(s,'vehicle'):PROPERTY.includes(a.kind)?marketIndex(s,'property'):macroIndex(s,'goods');return index===100?a:{...a,priceSatang:Math.max(100,Math.round(a.priceSatang*index/100/100)*100)};});
}
export function findAssetOffer(s:GameState,id:string){return assetOffers(s).find(x=>x.id===id);}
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
 const growth=(s.world.economyIndex-100)/350+(macroIndex(s,'demand')-100)/200+(r-.5)*.28;revenue=Math.max(1000000,Math.round(revenue*(1+growth)));
 const margin=.09+(r-.5)*.32-debt/Math.max(revenue,1)*.035-(macroIndex(s,'utility')/Math.max(1,macroIndex(s,'goods'))-1)*.08;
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
