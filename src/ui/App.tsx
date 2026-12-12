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
import { HeaderBar } from './components/HeaderBar.tsx';
import { LifeSummaryModal } from './components/LifeSummaryModal.tsx';
import { SaveManagerPanel } from './components/SaveManagerModal.tsx';
import { DecisionPopup } from './components/DecisionPopup.tsx';
import { TimelineView } from './components/TimelineView.tsx';

import { ACTIVITIES } from '../content/activities.ts';
import { SkillResult, SkillsPanel } from './components/SkillProgress.tsx';
import { ActivitiesPanel } from './components/ActivitiesPanel.tsx';
import { EducationPanel } from './components/EducationPanel.tsx';
import { CareerPanel } from './components/CareerPanel.tsx';
import { FinancePanel } from './components/FinancePanel.tsx';
import { RelationshipsPanel } from './components/RelationshipsPanel.tsx';
import { FamilyHealthPanel } from './components/FamilyHealthPanel.tsx';

type MainTabKey = 'LIFE' | 'ACTIVITIES' | 'MENU' | 'EDUCATION' | 'CAREER' | 'FINANCE' | 'HEALTH' | 'RELATIONSHIPS' | 'SKILLS' | 'SETTINGS';
const DESTINATIONS = [
  { key: 'SKILLS', label: 'ความสามารถ', detail: 'ทักษะที่เคยฝึกฝน', icon: '✦' },
  { key: 'FINANCE', label: 'การเงินและสินทรัพย์', detail: 'เงินสด เงินฝาก และหนี้สิน', icon: '💰' },
  { key: 'HEALTH', label: 'สุขภาพ', detail: 'สภาพร่างกายและการพักฟื้น', icon: '♥' },
] as const;

export function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<MainTabKey>('LIFE');
  const [saveStatus, setSaveStatus] = useState('กำลังโหลด...');
  const [toast, setToast] = useState<string | null>(null);
  const [readOnlyTab, setReadOnlyTab] = useState(false);
  const cmdSeq = useRef(1);
  const commandInFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [skillResult,setSkillResult] = useState<{id:string;improved:boolean}|null>(null);

  useEffect(() => {
    const lock = acquireTabLock(ACTIVE_SAVE_ID, () => {
      setReadOnlyTab(true);
      setSaveStatus('⚠️ เปิดซ้อนหลายแท็บ');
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


  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3500);
  };

  const runCommand = async (cmd: GameCommand) => {
    if (!state || commandInFlight.current || readOnlyTab) return;
    commandInFlight.current = true;
    setBusy(true);
    try {
    const { result, saveWarning } = await dispatchAndAutosave(state, cmd, readOnlyTab);
    if (!result.ok) {
      showToast(`⚠️ ${result.messageTh}`);
      return;
    }
    setState(result.state);
    if(cmd.type==='APPLY_ACTIVITY'){
      const id=ACTIVITIES.find(a=>a.id===cmd.activityId)?.skillXp?.skillId;
      if(id)setSkillResult({id,improved:(result.state.player.skills[id]?.xp??0)>(state.player.skills[id]?.xp??0)});
      else setActiveTab('LIFE');
    }
    if (cmd.type === 'ADVANCE_YEAR' || cmd.type === 'RESOLVE_EVENT_CHOICE') setActiveTab('LIFE');
    if (saveWarning) {
      setSaveStatus('⚠️ บันทึกล้มเหลว');
      showToast(saveWarning);
    } else {
      setSaveStatus('บันทึกแล้ว ✓');
      if (result.domainEvents.length > 0) {
        showToast(result.domainEvents[result.domainEvents.length - 1].message);
      }
    }
    } catch {
      showToast('เกิดข้อผิดพลาดในการดำเนินการ กรุณาลองใหม่');
    } finally {
      commandInFlight.current = false;
      setBusy(false);
    }
  };

  const nextCmdId = () => `ui-${Date.now()}-${cmdSeq.current++}`;

  const handleStartNewLife = async () => {
    if (readOnlyTab || commandInFlight.current) { showToast('แท็บนี้เป็นแบบอ่านอย่างเดียว'); return; }
    const fresh = await startNewHardcoreLifeAndSave(`seed-${Date.now()}`, 0);
    setState(fresh);
    setSkillResult(null);
    setActiveTab('LIFE');
    setSaveStatus('บันทึกแล้ว ✓');
    showToast('สุ่มชีวิตใหม่เรียบร้อยแล้ว!');
  };

  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if(state?.phase==='AWAITING_EVENT' && state.pendingEvents.length){setActiveTab('LIFE');setSkillResult(null);}
  }, [state?.phase,state?.pendingEvents[0]?.eventInstanceId]);
  useEffect(() => {
    const el=scrollRef.current;if(!el)return;
    if(activeTab==='LIFE')el.scrollTo(0,el.scrollHeight);
    else el.scrollTo(0,0);
  }, [activeTab,state?.simulationMonth,state?.pendingEvents[0]?.eventInstanceId]);
  const navigate = (tab: MainTabKey) => {
    if(tab==='CAREER' && state && (state.player.education.currentEnrollment || (state.simulationMonth-state.player.birthMonth<216&&!state.player.employment&&!state.player.govService))) setActiveTab('EDUCATION');
    else setActiveTab(tab);
  };

  if (!state) return <div className="min-h-screen flex items-center justify-center">กำลังเตรียมโลกจำลอง…</div>;
  const current = DESTINATIONS.find((d) => d.key === activeTab);
  const selected = activeTab === 'EDUCATION' ? 'CAREER' : activeTab === 'FINANCE' || activeTab === 'SKILLS' || activeTab === 'HEALTH' ? 'MENU' : activeTab;
  const blocked = readOnlyTab || busy || state.phase !== 'ACTIVE';
  const commandBase = () => ({commandId: nextCmdId(), actorId: state.playerId, expectedRevision: state.revision});

  return (
    <div className="game-shell">
      <HeaderBar state={state} saveStatus={saveStatus} onOpenSettings={() => navigate('SETTINGS')} />
      {toast && <div role="status" className="game-toast">{toast}</div>}
      <main ref={scrollRef} className={'game-content'+(activeTab==='LIFE'?' game-journal-content':'')}>
        {(current || activeTab === 'SETTINGS') && <div className="flex items-center gap-3 mb-4">
          <button type="button" className="pixel-btn px-3 text-sm" onClick={() => navigate(current ? 'MENU' : 'LIFE')}>‹ กลับ</button>
          <h2 className="text-lg font-bold">{current?.label ?? 'ตั้งค่า'}</h2>
        </div>}
        {activeTab === 'LIFE' && <TimelineView state={state} onNavigateTab={navigate} />}
        {activeTab === 'ACTIVITIES' && <ActivitiesPanel state={state} busy={busy || readOnlyTab}
          onApplyActivity={(activityId) => runCommand({type:'APPLY_ACTIVITY', ...commandBase(), activityId})} />}
        {activeTab!=='LIFE' && activeTab!=='SETTINGS' && !current && <button type="button" className="journal-back" onClick={()=>navigate('LIFE')}>‹ บันทึกชีวิต</button>}
        {activeTab === 'MENU' && <section className="pixel-card p-4">
          <h2 className="text-lg font-bold mb-3">สินทรัพย์และข้อมูลส่วนตัว</h2>
          <div className="divide-y divide-[var(--border-soft)]">
            {DESTINATIONS.map(d => <button key={d.key} type="button" className="menu-row" onClick={() => navigate(d.key)}>
              <span className="menu-icon" aria-hidden="true">{d.icon}</span>
              <span className="flex-1"><span className="block font-semibold">{d.label}</span><span className="block text-sm text-[var(--text-muted)]">{d.detail}</span></span>
              <span aria-hidden="true">›</span>
            </button>)}
          </div>
        </section>}
        {(activeTab === 'CAREER'||activeTab === 'EDUCATION') && <div className="space-y-3"><div className="grid grid-cols-2 gap-2"><button className="pixel-btn" onClick={()=>navigate('EDUCATION')}>การศึกษา</button><button className="pixel-btn" disabled={state.simulationMonth-state.player.birthMonth<180} onClick={()=>setActiveTab('CAREER')}>งาน</button></div>
          {activeTab==='EDUCATION' && <EducationPanel state={state} onEnroll={(programId,useStudentLoan,fundingSource)=>runCommand({type:'ENROLL_EDUCATION',...commandBase(),programId,useStudentLoan,fundingSource})}/>}</div>}
        {activeTab === 'CAREER' && state.simulationMonth-state.player.birthMonth>=180 && <CareerPanel state={state}
          onApplyJob={(careerId) => runCommand({type:'APPLY_JOB', ...commandBase(), careerId})}
          onTakeGovExam={(examId) => runCommand({type:'TAKE_GOV_EXAM', ...commandBase(), examId})}
          onResign={() => runCommand({type:'RESIGN_JOB', ...commandBase()})} />}
        {activeTab === 'SKILLS' && <SkillsPanel state={state}/>}
        {activeTab === 'FINANCE' && <FinancePanel state={state} />}
        {activeTab === 'HEALTH' && <FamilyHealthPanel state={state} section="health" />}
        {activeTab === 'RELATIONSHIPS' && <RelationshipsPanel state={state} busy={busy||readOnlyTab} onAction={(personId,action,amountSatang)=>runCommand({type:'INTERACT_RELATIONSHIP',...commandBase(),personId,action,amountSatang})} />}
        {activeTab === 'SETTINGS' && <SaveManagerPanel state={state} saveStatus={saveStatus} readOnly={readOnlyTab || busy}
          onExport={() => exportCurrentSaveJson(state)}
          onImport={async rawJson => {
            if (readOnlyTab || commandInFlight.current) return {ok:false, errorTh:'แท็บนี้เป็นแบบอ่านอย่างเดียว'};
            const res = await importSaveJsonSafely(rawJson);
            if (res.ok) {setState(res.state); setSaveStatus('บันทึกแล้ว ✓'); return {ok:true};}
            return res;
          }}
          onResetNewLife={handleStartNewLife} />}
      </main>
      <footer className="game-footer life-footer">
        <nav className="life-nav" aria-label="เมนูหลัก">
          <button type="button" aria-current={selected==='CAREER'?'page':undefined} onClick={()=>navigate('CAREER')}>อาชีพ</button>
          <button type="button" aria-current={selected==='RELATIONSHIPS'?'page':undefined} onClick={()=>navigate('RELATIONSHIPS')}>ผู้คน</button>
          <button type="button" className="age-button" disabled={blocked} onClick={()=>runCommand({type:'ADVANCE_YEAR',...commandBase()})}>เพิ่มอายุ 1 ปี</button>
          <button type="button" aria-current={selected==='ACTIVITIES'?'page':undefined} onClick={()=>navigate('ACTIVITIES')}>กิจกรรม</button>
          <button type="button" aria-current={selected==='MENU'?'page':undefined} onClick={()=>navigate('MENU')}>สินทรัพย์</button>
        </nav>
      </footer>
      {skillResult&&<SkillResult id={skillResult.id} xp={state.player.skills[skillResult.id]?.xp??0} improved={skillResult.improved} onClose={()=>{setSkillResult(null);setActiveTab('LIFE');}}/>}
      {state.phase==='AWAITING_EVENT'&&state.pendingEvents.length>0&&<DecisionPopup state={state} busy={busy||readOnlyTab} onResolveChoice={(eventInstanceId,choiceId)=>runCommand({type:'RESOLVE_EVENT_CHOICE',...commandBase(),eventInstanceId,choiceId})}/>}
      <LifeSummaryModal state={state} onStartNewLife={handleStartNewLife} />
    </div>
  );
}
