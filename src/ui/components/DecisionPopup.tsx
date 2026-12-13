import {getEffectiveStat} from '../../domain/invariants.ts';
import {NpcPortrait} from './NpcPortrait.tsx';
import { useEffect, useRef } from 'react';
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
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !pending) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return () => { if (dialog.open) dialog.close(); };
  }, [pending?.eventInstanceId]);
  if (!pending || state.phase !== 'AWAITING_EVENT') return null;
  return (
    <dialog ref={ref} className="decision-popup" aria-labelledby="decision-title"
      onCancel={e => e.preventDefault()}>
      <div className="decision-inner">
        <div className="decision-meta"><span>เหตุการณ์สำคัญ</span><span>{formatThaiDate(pending.triggeredMonth)}</span></div>
        <h2 id="decision-title">{pending.title}</h2>
        <p className="decision-description">{pending.description}</p>
        {pending.personPreview&&<div className="space-y-2"><div className="flex items-center gap-3"><NpcPortrait person={pending.personPreview} size={72}/><strong>{pending.personPreview.name}</strong></div><p>{Math.floor(pending.personPreview.ageMonths/12)} ปี · {pending.personPreview.gender==='MALE'?'ชาย':pending.personPreview.gender==='FEMALE'?'หญิง':pending.personPreview.gender==='NON_BINARY'?'นอนไบนารี':'ไม่ระบุเพศ'} · {pending.personPreview.occupation}</p>{[['รูปลักษณ์',pending.personPreview.looks],['ความฉลาด',pending.personPreview.smarts],['ความเข้ากันได้',pending.personPreview.compatibility]].map(([label,value])=><div key={label}><p className="text-sm">{label}</p><div className="skill-bar"><div className="skill-bar-fill" style={{width:Number(value??0)+'%'}}/></div></div>)}</div>}<div className="decision-choices">
          {pending.choices.map(choice => {
            const insufficient = choice.minCashSatang !== undefined && state.finance.cashSatang < choice.minCashSatang;
            const statsMissing=Object.entries(choice.minStats??{}).some(([k,v])=>getEffectiveStat(state,k as keyof GameState['player']['stats']['primary'])<(v??0));
            return <button key={choice.id} type="button" className="decision-choice"
              disabled={busy || insufficient || statsMissing}
              onClick={() => onResolveChoice(pending.eventInstanceId, choice.id)}>
              <span>{choice.label}</span>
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
