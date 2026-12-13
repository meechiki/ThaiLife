import {totalNpcReceivables} from '../../domain/dynamicLife.ts';
import {annualRegimeLabel} from '../../domain/annualEconomy.ts';
import {currentHouseholdTier,tierLabels} from '../../domain/autonomousNpc.ts';
import {monthlyLivingCosts} from '../../domain/livingCosts.ts';
import {provinceEconomy,childPocket} from '../../domain/economyBalance.ts';
import {assetTotal} from '../../domain/assetInventory.ts';
import {useState} from 'react';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface FinancePanelProps {
  state: GameState;
}

export function FinancePanel({ state }: FinancePanelProps) {
  const { finance } = state;
  const [period,setPeriod]=useState(1);
  const [advanced,setAdvanced]=useState(false);
  const bars=Array.from({length:6},(_,i)=>{const month=state.simulationMonth-5+i,rows=finance.ledger.filter(e=>e.month===month);return {month,inc:rows.reduce((n,e)=>n+Math.max(0,e.amountSatang),0),out:rows.reduce((n,e)=>n+Math.max(0,-e.amountSatang),0)};}).filter(b=>b.month>=0);
  const maxBar=Math.max(1,...bars.flatMap(b=>[b.inc,b.out]));
  const entries=finance.ledger.filter(e=>e.month<=state.simulationMonth&&e.month>state.simulationMonth-period);
  const income=entries.reduce((n,e)=>n+Math.max(0,e.amountSatang),0);
  const expense=entries.reduce((n,e)=>n+Math.max(0,-e.amountSatang),0);
  const groups=new Map<string,number>();
  for(const e of entries)if(e.amountSatang<0)groups.set(e.description,(groups.get(e.description)??0)-e.amountSatang);
  const costs=[...groups].sort((a,b)=>b[1]-a[1]);
  const province=provinceEconomy(state.player.identity.currentProvinceId),age=Math.floor((state.simulationMonth-state.player.birthMonth)/12);
  const totalDebt = finance.loans.reduce((sum, l) => sum + l.principalRemainingSatang, 0);
  const livingQuote = age>=18 ? monthlyLivingCosts(state) : undefined;

  return (
    <div className="space-y-3"><section className="pixel-card p-3 space-y-3"><h2 className="font-bold">ภาพรวมการเงิน</h2><div className="cozy-finance-total"><p>เงินสดคงเหลือ</p><strong>{formatThb(finance.cashSatang)}</strong></div><div className="grid grid-cols-2 gap-2"><div className="pixel-card p-2"><p className="text-xs">เงินเข้าเดือนนี้</p><strong className="text-[var(--accent-green)]">{formatThb(bars.at(-1)?.inc??0)}</strong></div><div className="pixel-card p-2"><p className="text-xs">เงินออกเดือนนี้</p><strong className="text-[var(--danger)]">{formatThb(bars.at(-1)?.out??0)}</strong></div></div><p className="text-xs">กระแสเงินสดจากสมุดบัญชี · เขียว = เงินเข้า แดง = เงินออก</p><div className="cozy-chart" role="img" aria-label="กระแสเงินสดย้อนหลังไม่เกินหกเดือน">{bars.map(b=><div key={b.month} className="cozy-chart-col" title={formatThaiDate(b.month)+' · เข้า '+formatThb(b.inc)+' · ออก '+formatThb(b.out)}><div className="cozy-chart-bars"><span style={{height:(b.inc/maxBar*100)+'%',background:'#69ad59'}}/><span style={{height:(b.out/maxBar*100)+'%',background:'#d97670'}}/></div><span className="text-xs">{(b.month%12)+1}</span></div>)}</div><button type="button" className="pixel-btn w-full" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}>{advanced?'ย่อรายละเอียด':'ดู Dashboard และรายละเอียดทั้งหมด'}</button></section><div hidden={!advanced} className="space-y-3">
      <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-3">{age>=15?'การเงินส่วนบุคคลและภาษี':'เงินส่วนตัว'} (พ.ศ. {finance.taxYearSummary.buddhistYear})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">เงินสดคงเหลือ</div>
            <div className="text-base font-bold text-[var(--accent-green)]">
              {formatThb(finance.cashSatang)}
            </div>
          </div>
          {(age>=15||totalDebt>0)&&<div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">หนี้สินคงเหลือ (กยศ./สินเชื่อ)</div>
            <div className="text-base font-bold text-[var(--danger)]">{formatThb(totalDebt)}</div>
          </div>}
          {age>=15&&<div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">รายได้สะสมปี พ.ศ. {finance.taxYearSummary.buddhistYear}</div>
            <div className="text-base font-bold">{formatThb(finance.taxYearSummary.grossIncomeSatang)}</div>
          </div>}
        </div>

        <div className="mt-3 p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-sm space-y-1">{(age>=15||finance.bankDepositSatang>0)&&<p>เงินฝากธนาคาร: <strong>{formatThb(finance.bankDepositSatang)}</strong></p>}<p>มูลค่าทรัพย์สินสุทธิ: <strong>{formatThb(finance.cashSatang+finance.bankDepositSatang+assetTotal(state)-totalDebt)}</strong></p></div>
        {age>=15&&<div className="mt-3 p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-xs flex flex-wrap gap-4">
          <span>
            ภาษีหัก ณ ที่จ่ายสะสม: <strong>{formatThb(finance.taxYearSummary.withheldTaxSatang)}</strong>
          </span>
          <span>
            ประกันสังคม / กบข. สะสม: <strong>{formatThb(finance.taxYearSummary.ssoPaidSatang)}</strong>
          </span>
        </div>}
      </section>

      {totalNpcReceivables(state)>0&&<details className="pixel-card p-3 space-y-1"><summary className="font-bold">เงินที่ให้ NPC ยืม · {formatThb(totalNpcReceivables(state))}</summary>{state.social.relationships.filter(r=>(r.personalFinance?.playerLoan?.principalSatang??0)>0).map(r=>{const l=r.personalFinance!.playerLoan!;return <p key={r.personId} className="text-sm">{r.name} · {formatThb(l.principalSatang)} · {l.status==='OVERDUE'?'เกินกำหนด':'ครบกำหนด '+formatThaiDate(l.dueMonth)}</p>})}<p className="text-xs">ยอดที่ยังไม่ได้คืน ไม่ใช่เงินสดที่ใช้ได้</p></details>}
      {age>=15&&state.world.annualEconomy&&<details className="pixel-card p-3 space-y-1"><summary className="font-bold">เศรษฐกิจประจำปี พ.ศ. {2569+state.world.annualEconomy.year} · {annualRegimeLabel[state.world.annualEconomy.regime]}</summary><p className="text-sm">เงินเฟ้อ {state.world.annualEconomy.inflation}% · ว่างงาน {(state.world.unemploymentRate*100).toFixed(1)}%</p><p className="text-sm">ค่าจ้างใหม่ {state.world.annualEconomy.wageIndex.toFixed(1)}% · ราคายานพาหนะ {state.world.annualEconomy.vehicleIndex.toFixed(1)}% · ราคาบ้าน/ที่ดิน {state.world.annualEconomy.propertyIndex.toFixed(1)}%</p><p className="text-sm">ดอกเบี้ยฝาก {(state.world.depositInterestRate*100).toFixed(2)}% · ฐานดอกเบี้ยกู้ {(state.world.loanInterestRate*100).toFixed(2)}%</p>{state.world.macroEconomy&&<><p className="text-sm">เชื้อเพลิง {state.world.macroEconomy.fuelIndex.toFixed(1)} · สาธารณูปโภค {state.world.macroEconomy.utilityIndex.toFixed(1)} · สินค้า {state.world.macroEconomy.goodsIndex.toFixed(1)} · บริการ {state.world.macroEconomy.serviceIndex.toFixed(1)}</p><p className="text-sm">อุปสงค์ {state.world.macroEconomy.demandIndex.toFixed(1)}{state.world.macroEconomy.regionalShock?.provinceId===state.player.identity.currentProvinceId?' · จังหวัดมีภาวะเศรษฐกิจสะดุด':''}</p><details><summary className="text-sm font-bold">ประวัติเศรษฐกิจย้อนหลัง</summary><div className="space-y-1">{state.world.macroEconomy.history.slice(-10).reverse().map(e=><p className="text-xs" key={e.year}>พ.ศ. {2569+e.year} · เงินเฟ้อ {e.inflation}% · น้ำมัน {e.fuelIndex} · สินค้า {e.goodsIndex} · อุปสงค์ {e.demandIndex}</p>)}</div></details></>}<p className="text-xs">แบบจำลองเทียบราคาฐาน 100; ไม่ใช่พยากรณ์จริง</p></details>}
      {state.social.household&&<details className="pixel-card p-3 space-y-1"><summary className="font-bold">ฐานะครอบครัวปัจจุบัน · {tierLabels[currentHouseholdTier(state)]}</summary>{age>=15&&<><p>เงินสำรอง {formatThb(state.social.household.cashSatang)}</p><p>รายรับ {formatThb(state.social.household.monthlyIncomeSatang)}/เดือน · รายจ่าย {formatThb(state.social.household.monthlyExpensesSatang)}/เดือน</p><p>หนี้ครอบครัว {formatThb(state.social.household.debtSatang)} (แยกจากหนี้ผู้เล่น)</p></>}</details>}
      <section className="pixel-card p-3 space-y-2">
        <h2 className="font-bold">กระแสเงินสด</h2>
        <label>ช่วงเวลา <select value={period} onChange={e=>setPeriod(Number(e.target.value))}>{[1,3,6,12].map(n=><option key={n} value={n}>{n} เดือน</option>)}</select></label>
        <p>เงินเข้า <strong>{formatThb(income)}</strong></p>
        <p>เงินออก <strong>{formatThb(expense)}</strong></p>
        <p>สุทธิ <strong className={income<expense?'text-[var(--danger)]':'text-[var(--accent-green)]'}>{formatThb(income-expense)}</strong></p>
        {finance.cashSatang<0&&<p className="text-[var(--danger)]">เงินสดติดลบ {formatThb(-finance.cashSatang)} (ยังไม่ใช่ยอดสินเชื่อ) ตรวจรายการเงินออกด้านล่าง แล้วไปที่สินทรัพย์ › สรุปข้อมูลการเงิน เพื่อลดระดับการใช้ชีวิต ขอที่พักชั่วคราว หรือปรับหนี้เมื่อเข้าเกณฑ์</p>}
        {income<expense&&<p className="text-sm">เงินออกมากกว่าเงินเข้าในช่วงที่เลือก</p>}
        <h3 className="font-bold text-sm">เงินออกแยกตามรายการ</h3>
        {costs.length?costs.map(([name,value])=><div key={name} className="text-sm"><div className="flex justify-between gap-2"><span>{name}</span><strong>{formatThb(value)}</strong></div><div className="h-2 bg-[var(--bg-surface-alt)]"><div className="h-2 bg-[var(--danger)]" style={{width:(value/expense*100)+'%'}}/></div></div>):<p className="text-sm">ไม่มีรายการเงินออกที่บันทึกไว้</p>}
        <p className="text-xs">อิงสมุดบัญชีล่าสุดสูงสุด 300 รายการ รวมการโอนเงินและซื้อทรัพย์สิน ไม่ใช่กำไรสุทธิ และประวัติช่วงเก่าอาจไม่ครบ</p>
      </section>
      <details className="pixel-card p-3 sm:p-4"><summary className="font-bold">เศรษฐกิจจังหวัด · {province.name}</summary>{age>=15&&<p className="text-sm">ค่าจ้างเอกชน {Math.round(province.wage*100)}% · ค่าครองชีพ {Math.round(province.cost*100)}% · ตำแหน่งงาน {province.jobs.toFixed(2)} เท่า</p>}<p className="text-sm">{livingQuote?'ค่าครองชีพก่อนครอบครัวช่วย '+formatThb(livingQuote.totalSatang)+' (ค่าใช้จ่ายพื้นฐาน/ที่พัก '+formatThb(livingQuote.housingAndDailySatang)+' + เดินทาง '+formatThb(livingQuote.transportSatang)+')':'ค่าขนมต่อเดือนโดยประมาณ '+formatThb(childPocket(state))+' · ใช้จ่ายปกติ 90%'}</p><p className="text-xs">ตัวคูณเทียบฐานสมมุติของเกม ไม่ใช่สถิติจริง</p></details>
      <details className="pixel-card p-3 sm:p-4">
        <summary className="text-base font-bold mb-2">สมุดบัญชีรายรับ-รายจ่าย (Ledger ล่าสุด)</summary>
        <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
          {[...finance.ledger].reverse().slice(0, 60).map((entry) => (
            <div
              key={entry.transactionId}
              className="p-2 rounded bg-[var(--bg-surface-alt)] border border-black/15 flex justify-between items-center gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{entry.description}</div>
                <div className="text-[var(--text-muted)]">{formatThaiDate(entry.month)}</div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`font-bold ${
                    entry.amountSatang >= 0 ? 'text-[var(--accent-green)]' : 'text-[var(--danger)]'
                  }`}
                >
                  {entry.amountSatang >= 0 ? '+' : ''}
                  {formatThb(entry.amountSatang)}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  คงเหลือ {formatThb(entry.balanceAfterSatang)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </details>
    </div></div>
  );
}
