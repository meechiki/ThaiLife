import type { GameState } from '../../domain/types.ts';

interface FamilyHealthPanelProps {
  state: GameState;
  section?: 'health' | 'relationships';
}

export function FamilyHealthPanel({ state, section }: FamilyHealthPanelProps) {
  const { player, social } = state;

  return (
    <div className="space-y-3">
      {section !== 'relationships' && <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">สุขภาพและสมรรถภาพร่างกาย</h2>
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <div className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">ความฟิต</div>
            <div className="text-base font-bold text-[var(--accent-green)]">
              {player.health.fitness}/100
            </div>
          </div>
          <div className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">ความเหนื่อยล้า</div>
            <div className="text-base font-bold text-[var(--danger)]">
              {player.health.fatigue}/100
            </div>
          </div>
        </div>

        <details open={player.health.conditions.length>0}><summary className="font-bold text-sm">อาการป่วย / บาดเจ็บปัจจุบัน</summary>
        {player.health.conditions.length === 0 ? (
          <p className="text-sm text-[var(--accent-green)] font-semibold">ร่างกายแข็งแรงดี ไม่มีอาการบาดเจ็บ</p>
        ) : (
          <div className="space-y-1.5">
            {player.health.conditions.map((c) => (
              <div
                key={c.id}
                className="p-2 rounded bg-[var(--bg-surface-alt)] border border-[var(--danger)] text-xs"
              >
                <strong>{c.name}</strong> ({c.severity}) · เหลือเวลาฟื้นตัว {c.remainingMonths} เดือน
              </div>
            ))}
          </div>
        )}
      </details></section>}

      {section !== 'health' && <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">ครอบครัวและคนรู้จัก</h2>
        <div className="space-y-2">
          {social.relationships.map((rel) => (
            <div
              key={rel.personId}
              className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]"
            >
              <div className="flex justify-between items-center text-sm font-bold">
                <span>
                  {rel.name} ({rel.relation === 'FATHER' ? 'บิดา' : rel.relation === 'MOTHER' ? 'มารดา' : rel.relation})
                </span>
                <span className="text-xs text-[var(--accent-green)]">ความสัมพันธ์ {rel.affinity}/100</span>
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1">
                ความทรงจำ: {rel.memories.join(' · ')}
              </div>
            </div>
          ))}
        </div>
      </section>}
    </div>
  );
}
