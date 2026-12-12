import { useState } from 'react';
import type { GameState,Lifestyle } from '../../domain/types.ts';
import { LIFESTYLES } from '../../domain/coreStats.ts';
import { formatThb,thbToSatang } from '../../domain/money.ts';
import { CategoryGrid, CategoryPage, FeaturePending } from './CategoryGrid.tsx';
import { FinancePanel } from './FinancePanel.tsx';
const categories=[{id:'finance',label:'สรุปข้อมูลการเงิน',icon:'💵'},{id:'invest',label:'การลงทุน',icon:'📈'},{id:'property',label:'ที่ดินและที่อยู่อาศัย',icon:'🏠'},{id:'vehicles',label:'ยานพาหนะ',icon:'🚗'},{id:'valuables',label:'ทรัพย์สินมีค่า',icon:'💍'}] as const;
const items:Record<string,readonly {id:string;label:string;icon:string}[]> = {
 invest:[{id:'stocks',label:'หุ้น',icon:'📊'},{id:'crypto',label:'คริปโต',icon:'₿'},{id:'bank',label:'เงินฝากธนาคาร',icon:'🏦'},{id:'funds',label:'กองทุนรวม',icon:'📈'},{id:'bonds',label:'พันธบัตร',icon:'📜'},{id:'gold',label:'ทองคำ',icon:'🪙'}],
 property:[{id:'land',label:'ที่ดิน',icon:'🌳'},{id:'house',label:'บ้าน',icon:'🏡'},{id:'condo',label:'คอนโด',icon:'🏢'},{id:'rental',label:'ที่พักเช่า',icon:'🔑'}],
 vehicles:[{id:'car',label:'รถยนต์',icon:'🚗'},{id:'motorcycle',label:'มอเตอร์ไซค์',icon:'🏍️'},{id:'bike',label:'จักรยาน',icon:'🚲'},{id:'plane',label:'เครื่องบิน',icon:'✈️'},{id:'boat',label:'เรือ',icon:'🚤'}],
 valuables:[{id:'necklace',label:'สร้อย',icon:'📿'},{id:'ring',label:'แหวน',icon:'💍'},{id:'watch',label:'นาฬิกา',icon:'⌚'},{id:'collectibles',label:'ของสะสม',icon:'🏺'}],
};
export function AssetsHub({state,onPersonal,busy=false,onBank,onLifestyle}:{state:GameState;onPersonal:(id:'SKILLS'|'HEALTH')=>void;busy?:boolean;onBank?:(dir:'DEPOSIT'|'WITHDRAW',amount:number)=>void;onLifestyle?:(v:Lifestyle)=>void}){
 const [amount,setAmount]=useState('1000');
 const [category,setCategory]=useState<string|null>(null);
 const [item,setItem]=useState<string|null>(null);
 const selected=categories.find(c=>c.id===category);
 const detail=category&&item?items[category]?.find(i=>i.id===item):undefined;
 const back=()=>{if(item)setItem(null);else setCategory(null)};
 if(category==='finance')return <div className="space-y-3"><button type="button" className="pixel-btn px-3" onClick={back}>‹ สินทรัพย์</button><FinancePanel state={state}/><CategoryPage title="ระดับการใช้ชีวิต"><select disabled={busy||state.simulationMonth-state.player.birthMonth<216} value={state.player.lifestyle??'BASIC'} onChange={e=>onLifestyle?.(e.target.value as Lifestyle)}>{Object.entries(LIFESTYLES).map(([id,l])=><option key={id} value={id}>{l.name} · {formatThb(thbToSatang(l.cost))}/เดือน</option>)}</select></CategoryPage></div>;
 if(detail)return <CategoryPage title={detail.label} onBack={back}>{item==='bank'?<><p className="text-sm">ยอดเงินฝากปัจจุบัน</p><p className="text-xl font-bold">{formatThb(state.finance.bankDepositSatang)}</p><p className="text-sm">ดอกเบี้ย {(state.world.depositInterestRate*100).toFixed(2)}% ต่อปี</p><input type="number" min="1" value={amount} onChange={e=>setAmount(e.target.value)} aria-label="จำนวนบาท"/><div className="flex gap-2">{(['DEPOSIT','WITHDRAW'] as const).map(d=><button type="button" className="pixel-btn" key={d} disabled={busy||state.simulationMonth-state.player.birthMonth<180||!Number.isFinite(Number(amount))||Number(amount)<=0} onClick={()=>onBank?.(d,thbToSatang(Number(amount)))}>{d==='DEPOSIT'?'ฝาก':'ถอน'}</button>)}</div></>:<FeaturePending>ยังไม่มีระบบซื้อขายหรือถือครอง {detail.label}</FeaturePending>}</CategoryPage>;
 if(selected)return <CategoryPage title={selected.label} onBack={back}><CategoryGrid items={items[selected.id]??[]} onSelect={setItem}/></CategoryPage>;
 return <CategoryPage title="สินทรัพย์"><CategoryGrid items={categories} onSelect={setCategory}/><div className="border-t border-[var(--border-soft)] pt-3"><h3 className="font-bold text-sm mb-2">ข้อมูลตัวละคร</h3><CategoryGrid items={[{id:'SKILLS',label:'ความสามารถ',icon:'✦'},{id:'HEALTH',label:'สุขภาพ',icon:'♥'}]} onSelect={id=>onPersonal(id==='SKILLS'?'SKILLS':'HEALTH')}/></div></CategoryPage>;
}
