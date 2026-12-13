import {useState} from 'react';
import type {GameState} from '../../domain/types.ts';
import {PET_OFFERS,PET_SPECIES} from '../../domain/pets.ts';
import {getAgeInYears} from '../../domain/time.ts';
import {formatThb,thbToSatang} from '../../domain/money.ts';
import {PixelIcon} from './PixelIcon.tsx';
export function PetAcquisitionPanel({state,busy,onPet}:{state:GameState;busy:boolean;onPet:(id:string)=>void}){
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth),[mode,setMode]=useState<'ADOPT'|'BUY'>('ADOPT');
 const offers=PET_OFFERS.filter(p=>(p.source==='ศูนย์รับเลี้ยง')===(mode==='ADOPT')).slice().sort((a,b)=>a.cost-b.cost);
 if(age<6)return <p className="text-sm">ยังไม่ถึงวัยขอเลี้ยงสัตว์</p>;
 return <div className="space-y-3"><p className="text-sm">{age<18?'เลือกสัตว์ที่อยากเลี้ยงแล้วขออนุญาตผู้ปกครอง ครอบครัวจะเป็นผู้จ่ายค่าแรกเข้าและดูแลตามฐานะ':'เลือกซื้อหรือรับเลี้ยงสัตว์ด้วยเงินของคุณเอง และรับผิดชอบค่าเลี้ยงดูรายเดือน'}</p>
 <div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={mode==='ADOPT'} className="pixel-btn text-sm" onClick={()=>setMode('ADOPT')}>ศูนย์รับเลี้ยง</button><button type="button" aria-pressed={mode==='BUY'} className="pixel-btn text-sm" onClick={()=>setMode('BUY')}>ร้านสัตว์เลี้ยง</button></div>
 <div className="cozy-product-grid">{offers.map(p=><div key={p.id} className="cozy-product"><div className="cozy-product-image"><PixelIcon icon={PET_SPECIES[p.species].icon} size={76}/></div><div className="flex-1 min-w-0"><strong>{PET_SPECIES[p.species].name} · {p.breed}</strong><p className="text-xs">{p.source}</p><p>{mode==='ADOPT'?'ค่าแรกเข้าและอุปกรณ์':'ราคาและอุปกรณ์'} {formatThb(thbToSatang(p.cost))}</p><p className="text-xs">ค่าเลี้ยงดูประมาณ {formatThb(thbToSatang(PET_SPECIES[p.species].monthly))}/เดือน</p></div><button type="button" className="pixel-btn" disabled={busy||state.phase!=='ACTIVE'||(age>=18&&state.finance.cashSatang<thbToSatang(p.cost))} onClick={()=>onPet(p.id)}>{age<18?'ขอผู้ปกครอง':mode==='ADOPT'?'รับเลี้ยง':'ซื้อ'}</button></div>)}</div>
 </div>;
}
