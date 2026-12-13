import {useState} from 'react';
import {localSalary,localOpenings,provinceEconomy} from '../../domain/economyBalance.ts';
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
  section?: 'current'|'government'|'private'|'special';
  busy?: boolean;
  onLife?:(action:string,id?:string)=>void;
  onApplyJob: (careerId: string) => void;
  onTakeGovExam: (examId: string) => void;
  onResign: () => void;
}


function PromotionProgress({title,requirements,salary}:{title:string;requirements:{label:string;value:number;target:number;unit:string}[];salary:number}){
 const ratios=requirements.map(r=>r.target<=0?1:Math.max(0,Math.min(1,r.value/r.target)));const percent=Math.floor(Math.min(...ratios)*100);
 return <div className="pixel-card p-3 space-y-2"><h3 className="font-bold">เป้าหมายถัดไป: {title}</h3><p className="text-sm">เงินเดือนตามระดับ {formatThb(salary)} · ความพร้อม {percent}%</p><progress className="w-full" max={100} value={percent} aria-label="ความพร้อมเลื่อนตำแหน่ง"/>{requirements.map(r=><div key={r.label}><div className="flex justify-between text-xs"><span>{r.label}</span><span>{r.value}/{r.target} {r.unit}</span></div><progress className="w-full" max={Math.max(1,r.target)} value={Math.max(0,Math.min(Math.max(1,r.target),r.target<=0?1:r.value))} aria-label={r.label}/></div>)}<p className="text-xs">{percent===100?'ครบเกณฑ์แล้ว รอประเมินเมื่อเดินเวลา':'ต้องผ่านทุกเกณฑ์ก่อนเลื่อนระดับ'}</p></div>;
}

export function CareerPanel({ state, section, busy=false, onLife,onApplyJob, onTakeGovExam, onResign }: CareerPanelProps) {
  const [query,setQuery]=useState('');const [branch,setBranch]=useState('');
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const intel = getEffectiveStat(state, 'intelligence');
  const fitness = getEffectiveStat(state, 'fitness');
  const { employment, govService } = state.player;

  const activeRankTree=govService?govRankTree(govService):undefined;
  const openExams=openGovernmentExams(state);
  const nextRank=govService?activeRankTree?.[govService.rankIndex+1]:undefined;
  const career=PRIVATE_CAREERS.find(c=>c.id===employment?.careerId),nextLevel=employment&&!employment.specialContract?career?.levels[employment.levelIndex+1]:undefined;
  return (
    <div className="space-y-3">
      {/* Current Job / Gov Service */}
      {(!section||section==='current')&&<section className="pixel-card p-3 sm:p-4">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
          <h2 className="text-base font-bold">อาชีพและราชการปัจจุบัน</h2>
          {(employment || govService) && (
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
        {employment&&career&&!employment.specialContract&&<details className="pixel-card p-2"><summary>เส้นทางเลื่อนตำแหน่งทั้งหมด</summary>{career.levels.map((l,i)=><p className="text-sm" key={i}>{i===employment.levelIndex?'▶ ':''}{l.title} · {formatThb(localSalary(state,l.monthlySalarySatang))} · อายุงาน {l.minExperienceMonths} เดือน</p>)}</details>}{employment&&career&&nextLevel&&<PromotionProgress title={nextLevel.title} salary={localSalary(state,nextLevel.monthlySalarySatang)} requirements={[{label:'อายุงาน',value:Math.max(0,state.simulationMonth-employment.startedMonth),target:nextLevel.minExperienceMonths,unit:'เดือน'},{label:'ทักษะเฉพาะทาง',value:state.player.skills[career.primarySkillId]?.level??0,target:nextLevel.minSkillLevel,unit:'ระดับ'},{label:'ผลงาน',value:employment.performanceScore,target:70,unit:'คะแนน'}]}/>}
        {((govService&&activeRankTree&&!nextRank)||(employment&&!employment.specialContract&&career&&!nextLevel))&&<p className="text-sm font-bold">ถึงระดับสูงสุดของสายงานปัจจุบันแล้ว</p>}
      </section>}

      {/* Government Exams: Civil + Military + Police */}
      {(!section||section==='government')&&<section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-1">สนามสอบราชการ (พลเรือน · ทหาร · ตำรวจ)</h2>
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
            const disabled=busy||state.phase!=='ACTIVE'||!ageOk||!degOk||!statOk||attempted||!!govService;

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
                  <div className="text-xs mt-0.5">{exam.positionTitle}</div><p className="text-xs">เงินเดือนเริ่ม {formatThb(GOV_RANK_TREES[exam.rankTreeId][0].baseSalarySatang)} · {exam.requiredDegreeIds.map(id=>id==='edu.bachelor_gov'?'ปริญญาตรี':id==='edu.upper_sec'?'ม.6/เทียบเท่า':id==='edu.vocational'?'ปวช.':EDUCATION_PROGRAMS.find(p=>p.id===id)?.nameTh??id).join(' + ')} {exam.requiredField?' · '+({TECH:'เทคโนโลยี',EDUCATION:'การศึกษา',BUSINESS:'บริหาร/บัญชี',LAW:'กฎหมาย',ENGINEERING:'วิศวกรรม',SCIENCE:'วิทยาศาสตร์'}[exam.requiredField as 'TECH']??exam.requiredField):' · ทุกสาขา'}{exam.requiredLicense?' · ต้องมีใบอนุญาต':''}</p>
                  <div className="text-xs text-[var(--text-muted)]">
                    รับ {exam.openSlots} อัตรา (คู่แข่ง ~{exam.applicantPoolSize} คน) · อายุ {exam.minAgeYears}–
                    {exam.maxAgeYears} ปี · ฉลาด {exam.minIntelligence}+ · ฟิต {exam.minFitness}+
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onTakeGovExam(exam.id)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[var(--accent-green)] text-white"
                >
                  {attempted?'สอบแล้วปีนี้':'สมัครสอบ'}
                </button>
              </div>
            );
          })}
        </div>
      </section>}

      {/* Private Sector Careers */}
      {(!section||section==='private'||section==='special')&&<section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">{section==='special'?'อาชีพพิเศษ · สัญญากับสโมสร/ต้นสังกัด':'อาชีพทั่วไป · '+provinceEconomy(state.player.identity.currentProvinceId).name}</h2><p className="text-xs">{section==='special'?'สัญญาอาชีพพิเศษจำลอง · ใช้ทักษะ ผลงาน และการคัดเลือก':'ตำแหน่งงานเปลี่ยนทุกเดือน · ค่าจ้างตามพื้นที่'}</p>
        <div className="space-y-2">
          {ageYears<18&&<p className="text-sm text-[var(--text-muted)]">เปิดรับสมัครเมื่ออายุ 18 ปีขึ้นไป</p>}
          {ageYears>=18&&<input className="w-full" aria-label="ค้นหาอาชีพ" placeholder="ค้นหาอาชีพ" value={query} onChange={e=>setQuery(e.target.value)}/>}{ageYears>=18&&sortCareers(state,PRIVATE_CAREERS).filter(c=>specialCareer(c)===(section==='special')&&c.nameTh.includes(query.trim())).map((career) => {
            const degOk = career.requiredDegreeIds.every((r) =>
              hasEquivalentDegree(state.player.education.completedDegreeIds, r)
            )&&(!career.requiredField||state.player.education.completedDegreeIds.some(id=>EDUCATION_PROGRAMS.find(p=>p.id===id)?.field===career.requiredField));
            const skillLvl = state.player.skills[career.primarySkillId]?.level ?? 0;
            const skillOk = skillLvl >= career.minSkillLevel;
            const openings=localOpenings(state,career);
            const licenseOk=!career.requiredLicense||state.player.licenses?.includes(career.requiredLicense);
            const attempt='job-application:'+career.id+':'+state.simulationMonth+':'+state.player.identity.currentProvinceId;
            const alreadyApplied=state.triggeredUniqueEvents.includes(attempt);
            const application=state.timeline.find(t=>t.id==='job-application-'+career.id+':'+state.simulationMonth+':'+state.player.identity.currentProvinceId);
            const disabled = busy||state.phase !== 'ACTIVE' || ageYears < 18 || !degOk || !skillOk||openings===0||!licenseOk||alreadyApplied||!!state.player.govService;

            return (
              <div
                key={career.id}
                className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] flex flex-wrap justify-between items-center gap-2"
              >
                <div>
                  <div className="text-sm font-bold">{career.nameTh}</div>{careerMatchesStudy(state,career)&&<p className="text-xs text-[var(--accent-green)]">ตรงกับสายที่เรียน</p>}
                  <div className="text-xs text-[var(--text-muted)]">
                    เงินเดือนเริ่มต้น {formatThb(localSalary(state,career.levels[0].monthlySalarySatang))} · {openings>0?'เปิด '+openings+' อัตรา':'ยังไม่เปิดรับ'} · {!degOk?'วุฒิหรือสาขาไม่ตรง':skillOk ? 'ทักษะถึงเกณฑ์' : 'ต้องฝึกทักษะเพิ่มเติม'}
                  </div>
                </div>
                {!licenseOk&&<p className="text-xs">ต้องมีใบอนุญาตวิชาชีพ</p>}{onLife&&<button className="pixel-btn text-xs" disabled={busy||ageYears<18||!degOk||!skillOk||!licenseOk} onClick={()=>onLife('INTERVIEW_PREP',career.id)}>เตรียมสัมภาษณ์</button>}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onApplyJob(career.id)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface)]"
                >
                  {alreadyApplied?(application?.title.startsWith('สมัครงานผ่าน')?'ได้รับเข้าทำงาน':application?'ไม่ผ่านการคัดเลือก':'สมัครแล้วเดือนนี้'):'ยื่นสมัครงาน'}
                </button>
              </div>
            );
          })}
        </div>
      </section>}
    </div>
  );
}
