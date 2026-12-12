import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate, getAgeInYears } from '../../domain/time.ts';
import type { GameState, TimelineEntry } from '../../domain/types.ts';

interface TimelineViewProps {
  state: GameState;
  busy: boolean;
  onResolveChoice: (eventInstanceId: string, choiceId: string) => void;
  onNavigateTab: (tab: 'ACTIVITIES' | 'EDUCATION' | 'CAREER') => void;
}

function getNextStepAdvice(state: GameState): {
  text: string;
  ctaLabel?: string;
  targetTab?: 'ACTIVITIES' | 'EDUCATION' | 'CAREER';
} {
  const age = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const enrolled = Boolean(state.player.education.currentEnrollment);
  const working = Boolean(state.player.employment || state.player.govService);
  const stress = getEffectiveStat(state, 'stress');

  if (state.phase === 'AWAITING_EVENT') {
    return { text: 'มีเหตุการณ์สำคัญรออยู่ เลือกคำตอบด้านล่างเพื่อเดินเกมต่อ' };
  }
  if (stress >= 75) {
    return {
      text: 'ความเครียดสูงมาก แนะนำให้แวะพักผ่อนหรือเล่นกีฬา/ดนตรี',
      ctaLabel: 'ไปทำกิจกรรม',
      targetTab: 'ACTIVITIES',
    };
  }
  if (age < 3) {
    return { text: 'ยังเป็นวัยทารก กดปุ่ม "+1 ปี" เพื่อเติบโตจนถึงวัยเข้าอนุบาล (3 ปี)' };
  }
  if (age >= 12 && age < 18 && !enrolled) {
    return {
      text: `อายุ ${age} ปีแล้ว! เข้าไปสมัครเรียนตามระดับชั้นได้เลย`,
      ctaLabel: 'สมัครเรียน',
      targetTab: 'EDUCATION',
    };
  }
  if (age >= 18 && !working) {
    return {
      text: 'อายุ 18+ แล้ว เลือกเรียนต่อ ป.ตรี หรือไปสมัครงาน/สอบราชการได้เลย',
      ctaLabel: 'หางาน / สอบราชการ',
      targetTab: 'CAREER',
    };
  }
  return { text: '' };
}

export function TimelineView({
  state,
  busy,
  onResolveChoice,
  onNavigateTab,
}: TimelineViewProps) {
  const pending = state.pendingEvents[0];
  const advice = getNextStepAdvice(state);
  const currentAge = getAgeInYears(state.simulationMonth,state.player.birthMonth);
  const grouped = new Map<number,TimelineEntry[]>();
  for(const item of [...state.timeline].reverse()){
    const entries=grouped.get(item.ageYears)??[];
    entries.push(item);grouped.set(item.ageYears,entries);
  }
  if(!grouped.has(currentAge))grouped.set(currentAge,[]);
  const years=[...grouped.entries()].sort((a,b)=>a[0]-b[0]);

  return (
    <div className="space-y-3">
      {/* Clean Next Step Banner */}
      {!pending && advice.text && <div className="px-1 py-1 flex flex-wrap items-center justify-between gap-2 text-[var(--text-muted)]">
        <div className="text-xs sm:text-sm">
          <span>{advice.text}</span>
        </div>
        {advice.ctaLabel && advice.targetTab && (
          <button
            type="button"
            onClick={() => onNavigateTab(advice.targetTab!)}
            className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface-alt)] shrink-0"
          >
            {advice.ctaLabel} →
          </button>
        )}
      </div>}

      {/* Prominent Pending Event Dialogue */}
      {pending && (
        <section
          className="pixel-highlight p-4 border-[var(--accent-gold)]"
          role="dialog"
          aria-label={pending.title}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-gold)] text-[#2E2118]">
              เหตุการณ์สำคัญ
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {formatThaiDate(pending.triggeredMonth)}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold mb-1">{pending.title}</h2>
          <p className="text-sm text-[var(--text-muted)] mb-3">{pending.description}</p>
          <div className="flex flex-col gap-2">
            {pending.choices.map((ch) => {
              const notEnoughCash =
                ch.minCashSatang !== undefined && state.finance.cashSatang < ch.minCashSatang;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={notEnoughCash || busy}
                  onClick={() => onResolveChoice(pending.eventInstanceId, ch.id)}
                  className="pixel-btn px-3.5 py-2.5 text-left text-sm bg-[var(--bg-surface-alt)] hover:brightness-95"
                >
                  <div>{ch.label}</div>
                  {notEnoughCash && ch.minCashSatang !== undefined && (
                    <div className="text-xs text-[var(--danger)] mt-0.5">
                      เงินสดไม่พอ (ต้องการ {formatThb(ch.minCashSatang)})
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="life-journal" aria-label="บันทึกชีวิต">
        {years.map(([age, entries]) => <article className="journal-year" key={age}>
          <h2>อายุ {age} ปี</h2>
          {entries.length===0 ? <p className="journal-quiet">ยังไม่มีเหตุการณ์สำคัญในปีนี้</p> : entries.map((item,i)=><div className="journal-entry" key={item.id+'-'+i}>
            <p className="journal-title">{item.title}</p>
            {item.detail && <p>{item.detail}</p>}
          </div>)}
        </article>)}
      </section>
    </div>
  );
}
