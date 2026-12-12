import { useEffect, useState } from 'react';
import type { GameState } from '../../domain/types.ts';
import { ActivitiesPanel } from './ActivitiesPanel.tsx';
import { EducationPanel } from './EducationPanel.tsx';

interface ActionsHubPanelProps {
  state: GameState;
  initialSubTab?: string;
  onApplyActivity: (activityId: string) => void;
  onEnroll: (programId: string, useStudentLoan: boolean) => void;
}

export function ActionsHubPanel({
  state,
  initialSubTab,
  onApplyActivity,
  onEnroll,
}: ActionsHubPanelProps) {
  const [subTab, setSubTab] = useState<'ACTIVITIES' | 'EDUCATION'>(
    initialSubTab === 'EDUCATION' ? 'EDUCATION' : 'ACTIVITIES'
  );

  useEffect(() => {
    if (initialSubTab === 'EDUCATION' || initialSubTab === 'ACTIVITIES') {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  return (
    <div className="space-y-3">
      {/* Segmented Switch */}
      <div className="pixel-card p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('ACTIVITIES')}
          className={`pixel-btn py-2 text-xs sm:text-sm ${
            subTab === 'ACTIVITIES'
              ? 'bg-[var(--accent-green)] text-white'
              : 'bg-transparent border-transparent'
          }`}
        >
          ⚡ ทำกิจกรรม (กีฬา/ดนตรี/ฝึกฝน)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('EDUCATION')}
          className={`pixel-btn py-2 text-xs sm:text-sm ${
            subTab === 'EDUCATION'
              ? 'bg-[var(--accent-green)] text-white'
              : 'bg-transparent border-transparent'
          }`}
        >
          🎓 การศึกษา & ทักษะ
        </button>
      </div>

      {subTab === 'ACTIVITIES' ? (
        <ActivitiesPanel state={state} onApplyActivity={onApplyActivity} />
      ) : (
        <EducationPanel state={state} onEnroll={onEnroll} />
      )}
    </div>
  );
}
