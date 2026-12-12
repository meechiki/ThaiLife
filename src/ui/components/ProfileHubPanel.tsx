import type { GameState } from '../../domain/types.ts';
import { FamilyHealthPanel } from './FamilyHealthPanel.tsx';

interface ProfileHubPanelProps {
  state: GameState;
  darkMode: boolean;
  reduceMotion: boolean;
  onToggleDark: () => void;
  onToggleMotion: () => void;
  onOpenSaveModal: () => void;
}

export function ProfileHubPanel({
  state,
  darkMode,
  reduceMotion,
  onToggleDark,
  onToggleMotion,
  onOpenSaveModal,
}: ProfileHubPanelProps) {
  return (
    <div className="space-y-3">
      <FamilyHealthPanel state={state} />

      {/* Settings & Save Controls moved cleanly here */}
      <section className="pixel-card p-3.5 sm:p-4 space-y-2.5">
        <h2 className="text-base font-bold">ตั้งค่าและการบันทึกเกม</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onToggleDark}
            className="pixel-btn px-3 py-2 text-xs sm:text-sm bg-[var(--bg-surface-alt)]"
          >
            {darkMode ? '☀️ เปลี่ยนเป็นโหมดสว่าง' : '🌙 เปลี่ยนเป็นโหมดมืด'}
          </button>
          <button
            type="button"
            onClick={onToggleMotion}
            className="pixel-btn px-3 py-2 text-xs sm:text-sm bg-[var(--bg-surface-alt)]"
          >
            {reduceMotion ? '✨ เปิดแอนิเมชัน' : '⏸️ ลดแอนิเมชัน'}
          </button>
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="pixel-btn px-3 py-2 text-xs sm:text-sm bg-[var(--accent-green)] text-white"
          >
            💾 จัดการเซฟ / Export
          </button>
        </div>
      </section>
    </div>
  );
}
