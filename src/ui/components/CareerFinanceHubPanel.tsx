import { useEffect, useState } from 'react';
import type { GameState } from '../../domain/types.ts';
import { CareerPanel } from './CareerPanel.tsx';
import { FinancePanel } from './FinancePanel.tsx';

interface CareerFinanceHubPanelProps {
  state: GameState;
  initialSubTab?: string;
  onApplyJob: (careerId: string) => void;
  onTakeGovExam: (examId: string) => void;
  onResign: () => void;
}

export function CareerFinanceHubPanel({
  state,
  initialSubTab,
  onApplyJob,
  onTakeGovExam,
  onResign,
}: CareerFinanceHubPanelProps) {
  const [subTab, setSubTab] = useState<'CAREER' | 'FINANCE'>(
    initialSubTab === 'FINANCE' ? 'FINANCE' : 'CAREER'
  );

  useEffect(() => {
    if (initialSubTab === 'CAREER' || initialSubTab === 'FINANCE') {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  return (
    <div className="space-y-3">
      {/* Segmented Switch */}
      <div className="pixel-card p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('CAREER')}
          className={`pixel-btn py-2 text-xs sm:text-sm ${
            subTab === 'CAREER'
              ? 'bg-[var(--accent-green)] text-white'
              : 'bg-transparent border-transparent'
          }`}
        >
          💼 อาชีพ & สอบราชการ
        </button>
        <button
          type="button"
          onClick={() => setSubTab('FINANCE')}
          className={`pixel-btn py-2 text-xs sm:text-sm ${
            subTab === 'FINANCE'
              ? 'bg-[var(--accent-green)] text-white'
              : 'bg-transparent border-transparent'
          }`}
        >
          💰 การเงิน & บัญชีภาษี
        </button>
      </div>

      {subTab === 'CAREER' ? (
        <CareerPanel
          state={state}
          onApplyJob={onApplyJob}
          onTakeGovExam={onTakeGovExam}
          onResign={onResign}
        />
      ) : (
        <FinancePanel state={state} />
      )}
    </div>
  );
}
