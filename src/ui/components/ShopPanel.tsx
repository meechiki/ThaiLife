import {ProductArt} from './ProductArt.tsx';
import {PetAcquisitionPanel} from './PetAcquisitionPanel.tsx';
import {useState} from 'react';
import {PROPERTY,vehicleBrand} from '../../domain/assetInventory.ts';
import {availableAssetOffers} from '../ageUnlocks.ts';
import {creditQuote,creditTerms} from '../../domain/assetCredit.ts';
import {formatThb} from '../../domain/money.ts';
import {getAgeInYears} from '../../domain/time.ts';
import type {AssetOffer} from '../../domain/assetInventory.ts';
import type {AssetKind,GameState} from '../../domain/types.ts';
import {CategoryGrid} from './CategoryGrid.tsx';

type Shelf='home'|'vehicle'|'music'|'other'|'pets';
const shelves=[
 {id:'home',label:'บ้านและที่ดิน',icon:'🏠'},
 {id:'vehicle',label:'ยานพาหนะ',icon:'🚗'},
 {id:'music',label:'อุปกรณ์ดนตรี',icon:'🎸'},
 {id:'other',label:'ทรัพย์สินอื่น',icon:'💍'},
 {id:'pets',label:'สัตว์เลี้ยง',icon:'🐾'},
] as const;
const vehicles:readonly {kind:AssetKind;label:string;icon:string}[]=[
 {kind:'BICYCLE',label:'จักรยาน',icon:'🚲'},
 {kind:'MOTORCYCLE',label:'มอเตอร์ไซค์',icon:'🏍️'},
 {kind:'CAR',label:'รถยนต์',icon:'🚗'},
 {kind:'BOAT',label:'เรือ',icon:'🚤'},
 {kind:'HELICOPTER',label:'เฮลิคอปเตอร์',icon:'🚁'},
 {kind:'PLANE',label:'เครื่องบิน',icon:'✈️'},
];
export function shopCategory(a:AssetOffer,s:Shelf,vehicleKind:AssetKind|null){
 if(s==='pets')return false;
 if(s==='home')return PROPERTY.includes(a.kind);
 if(s==='vehicle')return vehicleKind===a.kind;
 return s==='music'?a.id.startsWith('instrument-'):a.kind==='VALUABLE'&&!a.id.startsWith('instrument-');
}
export function vehicleGroups(offers:readonly AssetOffer[]){
 return vehicles.map(v=>({...v,id:v.kind,startPriceSatang:offers.filter(a=>a.kind===v.kind).reduce((min,a)=>Math.min(min,a.priceSatang),Infinity)}))
  .filter(v=>Number.isFinite(v.startPriceSatang)).sort((a,b)=>a.startPriceSatang-b.startPriceSatang);
}
export function estimatedMonthlyMaintenance(a:AssetOffer){
 if([...vehicles.map(v=>v.kind)].includes(a.kind))return Math.max(1,Math.round(a.priceSatang*.0015));
 if(a.kind==='HOUSE'||a.kind==='CONDO')return Math.max(1,Math.round(a.priceSatang*.0004));
 return 0;
}
export function ShopPanel({state,busy,onBuy,onFinance,onPet}:{state:GameState;busy:boolean;onBuy:(id:string)=>void;onFinance?:(id:string)=>void;onPet?:(id:string)=>void}){
 const [shelf,setShelf]=useState<Shelf|null>(null),[vehicleKind,setVehicleKind]=useState<AssetKind|null>(null);
 const [query,setQuery]=useState(''),[brand,setBrand]=useState('ทั้งหมด'),[sort,setSort]=useState<'asc'|'desc'>('asc'),[budget,setBudget]=useState('');
 const [creditId,setCreditId]=useState<string|null>(null),[down,setDown]=useState(20),[months,setMonths]=useState(60);
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const all=availableAssetOffers(state);
 const visibleShelves=shelves.filter(s=>s.id==='pets'?age>=6&&!!onPet:all.some(a=>s.id==='vehicle'?vehicles.some(v=>v.kind===a.kind):s.id==='home'?PROPERTY.includes(a.kind):s.id==='music'?a.id.startsWith('instrument-'):a.kind==='VALUABLE'&&!a.id.startsWith('instrument-')));
 const groups=vehicleGroups(all);
 const brands=[...new Set(all.filter(a=>a.kind===vehicleKind).map(vehicleBrand))].sort();
 const offers=all.filter(a=>shelf&&shopCategory(a,shelf,vehicleKind)&&(brand==='ทั้งหมด'||!vehicleKind||vehicleBrand(a)===brand)&&(!budget||a.priceSatang<=Number(budget)*100)&&(a.name+' '+a.detail).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).sort((a,b)=>sort==='asc'?a.priceSatang-b.priceSatang:b.priceSatang-a.priceSatang);
 const back=()=>{setCreditId(null);setQuery('');setBrand('ทั้งหมด');setBudget('');setSort('asc');if(shelf==='vehicle'&&vehicleKind){setVehicleKind(null);return;}setShelf(null);};
 const openLoan=(a:AssetOffer)=>{const terms=creditTerms(a.kind);setDown(Math.max(20,terms.minDown));setMonths(terms.defaultMonths);setCreditId(a.id);};
 return <div className="space-y-3">
  {shelf==='pets'&&onPet?<><button type="button" className="pixel-btn" onClick={back}>‹ หมวดสินค้า</button><h3 className="font-bold">สัตว์เลี้ยง</h3><PetAcquisitionPanel state={state} busy={busy} onPet={onPet}/></>:shelf==='vehicle'&&!vehicleKind?<><button type="button" className="pixel-btn" onClick={back}>‹ หมวดสินค้า</button><h3 className="font-bold">ยานพาหนะ · เรียงตามราคาเริ่มต้น</h3><CategoryGrid items={groups.map(v=>({id:v.id,label:v.label+' · '+formatThb(v.startPriceSatang),icon:v.icon}))} onSelect={id=>setVehicleKind(id as AssetKind)}/></>:shelf?<><button type="button" className="pixel-btn" onClick={back}>‹ {shelf==='vehicle'?'ประเภทยานพาหนะ':'หมวดสินค้า'}</button><h3 className="font-bold">{shelf==='vehicle'?vehicles.find(v=>v.kind===vehicleKind)?.label:shelves.find(x=>x.id===shelf)?.label}</h3><input className="w-full" aria-label="ค้นหาสินค้า" placeholder="ค้นหาชื่อ รุ่น หรือทำเล" value={query} onChange={e=>setQuery(e.target.value)}/>
   {shelf==='vehicle'&&vehicleKind&&<select aria-label="เลือกยี่ห้อรถ" value={brand} onChange={e=>setBrand(e.target.value)}><option value="ทั้งหมด">ทุกยี่ห้อ</option>{brands.map(b=><option key={b} value={b}>{b}</option>)}</select>}
   <div className="grid grid-cols-2 gap-2"><select aria-label="เรียงราคา" value={sort} onChange={e=>setSort(e.target.value as 'asc'|'desc')}><option value="asc">ราคาต่ำ – สูง</option><option value="desc">ราคาสูง – ต่ำ</option></select><input aria-label="งบสูงสุด" type="number" min={0} placeholder="งบสูงสุด (บาท)" value={budget} onChange={e=>setBudget(e.target.value)}/></div><p className="text-xs">สต็อกเปลี่ยนทุกปีในเกม · สินเชื่อและดอกเบี้ยเป็นแบบจำลองในเกม</p><div className="cozy-product-grid">
   {offers.map(a=>{const quote=age>=18?creditQuote(state,a.id):null;const terms=creditTerms(a.kind),plan=creditId===a.id?creditQuote(state,a.id+'|'+down+'|'+months):null,maintenance=estimatedMonthlyMaintenance(a);return <div key={a.id} className="cozy-product"><div className="cozy-product-image"><ProductArt kind={a.kind} icon={a.icon}/></div><div className="min-w-0"><strong>{a.name}</strong><p className="cozy-product-price">{formatThb(a.priceSatang)}</p><details><summary>รายละเอียดสินค้า</summary><p>{a.detail}</p>{maintenance>0&&<p className="text-xs">ค่าดูแลในเกมประมาณ {formatThb(maintenance)}/เดือน · ไม่รวมค่าเดินทาง/ประกัน</p>}{a.sourceUrl?<p className="text-xs">ราคาเริ่มต้นอ้างอิง ณ {a.priceAsOf} (ราคาในเกมเปลี่ยนตามเศรษฐกิจ) · <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer">ดูราคาจากผู้ขาย ↗</a></p>:<p className="text-xs">ราคาประเมินในเกม</p>}{age<a.minAge&&<p className="text-xs">ซื้อได้เมื่ออายุ {a.minAge} ปี</p>}</details></div><div className="flex flex-col gap-1"><button type="button" className="pixel-btn" disabled={busy||age<a.minAge||state.finance.cashSatang<a.priceSatang} onClick={()=>onBuy(a.id)}>ซื้อสด</button>{quote&&onFinance&&<button type="button" className="pixel-btn" disabled={busy} onClick={()=>creditId===a.id?setCreditId(null):openLoan(a)}>{creditId===a.id?'ปิดแผน':'กู้ซื้อ'}</button>}</div>
   {plan&&<section className="pixel-card p-3 w-full space-y-2"><h4 className="font-bold">แผนกู้ซื้อ {a.name}</h4><label className="block">เงินดาวน์ <select aria-label={'เงินดาวน์ '+a.name} value={down} onChange={e=>setDown(Number(e.target.value))}>{[10,20,30,40,50,60,70,80,90].filter(n=>n>=terms.minDown).map(n=><option key={n} value={n}>{n}%</option>)}</select></label><label className="block">ระยะเวลา <select aria-label={'ระยะเวลาผ่อน '+a.name} value={months} onChange={e=>setMonths(Number(e.target.value))}>{terms.months.map(n=><option key={n} value={n}>{n} เดือน</option>)}</select></label><p>ดาวน์ {formatThb(plan.down)} · กู้ {formatThb(plan.principal)}</p><p>ดอกเบี้ยจำลอง {(plan.rate*100).toFixed(1)}% ต่อปี</p><p className="font-bold">ผ่อน {formatThb(plan.payment)}/เดือน</p>{maintenance>0&&<p>ผ่อน + ค่าดูแลประมาณ {formatThb(plan.payment+maintenance)}/เดือน (ไม่รวมค่าเดินทาง/ประกัน)</p>}<p>จ่ายรวมประมาณ {formatThb(plan.total)} เฉพาะราคาซื้อและดอกเบี้ย</p>{plan.reasons.map(reason=><p key={reason} className="text-xs text-[var(--danger)]">• {reason}</p>)}<button type="button" className="pixel-btn" disabled={busy||!plan.eligible} onClick={()=>{onFinance?.(a.id+'|'+down+'|'+months);setCreditId(null)}}>ยืนยันกู้ซื้อ</button></section>}
   </div>})}</div>{!offers.length&&<p>ไม่พบสินค้า</p>}</>:<><p className="text-sm">เลือกหมวดเพื่อซื้อของ เงินดาวน์และค่างวดแสดงก่อนยืนยัน ซื้อเครื่องดนตรีแล้วซ้อมเองได้ฟรี</p><CategoryGrid items={visibleShelves} onSelect={id=>setShelf(id as Shelf)}/></>}
 </div>;
}
