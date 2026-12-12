import { getProvinceById } from '../../content/provinces.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate, getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';
import { PixelSprite } from './PixelSprite.tsx';

interface HeaderBarProps {
  state: GameState;
  saveStatus: string;
  darkMode: boolean;
  reduceMotion: boolean;
  onToggleDark: () => void;
  onToggleMotion: () => void;
  onOpenSaveModal: () => void;
}

export function HeaderBar({
  state,
  saveStatus,
  darkMode,
  reduceMotion,
  onToggleDark,
  onToggleMotion,
  onOpenSaveModal,
}: HeaderBarProps) {
  const { player } = state;
  const age = getAgeInYears(state.simulationMonth, player.birthMonth);
  const prov = getProvinceById(player.identity.currentProvinceId);
  const health = getEffectiveStat(state, 'health');
  const happy = getEffectiveStat(state, 'happiness');
  const energy = getEffectiveStat(state, 'energy');
  const stress = getEffectiveStat(state, 'stress');

  return (
    <header className="pixel-card p-3 sm:p-4 mb-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="border-2 border-[var(--border-pixel)] rounded overflow-hidden shrink-0">
            <PixelSprite state={state} size={64} reduceMotion={reduceMotion} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold truncate">
                {player.identity.firstName} {player.identity.lastName} ({player.identity.nickname})
              </h1>
              <span className="text-xs px-2 py-0.5 rounded bg-[var(--accent-gold)] text-[#2E2118] font-bold">
                อายุ {age} ปี
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] truncate">
              {formatThaiDate(state.simulationMonth)} · จ.{prov.nameTh}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[var(--accent-green)]">
              เงินสด: {formatThb(state.finance.cashSatang)}
              {player.govService
                ? ` · ${player.govService.rankName} (${player.govService.agencyName})`
                : player.employment
                ? ` · ${player.employment.companyName}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs px-2 py-1 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            {saveStatus}
          </span>
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface-alt)]"
          >
            เซฟ / สำรองข้อมูล
          </button>
          <button
            type="button"
            onClick={onToggleDark}
            className="pixel-btn px-2.5 py-1.5 text-xs bg-[var(--bg-surface-alt)]"
            aria-label="สลับโหมดสว่างหรือมืด"
          >
            {darkMode ? '☀️ สว่าง' : '🌙 มืด'}
          </button>
          <button
            type="button"
            onClick={onToggleMotion}
            className="pixel-btn px-2.5 py-1.5 text-xs bg-[var(--bg-surface-alt)]"
            aria-label="ลดหรือเปิดแอนิเมชัน"
          >
            {reduceMotion ? '⏸️ นิ่ง' : '✨ ขยับ'}
          </button>
        </div>
      </div>

      {/* Primary Bars */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
        <StatMeter label="❤️ สุขภาพ" value={health} color="#287D46" />
        <StatMeter label="😊 ความสุข" value={happy} color="#E8B83E" />
        <StatMeter label="⚡ พลังงาน" value={energy} color="#75B9F0" />
        <StatMeter label="😵 ความเครียด" value={stress} color="#C23B2B" />
      </div>
    </header>
  );
}

function StatMeter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] rounded p-1.5">
      <div className="flex justify-between text-xs font-semibold mb-1">
        <span>{label}</span>
        <span className="font-pixel">{value}/100</span>
      </div>
      <div className="w-full h-2 bg-black/15 rounded overflow-hidden">
        <div
          className="h-full transition-all duration-200"
          style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
