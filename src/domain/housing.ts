import type {GameState,OwnedAsset} from './types.ts';import {provinceEconomy} from './economyBalance.ts';import {getAgeInYears} from './time.ts';import {recordLedgerTransaction,thbToSatang} from './money.ts';
export const RENT_TYPES=[{id:'DORM',name:'หอพักประหยัด',base:1500,detail:'18 ตร.ม. · ห้องน้ำรวม'},{id:'ROOM',name:'ห้องเช่า',base:2500,detail:'22 ตร.ม. · ห้องน้ำส่วนตัว'},{id:'STUDIO',name:'อพาร์ตเมนต์',base:4000,detail:'28 ตร.ม. · เฟอร์นิเจอร์พื้นฐาน'},{id:'CONDO',name:'คอนโด',base:5500,detail:'30 ตร.ม. · 1 ห้องนอน'},{id:'TOWNHOME',name:'ทาวน์โฮมเช่า',base:7500,detail:'85 ตร.ม. · 2 ห้องนอน'},{id:'HOUSE',name:'บ้านเช่า',base:8500,detail:'100 ตร.ม. · 2 ห้องนอน'},{id:'DETACHED',name:'บ้านเดี่ยวเช่า',base:18000,detail:'180 ตร.ม. · 3 ห้องนอน'},{id:'PENTHOUSE',name:'เพนต์เฮาส์เช่า',base:65000,detail:'200 ตร.ม. · 3 ห้องนอน'},{id:'MANSION',name:'คฤหาสน์เช่า',base:180000,detail:'600 ตร.ม. · 5 ห้องนอน'}] as const;
export function rentPrice(s:GameState,id:string){const base=RENT_TYPES.find(x=>x.id===id)?.base??2500,e=provinceEconomy(s.player.identity.currentProvinceId);return thbToSatang(Math.round(base*e.cost*s.world.costOfLivingIndex/100/100)*100);}
export function assetProvince(a:OwnedAsset){return a.provinceId??(a.offerId==='house-bkk'||a.offerId==='condo'?'prov.bkk':a.offerId==='townhouse'?'prov.nonthaburi':undefined);}
export function isResidence(a:OwnedAsset){return a.kind==='HOUSE'||a.kind==='CONDO';}
export function familyHome(s:GameState){return s.player.identity.currentProvinceId===s.player.identity.birthProvinceId&&s.social.relationships.some(r=>r.alive&&(r.relation==='FATHER'||r.relation==='MOTHER'||r.caregiver===true));}
export function housingCost(s:GameState,fullLiving:number){const h=s.finance.housing;if(!h)return fullLiving;const rest=Math.round(fullLiving*.65);
 if(h.mode==='SHELTER')return Math.min(rest,thbToSatang(1800));
 if(h.mode==='OWN'){const a=s.finance.assets?.find(a=>a.id===h.assetId&&isResidence(a)&&!a.rentedOut&&assetProvince(a)===s.player.identity.currentProvinceId);if(a)return rest+Math.round(a.valueSatang*.003/12);}
 if(h.mode==='FAMILY'&&familyHome(s))return rest;
 return rest+rentPrice(s,h.rentType??'ROOM');
}
export function rentIncome(a:OwnedAsset){return Math.max(0,Math.round(a.valueSatang*.045/12*.85));}
export function housingAction(s:GameState,action:string,id?:string):{ok:boolean;message:string}{
 const fail=(message:string)=>({ok:false,message});if(getAgeInYears(s.simulationMonth,s.player.birthMonth)<18)return fail('ยังต้องอยู่ในการดูแลของผู้ปกครอง');const a=s.finance.assets?.find(x=>x.id===id);let message='';
 if(action==='HOME_SHELTER'){if(s.finance.cashSatang>=0)return fail('สำหรับผู้ที่ขาดที่พักและเงินใช้จ่าย');s.finance.housing={mode:'SHELTER'};message='ขอพักในที่พักชั่วคราว';}
 else if(action==='HOME_FAMILY'){if(!familyHome(s))return fail('ไม่มีบ้านครอบครัวในจังหวัดนี้');s.finance.housing={mode:'FAMILY'};message='กลับไปพักกับครอบครัว';}
 else if(action==='HOME_RENT'){const r=RENT_TYPES.find(x=>x.id===id);if(!r)return fail('ไม่พบประเภทที่พัก');if(s.finance.housing?.mode==='RENT'&&s.finance.housing.rentType===r.id)return fail('พักอยู่ที่นี่แล้ว');const cost=rentPrice(s,r.id);if(s.finance.cashSatang<cost)return fail('เงินค่าขนย้ายและเข้าอยู่ไม่พอ');s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'LIVING',amountSatang:-cost,sourceId:'move-in',description:'ค่าเข้าอยู่และขนย้าย (ครั้งเดียว)',txSeq:74001+s.revision});s.finance.housing={mode:'RENT',rentType:r.id};message='ย้ายเข้า'+r.name;}
 else if(action==='HOME_OWN'){if(!a||!isResidence(a)||assetProvince(a)!==s.player.identity.currentProvinceId||a.rentedOut)return fail('ต้องเป็นบ้านว่างของตนเองในจังหวัดปัจจุบัน');s.finance.housing={mode:'OWN',assetId:a.id};message='เข้าอยู่ '+a.name;}
 else if(action==='RENT_OUT'){if(!a||!isResidence(a)||s.finance.housing?.assetId===a.id||a.rentedOut)return fail('ต้องเป็นที่พักว่างที่ไม่ได้เข้าอยู่เอง');a.rentedOut=true;message='เริ่มปล่อยเช่า '+a.name;}
 else if(action==='STOP_RENT'){if(!a?.rentedOut)return fail('ยังไม่ได้ปล่อยเช่า');a.rentedOut=false;message='หยุดปล่อยเช่า '+a.name;}
 else return fail('ไม่พบคำสั่ง');
 s.timeline.unshift({id:'housing-'+s.revision,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'LIFE',title:message,detail:''});
 return {ok:true,message};
}
export function settleRent(s:GameState){let seq=8500;for(const a of s.finance.assets??[])if(a.rentedOut&&isResidence(a)){const amount=rentIncome(a);if(amount>0)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:amount,sourceId:a.id,description:'รายได้ค่าเช่าสุทธิประมาณการ '+a.name,txSeq:seq++});}}
