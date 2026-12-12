import {partTimeMonthly} from '../../domain/economyBalance.ts';
import type { ReactNode } from 'react';
import {PART_TIME,FREELANCE,BUSINESSES,MANAGER_MONTHLY_COST} from '../../content/careerExtras.ts';
import {careerExtras,scheduleLoad} from '../../domain/careerLoad.ts';
import {freelancePay} from '../../simulation/careerEconomy.ts';
import {formatThb,thbToSatang} from '../../domain/money.ts';
import {getAgeInYears} from '../../domain/time.ts';
import type {GameState,CareerAction} from '../../domain/types.ts';
import {CategoryPage} from './CategoryGrid.tsx';
type Props={state:GameState;busy:boolean;onAction:(action:CareerAction,id?:string)=>void;section:string};
export function ScheduleMeter({state}:{state:GameState}){const l=scheduleLoad(state);return <section className="pixel-card p-3 space-y-2"><div className="flex justify-between text-sm"><strong>ความแน่นของตารางชีวิต</strong><span>{l.label}</span></div><div className="skill-bar" role="progressbar" aria-label="ความแน่นของตารางชีวิต" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(l.ratio*100)}><div className="schedule-fill" style={{width:l.ratio*100+'%',backgroundColor:l.total>=70?'#c45c4d':l.total>=56?'#de9141':l.total>=42?'#d7b548':'#75a64d'}}/></div></section>;}
export function CareerExtrasPanel({state,busy,onAction,section}:Props){
 const e=careerExtras(state),age=getAgeInYears(state.simulationMonth,state.player.birthMonth),gov=!!state.player.govService;
 const btn=(label:string,action:CareerAction,id?:string,disabled=false)=><button type="button" className="pixel-btn px-3 py-2 text-sm" disabled={busy||disabled} onClick={()=>onAction(action,id)}>{label}</button>;
 const row=(name:string,icon:string,detail:string,button:ReactNode)=><div key={name} className="flex gap-3 items-center border-b border-[var(--border-soft)] py-2"><span className="skill-icon" aria-hidden="true">{icon}</span><div className="flex-1 min-w-0"><strong className="text-sm">{name}</strong><p className="text-xs text-[var(--text-muted)]">{detail}</p></div>{button}</div>;
 if(section==='parttime'){
 const current=PART_TIME.find(j=>j.id===e.partTime?.jobId);
 return <CategoryPage title="อาชีพเสริม / พาร์ทไทม์">{gov&&<p className="text-xs">ระหว่างรับราชการต้องขออนุญาตก่อน เกมยังไม่รองรับ</p>}{age<15&&<p className="text-sm">เริ่มทำงานได้เมื่ออายุ 15 ปี</p>}{current?<>{row(current.name,current.icon,'กำลังทำงาน · รับค่าจ้างเมื่อเวลาเดิน',btn('ลาออก','QUIT_PARTTIME'))}</>:PART_TIME.map(j=>row(j.name,j.icon,(age<18?Math.min(j.hours,12):j.hours)+' ชม./สัปดาห์ · '+formatThb(partTimeMonthly(state,j))+'/เดือน',btn('สมัคร','START_PARTTIME',j.id,age<j.minAge||gov)))}</CategoryPage>;
 }
 if(section==='freelance'){
 const current=FREELANCE.find(j=>j.id===e.freelance?.jobId);
 return <CategoryPage title="งานฟรีแลนซ์"><p className="text-sm">งานที่ส่งสำเร็จ {e.freelanceCompleted} งาน · รับงานประจำรายเดือนหรือโปรเจกต์</p><div className="skill-bar" aria-label="ชื่อเสียงฟรีแลนซ์"><div className="skill-bar-fill" style={{width:e.freelanceReputation+'%'}}/></div>{current?row(current.name,current.icon,e.freelance?.recurring?'ลูกค้าประจำ · รับงานทุกเดือน':'กำลังทำงาน · ส่งงานเมื่อเวลาเดิน',btn('ยกเลิก','CANCEL_FREELANCE')):FREELANCE.map(j=>{const ok=!j.skill||(state.player.skills[j.skill]?.level??0)>=(j.minLevel??0);return row(j.name,j.icon,formatThb(freelancePay(state,j.id))+' / งาน · '+(ok?'พร้อมรับงาน':'ต้องฝึกทักษะเพิ่ม'),btn('รับงานประจำ','ACCEPT_RECURRING',j.id,age<j.minAge||!ok||gov));})}</CategoryPage>;
 }
 if(section==='internship')return <CategoryPage title="ฝึกงาน"><p>ผ่านการฝึกงาน {e.internshipCompleted??0} ครั้ง</p>{e.internship?<><p>เหลือ {e.internship.remainingMonths} เดือน</p>{btn('ยุติการฝึกงาน','QUIT_INTERNSHIP')}</>:<><p>ฝึกงาน 3 เดือน · เบี้ยเลี้ยง 3,000 บาท/เดือน · 20 ชม./สัปดาห์</p>{btn('สมัครฝึกงาน','START_INTERNSHIP',undefined,age<17||!state.player.education.currentEnrollment||state.player.education.currentEnrollment.monthsCompleted<12||gov)}</>}</CategoryPage>;
 if(section==='business'){
 const current=BUSINESSES.find(j=>j.id===e.business?.businessId);
 return <CategoryPage title="ธุรกิจส่วนตัว">{current?<>{row(current.name,current.icon,'รายรับและต้นทุนเปลี่ยนตามเศรษฐกิจ',btn('ปิดกิจการ','CLOSE_BUSINESS'))}<p className="text-sm">{e.business?.manager?'มีผู้จัดการดูแล':'บริหารเอง'}</p><div className="space-y-1 text-sm"><p>เงินกิจการ {formatThb(e.business?.balanceSatang??0)}</p><p>รายรับล่าสุด {formatThb(e.business?.revenueSatang??0)}</p><p>ต้นทุนล่าสุด {formatThb(e.business?.costSatang??0)}</p><p>พนักงาน {e.business?.employees??0} คน · {e.business?.branches??1} สาขา</p><p>สินค้า / วัตถุดิบ {e.business?.stock??100} หน่วย</p></div><div className="grid grid-cols-2 gap-2">{btn('จ้างพนักงาน','HIRE_STAFF')}{btn('ลดพนักงาน','FIRE_STAFF')}{btn('เติมสินค้า','BUY_STOCK')}{btn('ทำการตลาด','MARKET_BUSINESS')}{btn('เปิดสาขา','EXPAND_BRANCH')}{btn('เติมทุน 5,000','FUND_BUSINESS')}{btn('ถอนทุน 5,000','WITHDRAW_PROFIT')}</div>{e.business?.manager?btn('เลิกจ้างผู้จัดการ','FIRE_MANAGER'):btn('จ้างผู้จัดการ '+formatThb(thbToSatang(MANAGER_MONTHLY_COST))+'/เดือน','HIRE_MANAGER')}</>:BUSINESSES.map(j=>row(j.name,j.icon,'เงินลงทุน '+formatThb(thbToSatang(j.capital)),btn('เปิดกิจการ','OPEN_BUSINESS',j.id,age<18||gov||state.finance.cashSatang<thbToSatang(j.capital))))}</CategoryPage>;
 }
 if(section==='history')return <CategoryPage title="ประวัติการทำงาน">{state.player.workHistory.length===0?<p className="text-sm">ยังไม่มีประวัติสิ้นสุดการจ้าง</p>:state.player.workHistory.slice().reverse().map((h,i)=><div className="border-b py-2 text-sm" key={i}><strong>{h.title}</strong><p>{h.organization} · {h.endedMonth-h.startedMonth} เดือน</p><p className="text-xs">{({RESIGNED:'ลาออก',LAID_OFF:'เลิกจ้าง',PROMOTED:'เลื่อนตำแหน่ง',RETIRED:'เกษียณ',DECEASED:'เสียชีวิต',SWITCHED:'เปลี่ยนงาน'})[h.endReason]}</p></div>)}</CategoryPage>;
 return <CategoryPage title="จัดการงานปัจจุบัน">{btn('ตั้งใจทำงาน','WORK_HARD',undefined,!state.player.employment&&!gov)} {btn('ลาพักผ่อน','REST',undefined,!state.player.employment&&!gov)} {btn('ขอขึ้นเงินเดือน','ASK_RAISE',undefined,!state.player.employment)}</CategoryPage>;
}
