import {PixelScene} from './components/PixelScene.tsx';
import {StartLifePanel} from './components/StartLifePanel.tsx';
import type {LifeCustomization} from '../domain/characterGen.ts';
import { defaults, readAudio, setAudio, playCue, startMusic, stopMusic, setMusicAge, setMusicScene } from './audio.ts';
import {lifeAge} from './ageUnlocks.ts';
import {PixelIcon} from './components/PixelIcon.tsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  dispatchAndAutosave,
  exportCurrentSaveJson,
  importSaveJsonSafely,
  loadGameAtomic,
  startNewHardcoreLifeAndSave,
} from '../application/gameService.ts';
import type { GameCommand, GameState, CoreStatKey } from '../domain/types.ts';
import { ACTIVE_SAVE_ID } from '../infrastructure/indexedDbSave.ts';
import { acquireTabLock } from '../infrastructure/tabLock.ts';
import { CoreStatPopup } from './components/CoreStatPopup.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { LifeSummaryModal } from './components/LifeSummaryModal.tsx';
import { SaveManagerPanel } from './components/SaveManagerModal.tsx';
import { DecisionPopup } from './components/DecisionPopup.tsx';
import { TimelineView } from './components/TimelineView.tsx';
import {SpecialOffers} from './components/SpecialCareerPanel.tsx';

import { ACTIVITIES } from '../content/activities.ts';
import { SkillResult, SkillsPanel } from './components/SkillProgress.tsx';
import { ActivitiesPanel } from './components/ActivitiesPanel.tsx';
import { CareerHub } from './components/CareerHub.tsx';
import { AssetsHub } from './components/AssetsHub.tsx';
import { PeopleHub } from './components/PeopleHub.tsx';
import { FinancePanel } from './components/FinancePanel.tsx';
import { ProfileHubPanel } from './components/ProfileHubPanel.tsx';
import { FamilyHealthPanel } from './components/FamilyHealthPanel.tsx';

type MainTabKey = 'LIFE' | 'ACTIVITIES' | 'MENU' | 'EDUCATION' | 'CAREER' | 'FINANCE' | 'HEALTH' | 'RELATIONSHIPS' | 'SKILLS' | 'PROFILE' | 'SETTINGS';
const DESTINATIONS = [
  { key: 'SKILLS', label: 'ความสามารถ', detail: 'ทักษะที่เคยฝึกฝน', icon: '✦' },
  { key: 'FINANCE', label: 'การเงินและสินทรัพย์', detail: 'เงินสด เงินฝาก และหนี้สิน', icon: '💰' },
  { key: 'PROFILE', label: 'ประวัติตัวละคร', detail: 'ประวัติการศึกษาและอาชีพ', icon: '📄' },
] as const;

export function App() {
  const [audio, setAudioState] = useState(readAudio);
  const changeAudio = (next: typeof audio) => { setAudio(next); setAudioState(next); void startMusic(); };
  const [state, setState] = useState<GameState | null>(null);
  const [startMenu,setStartMenu]=useState(false);
  const [creationError,setCreationError]=useState<string|null>(null);
  const [loadError,setLoadError]=useState<string|null>(null);
  const [activeTab, setActiveTab] = useState<MainTabKey>('LIFE');
  const [saveStatus, setSaveStatus] = useState('กำลังโหลด...');
  const [toast, setToast] = useState<string | null>(null);
  const [readOnlyTab, setReadOnlyTab] = useState(false);
  const cmdSeq = useRef(1);
  const commandInFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [lastPage,setLastPage]=useState<MainTabKey|null>(null);
  const [pageKey,setPageKey]=useState(0);
  const [menuKeys,setMenuKeys]=useState<Partial<Record<MainTabKey,number>>>({});
  const menuKey=(tab:MainTabKey)=>pageKey+'-'+(menuKeys[tab]??0);
  const pageScroll=useRef<Partial<Record<MainTabKey,number>>>({});
  const scrollRef=useRef<HTMLElement>(null);
  const tabRef=useRef<MainTabKey>('LIFE');
  const navigate=(tab:MainTabKey)=>{
    const from=tabRef.current;if(from===tab)return;
    if(from!=='LIFE'){pageScroll.current[from]=scrollRef.current?.scrollTop??0;setLastPage(from);}
    tabRef.current=tab;setActiveTab(tab);
  };
  const openMainMenu=(tab:MainTabKey)=>{
    navigate(tab);
    pageScroll.current[tab]=0;
    setMenuKeys(keys=>({...keys,[tab]:(keys[tab]??0)+1}));
    scrollRef.current?.scrollTo(0,0);
  };
  const resetNavigation=()=>{pageScroll.current={};setLastPage(null);setPageKey(k=>k+1);tabRef.current='LIFE';setActiveTab('LIFE');};
  const [stat,setStat]=useState<CoreStatKey|null>(null);
  const [period,setPeriod]=useState<1|3|6|12>(12);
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
        setStartMenu(true);
        setSaveStatus('บันทึกแล้ว ✓');
      } else if(!loaded.ok){setLoadError(loaded.errorTh);return;} else {
        setStartMenu(true);
        setSaveStatus('ยังไม่มีเซฟ');
      }
    })().catch(e=>setLoadError(e instanceof Error?e.message:'โหลดหรือสร้างเซฟไม่สำเร็จ'));

    return () => lock.release();
  }, []);


  useEffect(()=>{
    const unlock=()=>{void startMusic();};
    const visibility=()=>{if(document.hidden)stopMusic();else void startMusic();};
    document.addEventListener('click',unlock,true);
    document.addEventListener('visibilitychange',visibility);
    return ()=>{document.removeEventListener('click',unlock,true);document.removeEventListener('visibilitychange',visibility);stopMusic();};
  },[]);
  useEffect(()=>{if(state)setMusicAge(lifeAge(state));setMusicScene(startMenu||!state?'menu':state.phase==='DECEASED'?'ending':state.phase==='AWAITING_EVENT'?'event':activeTab==='EDUCATION'||activeTab==='CAREER'&&!!state.player.education.currentEnrollment?'school':activeTab==='CAREER'?'work':'life');},[state,activeTab,startMenu]);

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
      void playCue('error');
      showToast(`⚠️ ${result.messageTh}`);
      return;
    }
    setState(result.state);
    void playCue(cmd.type === 'ADVANCE_TIME' ? 'age' : 'success');
    if(cmd.type==='CONTINUE_CHILD'){resetNavigation();}
    // Repeatable career practice and dating actions stay on their current screen.
    // Pending decisions and all other commands retain the existing journal flow.
    const stayInCareer = cmd.type==='LIFE_ACTION' && cmd.action==='SPECIAL_TRAIN' && tabRef.current==='CAREER' && result.state.phase==='ACTIVE';
    const stayInDating = cmd.type==='LIFE_ACTION' && ['DATING_APP','DATING_PREF','DATING_MEET'].includes(cmd.action) && tabRef.current==='RELATIONSHIPS' && result.state.phase==='ACTIVE';
    if(!stayInCareer&&!stayInDating)navigate('LIFE');
    setStat(null);
    if(cmd.type==='APPLY_ACTIVITY'){
      const id=ACTIVITIES.find(a=>a.id===cmd.activityId)?.skillXp?.skillId;
      if(id&&(state.player.skills[id]?.xp??0)===0&&(result.state.player.skills[id]?.xp??0)>0)setSkillResult({id,improved:true});
    }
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

  const handleStartNewLife = () => {
    if (readOnlyTab || commandInFlight.current) { showToast('แท็บนี้เป็นแบบอ่านอย่างเดียว'); return; }
    setCreationError(null);setStartMenu(true);
  };
  const createLife=async(customization?:LifeCustomization)=>{
    if(readOnlyTab||commandInFlight.current)return;
    commandInFlight.current=true;setBusy(true);setCreationError(null);
    try{const fresh=await startNewHardcoreLifeAndSave('seed-'+crypto.randomUUID(),0,customization,state?.revision??(loadError?undefined:null));setState(fresh);setLoadError(null);setStartMenu(false);setSkillResult(null);setStat(null);resetNavigation();setSaveStatus('บันทึกแล้ว ✓');showToast('เริ่มชีวิตใหม่เรียบร้อยแล้ว!');}
    catch(e){setCreationError(e instanceof Error?e.message:'สร้างชีวิตใหม่ไม่สำเร็จ');}
    finally{commandInFlight.current=false;setBusy(false);}
  };

  useEffect(() => {
    if(state?.phase==='AWAITING_EVENT' && state.pendingEvents.length){navigate('LIFE');setSkillResult(null);setStat(null);}
  }, [state?.phase,state?.pendingEvents[0]?.eventInstanceId]);
  useLayoutEffect(() => {
    const el=scrollRef.current;if(!el)return;
    if(activeTab==='LIFE')el.scrollTo(0,el.scrollHeight);
    else el.scrollTo(0,pageScroll.current[activeTab]??0);
  }, [activeTab,state?.simulationMonth,state?.pendingEvents[0]?.eventInstanceId,state?.timeline.length]);

  if(startMenu)return <StartLifePanel existing={state} busy={busy} readOnly={readOnlyTab} error={creationError} onContinue={()=>{setStartMenu(false);setCreationError(null);resetNavigation();}} onStart={custom=>void createLife(custom)} onCancel={loadError?()=>setStartMenu(false):undefined}/>;
  if(loadError&&!state)return <main className="game-shell p-6 space-y-4"><h1 className="text-lg font-bold">ไม่สามารถเปิดไฟล์เซฟได้</h1><p>{loadError}</p><p>เกมยังไม่ได้เขียนทับเซฟเดิม</p><button className="pixel-btn" onClick={()=>location.reload()}>ลองโหลดใหม่</button><label>นำเข้าไฟล์สำรอง JSON <input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];if(file&&confirm('นำเข้าไฟล์สำรองแทนเซฟปัจจุบัน?')){const res=await importSaveJsonSafely(await file.text());if(res.ok){setState(res.state);setLoadError(null);setSaveStatus('บันทึกแล้ว ✓');}else setLoadError(res.errorTh);}}}/></label><button className="pixel-btn" onClick={async()=>{if(confirm('ยืนยันเริ่มชีวิตใหม่แทนเซฟที่อ่านไม่ได้?')){handleStartNewLife();}}}>เริ่มชีวิตใหม่</button></main>;
  if (!state) return <div className="min-h-screen flex items-center justify-center">กำลังเตรียมโลกจำลอง…</div>;
  const current = DESTINATIONS.find((d) => d.key === activeTab);
  const selected = activeTab === 'EDUCATION' ? 'CAREER' : activeTab === 'FINANCE' || activeTab === 'SKILLS' || activeTab === 'HEALTH' || activeTab==='PROFILE' ? 'MENU' : activeTab;
  const blocked = readOnlyTab || busy || state.phase !== 'ACTIVE';
  const commandBase = () => ({commandId: nextCmdId(), actorId: state.playerId, expectedRevision: state.revision});

  return (
    <div className="game-shell" onClickCapture={e=>{const button=(e.target as Element).closest?.("button");if(button&&!button.disabled&&!button.closest("[data-audio-settings]"))void playCue(button.textContent?.includes("กลับ")?"back":"tap");}}>
      <HeaderBar state={state} saveStatus={saveStatus} onOpenSettings={() => navigate('SETTINGS')} onStat={setStat} />
      {toast && <div role="status" className="game-toast">{toast}</div>}
      <div className="cozy-workspace"><aside className="cozy-desktop-aside" aria-label="ข้อมูลชีวิต"><PixelScene kind={state.player.employment||state.player.govService?'office':state.player.education.currentEnrollment?'school':'home'}/><h2 className="font-bold">ชีวิตของคุณ</h2><p>{state.player.identity.firstName} {state.player.identity.lastName}</p><p>อายุ {lifeAge(state)} ปี</p><p className="text-xs">บันทึกชีวิตและการตัดสินใจทั้งหมดอยู่ด้านขวา</p></aside><main ref={scrollRef} className={'game-content'+(activeTab==='LIFE'?' game-journal-content':' game-menu-content')}>
        {(current || activeTab === 'SETTINGS') && <div className="flex items-center gap-3 mb-4">
          <button type="button" className="pixel-btn px-3 text-sm" onClick={() => navigate(current ? 'MENU' : 'LIFE')}>‹ กลับ</button>
          <h2 className="text-lg font-bold">{current?.label ?? 'ตั้งค่า'}</h2>
        </div>}
        {activeTab === 'LIFE' && <><TimelineView state={state} onNavigateTab={tab=>tab==='EDUCATION'?openMainMenu(tab):navigate(tab)}/><SpecialOffers state={state} busy={blocked} onLife={(action,targetId)=>runCommand({type:'LIFE_ACTION',...commandBase(),action,targetId})}/></>}
        <div hidden={activeTab!=='ACTIVITIES'}><ActivitiesPanel onJournal={()=>navigate('LIFE')} onPet={targetId=>runCommand({type:'SOCIAL_ACTION',...commandBase(),action:'ADOPT',targetId})} onLife={(action,targetId)=>runCommand({type:'LIFE_ACTION',...commandBase(),action,targetId})} onFavorite={targetId=>runCommand({type:'LIFE_ACTION',...commandBase(),action:'FAVORITE',targetId})} key={menuKey('ACTIVITIES')} state={state} busy={busy || readOnlyTab}
          onApplyActivity={(activityId) => runCommand({type:'APPLY_ACTIVITY', ...commandBase(), activityId})} onRoutine={(activityId,days,minutes)=>runCommand({type:'SET_ROUTINE',...commandBase(),activityId,days,minutes})} onDiet={diet=>runCommand({type:'SET_DIET',...commandBase(),diet})} onBuy={targetId=>runCommand({type:'ASSET_TRADE',...commandBase(),action:'BUY',targetId})} onFinance={targetId=>runCommand({type:'FINANCE_ASSET',...commandBase(),targetId})} /></div>
        {activeTab==='HEALTH' && <button type="button" className="journal-back" onClick={()=>navigate('LIFE')}>‹ บันทึกชีวิต</button>}
        <div hidden={activeTab!=='MENU'} key={'assets-'+menuKey('MENU')}><AssetsHub onJournal={()=>navigate('LIFE')} onLife={(action,targetId)=>runCommand({type:'LIFE_ACTION',...commandBase(),action,targetId})} state={state} onPersonal={navigate} busy={blocked} onBank={(direction,amountSatang)=>runCommand({type:'BANK_TRANSFER',...commandBase(),direction,amountSatang})} onLifestyle={lifestyle=>runCommand({type:'SET_LIFESTYLE',...commandBase(),lifestyle})} onFinanceAsset={targetId=>runCommand({type:'FINANCE_ASSET',...commandBase(),targetId})} onTrade={(action,targetId)=>runCommand({type:'ASSET_TRADE',...commandBase(),action,targetId})} onMarket={(action,targetId,units)=>runCommand({type:'MARKET_TRADE',...commandBase(),action,targetId,units})}/></div>
        {(['CAREER','EDUCATION'] as const).map(tab=><div key={tab+'-'+menuKey(tab)} hidden={activeTab!==tab}><CareerHub onSocial={(action,targetId)=>runCommand({type:'SOCIAL_ACTION',...commandBase(),action,targetId})} onJournal={()=>navigate('LIFE')} onLife={(action,targetId)=>runCommand({type:'LIFE_ACTION',...commandBase(),action,targetId})} onRelation={(personId,action,amountSatang)=>runCommand({type:'INTERACT_RELATIONSHIP',...commandBase(),personId,action,amountSatang})} state={state} initialSection={tab==='EDUCATION'?'education':undefined} busy={blocked}
          onEnroll={(programId,useStudentLoan,fundingSource)=>runCommand({type:'ENROLL_EDUCATION',...commandBase(),programId,useStudentLoan,fundingSource})}
          onApplyJob={careerId=>runCommand({type:'APPLY_JOB',...commandBase(),careerId})}
          onTakeGovExam={examId=>runCommand({type:'TAKE_GOV_EXAM',...commandBase(),examId})}
          onResign={()=>runCommand({type:'RESIGN_JOB',...commandBase()})}
          onCareerAction={(action,targetId)=>runCommand({type:'CAREER_ACTION',...commandBase(),action,targetId})}/></div>)}
        {activeTab==='PROFILE'&&<ProfileHubPanel onLife={(action,targetId)=>runCommand({type:'LIFE_ACTION',...commandBase(),action,targetId})} state={state} onMove={provinceId=>runCommand({type:'MOVE_PROVINCE',...commandBase(),provinceId})}/>}
        {activeTab === 'SKILLS' && <SkillsPanel state={state}/>}
        {activeTab === 'FINANCE' && <FinancePanel state={state} />}
        {activeTab === 'HEALTH' && <FamilyHealthPanel state={state} section="health" />}
        <div key={'people-'+menuKey('RELATIONSHIPS')} hidden={activeTab!=='RELATIONSHIPS'}><PeopleHub onJournal={()=>navigate('LIFE')} onLife={(action,targetId)=>runCommand({type:'LIFE_ACTION',...commandBase(),action,targetId})} state={state} busy={busy||readOnlyTab} onCreator={(platform,action,topic)=>runCommand({type:'CREATOR_ACTION',...commandBase(),platform,action,topic})} onSocial={(action,targetId)=>runCommand({type:'SOCIAL_ACTION',...commandBase(),action,targetId})} onAction={(personId,action,amountSatang)=>runCommand({type:'INTERACT_RELATIONSHIP',...commandBase(),personId,action,amountSatang})} /></div>
        {activeTab === 'SETTINGS' && <section data-audio-settings className="space-y-3 mb-4 p-3 border rounded"><h3 className="font-bold">ตั้งค่าเสียง</h3><label className="block"><input type="checkbox" checked={audio.muted} onChange={e=>changeAudio({...audio,muted:e.target.checked})}/> ปิดเสียง</label>{(['master','music','sfx'] as const).map(k=><label key={k} className="block">{k==='master'?'เสียงทั้งหมด':k==='music'?'เพลงพื้นหลัง':'เสียงเอฟเฟกต์'} {audio[k]}%<input className="block w-full" type="range" min={0} max={100} step={5} value={audio[k]} disabled={audio.muted} onChange={e=>changeAudio({...audio,[k]:Number(e.target.value)})}/></label>)}<button className="pixel-btn" onClick={()=>void playCue('success')}>ทดลองเสียง</button> <button className="pixel-btn" onClick={()=>changeAudio({...defaults})}>คืนค่าเริ่มต้น</button></section>}
        {activeTab === 'SETTINGS' && <SaveManagerPanel state={state} saveStatus={saveStatus} readOnly={readOnlyTab || busy}
          onExport={() => exportCurrentSaveJson(state)}
          onImport={async rawJson => {
            if (readOnlyTab || commandInFlight.current) return {ok:false, errorTh:'แท็บนี้เป็นแบบอ่านอย่างเดียว'};
            const res = await importSaveJsonSafely(rawJson);
            if (res.ok) {setState(res.state); resetNavigation(); setSaveStatus('บันทึกแล้ว ✓'); return {ok:true};}
            return res;
          }}
          onResetNewLife={handleStartNewLife} />}
      </main></div>
      {activeTab==='LIFE'&&lastPage&&state.phase!=='DECEASED'&&<div className="recent-page-strip" style={{flexShrink:0,position:'relative',zIndex:10,padding:'6px 12px',display:'flex',justifyContent:'flex-end'}}><button type="button" className="pixel-btn recent-page-button" style={{minHeight:44,width:"auto",padding:"0 12px"}} aria-label="กลับหน้าล่าสุด" disabled={busy} onClick={()=>navigate(lastPage)}><span aria-hidden="true">↶</span> กลับหน้าล่าสุด</button></div>}
      <footer className="game-footer life-footer">
        <nav className="life-nav" aria-label="เมนูหลัก">
          <button type="button" aria-current={selected==='CAREER'?'page':undefined} onClick={()=>openMainMenu('CAREER')} aria-label={lifeAge(state)<15?'การศึกษา':'อาชีพ'}><PixelIcon icon={lifeAge(state)<15?'🎓':'💼'} size={22}/>{lifeAge(state)<15?'การศึกษา':'อาชีพ'}</button>
          <button type="button" aria-current={selected==='RELATIONSHIPS'?'page':undefined} onClick={()=>openMainMenu('RELATIONSHIPS')} aria-label="ผู้คน"><PixelIcon icon="👥" size={22}/>ผู้คน</button>
          <div className="age-stack"><button type="button" className="age-button" disabled={blocked} onClick={()=>runCommand({type:'ADVANCE_TIME',...commandBase(),months:period})}>เพิ่มอายุ {period===12?'1 ปี':period+' เดือน'}</button><select aria-label="ช่วงเวลา" value={period} disabled={blocked} onChange={e=>setPeriod(Number(e.target.value) as 1|3|6|12)}><option value={12}>1 ปี</option><option value={6}>6 เดือน</option><option value={3}>3 เดือน</option><option value={1}>1 เดือน</option></select></div>
          <button type="button" aria-current={selected==='ACTIVITIES'?'page':undefined} onClick={()=>openMainMenu('ACTIVITIES')} aria-label="กิจกรรม"><PixelIcon icon="🎮" size={22}/>กิจกรรม</button>
          <button type="button" aria-current={selected==='MENU'?'page':undefined} onClick={()=>openMainMenu('MENU')} aria-label="สินทรัพย์"><PixelIcon icon="💵" size={22}/>สินทรัพย์</button>
        </nav>
      </footer>
      {stat&&!skillResult&&state.phase==='ACTIVE'&&<CoreStatPopup state={state} stat={stat} onClose={()=>setStat(null)} onActivity={()=>{setStat(null);navigate('ACTIVITIES')}}/>}
      {skillResult&&<SkillResult id={skillResult.id} xp={state.player.skills[skillResult.id]?.xp??0} improved={skillResult.improved} onClose={()=>{setSkillResult(null);navigate('LIFE');}}/>}
      {state.phase==='AWAITING_EVENT'&&state.pendingEvents.length>0&&<DecisionPopup state={state} busy={busy||readOnlyTab} onResolveChoice={(eventInstanceId,choiceId)=>runCommand({type:'RESOLVE_EVENT_CHOICE',...commandBase(),eventInstanceId,choiceId})}/>}
      <LifeSummaryModal state={state} onStartNewLife={handleStartNewLife} onContinueChild={targetId=>runCommand({type:'CONTINUE_CHILD',...commandBase(),targetId})} />
    </div>
  );
}
