import {advanceLifestyle,lifestyleJournal} from '../domain/lifestyle.ts';
import {settleLeagueWorld} from '../domain/sportsLeagues.ts';
import {advanceNpcSocialNetwork,recordNpcTransitions} from '../domain/npcSociety.ts';
import {eventPriority} from '../domain/eventPacing.ts';
import {advanceMacroEconomy,employerStatus,employerBonus} from '../domain/macroEconomy.ts';
import {firmSalary,salaryCeiling} from '../domain/jobMarket.ts';
import {dynamicLifeEvent,settleNpcPlayerLoans} from '../domain/dynamicLife.ts';
import {advanceNpcFinances,npcFinancialRequest} from '../domain/npcFinance.ts';
import {advanceAnnualEconomy} from '../domain/annualEconomy.ts';
import {npcInvitation} from '../domain/autonomousNpc.ts';
import {drivingMilestone} from '../domain/drivingExam.ts';
import {applyContextEffect} from '../domain/worldLife.ts';
import {eventTarget,materializeEvent} from '../domain/eventTargets.ts';
import {contextEvents} from './contextEvents.ts';
import {settleLegal,confined,transportMode} from '../domain/worldLife.ts';
import {settleInsurance,updateHealthRisks} from '../domain/lifeServices.ts';
import {advanceFamilyLife} from '../domain/familyLife.ts';
import {randomEventAllowed,eventWeight,meaningfulChoice} from '../domain/eventPacing.ts';
import {assessTerm,openIssues,academicReminderKey,academicIssueSummary,academicIssueReason} from '../domain/academic.ts';
import {settleSchoolClubs,clubInvitation,clubSkill} from '../domain/clubs.ts';
import {settleRent} from '../domain/housing.ts';
import {monthlyLivingCosts} from '../domain/livingCosts.ts';
import {routineMonthlyCost,routineMinutes,careRoutine} from '../domain/economyBalance.ts';
import {ownsInstrumentFor,takeHomePracticeXp} from '../domain/instrumentPractice.ts';
import {ensureContextPeople,socialEncounter,workplaceReviewChance,workplaceJournal} from '../domain/lifeContext.ts';
import {maintainAssets} from '../domain/assetCredit.ts';
import {advanceCreator} from '../domain/creator.ts';
import {advanceCelebrity,applyCelebrityDelta,celebrityEvent} from '../domain/celebrity.ts';
import {ASSET_OFFERS,acquireAsset} from '../domain/assetInventory.ts';
import {advanceAssets} from '../domain/assetInventory.ts';
import {coreLifeEvent} from './coreEvents.ts';
import {ACTIVITIES} from '../content/activities.ts';
import {advanceCore,applyCoreActivity,payRoutine,ensureCore,settleLifestyle} from '../domain/coreStats.ts';
import { scheduleLoad } from '../domain/careerLoad.ts';
import { settleCareerMonth } from './careerEconomy.ts';
import {settleEntertainmentMonth} from '../domain/entertainment.ts';
import {scoutSpecialCareers,settleSpecialContract,specialOfferEvent} from '../domain/specialCareers.ts';
import {queueCareerMilestone,nextCareerMilestone} from '../domain/achievementEvents.ts';
import { MAX_SKILL_XP, XP_PER_LEVEL, talentMultiplier,discoveryText } from '../domain/skills.ts';
import { advanceHousehold, householdSpend } from '../domain/family.ts';
import { schoolMilestone } from './educationStage.ts';
import {sportsPathwayEvent} from '../domain/sportsPathway.ts';
import { PRIVATE_CAREERS } from '../content/careers.ts';
import { EDUCATION_PROGRAMS, universityType, isUniversityLevel } from '../content/education.ts';
import { LIFE_EVENTS } from '../content/events.ts';
import { govRankTree } from '../content/government.ts';
import { getProvinceById } from '../content/provinces.ts';
import { clampStat, getEffectiveStat, verifyStateInvariants } from '../domain/invariants.ts';
import {
  calculateMonthlySsoOrGpfSatang,
  calculateMonthlyThaiIncomeTaxSatang,
  formatThb,
  recordLedgerTransaction,
  thbToSatang,
} from '../domain/money.ts';
import { nextRng, pickWeighted } from '../domain/rng.ts';
import { getAgeInYears, getCalendarFromSimulationMonth } from '../domain/time.ts';
import type {
  DomainEvent,
  EventDefinition,
  GameState,
  PendingEventInstance,
  PrimaryStatKey,
  SecondaryStatKey,
  TimelineEntry,
} from '../domain/types.ts';

/** Monthly game tuning, not an actuarial model. First critical month allows intervention. */
export function monthlyMortalityRisk(age: number, health: number, criticalMonths: number): number {
  if (health <= 0) {
    if (criticalMonths < 2) return 0;
    const ageFactor = age < 40 ? .2 : age < 60 ? .4 : age < 75 ? .7 : 1;
    return (criticalMonths < 6 ? .08 : .25) * ageFactor;
  }
  if (age >= 75) return Math.min(.95, (age - 70) * .004 + (health < 30 ? .03 : 0));
  if (age >= 60 && health < 15) return .05;
  return 0;
}

function appendTimeline(
  timeline: readonly TimelineEntry[],
  entry: Omit<TimelineEntry, 'id'>
): TimelineEntry[] {
  const full: TimelineEntry = {
    ...entry,
    id: `tl-${entry.month}-${timeline.length}`,
  };
  return [full, ...timeline];
}

export function applyStatDelta(
  state: GameState,
  key: PrimaryStatKey | SecondaryStatKey,
  delta: number
): GameState {
  const player = state.player;
  if (key in player.stats.primary) {
    const k = key as PrimaryStatKey;
    const cur = player.stats.primary[k];
    return {
      ...state,
      player: {
        ...player,
        stats: {
          ...player.stats,
          primary: {
            ...player.stats.primary,
            [k]: { ...cur, base: clampStat(cur.base + delta) },
          },
        },
      },
    };
  }
  if (key in player.stats.secondary) {
    const k = key as SecondaryStatKey;
    const cur = player.stats.secondary[k];
    return {
      ...state,
      player: {
        ...player,
        stats: {
          ...player.stats,
          secondary: {
            ...player.stats.secondary,
            [k]: { ...cur, base: clampStat(cur.base + delta) },
          },
        },
      },
    };
  }
  return state;
}

export function addSkillXp(state: GameState, skillId: string, xpGain: number): GameState {
  const prev = state.player.skills[skillId] ?? { xp: 0, level: 0 };
  const recovery=prev.xp<(prev.peakXp??prev.xp)?1.5:1;
  const earned = xpGain>0?Math.max(1,Math.round(xpGain*talentMultiplier(state,skillId)*recovery)):xpGain;
  const newXp = Math.max(0,Math.min(MAX_SKILL_XP,prev.xp+earned));
  const newLevel = Math.min(100, Math.floor(newXp / XP_PER_LEVEL));
  return {
    ...state,
    player: {
      ...state.player,
      skills: {
        ...state.player.skills,
        [skillId]: { xp: newXp, level: newLevel, peakXp:Math.max(prev.peakXp??prev.xp,newXp),lastPracticeMonth:xpGain>0?state.simulationMonth:prev.lastPracticeMonth??state.simulationMonth },
      },
    },
  };
}

/**
 * 8-step deterministic monthly pipeline.
 */
export function advanceSingleMonth(
  inputState: GameState,
  remainingYearTicksAfter = 0
): { state: GameState; domainEvents: DomainEvent[] } {
  if (inputState.phase !== 'ACTIVE' || inputState.pendingEvents.length > 0) {
    return { state: inputState, domainEvents: [] };
  }

  let state: GameState = structuredClone(inputState);
  ensureCore(state);
  const domainEvents: DomainEvent[] = [];
  let txSeq = 1;

  // Step 2: Increment month & reset monthly activity counters
  const nextMonth = state.simulationMonth + 1;
  state.simulationMonth = nextMonth;
  state.player.activityCountsThisMonth = {};
  const ageYears = getAgeInYears(nextMonth, state.player.birthMonth);
  const cal = getCalendarFromSimulationMonth(nextMonth);

  // Reset tax year summary on January (monthIndex === 0)
  if (cal.monthIndex === 0 && state.finance.taxYearSummary.buddhistYear !== cal.buddhistYear) {
    state.finance.taxYearSummary = {
      buddhistYear: cal.buddhistYear,
      grossIncomeSatang: 0,
      ssoPaidSatang: 0,
      withheldTaxSatang: 0,
    };
  }

  // Step 3: Update World Economy deterministically
  const econRoll = nextRng(state.rngStates.world);
  state.rngStates.world = econRoll.nextState;
  const cycleShift = Math.sin(nextMonth / 18) * 1.2 + (econRoll.value - 0.5) * 1.6;
  state.world.economyIndex = Math.max(75, Math.min(135, Math.round((state.world.economyIndex + cycleShift) * 10) / 10));
  advanceAnnualEconomy(state);
  advanceMacroEconomy(state);

  advanceHousehold(state);
  advanceFamilyLife(state);
  advanceNpcFinances(state);
  settleNpcPlayerLoans(state);
  advanceNpcSocialNetwork(state);
  settleLegal(state);
  advanceAssets(state);
  for(const practice of settleSchoolClubs(state))state=addSkillXp(state,practice.skill,practice.xp);
  maintainAssets(state);
  settleRent(state);
  settleInsurance(state);
  advanceCreator(state);
  advanceCelebrity(state);
  const sideIncome=settleCareerMonth(state,domainEvents);
  advanceCore(state);
  for(const r of Object.values(state.player.routines??{})){
    const a=ACTIVITIES.find(a=>a.id===r.activityId);
    if(!a||ageYears<a.minAgeYears||ageYears>a.maxAgeYears)continue;
    if(a.blocksWhenInjured&&state.player.health.conditions.some(c=>c.blocksPhysicalActivities))continue;
    if(!payRoutine(state,routineMonthlyCost(state,a,r.days),a.id,r.familyPaid&&ageYears<18)){
      delete state.player.routines![r.activityId];
      state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'LIFE',title:'พักกิจกรรม '+a.nameTh,detail:'ค่าเรียนไม่เพียงพอ'});
      continue;
    }
    const intensity=(careRoutine(a.id)?Math.min(1.5,r.days/5):Math.min(1.5,r.days*routineMinutes(a.id,r.minutes)/180))*Math.max(.3,1-scheduleLoad(state).overload/80);
    let practiceFraction=1;
    if(a.skillXp){
      const id=a.skillXp.skillId,requestedXp=Math.round(a.skillXp.xp*intensity);
      const gainedXp=ownsInstrumentFor(state,a.id)?takeHomePracticeXp(state,a.id,requestedXp):requestedXp;
      practiceFraction=requestedXp>0?gainedXp/requestedXp:0;
      if(gainedXp>0)state=addSkillXp(state,id,gainedXp);
      const marker='skill.discovered:'+id;
      if(gainedXp>0&&!state.triggeredUniqueEvents.includes(marker)){state.triggeredUniqueEvents.push(marker);state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'LIFE',title:'ลอง '+a.nameTh+' ครั้งแรก',detail:discoveryText(state,id,a.nameTh)});}
    }
    for(const [key,d] of Object.entries(a.statDeltas))if(d!==undefined)state=applyStatDelta(state,key as PrimaryStatKey|SecondaryStatKey,Math.round(d*intensity*.35*practiceFraction));
    if(a.fitnessDelta)state.player.health.fitness=clampStat(state.player.health.fitness+Math.round(a.fitnessDelta*intensity*.35*practiceFraction));
    applyCoreActivity(state,a,intensity*.35*practiceFraction);
  }
  if(state.finance.bankDepositSatang>0){const interest=Math.max(0,Math.round(state.finance.bankDepositSatang*state.world.depositInterestRate/12));state.finance.bankDepositSatang+=interest;}

  // Step 4a: Education progress & graduation
  if (state.player.education.currentEnrollment) {
    const enroll = state.player.education.currentEnrollment;
    const prog = EDUCATION_PROGRAMS.find((p) => p.id === enroll.programId);
    if (prog) {
      // A finished curriculum is not another paid semester. Existing saves may already be waiting for retakes.
      enroll.monthsCompleted = Math.min(prog.durationMonths, enroll.monthsCompleted);
      const previousMonths = enroll.monthsCompleted;
      if(previousMonths < prog.durationMonths){
      const previousGpa = enroll.gpa;
      enroll.monthsCompleted += 1;
      const intel = getEffectiveStat(state, 'intelligence');
      const disc = getEffectiveStat(state, 'discipline');
      const monthPerf = Math.min(4.0, Math.max(1.5, (intel * 0.025 + disc * 0.015) * (enroll.attendance / 100)));
      enroll.gpa = Math.round(((enroll.gpa * (enroll.monthsCompleted - 1) + monthPerf) / enroll.monthsCompleted) * 100) / 100;

      // Tuition payment or กยศ. loan
      if (prog.monthlyTuitionSatang > 0) {
        if (enroll.fundingSource === 'SCHOLARSHIP') {
          // Scholarship covers tuition.
        } else if (enroll.fundingSource === 'FAMILY' || (ageYears < 18 && !enroll.usesStudentLoan)) {
          if (!householdSpend(state, prog.monthlyTuitionSatang)) {
            // Public assistance keeps compulsory learners in education; older students pause if unpaid.
            if (ageYears >= 15) { enroll.monthsCompleted -= 1; domainEvents.push({type:'EDUCATION',message:'ครอบครัวจ่ายค่าเรียนไม่ไหว เดือนนี้พักการเรียน'}); }
          }
        } else if (enroll.usesStudentLoan) {
          const existingLoan = state.finance.loans.find((l) => l.type === 'STUDENT_LOAN');
          if (existingLoan) {
            existingLoan.principalRemainingSatang += prog.monthlyTuitionSatang;
          } else {
            state.finance.loans.push({
              id: `loan.student.${nextMonth}`,
              type: 'STUDENT_LOAN',
              principalRemainingSatang: prog.monthlyTuitionSatang,
              annualInterestRate: 0.01,
              monthlyPaymentSatang: thbToSatang(1_500),
              inGracePeriod: true,
              missedPayments: 0,
            });
          }
          domainEvents.push({ type: 'EDUCATION', message: `กยศ. จ่ายค่าเทอม ${formatThb(prog.monthlyTuitionSatang)}` });
        } else if (state.finance.cashSatang >= prog.monthlyTuitionSatang) {
          state.finance = recordLedgerTransaction(state.finance, {
            month: nextMonth,
            category: 'EDUCATION',
            amountSatang: -prog.monthlyTuitionSatang,
            sourceId: prog.id,
            description: `ค่าเล่าเรียน: ${prog.nameTh}`,
            txSeq: txSeq++,
          });
        } else { enroll.monthsCompleted -= 1; domainEvents.push({type:'EDUCATION',message:'เงินค่าเรียนไม่พอ เดือนนี้พักการเรียน'}); }
      }

      if(enroll.monthsCompleted===previousMonths){enroll.gpa=previousGpa;const marker='tuition-paused:'+enroll.programId+':'+enroll.enrolledMonth+':'+Math.floor(nextMonth/6);if(!state.triggeredUniqueEvents.includes(marker)){state.triggeredUniqueEvents.push(marker);state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'EDUCATION',title:'การเรียนหยุดชั่วคราวเพราะค่าเทอม',detail:'นับเวลาเรียนแล้ว '+enroll.monthsCompleted+'/'+prog.durationMonths+' เดือน · ตรวจสอบเงินและแหล่งชำระค่าเทอม'});}}
      if(enroll.monthsCompleted>previousMonths&&previousMonths<prog.durationMonths&&isUniversityLevel(prog)&&universityType(prog)==='INTERNATIONAL')state=addSkillXp(state,'skill.english',15);
      if(enroll.monthsCompleted>previousMonths&&ageYears>=12){const issue=assessTerm(enroll);if(issue){const marker=academicReminderKey(enroll,nextMonth);if(!state.triggeredUniqueEvents.includes(marker))state.triggeredUniqueEvents.push(marker);state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'EDUCATION',title:'⚠️ ผลการเรียนค้าง '+issue+' · เทอม '+enroll.monthsCompleted/6,detail:academicIssueReason(issue)+' · ขณะนี้ค้าง '+openIssues(enroll).length+' รายการ: '+academicIssueSummary(enroll)+' · ไปที่ การศึกษา > ผลการเรียนและทุน เพื่อแก้ก่อนจบ'});domainEvents.push({type:'EDUCATION',message:'ผลการเรียนค้าง '+issue});}}
      } // end paid study month
      // Do not charge tuition or create more failed terms while waiting for existing retakes.
      if(previousMonths<prog.durationMonths&&enroll.monthsCompleted>=prog.durationMonths&&openIssues(enroll).length>0){
        state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'EDUCATION',title:'เรียนครบหลักสูตรแล้ว แต่ยังมีผลการเรียนค้าง',detail:'เหลือ '+openIssues(enroll).length+' รายการ · ไปที่ การศึกษา > ผลการเรียนและทุน เพื่อแก้ผลการเรียน ไม่เก็บค่าเล่าเรียนรายเดือนเพิ่ม'});
        domainEvents.push({type:'EDUCATION',message:'เรียนครบหลักสูตรแล้ว ต้องแก้ผลการเรียนค้างก่อนจบ'});
      }
      if(openIssues(enroll).length>0){const marker=academicReminderKey(enroll,nextMonth);if(!state.triggeredUniqueEvents.includes(marker)){state.triggeredUniqueEvents.push(marker);state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'EDUCATION',title:'⚠️ เตือนผลการเรียนค้าง '+openIssues(enroll).length+' รายการ',detail:academicIssueSummary(enroll)+' · '+(enroll.monthsCompleted>=prog.durationMonths?'เรียนครบแล้ว แต่ยังจบไม่ได้':'ต้องแก้ก่อนสำเร็จการศึกษา')+' · การศึกษา > ผลการเรียนและทุน'});}}
      if (enroll.monthsCompleted >= prog.durationMonths && openIssues(enroll).length===0) {
        state.player.education.transcripts.push({
          programId: prog.id,
          completedMonth: nextMonth,
          finalGpa: enroll.gpa,
          graduated: true,
        });
        if (!state.player.education.completedDegreeIds.includes(prog.id)) {
          state.player.education.completedDegreeIds.push(prog.id);
        }
        state.player.education.currentEnrollment = undefined;
        // End กยศ. grace period once graduated
        for (const loan of state.finance.loans) {
          if (loan.type === 'STUDENT_LOAN') loan.inGracePeriod = false;
        }
        state.timeline = appendTimeline(state.timeline, {
          month: nextMonth,
          ageYears,
          type: 'EDUCATION',
          title: `สำเร็จการศึกษา: ${prog.nameTh}`,
          detail: `เกรดเฉลี่ยสะสม ${enroll.gpa.toFixed(2)}`,
        });
        domainEvents.push({ type: 'EDUCATION', message: `สำเร็จการศึกษา ${prog.nameTh}` });
      }
    }
  }

  scoutSpecialCareers(state);
  // Step 4b: Employment / Government Service Salary, Tax, SSO/GPF & Promotion
  if(state.player.pensionSatang&&ageYears>=60)state.finance=recordLedgerTransaction(state.finance,{month:nextMonth,category:'ALLOWANCE',amountSatang:state.player.pensionSatang,sourceId:'pension',description:'เงินบำนาญราชการ (สูตรจำลอง)',txSeq:txSeq++});
  let monthlyGrossSatang = 0;
  let isGov = false;

  if (state.player.govService) {
    isGov = true;
    const gov = state.player.govService;
    gov.monthsInRank += 1;
    gov.totalServiceMonths += 1;
    monthlyGrossSatang = gov.baseSalarySatang + gov.positionAllowanceSatang;

    state.finance = recordLedgerTransaction(state.finance, {
      month: nextMonth,
      category: 'SALARY',
      amountSatang: gov.baseSalarySatang,
      sourceId: gov.agencyId,
      description: `เงินเดือนราชการ (${gov.rankName})`,
      txSeq: txSeq++,
    });
    if (gov.positionAllowanceSatang > 0) {
      state.finance = recordLedgerTransaction(state.finance, {
        month: nextMonth,
        category: 'ALLOWANCE',
        amountSatang: gov.positionAllowanceSatang,
        sourceId: gov.agencyId,
        description: `เงินประจำตำแหน่ง (${gov.positionTitle})`,
        txSeq: txSeq++,
      });
    }

    // Check eligibility and seeded monthly promotion opportunity
    const tree=govRankTree(gov);
    const nextRank = tree?.[gov.rankIndex + 1];
    if (nextRank) {
      const fitness = getEffectiveStat(state, 'fitness');
      const meetsTime = gov.monthsInRank >= nextRank.minMonthsInRank;
      const meetsPerf = gov.performanceScore >= nextRank.minPerformance;
      const meetsFit = nextRank.minFitness === undefined || fitness >= nextRank.minFitness;
      if (meetsTime && meetsPerf && meetsFit && ageYears < 60) {
        const review=nextRng(state.rngStates.npc);state.rngStates.npc=review.nextState;
        if(review.value < workplaceReviewChance(state,Math.min(.95,.25+(gov.performanceScore-nextRank.minPerformance)*.025))) {
        const oldRank=gov.rankName,oldPay=gov.baseSalarySatang+gov.positionAllowanceSatang;
        gov.rankIndex += 1;
        gov.rankId = nextRank.id;
        gov.rankName = nextRank.nameTh;
        gov.monthsInRank = 0;
        gov.baseSalarySatang = nextRank.baseSalarySatang;
        gov.positionAllowanceSatang = nextRank.allowanceSatang;
        state.timeline = appendTimeline(state.timeline, {
          month: nextMonth,
          ageYears,
          type: 'GOVERNMENT',
          title: `เลื่อนยศ/ระดับ: ${nextRank.nameTh}`,
          detail: `${gov.agencyName} ปรับเงินเดือนเป็น ${formatThb(nextRank.baseSalarySatang)}`,
        });
        domainEvents.push({ type: 'GOVERNMENT', message: `ได้รับการเลื่อนยศ/ระดับเป็น ${nextRank.nameTh}` });
        state.player.stats.primary.happiness.base=clampStat(state.player.stats.primary.happiness.base+5);queueCareerMilestone(state,'gov-promotion:'+gov.rankId,'ได้รับการเลื่อนยศ/ระดับ!','ผลงานและระยะเวลารับราชการของคุณผ่านเกณฑ์การเลื่อนระดับ','promotion',[{label:'หน่วยงาน',value:gov.agencyName},{label:'ระดับเดิม',value:oldRank},{label:'ระดับใหม่',value:gov.rankName},{label:'รายได้เดิม/เดือน',value:formatThb(oldPay)},{label:'รายได้ใหม่/เดือน',value:formatThb(gov.baseSalarySatang+gov.positionAllowanceSatang)}]);
        }
      }
    }

    // Mandatory Thai gov retirement at age 60
    if (ageYears >= 60) {
      if(gov.totalServiceMonths>=120)state.player.pensionSatang=Math.max(state.player.pensionSatang??0,Math.round(gov.baseSalarySatang*Math.min(.7,gov.totalServiceMonths/600)));
      state.player.workHistory.push({
        title: `${gov.rankName} (${gov.positionTitle})`,
        organization: gov.agencyName,
        startedMonth: gov.joinedMonth,
        endedMonth: nextMonth,
        endReason: 'RETIRED',
      });
      state.player.govService = undefined;
      state.timeline = appendTimeline(state.timeline, {
        month: nextMonth,
        ageYears,
        type: 'GOVERNMENT',
        title: 'เกษียณอายุราชการ (ครบ 60 ปี)',
        detail: `รับราชการรวม ${Math.floor(gov.totalServiceMonths / 12)} ปี`,
      });
    }
  } else if(state.player.employment?.specialContract){
    monthlyGrossSatang=settleSpecialContract(state,domainEvents);
  } else if (state.player.employment) {
    const emp = state.player.employment;
    const career = PRIVATE_CAREERS.find((c) => c.id === emp.careerId);
    // Normalize only future pay for legacy salaries above the new market band.
    if(career){const cap=salaryCeiling(state,career,emp.levelIndex,emp.employerId);if(emp.monthlySalarySatang>cap){emp.monthlySalarySatang=cap;state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'CAREER',title:'ปรับฐานเงินเดือนตามตลาดไทย',detail:'เงินเดือนใหม่ '+formatThb(cap)+' · ไม่หักรายได้ย้อนหลัง'});}}
    if(career&&nextMonth-emp.startedMonth>=12&&(nextMonth-emp.startedMonth)%12===0&&(emp.lastRaiseMonth===undefined||nextMonth-emp.lastRaiseMonth>=12)){emp.lastRaiseMonth=nextMonth;const cap=salaryCeiling(state,career,emp.levelIndex,emp.employerId),rate=emp.performanceScore>=95?.06:emp.performanceScore>=85?.05:emp.performanceScore>=70?.03:emp.performanceScore>=60?.01:0;const pay=Math.min(cap,Math.round(emp.monthlySalarySatang*(1+rate)/100)*100);if(pay>emp.monthlySalarySatang){emp.monthlySalarySatang=pay;state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'CAREER',title:'ปรับเงินเดือนประจำปี',detail:formatThb(pay)+' · ผลประเมิน '+emp.performanceScore+'/100'});}}
    monthlyGrossSatang = emp.monthlySalarySatang;

    state.finance = recordLedgerTransaction(state.finance, {
      month: nextMonth,
      category: 'SALARY',
      amountSatang: emp.monthlySalarySatang,
      sourceId: emp.careerId,
      description: `เงินเดือน (${emp.companyName})`,
      txSeq: txSeq++,
    });

    const bonus=employerBonus(state);
    if(bonus>0){monthlyGrossSatang+=bonus;state.finance=recordLedgerTransaction(state.finance,{month:nextMonth,category:'SALARY',amountSatang:bonus,sourceId:emp.employerId??emp.careerId,description:'โบนัสประจำปี '+emp.companyName,txSeq:txSeq++});state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'CAREER',title:'ได้รับโบนัสประจำปี',detail:formatThb(bonus)});}
    const closed=emp.employerId&&!employerStatus(state,emp.employerId).active;
    if(closed){state.player.workHistory.push({title:career?.levels[emp.levelIndex]?.title??emp.careerId,organization:emp.companyName,startedMonth:emp.startedMonth,endedMonth:nextMonth,endReason:'LAID_OFF'});state.player.employment=undefined;state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'CAREER',title:'บริษัทปิดกิจการ',detail:emp.companyName+' ยุติการจ้างงาน'});}
    // Check promotion or economic layoff
    else if (career) {
      const nextLvl = career.levels[emp.levelIndex + 1];
      const skillLvl = state.player.skills[career.primarySkillId]?.level ?? 0;
      const expMonths = nextMonth - emp.startedMonth+(emp.priorExperienceMonths??0);
      if (nextLvl && expMonths >= nextLvl.minExperienceMonths && skillLvl >= nextLvl.minSkillLevel && emp.performanceScore >= 70 && (!nextLvl.requiredDegreeId||state.player.education.completedDegreeIds.includes(nextLvl.requiredDegreeId))) {
        const review=nextRng(state.rngStates.npc);state.rngStates.npc=review.nextState;
        if(review.value < workplaceReviewChance(state,Math.min(.95,.25+(emp.performanceScore-70)*.025))) {
        const oldTitle=career.levels[emp.levelIndex].title,oldPay=emp.monthlySalarySatang;
        emp.levelIndex += 1;
        emp.monthlySalarySatang = firmSalary(state,nextLvl.monthlySalarySatang,emp.employerId);
        state.timeline = appendTimeline(state.timeline, {
          month: nextMonth,
          ageYears,
          type: 'CAREER',
          title: `เลื่อนตำแหน่ง: ${nextLvl.title}`,
          detail: `เงินเดือนใหม่ ${formatThb(emp.monthlySalarySatang)}`,
        });
        domainEvents.push({ type: 'CAREER', message: `เลื่อนตำแหน่งเป็น ${nextLvl.title}` });
        state.player.stats.primary.happiness.base=clampStat(state.player.stats.primary.happiness.base+5);queueCareerMilestone(state,'promotion:'+emp.careerId+':'+emp.levelIndex,'ได้รับการเลื่อนตำแหน่ง!','บริษัทพิจารณาผลงานและอนุมัติการเลื่อนตำแหน่งของคุณ','promotion',[{label:'บริษัท',value:emp.companyName},{label:'ตำแหน่งเดิม',value:oldTitle},{label:'ตำแหน่งใหม่',value:nextLvl.title},{label:'เงินเดือนเดิม',value:formatThb(oldPay)},{label:'เงินเดือนใหม่',value:formatThb(emp.monthlySalarySatang)}]);
        }
      } else if (state.world.economyIndex < 90) {
        const layoffRoll = nextRng(state.rngStates.world);
        state.rngStates.world = layoffRoll.nextState;
        if (layoffRoll.value < 0.04) {
          state.player.workHistory.push({
            title: career.levels[emp.levelIndex]?.title ?? career.nameTh,
            organization: emp.companyName,
            startedMonth: emp.startedMonth,
            endedMonth: nextMonth,
            endReason: 'LAID_OFF',
          });
          state.player.employment = undefined;
          state.timeline = appendTimeline(state.timeline, {
            month: nextMonth,
            ageYears,
            type: 'CAREER',
            title: 'ถูกเลิกจ้างเนื่องจากเศรษฐกิจถดถอย',
            detail: `${emp.companyName} ปรับลดขนาดองค์กร`,
          });
        }
      }
    }
  }

  settleLeagueWorld(state);monthlyGrossSatang+=settleEntertainmentMonth(state);
  // Tax & SSO/GPF deduction
  if (monthlyGrossSatang + sideIncome.extraGross > 0) {
    const ssoSatang = calculateMonthlySsoOrGpfSatang(monthlyGrossSatang + (isGov?0:sideIncome.wageGross), isGov);
    monthlyGrossSatang += sideIncome.extraGross;
    const taxSatang = calculateMonthlyThaiIncomeTaxSatang(monthlyGrossSatang, ssoSatang);

    state.finance.taxYearSummary.grossIncomeSatang += monthlyGrossSatang;
    if (ssoSatang > 0) {
      state.finance.taxYearSummary.ssoPaidSatang += ssoSatang;
      state.finance = recordLedgerTransaction(state.finance, {
        month: nextMonth,
        category: 'SSO',
        amountSatang: -ssoSatang,
        sourceId: isGov ? 'gpf' : 'sso.m33',
        description: isGov ? 'หักสะสม กบข. (3%)' : 'หักประกันสังคม ม.33 (5%)',
        txSeq: txSeq++,
      });
    }
    if (taxSatang > 0) {
      state.finance.taxYearSummary.withheldTaxSatang += taxSatang;
      state.finance = recordLedgerTransaction(state.finance, {
        month: nextMonth,
        category: 'TAX',
        amountSatang: -taxSatang,
        sourceId: 'rd.pit',
        description: 'หักภาษีเงินได้ ณ ที่จ่าย (ภ.ง.ด.)',
        txSeq: txSeq++,
      });
    }
  }

  // Step 4c: Living expenses (age >= 18 pays own living cost; students 18-22 get 50% family support)
  if (ageYears >= 18) {
    const prov = getProvinceById(state.player.identity.currentProvinceId);
    const isYoungStudent = ageYears <= 22 && Boolean(state.player.education.currentEnrollment);
    const fullLivingSatang=monthlyLivingCosts(state).totalSatang;
    const support=isYoungStudent&&state.social.relationships.some(r=>r.alive&&(r.relation==='FATHER'||r.relation==='MOTHER'))&&householdSpend(state,Math.floor(fullLivingSatang/2))?Math.floor(fullLivingSatang/2):0;
    const livingSatang=fullLivingSatang-support;
    state.finance = recordLedgerTransaction(state.finance, {
      month: nextMonth,
      category: 'LIVING',
      amountSatang: -livingSatang,
      sourceId: prov.id,
      description: support>0
        ? `ค่าครองชีพวัยเรียน (${prov.nameTh} · ครอบครัวช่วยครึ่งหนึ่ง)`
        : `ค่าครองชีพประจำเดือน (${prov.nameTh})`,
      txSeq: txSeq++,
    });
  }

  if(ageYears>=18&&state.finance.cashSatang<0){state=applyStatDelta(state,'stress',3);state=applyStatDelta(state,'happiness',-1);if(state.finance.cashSatang< -thbToSatang(50000)&&nextMonth%3===0&&getEffectiveStat(state,'health')>25)state=applyStatDelta(state,'health',-1);}
  settleLifestyle(state);
  // Repay active loans
  for (const loan of state.finance.loans) {
    if (!loan.inGracePeriod && loan.principalRemainingSatang > 0) {
      const interest=loan.type==='PERSONAL_LOAN'?Math.round(loan.principalRemainingSatang*loan.annualInterestRate/12):0;
      const pay = Math.min(loan.principalRemainingSatang+interest, loan.monthlyPaymentSatang);
      if (state.finance.cashSatang >= pay) {
        loan.principalRemainingSatang = Math.max(0,loan.principalRemainingSatang+interest-pay);
        loan.consecutiveMissed=0;
        state.finance = recordLedgerTransaction(state.finance, {
          month: nextMonth,
          category: 'LOAN_REPAY',
          amountSatang: -pay,
          sourceId: loan.id,
          description: loan.type==='STUDENT_LOAN'?'ชำระคืนเงินกู้ กยศ.':'ชำระสินเชื่อทรัพย์สิน',
          txSeq: txSeq++,
        });
      } else {
        loan.missedPayments += 1;
        loan.consecutiveMissed=(loan.consecutiveMissed??0)+1;
        loan.principalRemainingSatang+=interest;
        if(loan.collateralAssetId&&loan.consecutiveMissed>=3){const asset=state.finance.assets?.find(a=>a.id===loan.collateralAssetId);if(asset){const recovery=Math.floor(asset.valueSatang*.75);const excess=Math.max(0,recovery-loan.principalRemainingSatang);loan.principalRemainingSatang=Math.max(0,loan.principalRemainingSatang-recovery);state.finance.assets=state.finance.assets!.filter(a=>a.id!==asset.id);if(state.finance.housing?.assetId===asset.id)state.finance.housing={mode:'RENT',rentType:'ROOM'};if(excess)state.finance=recordLedgerTransaction(state.finance,{month:nextMonth,category:'ASSET',amountSatang:excess,sourceId:asset.id,description:'เงินส่วนเกินจากขายหลักประกัน',txSeq:txSeq++});state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'FINANCE',title:'ถูกยึด '+asset.name,detail:'ผิดนัดชำระสินเชื่อ'});loan.collateralAssetId=undefined;}}
      }
    }
  }

  advanceLifestyle(state);
  lifestyleJournal(state);
  // Step 4d: Health, Fatigue recovery, Conditions & Mortality check
  state.player.health.fatigue = Math.max(0, state.player.health.fatigue - (scheduleLoad(state).overload>0?8:25));
  state.player.stats.primary.energy.base = 100;

  updateHealthRisks(state);
  if(state.finance.housing?.mode==='SHELTER'){if(nextMonth%3===0&&getEffectiveStat(state,'health')>25)state=applyStatDelta(state,'health',-1);state=applyStatDelta(state,'happiness',-2);}
  // Recover health conditions
  const remainingConds = [];
  for (const cond of state.player.health.conditions) {
    if (cond.monthlyTreatmentCostSatang > 0 && ageYears < 18) {
      householdSpend(state,cond.monthlyTreatmentCostSatang);
    } else if (cond.monthlyTreatmentCostSatang > 0) {
      state.finance = recordLedgerTransaction(state.finance, {
        month: nextMonth,
        category: 'HEALTH',
        amountSatang: -Math.round(cond.monthlyTreatmentCostSatang*(state.finance.insurance?.health?.25:1)),
        sourceId: cond.id,
        description: `ค่ารักษาต่อเนื่อง: ${cond.name}`,
        txSeq: txSeq++,
      });
    }
    if(cond.chronic){remainingConds.push(cond);state=applyStatDelta(state,'health',state.finance.cashSatang<0?-1:0);}
    else if (cond.remainingMonths > 1) {
      remainingConds.push({ ...cond, remainingMonths: cond.remainingMonths - 1 });
    } else {
      domainEvents.push({ type: 'HEALTH', message: `หายจากอาการ ${cond.name} แล้ว` });
    }
  }
  state.player.health.conditions = remainingConds;

  // Ordinary recovery for manageable schedules; sustained overload is not a free income multiplier.
  const load=scheduleLoad(state),stress=getEffectiveStat(state,'stress');
  if(load.total<=55&&state.finance.cashSatang>=0){state=applyStatDelta(state,'stress',-2);if(nextMonth%3===0&&stress<65&&getEffectiveStat(state,'health')<75&&!state.player.health.conditions.some(c=>c.chronic))state=applyStatDelta(state,'health',1);}
  else if(load.total>70){state=applyStatDelta(state,'stress',2);if(stress>=85&&nextMonth%3===0&&getEffectiveStat(state,'health')>25)state=applyStatDelta(state,'health',-1);}
  // Age-related health & mortality
  if (ageYears >= 55 && cal.monthIndex === 0) {
    state = applyStatDelta(state, 'health', -2);
    state = applyStatDelta(state, 'fitness', -2);
  }
  const healthVal = getEffectiveStat(state, 'health');
  state.player.health.criticalMonths = healthVal <= 0 ? (state.player.health.criticalMonths??0)+1 : 0;
  const deathChance = monthlyMortalityRisk(ageYears, healthVal, state.player.health.criticalMonths);
  if (deathChance > 0) {
    const deathRoll = nextRng(state.rngStates.world);
    state.rngStates.world = deathRoll.nextState;
    if (deathRoll.value < deathChance) {
      state.phase = 'DECEASED';
      state.player.deceasedAtMonth = nextMonth;
      state.player.causeOfDeathKey = healthVal <= 0 ? 'สุขภาพทรุดโทรม' : 'ชราภาพตามวัย';
      state.timeline = appendTimeline(state.timeline, {
        month: nextMonth,
        ageYears,
        type: 'LIFE',
        title: `เสียชีวิตอย่างสงบในวัย ${ageYears} ปี`,
        detail: `สาเหตุ: ${state.player.causeOfDeathKey}`,
      });
      recordNpcTransitions(state,inputState);
      state.revision += 1;
      return { state, domainEvents };
    }
  }

  // Step 5: Select & Queue Event (deterministic priority + id sort, seeded selection)
  ensureContextPeople(state);
  const teamJournal=confined(state)?undefined:workplaceJournal(state);
  if(teamJournal)state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'CAREER',...teamJournal});
  const school = confined(state)?undefined:schoolMilestone(state, remainingYearTicksAfter)??nextCareerMilestone(state,remainingYearTicksAfter)??sportsPathwayEvent(state,remainingYearTicksAfter)??specialOfferEvent(state,undefined,remainingYearTicksAfter)??celebrityEvent(state,remainingYearTicksAfter)??coreLifeEvent(state,remainingYearTicksAfter)??drivingMilestone(state,remainingYearTicksAfter)??dynamicLifeEvent(state,remainingYearTicksAfter)??clubInvitation(state,remainingYearTicksAfter)??npcFinancialRequest(state,remainingYearTicksAfter)??npcInvitation(state,remainingYearTicksAfter)??socialEncounter(state,remainingYearTicksAfter);
  if(school&&eventPriority(school.eventId)==='JOURNAL'){state.timeline=appendTimeline(state.timeline,{month:nextMonth,ageYears,type:'EVENT',title:school.title,detail:school.description+' · บันทึกเหตุการณ์ทั่วไป (ไม่มีผลค่าใช้จ่ายหรือการตัดสินใจอัตโนมัติ)'});}
  else if (school) { state.pendingEvents = [school]; state.phase = 'AWAITING_EVENT'; }
  const eventRoll = nextRng(state.rngStates.event);
  state.rngStates.event = eventRoll.nextState;
  const triggerThreshold = ageYears < 6 ? 0.08 : 0.24;

  if (!school && !confined(state) && randomEventAllowed(state) && eventRoll.value < triggerThreshold) {
    const eligible = [...LIFE_EVENTS,...contextEvents(state)].filter((evt) => {
      if(!eligibleContext(state,evt)||!meaningfulChoice(evt))return false;
      if (evt.weight <= 0) return false;
      if (evt.unique && state.triggeredUniqueEvents.includes(evt.id)) return false;
      if (ageYears < evt.minAgeYears || ageYears > evt.maxAgeYears) return false;
      const lastTrig = state.eventCooldowns[evt.id];
      if (lastTrig !== undefined && nextMonth - lastTrig < Math.max(72,evt.cooldownMonths)) return false;
      if (evt.requiresEmployed && !state.player.employment && !state.player.govService) return false;
      if (evt.requiresGovBranch && state.player.govService?.branch !== evt.requiresGovBranch) return false;
      if (evt.requiresEconomyBelow !== undefined && state.world.economyIndex >= evt.requiresEconomyBelow) return false;
      return true;
    }).sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));

    const picked = pickWeighted<EventDefinition>(state.rngStates.event, eligible, (e) => eventWeight(state,e));
    state.rngStates.event = picked.nextState;

    if (picked.item) {
      const evt = picked.item;
      state.eventCooldowns[evt.id] = nextMonth;
      if (evt.unique) state.triggeredUniqueEvents.push(evt.id);

      const pending=materializeEvent(state,evt,remainingYearTicksAfter);
      if(evt.choices.length===1&&!evt.choices[0].minCashSatang&&!evt.choices[0].effects.followUpEventId&&!evt.choices[0].minStats){state=applyAutomaticEvent(state,pending);domainEvents.push({type:'EVENT',message:evt.choices[0].effects.logText});}
      else{state.pendingEvents = [pending];state.phase = 'AWAITING_EVENT';}
    }
  }

  recordNpcTransitions(state,inputState);
  // Step 6: Verify Invariants
  const invErrors = verifyStateInvariants(state);
  if (invErrors.length > 0) {
    throw new Error(`Invariant violation at month ${nextMonth}: ${invErrors.join('; ')}`);
  }

  // Step 7: Commit revision
  state.revision += 1;
  return { state, domainEvents };
}

export function eligibleContext(s:GameState,e:EventDefinition){
 const alive=s.social.relationships.filter(r=>r.alive),p=s.player;
 if(e.targetRole&&!eventTarget(s,e))return false;
 if(e.id==='evt.v3.school_club')return false; // replaced by contextual club invitations
 if(e.id==='evt.chain_science_1'&&clubSkill(s.player.education.currentEnrollment?.club)!=='skill.science'&&(s.player.skills['skill.science']?.level??0)<15)return false;
 if(e.id==='evt.v4.routine_overload'&&scheduleLoad(s).total<56)return false;
 if(e.id==='evt.traffic_fine'&&(transportMode(s).mode!=='OWN'||!s.player.licenses?.includes('driver')))return false;
 if(e.id==='evt.chain_crossroad_1'&&!s.player.employment?.careerId.includes('software'))return false;
 if(e.id==='evt.v3.school_absence'&&(s.player.education.currentEnrollment?.attendance??100)>=90)return false;
 if(e.id==='evt.lottery_luck')return false; // no ticket purchasing mechanic yet
 if(e.id==='evt.tax_refund'&&s.finance.taxYearSummary.withheldTaxSatang<=0)return false;
 if(e.id==='evt.flood_rainy'&&![5,6,7,8,9].includes(s.simulationMonth%12))return false;
 if(e.id==='evt.old_friend_reunion'&&!alive.some(r=>r.relation==='FRIEND'))return false;
 if(e.id==='evt.v3.gift_watch'&&!p.education.transcripts.some(t=>t.graduated&&s.simulationMonth-t.completedMonth<=12))return false;
 if(e.id==='evt.economy_downturn'&&s.world.economyIndex>=97)return false;
 switch(e.context){case 'SCHOOL':return !!p.education.currentEnrollment;case 'FAMILY':return alive.some(r=>r.relation==='FATHER'||r.relation==='MOTHER');case 'STRESS':return getEffectiveStat(s,'stress')>=60||scheduleLoad(s).total>=70;case 'VEHICLE':return (s.finance.assets??[]).some(a=>a.kind==='CAR'||a.kind==='MOTORCYCLE');case 'SAVINGS':return s.finance.cashSatang>0;case 'PARTNER':return alive.some(r=>['PARTNER','SPOUSE'].includes(r.relation));case 'CHILD':return alive.some(r=>r.relation==='CHILD'&&r.ageMonths<216);case 'PET':return alive.some(r=>r.relation==='PET');case 'ROUTINE':return Object.keys(p.routines??{}).length>0;case 'BUSINESS':return !!p.careerExtras?.business;case 'FREELANCE':return !!p.careerExtras?.freelance;case 'HEALTHY':return getEffectiveStat(s,'health')>=75;case 'DEBT':return s.finance.cashSatang<0||s.finance.loans.length>0;default:return true;}
}
export function applyAutomaticEvent(s:GameState,p:PendingEventInstance){
 const eff=p.choices[0].effects;let state=s;
 applyContextEffect(state,eff);
 if(eff.celebrityDelta)applyCelebrityDelta(state,eff.celebrityDelta);
 if(eff.relationshipChange){const r=state.social.relationships.find(x=>x.alive&&x.personId===eff.relationshipChange!.personId);if(r)r.affinity=Math.max(-100,Math.min(100,r.affinity+eff.relationshipChange.delta));}
 if(eff.cashDeltaSatang)state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'EVENT',amountSatang:eff.cashDeltaSatang,sourceId:p.eventId,description:p.title,txSeq:8800});
 for(const [k,d] of Object.entries(eff.statDeltas??{}))if(d!==undefined)state=applyStatDelta(state,k as PrimaryStatKey|SecondaryStatKey,d);
 for(const [k,d] of Object.entries(eff.skillXpDeltas??{}))state=addSkillXp(state,k,d);
 if(p.eventId==='evt.traffic_fine')(state.player.legalHistory??=[]).push({month:state.simulationMonth,title:'ใบสั่งจราจร (ไม่ใช่ประวัติอาชญากรรม)',fineSatang:50000});
 if(eff.giftAssetId){const a=ASSET_OFFERS.find(a=>a.id===eff.giftAssetId);if(a)acquireAsset(state,a,'gift-'+p.eventInstanceId,'GIFT');}
 if(eff.addConditionId==='cond.sprained_ankle')state.player.health.conditions.push({id:'cond.sprained_ankle',name:'ข้อเท้าแพลง',severity:'MILD',startedMonth:state.simulationMonth,remainingMonths:2,blocksPhysicalActivities:true,monthlyTreatmentCostSatang:30000});
 state.timeline=appendTimeline(state.timeline,{month:state.simulationMonth,ageYears:getAgeInYears(state.simulationMonth,state.player.birthMonth),type:'EVENT',title:p.title,detail:eff.logText});
 return state;
}
