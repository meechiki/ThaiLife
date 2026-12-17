import {useState} from 'react';
import {jobListings,isStateCareer,firmSalary,careerExperience} from '../../domain/jobMarket.ts';
import {recruitmentRoute,routeLabel,writtenPassed,recruitmentReady,promotionExamStatus,officerExamStatus} from '../../domain/govRecruitment.ts';
import {localSalary,provinceEconomy} from '../../domain/economyBalance.ts';
import {EDUCATION_PROGRAMS} from '../../content/education.ts';
import { sortCareers,careerMatchesStudy } from '../../domain/careerRecommendations.ts';
import { PRIVATE_CAREERS,specialCareer } from '../../content/careers.ts';
import { hasEquivalentDegree } from '../../content/education.ts';
import { GOV_EXAMS,GOV_RANK_TREES,govRankTree,openGovernmentExams,govExamQualified } from '../../content/government.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface CareerPanelProps {
  state: GameState;
  section?: 'current'|'government'|'private'|'special'|'state';
  busy?: boolean;
  hideResign?: boolean;
  onLife?:(action:string,id?:string)=>void;
  onApplyJob: (careerId: string) => void;
  onTakeGovExam: (examId: string) => void;
  onResign: () => void;
}


function PromotionProgress({title,requirements,salary}:{title:string;requirements:{label:string;value:number;target:number;unit:string}[];salary:number}){
 const ratios=requirements.map(r=>r.target<=0?1:Math.max(0,Math.min(1,r.value/r.target)));const percent=Math.floor(Math.min(...ratios)*100);
 return <div className="pixel-card p-3 space-y-2"><h3 className="font-bold">เป้าหมายถัดไป: {title}</h3><p className="text-sm">เงินเดือนตามระดับ {formatThb(salary)} · ความพร้อม {percent}%</p><progress className="w-full" max={100} value={percent} aria-label="ความพร้อมเลื่อนตำแหน่ง"/>{requirements.map(r=><div key={r.label}><div className="flex justify-between text-xs"><span>{r.label}</span><span>{r.value}/{r.target} {r.unit}</span></div><progress className="w-full" max={Math.max(1,r.target)} value={Math.max(0,Math.min(Math.max(1,r.target),r.target<=0?1:r.value))} aria-label={r.label}/></div>)}<p className="text-xs">{percent===100?'ครบเกณฑ์แล้ว รอประเมินเมื่อเดินเวลา':'ต้องผ่านทุกเกณฑ์ก่อนเลื่อนระดับ'}</p></div>;
}

export function CareerPanel({ state, section, busy=false, hideResign=false,onLife,onApplyJob, onTakeGovExam, onResign }: CareerPanelProps) {
  const [query,setQuery]=useState('');const [branch,setBranch]=useState('');const [selectedJob,setSelectedJob]=useState('');
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const intel = getEffectiveStat(state, 'intelligence');
  const fitness = getEffectiveStat(state, 'fitness');
  const { employment, govService } = state.player;

  const activeRankTree=govService?govRankTree(govService):undefined;
  const openExams=openGovernmentExams(state);
  const promotionExam=promotionExamStatus(state);
  const officerExam=officerExamStatus(state);
  const nextRank=govService?activeRankTree?.[govService.rankIndex+1]:undefined;
  const career=PRIVATE_CAREERS.find(c=>c.id===employment?.careerId),nextLevel=employment&&!employment.specialContract?career?.levels[employment.levelIndex+1]:undefined;
  return (
    <div className="space-y-3">
      {/* Current Job / Gov Service */}
      {(!section||section==='current')&&<section className="pixel-card p-3 sm:p-4">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
          <h2 className="text-base font-bold">อาชีพและราชการปัจจุบัน</h2>
          {!hideResign&&(employment || govService) && (
            <button
              type="button"
              disabled={busy||state.phase !== 'ACTIVE'}
              onClick={()=>{if(confirm('ยืนยันลาออกจากงาน?'))onResign()}}
              className="pixel-btn px-3 py-1.5 text-xs bg-[var(--danger)] text-white"
            >
              ลาออก
            </button>
          )}
        </div>

        {govService ? (
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] space-y-2">
            <div className="font-bold text-sm">
              {govService.rankName} · {govService.positionTitle}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              หน่วยงาน: {govService.agencyName} · เงินเดือน {formatThb(govService.baseSalarySatang)}
              {govService.positionAllowanceSatang > 0
                ? ` + เงินประจำตำแหน่ง ${formatThb(govService.positionAllowanceSatang)}`
                : ''}{' '}
              · อายุราชการ {govService.totalServiceMonths} เดือน
            </div>
            {activeRankTree && (
              <details className="pt-2 border-t border-black/10">
                <summary className="text-xs font-semibold mb-1">เส้นทางยศ/ระดับ</summary>
                <div className="flex flex-wrap gap-1">
                  {activeRankTree.map((r, idx) => (
                    <span
                      key={r.id}
                      className={`text-[11px] px-2 py-0.5 rounded border ${
                        idx === govService.rankIndex
                          ? 'bg-[var(--accent-green)] text-white border-[var(--border-pixel)] font-bold'
                          : idx < govService.rankIndex
                          ? 'bg-[var(--accent-gold)] text-[#2E2118] border-[var(--border-pixel)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-black/20'
                      }`}
                    >
                      {r.nameTh}
                    </span>
                  ))}
                </div>
              </details>
            )}
          </div>
        ) : employment ? (
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="font-bold text-sm">
              {PRIVATE_CAREERS.find((c) => c.id === employment.careerId)?.levels[employment.levelIndex]?.title ??
                employment.careerId}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              {employment.companyName} · เงินเดือน {formatThb(employment.monthlySalarySatang)} · ผลงาน{' '}
              {employment.performanceScore}/100
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">ยังไม่ได้ทำงานประจำ (ต้องอายุ 18 ปีขึ้นไปจึงจะสมัครงานได้)</p>
        )}
        {govService&&nextRank&&<PromotionProgress title={nextRank.nameTh} salary={nextRank.baseSalarySatang+nextRank.allowanceSatang} requirements={[{label:'ระยะเวลาครองยศ',value:govService.monthsInRank,target:nextRank.minMonthsInRank,unit:'เดือน'},{label:'ผลงาน',value:govService.performanceScore,target:nextRank.minPerformance,unit:'คะแนน'},...(nextRank.minFitness===undefined?[]:[{label:'สมรรถภาพ',value:fitness,target:nextRank.minFitness,unit:'คะแนน'}])]}/>}
        {govService&&nextRank&&onLife&&<div className="pixel-card p-3"><strong>สอบเลื่อนยศ/ระดับภายใน</strong><p className="text-xs">ทางเลือกเพิ่มเติมจากการประเมินตามปกติ · สอบได้ปีละครั้งต่อระดับ · ผ่าน 65 คะแนน</p><button className="pixel-btn" disabled={busy||!promotionExam.ready} onClick={()=>onLife('GOV_PROMOTION')}>สอบเลื่อนระดับ</button>{!promotionExam.ready&&<p className="text-xs">{promotionExam.reason}</p>}</div>}
        {govService?.track==='NON_COMMISSIONED'&&onLife&&<div className="pixel-card p-3"><strong>สอบขึ้นสัญญาบัตร</strong><p className="text-xs">วุฒิปริญญาตรี · รับราชการ 4 ปี · ผลงาน 75 · สอบปีละครั้ง (เกณฑ์จำลอง)</p><button className="pixel-btn" disabled={busy||!officerExam.ready} onClick={()=>onLife('GOV_OFFICER_EXAM')}>สอบขึ้นสัญญาบัตร</button>{!officerExam.ready&&<p className="text-xs">{officerExam.reason}</p>}</div>}
        {employment&&career&&!employment.specialContract&&<details className="pixel-card p-2"><summary>เส้นทางเลื่อนตำแหน่งทั้งหมด</summary>{career.levels.map((l,i)=><p className="text-sm" key={i}>{i===employment.levelIndex?'▶ ':''}{l.title} · {formatThb(localSalary(state,l.monthlySalarySatang))} · อายุงาน {l.minExperienceMonths} เดือน</p>)}</details>}{employment&&career&&nextLevel&&<PromotionProgress title={nextLevel.title} salary={firmSalary(state,nextLevel.monthlySalarySatang,employment.employerId)} requirements={[{label:'อายุงาน',value:careerExperience(state,career),target:nextLevel.minExperienceMonths,unit:'เดือน'},{label:'ทักษะเฉพาะทาง',value:state.player.skills[career.primarySkillId]?.level??0,target:nextLevel.minSkillLevel,unit:'ระดับ'},{label:'ผลงาน',value:employment.performanceScore,target:70,unit:'คะแนน'}]}/>}
        {((govService&&activeRankTree&&!nextRank)||(employment&&!employment.specialContract&&career&&!nextLevel))&&<p className="text-sm font-bold">ถึงระดับสูงสุดของสายงานปัจจุบันแล้ว</p>}
      </section>}

      {/* Government Exams: Civil + Military + Police */}
      {(!section||section==='government')&&<section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-1">สนามสอบราชการ (พลเรือน · ทหาร · ตำรวจ)</h2><section className="pixel-card p-2 mb-2"><strong>ภาค ก (ความรู้ทั่วไป)</strong><p className="text-xs">{state.player.govGeneralPassed?'ผ่านแล้ว · ใช้ยื่นในประกาศที่กำหนดได้':'สอบปีละครั้ง · ไม่บังคับในทุกหน่วยงาน'}</p>{onLife&&!state.player.govGeneralPassed&&<button className="pixel-btn" disabled={busy||!!govService||ageYears<18||state.triggeredUniqueEvents.includes('gov-general:'+Math.floor(state.simulationMonth/12))} onClick={()=>onLife('GOV_GENERAL')}>สอบภาค ก</button>}</section>
        <p className="text-xs text-[var(--text-muted)] mb-3">
          ประกาศรับสมัครจำลองเปลี่ยนตามฤดูกาลและปี · สอบแข่งขันกับ NPC (ความฉลาด {intel}, สมรรถภาพ {fitness})
        </p>
        <div className="space-y-2">
          {!GOV_EXAMS.some(exam=>ageYears>=exam.minAgeYears&&ageYears<=exam.maxAgeYears)&&<p className="text-sm text-[var(--text-muted)]">ยังไม่มีสนามสอบที่ตรงกับช่วงอายุ</p>}
          {<div className="grid grid-cols-3 gap-2">{[['CIVIL','พลเรือน'],['MILITARY','ทหาร'],['POLICE','ตำรวจ']].map(([id,label])=><button key={id} className="pixel-btn" aria-pressed={branch===id} onClick={()=>setBranch(id)}>{label}</button>)}</div>}{!branch&&<p className="text-sm">เลือกประเภทหน่วยงาน</p>}{branch&&!openExams.some(e=>e.branch===branch&&ageYears>=e.minAgeYears&&ageYears<=e.maxAgeYears)&&<p className="text-sm">เดือนนี้ยังไม่มีประกาศในหมวดนี้สำหรับช่วงอายุของคุณ</p>}{openExams.filter(exam=>exam.branch===branch&&ageYears>=exam.minAgeYears&&ageYears<=exam.maxAgeYears).map((exam) => {
            const ageOk = ageYears >= exam.minAgeYears && ageYears <= exam.maxAgeYears;
            const degOk=govExamQualified(state,exam);
            const statOk = intel >= exam.minIntelligence && fitness >= exam.minFitness;
            const attempted=state.triggeredUniqueEvents.includes('gov-exam:'+exam.id+':'+Math.floor(state.simulationMonth/12));
            const route=recruitmentRoute(exam),written=writtenPassed(state,exam),ready=recruitmentReady(state,exam);const disabled=busy||state.phase!=='ACTIVE'||!ageOk||!degOk||!statOk||attempted||!!govService||!ready;

            return (
              <div
                key={exam.id}
                className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] flex flex-wrap justify-between items-center gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--accent-gold)] text-[#2E2118] font-bold">
                      {exam.branch === 'CIVIL' ? 'พลเรือน' : exam.branch === 'MILITARY' ? 'ทหาร' : 'ตำรวจ'}
                    </span>
                    <span className="text-sm font-bold">{exam.agencyName}</span>
                  </div>
                  <div className="text-xs mt-0.5">{exam.positionTitle}</div><p className="text-xs">{routeLabel(exam)} · {written?'ผ่านข้อเขียนแล้ว':route==='ABC'&&!state.player.govGeneralPassed?'ต้องผ่าน ภาค ก ก่อน':''}</p><p className="text-xs">เงินเดือนเริ่ม {formatThb(GOV_RANK_TREES[exam.rankTreeId][0].baseSalarySatang)} · {exam.requiredDegreeIds.map(id=>id==='edu.bachelor_gov'?'ปริญญาตรี':id==='edu.upper_sec'?'ม.6/เทียบเท่า':id==='edu.vocational'?'ปวช.':EDUCATION_PROGRAMS.find(p=>p.id===id)?.nameTh??id).join(' + ')} {exam.requiredField?' · '+({TECH:'เทคโนโลยี',EDUCATION:'การศึกษา',BUSINESS:'บริหาร/บัญชี',LAW:'กฎหมาย',ENGINEERING:'วิศวกรรม',SCIENCE:'วิทยาศาสตร์'}[exam.requiredField as 'TECH']??exam.requiredField):' · ทุกสาขา'}{exam.requiredLicense?' · ต้องมีใบอนุญาต':''}</p>
                  <div className="text-xs text-[var(--text-muted)]">
                    รับ {exam.openSlots} อัตรา (คู่แข่ง ~{exam.applicantPoolSize} คน) · อายุ {exam.minAgeYears}–
                    {exam.maxAgeYears} ปี · ฉลาด {exam.minIntelligence}+ · ฟิต {exam.minFitness}+
                  </div>
                </div>
                {onLife&&['ABC','BC'].includes(route)&&!written&&<button className="pixel-btn text-xs" disabled={busy||!ageOk||!degOk||!statOk||!!govService||route==='ABC'&&!state.player.govGeneralPassed||state.triggeredUniqueEvents.includes('gov-written:'+exam.id+':'+Math.floor(state.simulationMonth/12))} onClick={()=>onLife('GOV_WRITTEN',exam.id)}>สอบภาค ข</button>}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onTakeGovExam(exam.id)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[var(--accent-green)] text-white"
                >
                  {attempted?'สอบแล้วปีนี้':route==='UNIT'?'สอบเฉพาะหน่วย':route==='INTERVIEW'?'ยื่นคัดเลือก / สัมภาษณ์':'สอบภาค ค / ประกาศผล'}
                </button>
              </div>
            );
          })}
        </div>
      </section>}

      {/* Private Sector Careers */}
      {(!section||section==='private'||section==='state'||section==='special')&&<section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">{section==='special'?'อาชีพพิเศษ · สัญญากับสโมสร/ต้นสังกัด':(section==='state'?'รัฐวิสาหกิจ':'อาชีพทั่วไป')+' · '+provinceEconomy(state.player.identity.currentProvinceId).name}</h2><p className="text-xs">{section==='special'?'สัญญาอาชีพพิเศษจำลอง · ใช้ทักษะ ผลงาน และการคัดเลือก':'ตำแหน่งงานเปลี่ยนทุกเดือน · ค่าจ้างตามพื้นที่'}</p>
        <div className="space-y-2">
          {ageYears<18&&<p className="text-sm text-[var(--text-muted)]">เปิดรับสมัครเมื่ออายุ 18 ปีขึ้นไป</p>}
          {ageYears>=18&&<input className="w-full" aria-label="ค้นหาอาชีพ" placeholder="ค้นหาอาชีพ" value={query} onChange={e=>setQuery(e.target.value)}/>}{ageYears>=18&&sortCareers(state,PRIVATE_CAREERS).filter(c=>specialCareer(c)===(section==='special')&&isStateCareer(c)===(section==='state')&&c.nameTh.includes(query.trim())).map((career) => {
            const degOk = career.requiredDegreeIds.every((r) =>
              hasEquivalentDegree(state.player.education.completedDegreeIds, r)
            )&&(!career.requiredField||state.player.education.completedDegreeIds.some(id=>EDUCATION_PROGRAMS.find(p=>p.id===id)?.field===career.requiredField));
            const skillLvl = state.player.skills[career.primarySkillId]?.level ?? 0;
            const skillOk = skillLvl >= career.minSkillLevel;
            const licenseOk=!career.requiredLicense||state.player.licenses?.includes(career.requiredLicense);
            const listings=jobListings(state,career),expanded=selectedJob===career.id;
            return <div key={career.id} className="pixel-card p-2 space-y-2"><button className="menu-row w-full" onClick={()=>setSelectedJob(expanded?'':career.id)}><span className="flex-1 text-left"><strong>{career.nameTh}</strong><span className="block text-xs">{listings.length} ประกาศ · {careerMatchesStudy(state,career)?'ตรงสายเรียน · ':''}{!degOk?'วุฒิไม่ตรง':!skillOk?'ทักษะไม่ถึง':!licenseOk?'ต้องมีใบอนุญาต':'ดูตำแหน่งที่เปิดรับ'}</span></span>›</button>{expanded&&<><p className="text-xs">ประสบการณ์สายงาน {careerExperience(state,career)} เดือน</p>{onLife&&<button className="pixel-btn text-xs" disabled={busy||!degOk||!skillOk||!licenseOk} onClick={()=>onLife('INTERVIEW_PREP',career.id)}>เตรียมสัมภาษณ์</button>}{!listings.length&&<p className="text-xs">เดือนนี้ยังไม่เปิดรับ</p>}{listings.map(l=>{const mark='job-application:'+career.id+':'+state.simulationMonth+':'+state.player.identity.currentProvinceId+':'+l.id+':'+l.levelIndex;const applied=state.triggeredUniqueEvents.includes(mark);return <div key={l.id+':'+l.levelIndex} className="pixel-card p-2 flex flex-wrap gap-2 items-center"><div className="flex-1 min-w-0"><strong>{l.name}</strong><p>{career.levels[l.levelIndex].title}</p><p className="text-xs">{l.size} · {formatThb(l.salary)}/เดือน</p><p className="text-xs">อายุงาน {career.levels[l.levelIndex].minExperienceMonths} เดือน · ทักษะ {career.levels[l.levelIndex].minSkillLevel}+{career.levels[l.levelIndex].requiredDegreeId?' · ต้องมีวุฒิเฉพาะทาง':''}</p></div><button className="pixel-btn text-xs" disabled={busy||!degOk||!licenseOk||!l.eligible||applied||!!govService||!!employment?.specialContract} onClick={()=>onApplyJob(career.id+'|'+l.id+'|'+l.levelIndex)}>{applied?'สมัครแล้ว':l.eligible?'สมัคร':'ยังไม่ถึงเกณฑ์'}</button></div>})}<details><summary className="text-xs">เส้นทางเลื่อนตำแหน่ง</summary>{career.levels.map((l,i)=><p className="text-xs" key={i}>{l.title} · {formatThb(l.monthlySalarySatang)}</p>)}</details></>}</div>;
          })}
        </div>
      </section>}
    </div>
  );
}
