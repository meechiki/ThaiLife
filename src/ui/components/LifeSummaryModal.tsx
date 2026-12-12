import { EDUCATION_PROGRAMS } from '../../content/education.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';
import { PixelSprite } from './PixelSprite.tsx';

interface LifeSummaryModalProps {
  state: GameState;
  onStartNewLife: () => void;
  onContinueChild?:(id:string)=>void;
}

export function LifeSummaryModal({ state, onStartNewLife,onContinueChild }: LifeSummaryModalProps) {
  if (state.phase !== 'DECEASED') return null;
  const ageYears = getAgeInYears(state.player.deceasedAtMonth ?? state.simulationMonth, state.player.birthMonth);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="pixel-card max-w-md w-full p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="border-2 border-[var(--border-pixel)] rounded overflow-hidden">
            <PixelSprite state={state} size={64} />
          </div>
          <div>
            <span className="text-xs px-2 py-0.5 rounded bg-[var(--danger)] text-white font-bold">
              จบเส้นทางชีวิต (Life Summary)
            </span>
            <h2 className="text-lg font-bold mt-1">
              {state.player.identity.firstName} {state.player.identity.lastName}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              อายุขัย {ageYears} ปี · สาเหตุ: {state.player.causeOfDeathKey ?? 'ชราภาพ'}
            </p>
          </div>
        </div>

        <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-sm space-y-1.5">
          <div>
            ทรัพย์สินเงินสดสุดท้าย: <strong>{formatThb(state.finance.cashSatang)}</strong>
          </div>
          <div>
            วุฒิการศึกษาสูงสุด:{' '}
            <strong>
              {state.player.education.completedDegreeIds.length > 0
                ? EDUCATION_PROGRAMS.find(
                    (e) =>
                      e.id ===
                      state.player.education.completedDegreeIds[
                        state.player.education.completedDegreeIds.length - 1
                      ]
                  )?.nameTh ?? '-'
                : 'ไม่มีวุฒิทางการ'}
            </strong>
          </div>
          <div>
            ประวัติการทำงาน: <strong>{state.player.workHistory.length} แห่ง</strong>
          </div>
        </div>

        {state.social.relationships.filter(r=>r.alive&&r.relation==='CHILD').map(r=><button key={r.personId} type="button" className="pixel-btn w-full" onClick={()=>onContinueChild?.(r.personId)}>เล่นต่อเป็น {r.name} · {Math.floor(r.ageMonths/12)} ปี</button>)}
        <button
          type="button"
          onClick={onStartNewLife}
          className="pixel-btn w-full py-2.5 text-sm bg-[var(--accent-green)] text-white"
        >
          เริ่มต้นชีวิตใหม่ (Realistic)
        </button>
      </div>
    </div>
  );
}
