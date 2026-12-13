import type {GameState,Lifestyle} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {recordLedgerTransaction,thbToSatang,formatThb} from './money.ts';
export type LifestyleEffects={health:number;happiness:number;appearance:number};
export const LIFESTYLE_BALANCE:Record<Lifestyle,LifestyleEffects&{personalHours:number;description:string}>={
 FRUGAL:{health:-18,happiness:-22,appearance:-20,personalHours:28,description:'งบอาหาร ของใช้ส่วนตัว และการพักผ่อนจำกัด'},
 BASIC:{health:-5,happiness:-7,appearance:-5,personalHours:24,description:'ทำอาหารและดูแลบ้านเอง จำกัดของฟุ่มเฟือย'},
 NORMAL:{health:0,happiness:0,appearance:0,personalHours:21,description:'อาหารหลากหลายและมีงบพักผ่อนตามปกติ'},
 COMFORTABLE:{health:4,happiness:6,appearance:5,personalHours:17,description:'อาหารดีขึ้น มีบริการช่วยประหยัดเวลา'},
 LUXURY:{health:6,happiness:10,appearance:9,personalHours:12,description:'มีงบบริการดูแลบ้านและตัวเอง'},
 ELITE:{health:8,happiness:13,appearance:12,personalHours:7,description:'มีบริการส่วนตัวช่วยจัดการธุระประจำวัน'}
};
const tier=(s:GameState)=>s.player.lifestyle??'BASIC';
const age=(s:GameState)=>s.simulationMonth-s.player.birthMonth;
const draw=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':lifestyle:'+key)).value;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const keys=['health','happiness','appearance'] as const;
export function lifestyleTarget(s:GameState):LifestyleEffects{
 if(age(s)<216)return {health:0,happiness:0,appearance:0};
 const t=LIFESTYLE_BALANCE[tier(s)],c=s.player.core,rs=s.player.routines??{};
 const cooking=(s.player.skills['skill.cooking']?.level??0)>=20||Object.values(rs).some(r=>r.activityId==='act.cooking'&&r.days>=2);
 const care=Object.values(rs).some(r=>['act.skincare','act.sunscreen'].includes(r.activityId)&&r.days>=3);
 const exercise=Object.values(rs).some(r=>['act.weights','act.calisthenics','act.running','act.swimming','act.judo','act.yoga'].includes(r.activityId)&&r.days>=2);
 const target={health:t.health,happiness:t.happiness,appearance:t.appearance};
 if(target.health<0){target.health*=1-(cooking ? .25 : 0)-(exercise ? .15 : 0);if(c?.diet==='UNSTRUCTURED')target.health-=2;}
 if(target.appearance<0)target.appearance*=care ? .55 : 1;
 if(target.happiness<0&&exercise)target.happiness*=.85;
 if(s.finance.cashSatang<0)for(const k of keys)target[k]=Math.min(0,target[k]);
 return {health:Math.round(target.health),happiness:Math.round(target.happiness),appearance:Math.round(target.appearance)};
}
export function lifestylePersonalHours(s:GameState){if(age(s)<216)return 21;const h=LIFESTYLE_BALANCE[tier(s)].personalHours;return s.finance.cashSatang<0?Math.max(21,h):h;}
export function lifestyleEffect(s:GameState,key:string){if(age(s)<216||!keys.includes(key as typeof keys[number]))return 0;return s.player.lifestyleEffects?.[key as typeof keys[number]]??0;}
export function advanceLifestyle(s:GameState){
 if(age(s)<216)return;
 const target=lifestyleTarget(s),prev=s.player.lifestyleEffects??{health:0,happiness:0,appearance:0};
 const approach=(a:number,b:number)=>a===b?a:a+Math.sign(b-a)*Math.min(Math.abs(b-a),Math.max(1,Math.round(Math.abs(b-a)*.25)));
 s.player.lifestyleEffects={health:approach(prev.health,target.health),happiness:approach(prev.happiness,target.happiness),appearance:approach(prev.appearance,target.appearance)};
}
// Ten themes per tier, with three different journal introductions. Narratives do not grant items or duplicate stat effects.
const stories:Record<Lifestyle,readonly string[]>={
 FRUGAL:['ฉันต้องจำกัดงบอาหารจนมื้ออาหารซ้ำเดิมบ่อยครั้ง','ฉันเลือกอาหารราคาถูกแทนอาหารที่หลากหลาย','ฉันเลื่อนการซื้อของใช้ส่วนตัวที่ใกล้หมด','ฉันพยายามซ่อมของใช้แทนการเปลี่ยนใหม่','ฉันจำกัดงบเสื้อผ้าและการดูแลตัวเอง','ฉันต้องจัดการงานบ้านและธุระเองเกือบทั้งหมด','ฉันลดกิจกรรมพักผ่อนเพื่อประหยัดเงิน','ฉันรู้สึกว่าการใช้ชีวิตต้องวางแผนค่าใช้จ่ายทุกบาท','ฉันเลือกใช้ของเดิมให้นานที่สุด','ฉันมีเวลาว่างน้อยลงเพราะต้องจัดการชีวิตด้วยงบจำกัด'],
 BASIC:['ฉันวางแผนมื้ออาหารและทำอาหารเองเพื่อประหยัด','ฉันจำกัดการซื้อเสื้อผ้าให้เหลือเฉพาะที่จำเป็น','ฉันเลือกกิจกรรมพักผ่อนที่ไม่เสียเงินมาก','ฉันจัดสรรงบของใช้ส่วนตัวอย่างระมัดระวัง','ฉันใช้เวลาจัดการงานบ้านด้วยตัวเอง','ฉันเปรียบเทียบราคาก่อนซื้อของ','ฉันลดค่าใช้จ่ายที่ไม่จำเป็นเพื่อเหลือเงินเก็บ','ฉันพยายามดูแลของใช้ให้มีอายุยาวขึ้น','ฉันเลือกความสะดวกเท่าที่งบจะอำนวย','ฉันให้ความสำคัญกับค่าใช้จ่ายจำเป็นก่อนความบันเทิง'],
 NORMAL:['ฉันจัดงบอาหารและของใช้ได้ค่อนข้างลงตัว','ฉันมีงบพักผ่อนบ้างโดยไม่ต้องใช้จ่ายฟุ่มเฟือย','ฉันสามารถเปลี่ยนของใช้ที่จำเป็นได้ตามสมควร','ฉันแบ่งเวลางานบ้านกับกิจกรรมส่วนตัวได้','ฉันเลือกอาหารที่หลากหลายขึ้น','ฉันมีงบดูแลเสื้อผ้าและสุขอนามัยตามปกติ','ฉันพยายามรักษาสมดุลระหว่างเงินเก็บและความสบาย','ฉันไม่ต้องลดค่าใช้จ่ายทุกอย่างจนตึงมือ','ฉันจัดการธุระประจำวันได้ตามปกติ','ฉันมีโอกาสพักผ่อนและดูแลตัวเองเป็นครั้งคราว'],
 COMFORTABLE:['ฉันมีงบเลือกอาหารและของใช้ที่เหมาะกับตัวเองมากขึ้น','ฉันสามารถใช้บริการช่วยจัดการงานบ้านบางส่วน','ฉันมีเวลาว่างสำหรับพักผ่อนมากขึ้น','ฉันมีงบดูแลสุขภาพผิวและเสื้อผ้าได้ดีขึ้น','ฉันไม่ต้องเสียเวลามากกับการตามหาของราคาถูก','ฉันมีทางเลือกในการจัดการธุระที่สะดวกขึ้น','ฉันจัดงบไว้สำหรับกิจกรรมที่ชอบได้มากขึ้น','ฉันสามารถเปลี่ยนของใช้ที่เสื่อมสภาพได้ง่ายขึ้น','ฉันมีความยืดหยุ่นในการจัดตารางชีวิต','ฉันมีโอกาสใช้เวลาร่วมกับคนใกล้ชิดมากขึ้น'],
 LUXURY:['ฉันมีงบใช้บริการดูแลความสะอาดและจัดการธุระ','ฉันเข้าถึงอาหารคุณภาพดีและบริการที่สะดวกกว่าเดิม','ฉันมีงบดูแลรูปลักษณ์และเสื้อผ้าเป็นประจำ','ฉันลดเวลาที่ต้องเสียไปกับงานบ้านได้มาก','ฉันมีทางเลือกในการพักผ่อนที่หลากหลายขึ้น','ฉันสามารถใช้บริการจัดส่งและจัดการของใช้ได้สะดวก','ฉันมีเวลาสำหรับงานอดิเรกมากขึ้นหากตารางเอื้อ','ฉันสามารถจัดงบสำรองสำหรับของใช้ชำรุดได้ง่ายขึ้น','ฉันมีงบเข้าถึงบริการดูแลตัวเองที่ดีขึ้น','ฉันมีความสะดวกสบายมากขึ้นแต่ยังต้องจัดการภาระงาน'],
 ELITE:['ฉันมีงบสำหรับบริการส่วนตัวที่ช่วยจัดการธุระ','ฉันสามารถใช้บริการช่วยทำอาหารและดูแลความเป็นอยู่','ฉันมีทางเลือกด้านการดูแลสุขภาพและรูปลักษณ์มากขึ้น','ฉันลดเวลาที่เสียไปกับงานบ้านและการจัดซื้อของใช้ได้มาก','ฉันสามารถจัดตารางกิจกรรมส่วนตัวได้ยืดหยุ่นขึ้น','ฉันมีงบสำหรับบริการที่ช่วยลดภาระประจำวัน','ฉันมีทางเลือกในการพักผ่อนที่สะดวกสบาย','ฉันมีงบจัดการปัญหาของใช้ชำรุดโดยไม่ต้องเลื่อนนาน','ฉันมีโอกาสทุ่มเวลาให้ทักษะและความสนใจมากขึ้น','ฉันสามารถมอบหมายธุระทั่วไปให้บริการภายนอกได้']
};
export function lifestyleJournal(s:GameState){
 const months=age(s);if(months<228)return;const slot=months%12,year=Math.floor(months/12);
 if(slot!==0&&slot!==4&&slot!==8)return;
 if(slot!==0&&draw(s,'extra:'+year+':'+slot)>.45)return;
 const id='lifestyle-'+s.playerId+'-'+s.simulationMonth;
 if(s.timeline.some(x=>x.id===id))return;
 const selected=tier(s),effective=s.finance.cashSatang<0&&LIFESTYLE_BALANCE[selected].health>0?'BASIC':selected;
 const pool=stories[effective],offset=Math.floor(draw(s,'story:'+effective)*pool.length);
 const index=(offset+year*3+Math.floor(slot/4))%pool.length;
 const intro=['ปีนี้','ช่วงที่ผ่านมา','ระหว่างปีนี้'][Math.floor(draw(s,'intro:'+year+':'+slot)*3)];
 let detail=intro+' '+pool[index];
 const h=s.finance.housing;
 if(slot===0&&effective==='FRUGAL'&&h?.mode==='RENT'&&h.rentType==='ROOM')detail='ปีนี้ฉันใช้ชีวิตในห้องเช่าขนาดเล็กและต้องจำกัดงบของใช้ประจำวัน';
 if(slot===0&&h?.mode==='OWN'&&s.finance.assets?.some(a=>a.id===h.assetId&&['HOUSE','CONDO'].includes(a.kind))&&draw(s,'repair:'+year)<.22){
  const cost=thbToSatang(Math.round(300+draw(s,'repair-cost:'+year)*900));
  if(s.finance.cashSatang>=cost){s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'LIVING',amountSatang:-cost,sourceId:'lifestyle-repair',description:'ซ่อมแซมของใช้ในที่พัก',txSeq:880000});detail+=' · ซ่อมแซมของใช้ในบ้าน '+formatThb(cost);}
  else detail+=' · ของใช้ในบ้านต้องซ่อม แต่ยังไม่มีงบเพียงพอ';
 }
 if(s.finance.cashSatang<0&&effective!==selected)detail+=' · ค่าใช้จ่ายเกินกำลัง จึงไม่ได้รับความสะดวกสบายเต็มที่';
 s.timeline.unshift({id,month:s.simulationMonth,ageYears:year,type:'LIFE',title:'คุณภาพชีวิตในปีนี้',detail});
}
