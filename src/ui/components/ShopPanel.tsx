import {useState} from 'react';
import {assetOffers,PROPERTY,GENERAL,SPECIAL} from '../../domain/assetInventory.ts';
import {creditQuote} from '../../domain/assetCredit.ts';
import {formatThb} from '../../domain/money.ts';
import {getAgeInYears} from '../../domain/time.ts';
import type {AssetOffer} from '../../domain/assetInventory.ts';
import type {GameState} from '../../domain/types.ts';
import {CategoryGrid} from './CategoryGrid.tsx';
import {PixelIcon} from './PixelIcon.tsx';

type Shelf='home'|'vehicle'|'music'|'other';
const shelves=[
 {id:'home',label:'บ้านและที่ดิน',icon:'🏠'},
 {id:'vehicle',label:'ยานพาหนะ',icon:'🚗'},
 {id:'music',label:'อุปกรณ์ดนตรี',icon:'🎸'},
 {id:'other',label:'ทรัพย์สินอื่น',icon:'💍'},
] as const;
function onShelf(a:AssetOffer,s:Shelf){
 if(s==='home')return PROPERTY.includes(a.kind);
 if(s==='vehicle')return [...GENERAL,...SPECIAL].includes(a.kind);
 return s==='music'?a.id.startsWith('instrument-'):a.kind==='VALUABLE'&&!a.id.startsWith('instrument-');
}
export function ShopPanel({state,busy,onBuy,onFinance}:{state:GameState;busy:boolean;onBuy:(id:string)=>void;onFinance?:(id:string)=>void}){
 const [shelf,setShelf]=useState<Shelf|null>(null),[query,setQuery]=useState('');
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const offers=assetOffers(state).filter(a=>shelf&&onShelf(a,shelf)&&(a.name+' '+a.detail).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).sort((a,b)=>a.priceSatang-b.priceSatang);
 return <div className="space-y-3">
  {shelf?<><button type="button" className="pixel-btn" onClick={()=>{setShelf(null);setQuery('')}}>‹ หมวดสินค้า</button><h3 className="font-bold">{shelves.find(x=>x.id===shelf)?.label}</h3><input className="w-full" aria-label="ค้นหาสินค้า" placeholder="ค้นหาชื่อ รุ่น หรือทำเล" value={query} onChange={e=>setQuery(e.target.value)}/>
   {offers.map(a=>{const quote=age>=20?creditQuote(state,a.id):null;return <div key={a.id} className="menu-row border-b"><span className="menu-icon"><PixelIcon icon={a.icon} size={40}/></span><div className="flex-1 min-w-0"><strong>{a.name}</strong><p className="text-xs">{a.detail}</p><p>{formatThb(a.priceSatang)}</p>{a.sourceUrl?<p className="text-xs">ราคาอ้างอิง ณ {a.priceAsOf} · <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer">ดูราคาจากผู้ขาย ↗</a></p>:<p className="text-xs">ราคาประเมินในเกม</p>}{quote&&<p className="text-xs">ผ่อน: ดาวน์ {formatThb(quote.down)} · {formatThb(quote.payment)}/เดือน ({quote.months} เดือน)</p>}</div><div className="flex flex-col gap-1"><button type="button" className="pixel-btn" disabled={busy||age<a.minAge||state.finance.cashSatang<a.priceSatang} onClick={()=>onBuy(a.id)}>ซื้อ</button>{quote&&onFinance&&<button type="button" className="pixel-btn" disabled={busy||!quote.eligible} onClick={()=>onFinance(a.id)}>ผ่อนซื้อ</button>}</div></div>})}{!offers.length&&<p>ไม่พบสินค้า</p>}</>:<><p className="text-sm">เลือกหมวดเพื่อซื้อของ เงินจะหักครั้งเดียวและของจะอยู่ในสินทรัพย์ ซื้อเครื่องดนตรีแล้วซ้อมเองได้ฟรี</p><CategoryGrid items={shelves} onSelect={id=>setShelf(id as Shelf)}/></>}
 </div>;
}
