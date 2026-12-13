import {PixelScene} from './PixelScene.tsx';
import {eventPriority} from '../../domain/eventPacing.ts';
import {getEffectiveStat} from '../../domain/invariants.ts';
import {NpcPortrait} from './NpcPortrait.tsx';
import { useEffect, useRef, useState } from 'react';
import {findClub,teamStrength} from '../../domain/sportsLeagues.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface Props {
  state: GameState;
  busy: boolean;
  onResolveChoice: (eventInstanceId: string, choiceId: string) => void;
}

/** A mandatory life decision: the engine stays paused until a choice succeeds. */
export function DecisionPopup({ state, busy, onResolveChoice }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pending = state.pendingEvents[0];
  const [major,setMajor]=useState('');
  const programs=pending?.choices.filter(c=>c.effects.sportScholarship)??[];
  const majorChoice=programs.find(c=>c.id===major)??programs[0];
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !pending) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  return () => { if (dialog.open) dialog.close(); };
  }, [pending?.eventInstanceId]);
  if (!pending || state.phase !== 'AWAITING_EVENT') return null;
  const important=eventPriority(pending.eventId)==='IMPORTANT'||/birthday|school-club|driving|graduat|marriage|birth|death/i.test(pending.eventId);
  const scene=pending.milestonePreview?(pending.milestonePreview.kind==='national'?'sport':pending.milestonePreview.kind==='government'?'government':pending.milestonePreview.kind==='scholarship'?'school':pending.milestonePreview.kind==='award'?'celebration':'office'):pending.specialOfferPreview?(pending.specialOfferPreview.mode==='SPORT'?'sport':pending.specialOfferPreview.mode==='ARTIST'?'office':'celebration'):/school|club|graduat/i.test(pending.eventId)?'school':/birthday|marriage|birth/i.test(pending.eventId)?'celebration':/work|job|career/i.test(pending.eventId)?'office':/health|illness/i.test(pending.eventId)?'hospital':'home';
  return (
    <dialog ref={ref} className="decision-popup" aria-labelledby="decision-title"
      onCancel={e => e.preventDefault()}>
      <div className="decision-inner">
        <div className="decision-meta"><span>{important?'เหตุการณ์สำคัญ':'เหตุการณ์ชีวิต'}</span><span>{formatThaiDate(pending.triggeredMonth)}</span></div>
        {important&&<PixelScene kind={scene}/>}<h2 id="decision-title">{pending.title}</h2>
        <p className="decision-description">{pending.description}</p>
        {pending.milestonePreview&&<section className="pixel-card p-3 space-y-2" aria-label="รายละเอียดความสำเร็จ">{pending.milestonePreview.rows.map(r=><div className="flex flex-wrap justify-between gap-1 border-b pb-1" key={r.label}><span>{r.label}</span><strong>{r.value}</strong></div>)}</section>}
        {pending.specialOfferPreview&&(()=>{const o=pending.specialOfferPreview;return <section className="pixel-card p-3 space-y-2" aria-label="รายละเอียดสัญญา"><strong>{o.organization} · {o.mode==='SPORT'?'สโมสร':o.mode==='GROUP'?'วงดนตรี':o.mode==='SOLO'?'ศิลปินเดี่ยว':'ต้นสังกัด'}</strong><p className="text-xs">ระยะสัญญา {o.years} ปี · ข้อเสนอหมดอายุใน {o.expiresMonth-state.simulationMonth} เดือน</p><div className="text-lg font-bold">มูลค่าสัญญา {formatThb(o.annualFeeSatang*o.years)}</div>{o.replacesContractId&&<p>ค่าตัวระหว่างสโมสร {formatThb(o.transferFeeSatang??0)} (ไม่เข้าบัญชีผู้เล่น)</p>}<p>เงินก้อนแรกเมื่อเซ็น {formatThb(o.annualFeeSatang)}</p><p>ค่าสัญญาต่อปี {formatThb(o.annualFeeSatang)}</p><p>เงินเดือน {formatThb(o.monthlySalarySatang)}</p><p className="font-bold">รวมตลอดสัญญา {formatThb((o.annualFeeSatang+o.monthlySalarySatang*12)*o.years)}</p><p className="text-xs">ก่อนภาษีและไม่รวมรางวัล · จ่ายค่าสัญญาปีละครั้งขณะยังอยู่ในสัญญา</p></section>;})()}
        {pending.specialOfferPreview?.clubId&&(()=>{const found=findClub(pending.specialOfferPreview.clubId,state);return found?<section className="pixel-card p-2"><p>{found.league.name} · ความแข็งแกร่งสโมสร {Math.round(teamStrength(state,found.club))}/100</p><progress className="w-full" max={100} value={teamStrength(state,found.club)}/></section>:null;})()}
        {pending.personPreview&&<div className="space-y-2"><div className="flex items-center gap-3"><NpcPortrait person={pending.personPreview} size={72}/><strong>{pending.personPreview.name}</strong></div><p>{Math.floor(pending.personPreview.ageMonths/12)} ปี · {pending.personPreview.gender==='MALE'?'ชาย':pending.personPreview.gender==='FEMALE'?'หญิง':pending.personPreview.gender==='NON_BINARY'?'นอนไบนารี':'ไม่ระบุเพศ'} · {pending.personPreview.occupation}</p>{[['รูปลักษณ์',pending.personPreview.looks],['ความฉลาด',pending.personPreview.smarts],['ความเข้ากันได้',pending.personPreview.compatibility]].map(([label,value])=><div key={label}><p className="text-sm">{label}</p><div className="skill-bar"><div className="skill-bar-fill" style={{width:Number(value??0)+'%'}}/></div></div>)}</div>}<div className="decision-choices">
          {programs.length>0&&<label className="block">เลือกสาขาที่ต้องการเรียน<select className="w-full" value={majorChoice?.id??''} onChange={e=>setMajor(e.target.value)}>{programs.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label>}
          {pending.choices.filter(c=>!c.effects.sportScholarship||c.id===majorChoice?.id).map(choice => {
            const insufficient = choice.minCashSatang !== undefined && state.finance.cashSatang < choice.minCashSatang;
            const statsMissing=Object.entries(choice.minStats??{}).some(([k,v])=>getEffectiveStat(state,k as keyof GameState['player']['stats']['primary'])<(v??0));
            return <button key={choice.id} type="button" className="decision-choice"
              disabled={busy || insufficient || statsMissing}
              onClick={() => onResolveChoice(pending.eventInstanceId, choice.id)}>
              <span>{choice.effects.sportScholarship?'รับทุนและเข้าเรียน':choice.label}</span>
              {statsMissing&&<small>คุณสมบัติยังไม่ถึงเกณฑ์</small>}
              {insufficient && <small>เงินไม่พอ (ต้องการ {formatThb(choice.minCashSatang!)})</small>}
            </button>;
          })}
        </div>
        <p className="decision-hint">{busy ? 'กำลังดำเนินการ…' : 'เลือกคำตอบเพื่อดำเนินชีวิตต่อ'}</p>
      </div>
    </dialog>
  );
}
