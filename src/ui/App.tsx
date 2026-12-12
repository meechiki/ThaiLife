import { useEffect, useRef, useState } from 'react';
import {
  dispatchAndAutosave,
  exportCurrentSaveJson,
  importSaveJsonSafely,
  loadGameAtomic,
  startNewHardcoreLifeAndSave,
} from '../application/gameService.ts';
import type { GameCommand, GameState } from '../domain/types.ts';
import { ACTIVE_SAVE_ID } from '../infrastructure/indexedDbSave.ts';
import { acquireTabLock } from '../infrastructure/tabLock.ts';
import { ActivitiesPanel } from './components/ActivitiesPanel.tsx';
import { CareerPanel } from './components/CareerPanel.tsx';
import { EducationPanel } from './components/EducationPanel.tsx';
import { FamilyHealthPanel } from './components/FamilyHealthPanel.tsx';
import { FinancePanel } from './components/FinancePanel.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { LifeSummaryModal } from './components/LifeSummaryModal.tsx';
import { SaveManagerModal } from './components/SaveManagerModal.tsx';
import { TimelineView } from './components/TimelineView.tsx';

type TabKey = 'TIMELINE' | 'ACTIVITIES' | 'EDUCATION' | 'CAREER' | 'FINANCE' | 'FAMILY';

const TABS: Array<{ key: TabKey; label: string; shortLabel: string }> = [
  { key: 'TIMELINE', label: '🏠 หน้าหลัก', shortLabel: '🏠 หลัก' },
  { key: 'ACTIVITIES', label: '⚡ กิจกรรม', shortLabel: '⚡ กิจกรรม' },
  { key: 'EDUCATION', label: '🎓 การศึกษา', shortLabel: '🎓 เรียน' },
  { key: 'CAREER', label: '💼 อาชีพ/ราชการ', shortLabel: '💼 งาน' },
  { key: 'FINANCE', label: '💰 การเงิน', shortLabel: '💰 เงิน' },
  { key: 'FAMILY', label: '❤️ สุขภาพ/ครอบครัว', shortLabel: '❤️ สุขภาพ' },
];

export function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('TIMELINE');
  const [saveStatus, setSaveStatus] = useState('กำลังโหลด...');
  const [toast, setToast] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [readOnlyTab, setReadOnlyTab] = useState(false);
  const cmdSeq = useRef(1);

  useEffect(() => {
    const lock = acquireTabLock(ACTIVE_SAVE_ID, () => {
      setReadOnlyTab(true);
      setSaveStatus('⚠️ เปิดซ้อนหลายแท็บ (อ่านอย่างเดียว)');
    });

    (async () => {
      const loaded = await loadGameAtomic(ACTIVE_SAVE_ID);
      if (loaded.ok && loaded.envelope) {
        setState(loaded.envelope.snapshot);
        setSaveStatus('บันทึกแล้ว ✓');
      } else {
        const seed = `seed-${Date.now()}`;
        const fresh = await startNewHardcoreLifeAndSave(seed, 0);
        setState(fresh);
        setSaveStatus('บันทึกแล้ว ✓');
      }
    })();

    return () => lock.release();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [reduceMotion]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3500);
  };

  const runCommand = async (cmd: GameCommand) => {
    if (!state) return;
    const { result, saveWarning } = await dispatchAndAutosave(state, cmd, readOnlyTab);
    if (!result.ok) {
      showToast(`⚠️ ${result.messageTh}`);
      return;
    }
    setState(result.state);
    if (saveWarning) {
      setSaveStatus('⚠️ บันทึกล้มเหลว');
      showToast(saveWarning);
    } else {
      setSaveStatus('บันทึกแล้ว ✓');
      if (result.domainEvents.length > 0) {
        showToast(result.domainEvents[result.domainEvents.length - 1].message);
      }
    }
  };

  const nextCmdId = () => `ui-${Date.now()}-${cmdSeq.current++}`;

  const handleStartNewLife = async () => {
    const fresh = await startNewHardcoreLifeAndSave(`seed-${Date.now()}`, 0);
    setState(fresh);
    setActiveTab('TIMELINE');
    setSaveStatus('บันทึกแล้ว ✓');
    showToast('สุ่มชีวิตใหม่เรียบร้อยแล้ว!');
  };

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="pixel-card p-6 text-center">
          <div className="text-lg font-bold mb-1">ThaiLife — ชีวิตนี้เลือกเอง</div>
          <div className="text-sm text-[var(--text-muted)]">กำลังเตรียมโลกจำลอง...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-4xl mx-auto p-3 sm:p-5 pb-24 sm:pb-12">
      <HeaderBar
        state={state}
        saveStatus={saveStatus}
        darkMode={darkMode}
        reduceMotion={reduceMotion}
        onToggleDark={() => setDarkMode((d) => !d)}
        onToggleMotion={() => setReduceMotion((m) => !m)}
        onOpenSaveModal={() => setSaveModalOpen(true)}
      />

      {toast && (
        <div
          role="status"
          className="pixel-card p-2.5 mb-3 text-xs sm:text-sm font-semibold bg-[var(--accent-gold)] text-[#2E2118]"
        >
          {toast}
        </div>
      )}

      {/* Desktop/Tablet Navigation Tabs */}
      <nav className="hidden sm:flex flex-wrap gap-1.5 mb-3" aria-label="เมนูหลัก">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`pixel-btn px-3 py-2 text-xs sm:text-sm ${
              activeTab === t.key
                ? 'bg-[var(--accent-green)] text-white'
                : 'bg-[var(--bg-surface)] text-[var(--text-main)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main>
        {activeTab === 'TIMELINE' && (
          <TimelineView
            state={state}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onAdvanceMonth={() =>
              runCommand({
                type: 'ADVANCE_MONTH',
                commandId: nextCmdId(),
                actorId: state.playerId,
                expectedRevision: state.revision,
              })
            }
            onAdvanceYear={() =>
              runCommand({
                type: 'ADVANCE_YEAR',
                commandId: nextCmdId(),
                actorId: state.playerId,
                expectedRevision: state.revision,
              })
            }
            onResolveChoice={(eventInstanceId, choiceId) =>
              runCommand({
                type: 'RESOLVE_EVENT_CHOICE',
                commandId: nextCmdId(),
                actorId: state.playerId,
                eventInstanceId,
                choiceId,
                expectedRevision: state.revision,
              })
            }
          />
        )}

        {activeTab === 'ACTIVITIES' && (
          <ActivitiesPanel
            state={state}
            onApplyActivity={(activityId) =>
              runCommand({
                type: 'APPLY_ACTIVITY',
                commandId: nextCmdId(),
                actorId: state.playerId,
                activityId,
                expectedRevision: state.revision,
              })
            }
          />
        )}

        {activeTab === 'EDUCATION' && (
          <EducationPanel
            state={state}
            onEnroll={(programId, useStudentLoan) =>
              runCommand({
                type: 'ENROLL_EDUCATION',
                commandId: nextCmdId(),
                actorId: state.playerId,
                programId,
                useStudentLoan,
                expectedRevision: state.revision,
              })
            }
          />
        )}

        {activeTab === 'CAREER' && (
          <CareerPanel
            state={state}
            onApplyJob={(careerId) =>
              runCommand({
                type: 'APPLY_JOB',
                commandId: nextCmdId(),
                actorId: state.playerId,
                careerId,
                expectedRevision: state.revision,
              })
            }
            onTakeGovExam={(examId) =>
              runCommand({
                type: 'TAKE_GOV_EXAM',
                commandId: nextCmdId(),
                actorId: state.playerId,
                examId,
                expectedRevision: state.revision,
              })
            }
            onResign={() =>
              runCommand({
                type: 'RESIGN_JOB',
                commandId: nextCmdId(),
                actorId: state.playerId,
                expectedRevision: state.revision,
              })
            }
          />
        )}

        {activeTab === 'FINANCE' && <FinancePanel state={state} />}
        {activeTab === 'FAMILY' && <FamilyHealthPanel state={state} />}
      </main>

      <LifeSummaryModal state={state} onStartNewLife={handleStartNewLife} />

      <SaveManagerModal
        open={saveModalOpen}
        state={state}
        onClose={() => setSaveModalOpen(false)}
        onExport={() => exportCurrentSaveJson(state)}
        onImport={async (rawJson) => {
          const res = await importSaveJsonSafely(rawJson);
          if (res.ok) {
            setState(res.state);
            setSaveStatus('บันทึกแล้ว ✓');
            return { ok: true };
          }
          return res;
        }}
        onResetNewLife={handleStartNewLife}
      />

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)] border-t-2 border-[var(--border-pixel)] grid grid-cols-6 gap-0.5 p-1"
        aria-label="เมนูมือถือ"
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`min-h-[44px] rounded text-[11px] font-bold flex flex-col items-center justify-center leading-tight ${
              activeTab === t.key
                ? 'bg-[var(--accent-green)] text-white'
                : 'text-[var(--text-main)]'
            }`}
          >
            {t.shortLabel}
          </button>
        ))}
      </nav>
    </div>
  );
}
