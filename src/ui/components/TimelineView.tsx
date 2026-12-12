import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate, getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface TimelineViewProps {
  state: GameState;
  onAdvanceMonth: () => void;
  onAdvanceYear: () => void;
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
    return { text: 'มีเหตุการณ์สำคัญรออยู่ เลือกคำตอบด้านล่างเพื่อเดินเกมต่อได้เลย!' };
  }
  if (stress >= 75) {
    return {
      text: 'ความเครียดสูงมาก! แนะนำให้แวะพักผ่อนหรือทำกิจกรรมผ่อนคลาย',
      ctaLabel: 'ไปหน้ากิจกรรม',
      targetTab: 'ACTIVITIES',
    };
  }
  if (age < 3) {
    return { text: 'ยังเป็นวัยทารก กดปุ่ม "+1 ปี" เพื่อเติบโตจนถึงวัยเข้าอนุบาล (3 ปี) ได้เลย' };
  }
  if (age >= 3 && age < 18 && !enrolled) {
    return {
      text: `อายุ ${age} ปีแล้ว! เข้าไปสมัครเรียนตามระดับชั้นได้ที่แท็บการศึกษา`,
      ctaLabel: 'ไปสมัครเรียน',
      targetTab: 'EDUCATION',
    };
  }
  if (age >= 18 && !working) {
    return {
      text: 'อายุ 18 ปีขึ้นไปแล้ว! เลือกเรียนต่อ ป.ตรี หรือไปสมัครงานเอกชน / สอบราชการได้เลย',
      ctaLabel: 'ไปหางาน / สอบราชการ',
      targetTab: 'CAREER',
    };
  }
  return {
    text: 'ใช้พลังงานทำกิจกรรมพัฒนาตัวเอง (กีฬา ดนตรี ทักษะ) หรือกด "+1 เดือน / +1 ปี" เพื่อเดินหน้าต่อ',
    ctaLabel: 'เลือกกิจกรรม',
    targetTab: 'ACTIVITIES',
  };
}

export function TimelineView({
  state,
  onAdvanceMonth,
  onAdvanceYear,
  onResolveChoice,
  onNavigateTab,
}: TimelineViewProps) {
  const pending = state.pendingEvents[0];
  const isBlocked = state.phase !== 'ACTIVE';
  const advice = getNextStepAdvice(state);

  return (
    <div className="space-y-3">
      {/* Next Step Guide */}
      <section className="pixel-card p-3 bg-[var(--bg-surface-alt)] flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs sm:text-sm">
          <span className="font-bold text-[var(--accent-green)]">💡 แนะนำตอนนี้: </span>
          <span>{advice.text}</span>
        </div>
        {advice.ctaLabel && advice.targetTab && (
          <button
            type="button"
            onClick={() => onNavigateTab(advice.targetTab!)}
            className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface)] shrink-0"
          >
            {advice.ctaLabel} →
          </button>
        )}
      </section>

      {/* Pending Event Dialogue */}
      {pending && (
        <section
          className="pixel-card p-4 border-2 border-[var(--accent-gold)] bg-[var(--bg-surface)]"
          role="dialog"
          aria-label={pending.title}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[var(--accent-gold)] text-[#2E2118]">
              ⚡ เหตุการณ์สำคัญ (ต้องตัดสินใจ)
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {formatThaiDate(pending.triggeredMonth)}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold mb-1">{pending.title}</h2>
          <p className="text-sm mb-3">{pending.description}</p>
          <div className="flex flex-col gap-2">
            {pending.choices.map((ch) => {
              const notEnoughCash =
                ch.minCashSatang !== undefined && state.finance.cashSatang < ch.minCashSatang;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={notEnoughCash}
                  onClick={() => onResolveChoice(pending.eventInstanceId, ch.id)}
                  className="pixel-btn px-3 py-2 text-left text-sm bg-[var(--bg-surface-alt)] hover:brightness-95"
                >
                  <div>{ch.label}</div>
                  {notEnoughCash && ch.minCashSatang !== undefined && (
                    <div className="text-xs text-[var(--danger)]">
                      เงินสดไม่พอ (ต้องการ {formatThb(ch.minCashSatang)})
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Time Controls */}
      <div className="pixel-card p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs sm:text-sm text-[var(--text-muted)]">
          โหมดสุ่มแท้ (Hardcore) · เศรษฐกิจโลก{' '}
          <span className="font-bold text-[var(--text-main)]">{state.world.economyIndex}</span>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            disabled={isBlocked}
            onClick={onAdvanceMonth}
            className="pixel-btn flex-1 sm:flex-none px-4 py-2 text-sm bg-[var(--accent-green)] text-white"
          >
            +1 เดือน
          </button>
          <button
            type="button"
            disabled={isBlocked}
            onClick={onAdvanceYear}
            className="pixel-btn flex-1 sm:flex-none px-4 py-2 text-sm bg-[var(--accent-gold)] text-[#2E2118]"
          >
            +1 ปี (หยุดเมื่อมีเหตุการณ์)
          </button>
        </div>
      </div>

      {/* Life Timeline Log */}
      <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-sm font-bold mb-2 text-[var(--text-muted)]">บันทึกชีวิต (Life Timeline)</h2>
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {state.timeline.map((item) => (
            <div
              key={item.id}
              className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]"
            >
              <div className="flex justify-between items-center text-xs text-[var(--text-muted)] mb-0.5">
                <span>
                  อายุ {item.ageYears} ปี · {formatThaiDate(item.month)}
                </span>
                <span className="font-pixel text-[11px]">{item.type}</span>
              </div>
              <div className="text-sm font-bold">{item.title}</div>
              <div className="text-xs sm:text-sm text-[var(--text-muted)]">{item.detail}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
