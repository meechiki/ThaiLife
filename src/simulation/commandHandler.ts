import {joinSchoolClub} from '../domain/clubs.ts';
import {commandAgeAllowed,commandAgeRange} from '../domain/ageGates.ts';
import {chooseEmployer,employerName,employerStatus} from '../domain/macroEconomy.ts';
import {jobListings,firmSalary,careerExperience,levelEligible,isStateCareer,salaryCeiling,canRequestRaise,raiseOffer} from '../domain/jobMarket.ts';
import {governmentRecruitmentAction,recruitmentReady,recruitmentRoute} from '../domain/govRecruitment.ts';
import {lendToNpc,giveNpcBirthdayGift,rememberNpc} from '../domain/dynamicLife.ts';
import {receiveNpcAid} from '../domain/npcFinance.ts';
import {resolveDrivingEvent} from '../domain/drivingExam.ts';
import {performanceAction,portfolioBonus} from '../domain/performanceLife.ts';
import {worldAction,applyContextEffect,confined} from '../domain/worldLife.ts';
import {serviceAction} from '../domain/lifeServices.ts';
import {professionAction} from '../domain/profession.ts';
import {familyLifeAction} from '../domain/familyLife.ts';
import {petAction} from '../domain/pets.ts';
import {academicAction,requiresAdmission,validOffer} from '../domain/academic.ts';
import {housingAction} from '../domain/housing.ts';
import {findAssetOffer} from '../domain/assetInventory.ts';
import {routineMonthlyCost,routineMinutes,careRoutine,extraPocketLimit,localOpenings,provinceEconomy,validPartTimeShift,partTimeHours} from '../domain/economyBalance.ts';
import {lifeAction,ensureContextPeople,workplaceReviewChance} from '../domain/lifeContext.ts';
import {financeAsset} from '../domain/assetCredit.ts';
import {continueChild} from '../domain/legacy.ts';
import {THAI_PROVINCES} from '../content/provinces.ts';
import {creatorAction} from '../domain/creator.ts';
import {applyCelebrityDelta,celebrityAction} from '../domain/celebrity.ts';
import {ASSET_OFFERS,acquireAsset,MARKET,marketPrice} from '../domain/assetInventory.ts';
import {socialAction} from '../domain/socialLife.ts';
import {activityCount,countActivity,annualSkillGain,applyCoreActivity,ensureCore,parentSupports,LIFESTYLES} from '../domain/coreStats.ts';
import { PART_TIME,FREELANCE,BUSINESSES,MANAGER_MONTHLY_COST } from '../content/careerExtras.ts';
import { careerExtras,scheduleLoad,paidLeave } from '../domain/careerLoad.ts';
import { discoveryText } from '../domain/skills.ts';
import { SKILL_DEFINITIONS } from '../content/education.ts';
import { ensureHousehold, householdCanFund, householdSpend, isGuardian } from '../domain/family.ts';
import { beginEducation, canTransferPrep, resolveSchoolChoice } from './educationStage.ts';
import { ACTIVITIES, activityEffectMultiplier, isActivityHardLimited, scaleActivityDelta } from '../content/activities.ts';
import {activitySessionCost,ownsInstrumentFor,homePracticeRemaining,takeHomePracticeXp} from '../domain/instrumentPractice.ts';
import { PRIVATE_CAREERS,specialCareer } from '../content/careers.ts';
import {specialAction,specialOfferEvent} from '../domain/specialCareers.ts';
import {entertainmentAction} from '../domain/entertainment.ts';
import {queueCareerMilestone,nextCareerMilestone,openCareerMilestone} from '../domain/achievementEvents.ts';
import {acceptSportScholarship} from '../domain/sportsPathway.ts';
import { EDUCATION_PROGRAMS, hasEquivalentDegree, alreadyCompletedProgram,internationalCareerBonus } from '../content/education.ts';
import { LIFE_EVENTS } from '../content/events.ts';
import { GOV_EXAMS, GOV_RANK_TREES,governmentOffer,govExamQualified } from '../content/government.ts';
import { getEffectiveStat } from '../domain/invariants.ts';
import { formatThb, recordLedgerTransaction, thbToSatang } from '../domain/money.ts';
import { nextRng } from '../domain/rng.ts';
import { getAgeInYears } from '../domain/time.ts';
import type {
  CommandReceipt,
  CommandResult,
  DomainEvent,
  ErrorCode,
  GameCommand,
  GameState,
  PrimaryStatKey,
  SecondaryStatKey,
  TimelineEntry,
} from '../domain/types.ts';
import { addSkillXp, advanceSingleMonth, applyStatDelta } from './monthlyPipeline.ts';

function fail(errorCode: ErrorCode, messageTh: string): CommandResult {
  return { ok: false, errorCode, messageTh };
}

function prependTimeline(timeline: readonly TimelineEntry[], entry: TimelineEntry): TimelineEntry[] {
  return [entry, ...timeline];
}

function logActivity(state:GameState,commandId:string,title:string,detail:string=''){
 state.timeline=prependTimeline(state.timeline,{id:'activity-log-'+commandId,month:state.simulationMonth,ageYears:getAgeInYears(state.simulationMonth,state.player.birthMonth),type:'LIFE',title,detail});
}
function succeed(state: GameState, commandId: string, summary: string, domainEvents: DomainEvent[]): CommandResult {
  if(state.phase==='ACTIVE')ensureContextPeople(state);
  const receipt: CommandReceipt = {
    commandId,
    revisionAfter: state.revision,
    summary,
    domainEvents,
  };
  const trimmedCommands = Object.entries(state.processedCommandIds).slice(-50);
  const nextState: GameState = {
    ...state,
    processedCommandIds: {
      ...Object.fromEntries(trimmedCommands),
      [commandId]: receipt,
    },
  };
  return { ok: true, state: nextState, domainEvents, receipt };
}

export function executeCommand(currentState: GameState, command: GameCommand): CommandResult {
 const result=executeCommandInternal(currentState,command);
 if(!result.ok||currentState.processedCommandIds[command.commandId]||['ADVANCE_MONTH','ADVANCE_YEAR','ADVANCE_TIME','CONTINUE_CHILD'].includes(command.type))return result;
 if(result.state.timeline.length===currentState.timeline.length||result.state.timeline[0]?.id===currentState.timeline[0]?.id){
  const state={...result.state};
  logActivity(state,command.commandId,result.receipt.summary);
  return {...result,state};
 }
 return result;
}
function executeCommandInternal(currentState: GameState, command: GameCommand): CommandResult {
  // Idempotency check
  const existingReceipt = currentState.processedCommandIds[command.commandId];
  if (existingReceipt) {
    return {
      ok: true,
      state: currentState,
      domainEvents: existingReceipt.domainEvents,
      receipt: existingReceipt,
    };
  }

  if (command.expectedRevision !== currentState.revision) {
    return fail('REVISION_CONFLICT', 'ข้อมูลเกมถูกอัปเดตไปแล้ว กรุณาลองใหม่อีกครั้ง');
  }

  if(command.type==='CONTINUE_CHILD'){const next=continueChild(currentState,command.targetId);if(!next)return fail('INVALID_STATE','ไม่สามารถสานต่อชีวิตนี้ได้');return succeed(next,command.commandId,'เริ่มชีวิตรุ่นลูก',[{type:'LIFE',message:'เริ่มชีวิตรุ่นลูก'}]);}
  if (currentState.phase === 'DECEASED') {
    return fail('DECEASED_LOCKED', 'ตัวละครเสียชีวิตแล้ว ไม่สามารถทำรายการต่อได้');
  }

  if (command.type === 'RESOLVE_EVENT_CHOICE') {
    return handleResolveEventChoice(currentState, command);
  }

  if (currentState.phase === 'AWAITING_EVENT' || currentState.pendingEvents.length > 0) {
    return fail('PENDING_EVENT_REQUIRED', 'กรุณาตัดสินใจเหตุการณ์ที่รออยู่ก่อนดำเนินการต่อ');
  }

  if(!commandAgeAllowed(currentState,command)){const range=commandAgeRange(currentState,command);return fail('AGE_REQUIREMENT_NOT_MET','ช่วงอายุที่เหมาะสม: '+range.min+(range.max!==undefined?'–'+range.max:' ขึ้นไป')+' ปี');}
  if(confined(currentState)&&!['ADVANCE_MONTH','ADVANCE_YEAR','ADVANCE_TIME'].includes(command.type))return fail('INVALID_STATE','ขณะนี้อยู่ระหว่างการคุมขังในเกม ต้องเดินเวลาจนพ้นกำหนด');
  switch (command.type) {
    case 'FINANCE_ASSET':{const s=structuredClone(currentState),a=financeAsset(s,command.targetId);if(!a)return fail('INVALID_STATE','ไม่ผ่านเกณฑ์สินเชื่อหรือเงินดาวน์ไม่พอ');logActivity(s,command.commandId,'ผ่อนซื้อ '+a.name);s.revision++;return succeed(s,command.commandId,'ผ่อนซื้อ '+a.name,[{type:'FINANCE',message:'ผ่อนซื้อ '+a.name}]);}
    case 'MOVE_PROVINCE':{const s=structuredClone(currentState),p=THAI_PROVINCES.find(x=>x.id===command.provinceId);if(!p||getAgeInYears(s.simulationMonth,s.player.birthMonth)<18||s.player.govService||s.player.education.currentEnrollment||s.player.employment)return fail('INVALID_STATE','ต้องจัดการภาระเรียนและงานก่อนย้าย');if(p.id===s.player.identity.currentProvinceId||s.finance.cashSatang<500000)return fail('INVALID_STATE','จังหวัดเดิมหรือเงินย้ายไม่พอ');s.player.identity.currentProvinceId=p.id;s.finance.housing=undefined;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'LIVING',amountSatang:-500000,sourceId:p.id,description:'ค่าเดินทางและย้ายที่อยู่',txSeq:72000+s.revision});s.timeline=prependTimeline(s.timeline,{id:'move-'+command.commandId,month:s.simulationMonth,ageYears:getAgeInYears(s.simulationMonth,s.player.birthMonth),type:'LIFE',title:'ย้ายไป '+p.nameTh,detail:''});s.revision++;return succeed(s,command.commandId,'ย้ายไป '+p.nameTh,[{type:'LIFE',message:'ย้ายที่อยู่สำเร็จ'}]);}
    case 'ASSET_TRADE':case 'MARKET_TRADE':return tradeAsset(currentState,command);
    case 'CREATOR_ACTION':{const s=structuredClone(currentState);const result=creatorAction(s,command);if(!result.ok)return fail('INVALID_STATE',result.message);if(s.timeline.length===currentState.timeline.length)logActivity(s,command.commandId,result.message+' · '+command.platform);s.revision++;return succeed(s,command.commandId,result.message,[{type:'LIFE',message:result.message}]);}
    case 'LIFE_ACTION':{const s=structuredClone(currentState);const result=command.action==='SPECIAL_REVIEW'?(()=>{const evt=specialOfferEvent(s,command.targetId,0,true);if(!evt)return {ok:false,message:'ข้อเสนอหมดอายุหรือไม่สามารถเซ็นได้'};s.pendingEvents=[evt];s.phase='AWAITING_EVENT';return {ok:true,message:'ตรวจสอบสัญญา'};})():command.action.startsWith('CELEB_')?celebrityAction(s,command.action,command.targetId):command.action.startsWith('SPECIAL_')?specialAction(s,command.action,command.targetId):command.action.startsWith('GOV_')?governmentRecruitmentAction(s,command.action,command.targetId):command.action.startsWith('ENT_')?entertainmentAction(s,command.action,command.targetId):['SPORT_BELT','SPORT_COMPETE','SHOW','RECORDING','AUDITION'].includes(command.action)?performanceAction(s,command.action,command.targetId):['TRANSPORT','VEHICLE_USE','LEGAL_COUNSEL'].includes(command.action)?worldAction(s,command.action,command.targetId):['INSURE_HEALTH','INSURE_ASSET','MEDICAL_CARE','TRIP','DEBT_REFINANCE','DEBT_PAY'].includes(command.action)?serviceAction(s,command.action,command.targetId):['LICENSE','INTERVIEW_PREP','CAREER_PRACTICE'].includes(command.action)?professionAction(s,command.action,command.targetId):['DATING_PREF','DATING_APP','COHABIT','COHABIT_END','INTIMACY','PLAN_BABY','CHILD_SUPPORT','CHILD_CUSTODY'].includes(command.action)?familyLifeAction(s,command.action,command.targetId):command.action==='BUSINESS_PRICE'?setBusinessPrice(s,command.targetId):command.action.startsWith('PET_')?petAction(s,command.action,command.targetId):(command.action.startsWith('ADMISSION_')||['RETAKE','SCHOLARSHIP','TRANSFER','TUITION_SELF'].includes(command.action))?academicAction(s,command.action,command.targetId):['HOME_SHELTER','HOME_FAMILY','HOME_RENT','HOME_OWN','RENT_OUT','STOP_RENT'].includes(command.action)?housingAction(s,command.action,command.targetId):lifeAction(s,command.action,command.targetId);if(!result.ok)return fail('INVALID_STATE',result.message);if(command.action==='SPECIAL_AUDITION'||command.action==='SPECIAL_TRANSFER'){const evt=specialOfferEvent(s);if(evt){s.pendingEvents=[evt];s.phase='AWAITING_EVENT';}}if(!['FAVORITE','DATING_PREF','BUSINESS_PRICE'].includes(command.action)&&s.timeline.length===currentState.timeline.length)logActivity(s,command.commandId,result.message);openCareerMilestone(s);s.revision++;return succeed(s,command.commandId,result.message,[{type:'LIFE',message:result.message}]);}
    case 'SOCIAL_ACTION':{const s=structuredClone(currentState);const result=socialAction(s,command);if(!result.ok)return fail('INVALID_STATE',result.message);s.revision++;return succeed(s,command.commandId,result.message,[{type:'LIFE',message:result.message}]);}
    case 'SET_ROUTINE':case 'SET_LIFESTYLE':case 'SET_DIET':case 'BANK_TRANSFER':
      return handleCoreCommand(currentState,command);
    case 'ADVANCE_TIME':
      return [1,3,6,12].includes(command.months)?handleAdvanceYear(currentState,command.commandId,command.months):fail('INVALID_STATE','ช่วงเวลาไม่ถูกต้อง');
    case 'APPLY_ACTIVITY':
      return handleApplyActivity(currentState, command);
    case 'ADVANCE_MONTH': {
      const res = advanceSingleMonth(currentState, 0);
      return succeed(res.state, command.commandId, 'ดำเนินเวลาไป 1 เดือน', res.domainEvents);
    }
    case 'ADVANCE_YEAR':
      return handleAdvanceYear(currentState, command.commandId, 12);
    case 'INTERACT_RELATIONSHIP':
      return handleRelationship(currentState, command);
    case 'ENROLL_EDUCATION':
      return handleEnrollEducation(currentState, command);
    case 'CAREER_ACTION':
      return handleCareerAction(currentState,command);
    case 'APPLY_JOB':
      return handleApplyJob(currentState, command);
    case 'RESIGN_JOB':
      return handleResignJob(currentState, command.commandId);
    case 'TAKE_GOV_EXAM':
      return handleTakeGovExam(currentState, command);
  }
}

function handleAdvanceYear(state: GameState, commandId: string, maxMonths: number): CommandResult {
  let working = state;
  const allEvents: DomainEvent[] = [];

  for (let i = 0; i < maxMonths; i++) {
    const remaining = maxMonths - i - 1;
    const res = advanceSingleMonth(working, remaining);
    working = res.state;
    allEvents.push(...res.domainEvents);

    if (working.phase === 'AWAITING_EVENT' || working.phase === 'DECEASED') {
      break;
    }
  }

  return succeed(working, commandId, 'ดำเนินเวลาไป '+(working.simulationMonth-state.simulationMonth)+' เดือน', allEvents);
}

function handleResolveEventChoice(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'RESOLVE_EVENT_CHOICE' }>
): CommandResult {
  const pending = currentState.pendingEvents.find((e) => e.eventInstanceId === command.eventInstanceId);
  if (!pending) {
    return fail('NO_PENDING_EVENT', 'ไม่พบเหตุการณ์ที่รอการตัดสินใจ');
  }

  const choice = pending.choices.find((c) => c.id === command.choiceId);
  if (!choice) {
    return fail('NOT_FOUND', 'ไม่พบตัวเลือกที่ระบุ');
  }

  if (choice.minCashSatang !== undefined && currentState.finance.cashSatang < choice.minCashSatang) {
    return fail('INSUFFICIENT_FUNDS', `เงินสดไม่พอ (ต้องการ ${formatThb(choice.minCashSatang)})`);
  }

  if(Object.entries(choice.minStats??{}).some(([k,v])=>getEffectiveStat(currentState,k as PrimaryStatKey)<(v??0)))return fail('MISSING_PREREQUISITE','คุณสมบัติไม่ถึงเกณฑ์ตัวเลือก');
  let state = structuredClone(currentState);
  const driving=resolveDrivingEvent(state,pending,choice.id);
  const eff = driving?{...choice.effects,logText:driving.message}:choice.effects;
  if(eff.specialOfferAction){const a=eff.specialOfferAction;if(a.action==='NEGOTIATE'){const result=specialAction(state,'SPECIAL_NEGOTIATE',a.offerId);if(!result.ok)return fail('INVALID_STATE',result.message);const evt=specialOfferEvent(state,a.offerId,pending.remainingYearTicksAfter??0,true);if(!evt)return fail('INVALID_STATE','ข้อเสนอไม่พร้อม');evt.description=result.message+' · '+evt.description;state.pendingEvents=[evt];state.phase='AWAITING_EVENT';state.revision++;return succeed(state,command.commandId,result.message,[{type:'EVENT',message:result.message}]);}if(a.action==='REVIEW'){const evt=specialOfferEvent(state,a.offerId,pending.remainingYearTicksAfter??0,true);if(!evt)return fail('INVALID_STATE','ข้อเสนอไม่พร้อม');state.pendingEvents=[evt];state.phase='AWAITING_EVENT';state.revision++;return succeed(state,command.commandId,'ตรวจสอบสัญญา',[{type:'EVENT',message:'ตรวจสอบสัญญา'}]);}if(a.action==='SIGN'||a.action==='DECLINE'){const result=specialAction(state,a.action==='SIGN'?'SPECIAL_SIGN':'SPECIAL_DECLINE',a.offerId);if(!result.ok)return fail('INVALID_STATE',result.message);}}
  if(eff.captainClub){const m=state.player.education.currentEnrollment?.clubs?.find(x=>x.name===eff.captainClub);if(!m)return fail('INVALID_STATE','ไม่พบชมรม');m.role='PRESIDENT';}
  if(eff.sportScholarship&&!acceptSportScholarship(state,eff.sportScholarship.programId,eff.sportScholarship.skillId))return fail('INVALID_STATE','ไม่ผ่านเงื่อนไขทุน');
  if(eff.sportDraft){const r=specialAction(state,'SPECIAL_DRAFT',eff.sportDraft);if(!r.ok)return fail('INVALID_STATE',r.message);}
  if(eff.clubAction){const result=joinSchoolClub(state,eff.clubAction.name,scheduleLoad(state).total,eff.clubAction.trial);if(!result.ok)return fail('INVALID_STATE',result.message);}
  if(eff.npcLoan&&!lendToNpc(state,eff.npcLoan.personId,eff.npcLoan.amountSatang))return fail('INVALID_STATE','ไม่สามารถให้ยืมเงินตามเงื่อนไขได้');
  if(eff.npcGift&&!giveNpcBirthdayGift(state,eff.npcGift.personId,eff.npcGift.amountSatang,eff.npcGift.fromHousehold))return fail('INVALID_STATE','เงินของผู้ให้ของขวัญไม่เพียงพอ');
  if(eff.npcMemory){const person=state.social.relationships.find(r=>r.alive&&r.personId===eff.npcMemory!.personId);if(person)rememberNpc(state,person,eff.npcMemory.kind,eff.npcMemory.text,eff.npcMemory.trustDelta);}
  if(eff.npcAid&&!receiveNpcAid(state,eff.npcAid.personId,eff.npcAid.amountSatang))return fail('INVALID_STATE','ไม่พบ NPC ที่รับความช่วยเหลือ');
  applyContextEffect(state,eff);
  if(eff.celebrityDelta)applyCelebrityDelta(state,eff.celebrityDelta);
  if(eff.meetPerson&&!state.social.relationships.some(r=>r.personId===eff.meetPerson!.personId))state.social.relationships.push(structuredClone(eff.meetPerson));
  if(eff.giftAssetId){const a=ASSET_OFFERS.find(a=>a.id===eff.giftAssetId);if(a)acquireAsset(state,a,'gift-'+pending.eventInstanceId,'GIFT');}
  if(eff.relationshipChange){const r=state.social.relationships.find(r=>r.personId===eff.relationshipChange!.personId&&r.alive);if(r)r.affinity=Math.max(-100,Math.min(100,r.affinity+eff.relationshipChange.delta));}
  if(eff.attendanceDelta&&state.player.education.currentEnrollment)state.player.education.currentEnrollment.attendance=Math.max(0,Math.min(100,state.player.education.currentEnrollment.attendance+eff.attendanceDelta));
  if(eff.performanceDelta){const job=state.player.govService??state.player.employment;if(job)job.performanceScore=Math.max(0,Math.min(100,job.performanceScore+eff.performanceDelta));}
  if(eff.condition&&!state.player.health.conditions.some(c=>c.id===eff.condition!.id))state.player.health.conditions.push({id:eff.condition.id,name:eff.condition.name,severity:'MODERATE',startedMonth:state.simulationMonth,remainingMonths:eff.condition.months,blocksPhysicalActivities:false,monthlyTreatmentCostSatang:eff.condition.costSatang});
  if(eff.memoryNote)for(const r of state.social.relationships.filter(isGuardian)){r.memories.unshift(eff.memoryNote);r.affinity=Math.min(100,r.affinity+4);}
  const schoolOutcome = eff.educationChoice ? resolveSchoolChoice(state,pending.eventId,eff.educationChoice) : undefined;
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  if(pending.eventId==='evt.v3.partner_time'){const partner=state.social.relationships.find(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation));if(partner)partner.affinity=Math.max(-100,Math.min(100,partner.affinity+(choice.id==='talk'?6:-5)));}
  if(pending.eventId==='evt.v3.child_school'){const child=state.social.relationships.find(r=>r.alive&&r.relation==='CHILD');if(child)child.affinity=Math.min(100,child.affinity+(choice.id==='buy'?5:1));}
  if(pending.eventId==='evt.v3.pet_check'){const pet=state.social.relationships.find(r=>r.alive&&r.relation==='PET');if(pet)pet.health=Math.max(0,Math.min(100,(pet.health??80)+(choice.id==='vet'?8:-2)));}
  if(eff.routineOffer){
   const a=ACTIVITIES.find(a=>a.id===eff.routineOffer);
   if(a&&ageYears<18&&ageYears>=a.minAgeYears&&ageYears<=a.maxAgeYears&&householdCanFund(state,routineMonthlyCost(state,a,1))){
    (state.player.routines??={})[a.id]={activityId:a.id,days:1,minutes:60,familyPaid:true,startedMonth:state.simulationMonth};
    if(scheduleLoad(state).total>112)delete state.player.routines[a.id];
   }
  }
  if(eff.financialRelief==='FRUGAL')state.player.lifestyle='FRUGAL';
  if(eff.financialRelief==='BANK'){
   const amount=Math.min(state.finance.bankDepositSatang,Math.max(0,-state.finance.cashSatang));
   if(amount>0){state.finance.bankDepositSatang-=amount;state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'INTEREST',amountSatang:amount,sourceId:'bank.relief',description:'ถอนเงินฝากแก้ภาระค้างชำระ',txSeq:41000+state.revision});}
  }
  if(eff.financialRelief==='FAMILY'&&parentSupports(state,thbToSatang(1000))){
   const amount=Math.min(thbToSatang(10000),state.social.household?.cashSatang??0,Math.max(0,-state.finance.cashSatang));
   if(amount>0&&householdSpend(state,amount))state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'ALLOWANCE',amountSatang:amount,sourceId:'family.relief',description:'ครอบครัวช่วยเหลือ',txSeq:42000+state.revision});
  }
  if (eff.cashDeltaSatang) {
    state.finance = recordLedgerTransaction(state.finance, {
      month: state.simulationMonth,
      category: 'EVENT',
      amountSatang: eff.cashDeltaSatang,
      sourceId: pending.eventId,
      description: `${pending.title}: ${choice.label}`,
      txSeq: 90,
    });
  }

  if (eff.statDeltas) {
    for (const [k, delta] of Object.entries(eff.statDeltas)) {
      if (delta !== undefined) {
        state = applyStatDelta(state, k as PrimaryStatKey | SecondaryStatKey, delta);
      }
    }
  }

  if (eff.skillXpDeltas) {
    for (const [skillId, xp] of Object.entries(eff.skillXpDeltas)) {
      state = addSkillXp(state, skillId, xp);
    }
  }

  if (eff.addConditionId === 'cond.sprained_ankle') {
    state.player.health.conditions.push({
      id: 'cond.sprained_ankle',
      name: 'ข้อเท้าแพลง',
      severity: 'MILD',
      startedMonth: state.simulationMonth,
      remainingMonths: 2,
      blocksPhysicalActivities: true,
      monthlyTreatmentCostSatang: thbToSatang(300),
    });
  }

  state.timeline = prependTimeline(state.timeline, {
    id: `tl-evt-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'EVENT',
    title: pending.title,
    detail: schoolOutcome ?? eff.logText,
  });

  // Check follow-up event chain
  const remainingTicks = pending.remainingYearTicksAfter ?? 0;
  if(driving?.next){state.pendingEvents=[{...driving.next,remainingYearTicksAfter:remainingTicks}];state.phase='AWAITING_EVENT';state.revision++;return succeed(state,command.commandId,driving.message,[{type:'EVENT',message:driving.message}]);}
  if (eff.followUpEventId) {
    const followDef = LIFE_EVENTS.find((e) => e.id === eff.followUpEventId);
    if (followDef) {
      state.pendingEvents = [
        {
          eventInstanceId: `evti-${state.simulationMonth}-${followDef.id}`,
          eventId: followDef.id,
          triggeredMonth: state.simulationMonth,
          title: followDef.title,
          description: followDef.description,
          choices: followDef.choices,
          remainingYearTicksAfter: remainingTicks,
        },
      ];
      state.phase = 'AWAITING_EVENT';
      state.revision += 1;
      return succeed(state, command.commandId, schoolOutcome ?? eff.logText, [{ type: 'EVENT', message: schoolOutcome ?? eff.logText }]);
    }
  }

  state.pendingEvents = [];
  state.phase = 'ACTIVE';
  state.revision += 1;

  const milestone=nextCareerMilestone(state,remainingTicks)??(pending.eventId==='evt.career-milestone-national'||eff.sportDraft?specialOfferEvent(state,undefined,remainingTicks):undefined);if(milestone){state.pendingEvents=[milestone];state.phase='AWAITING_EVENT';return succeed(state,command.commandId,eff.logText,[{type:'EVENT',message:eff.logText}]);}
  // Resume remaining year ticks if interrupted during ADVANCE_YEAR
  if (remainingTicks > 0) {
    for (let i = 0; i < remainingTicks; i++) {
      const rem = remainingTicks - i - 1;
      const res = advanceSingleMonth(state, rem);
      state = res.state;
      if (state.phase === 'AWAITING_EVENT' || state.phase === 'DECEASED') {
        break;
      }
    }
  }

  return succeed(state, command.commandId, eff.logText, [{ type: 'EVENT', message: eff.logText }]);
}

function handleApplyActivity(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'APPLY_ACTIVITY' }>
): CommandResult {
  const act = ACTIVITIES.find((a) => a.id === command.activityId);
  if (!act) return fail('NOT_FOUND', 'ไม่พบกิจกรรมที่เลือก');

  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < act.minAgeYears || ageYears > act.maxAgeYears) {
    return fail('AGE_REQUIREMENT_NOT_MET', `กิจกรรมนี้สำหรับอายุ ${act.minAgeYears}–${act.maxAgeYears} ปี`);
  }

  const usedCount = activityCount(currentState,act);
  const homePractice=ownsInstrumentFor(currentState,act.id);
  let multiplier = activityEffectMultiplier(act, usedCount);
  if(homePractice&&act.skillXp)multiplier=Math.min(multiplier,homePracticeRemaining(currentState,act.id)/annualSkillGain(act));
  if (multiplier === 0 && isActivityHardLimited(act)) {
    return fail('MONTHLY_LIMIT_REACHED', `ทำกิจกรรม "${act.nameTh}" ครบโควตา ${act.maxPerMonth} ครั้ง/เดือนแล้ว`);
  }

  if (act.blocksWhenInjured && currentState.player.health.conditions.some((c) => c.blocksPhysicalActivities)) {
    return fail('BLOCKED_BY_HEALTH', 'มีอาการบาดเจ็บอยู่ ไม่สามารถทำกิจกรรมใช้แรงกายนี้ได้');
  }

  // Repeat sessions after the monthly benefit cap are free and have no side effects.
  if (multiplier === 0) {
    const state=structuredClone(currentState);
    const message = act.nameTh+' · รอบปีนี้ได้รับผลเต็มที่แล้ว (ไม่เสียเงิน)';
    logActivity(state,command.commandId,act.nameTh,'ทำเพื่อความสนุก ไม่เพิ่มค่าสถานะและไม่เสียเงิน');
    state.revision++;
    return succeed(state, command.commandId, message, [{type:'ACTIVITY', message}]);
  }

  let state = structuredClone(currentState);
  ensureCore(state);
  const sessionCost=activitySessionCost(state,act);
  let familyPaid=false;
  if(sessionCost>0&&state.finance.cashSatang<sessionCost){
    if(ageYears<18&&parentSupports(state,sessionCost)&&householdSpend(state,sessionCost))familyPaid=true;
    else if(ageYears<18){countActivity(state,act);logActivity(state,command.commandId,'ขอทำกิจกรรม '+act.nameTh,'ผู้ปกครองยังไม่อนุญาตหรือจ่ายไม่ไหว');state.revision++;return succeed(state,command.commandId,'ผู้ปกครองยังไม่อนุญาตหรือจ่ายไม่ไหว',[{type:'ACTIVITY',message:'ผู้ปกครองยังไม่อนุญาตหรือจ่ายไม่ไหว'}]);}
    else return fail('INSUFFICIENT_FUNDS',`เงินสดไม่พอ (ต้องการ ${formatThb(sessionCost)})`);
  }
  countActivity(state,act);
  if (sessionCost > 0&&!familyPaid) {
    state.finance = recordLedgerTransaction(state.finance, {
      month: state.simulationMonth,
      category: 'ACTIVITY',
      amountSatang: -sessionCost,
      sourceId: act.id,
      description: `ค่ากิจกรรม: ${act.nameTh}`,
      txSeq: 30000+state.revision*2,
    });
  }

  if (act.cashRewardSatang && act.cashRewardSatang > 0) {
    state.finance = recordLedgerTransaction(state.finance, {
      month: state.simulationMonth,
      category: 'ACTIVITY',
      amountSatang: act.cashRewardSatang,
      sourceId: act.id,
      description: `รายได้เสริม: ${act.nameTh}`,
      txSeq: 30001+state.revision*2,
    });
  }

  for (const [k, d] of Object.entries(act.statDeltas)) {
    if (d !== undefined) {
      state = applyStatDelta(state, k as PrimaryStatKey | SecondaryStatKey, scaleActivityDelta(d, multiplier));
    }
  }

  if (act.skillXp) {
    const id=act.skillXp.skillId;
    const requestedXp=scaleActivityDelta(annualSkillGain(act),multiplier);
    const earnedXp=homePractice?takeHomePracticeXp(state,act.id,requestedXp):requestedXp;
    state = addSkillXp(state, id, earnedXp);
    const marker='skill.discovered:'+id;
    if(!state.triggeredUniqueEvents.includes(marker)){
      state.triggeredUniqueEvents.push(marker);
      const name=SKILL_DEFINITIONS.find(s=>s.id===id)?.nameTh??act.nameTh;
      state.timeline=prependTimeline(state.timeline,{id:'talent-'+id,month:state.simulationMonth,ageYears,type:'LIFE',title:'ลอง '+name+' ครั้งแรก',detail:discoveryText(state,id,name)});
    }
  }
  if (act.fatigueDelta) {
    state.player.health.fatigue = Math.max(0, Math.min(100, state.player.health.fatigue + scaleActivityDelta(act.fatigueDelta, multiplier)));
  }
  if (act.fitnessDelta) {
    state.player.health.fitness = Math.max(0, Math.min(100, state.player.health.fitness + scaleActivityDelta(act.fitnessDelta, multiplier)));
  }

  applyCoreActivity(state,act,multiplier);
  state.revision += 1;
  const visibleStats = [['health','สุขภาพ'], ['happiness','ความสุข'], ['appearance','รูปลักษณ์'], ['intelligence','ความฉลาด']] as const;
  const changes = visibleStats.flatMap(([key,label]) => {
    const delta = getEffectiveStat(state,key) - getEffectiveStat(currentState,key);
    return delta === 0 ? [] : [label + ' ' + (delta > 0 ? '+' : '') + delta];
  });
  const message = act.nameTh + ' สำเร็จ' + (changes.length ? ' · ' + changes.join(' · ') : ' · ค่าสถานะหลักไม่เปลี่ยน') + (multiplier < 1 ? ' (ผลลดลงจากการทำซ้ำ)' : '');
  const detail=[...changes];
  if(act.skillXp&&(state.player.skills[act.skillXp.skillId]?.xp??0)>(currentState.player.skills[act.skillXp.skillId]?.xp??0))detail.push('พัฒนาทักษะ '+(SKILL_DEFINITIONS.find(s=>s.id===act.skillXp!.skillId)?.nameTh??act.nameTh));
  if(sessionCost>0)detail.push((familyPaid?'ผู้ปกครองออกค่าใช้จ่าย ':'จ่าย ')+formatThb(sessionCost));
  else if(ownsInstrumentFor(state,act.id))detail.push('ซ้อมเองด้วยเครื่องดนตรีที่มี · ไม่เสียค่าเรียน');
  if(act.cashRewardSatang&&act.cashRewardSatang>0)detail.push('ได้รับ '+formatThb(act.cashRewardSatang));
  if(multiplier<1)detail.push('ผลลดลงจากการทำซ้ำ');
  logActivity(state,command.commandId,act.nameTh,detail.join(' · ')||'ทำกิจกรรมเรียบร้อยแล้ว');
  return succeed(state, command.commandId, message, [{type:'ACTIVITY', message}]);
}

function handleEnrollEducation(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'ENROLL_EDUCATION' }>
): CommandResult {
  const prog = EDUCATION_PROGRAMS.find((p) => p.id === command.programId);
  if (!prog) return fail('NOT_FOUND', 'ไม่พบหลักสูตรที่เลือก');
  const transferring=canTransferPrep(currentState,prog);
  if(prog.id==='edu.pre_military'&&!transferring)return fail('MISSING_PREREQUISITE','ต้องเรียน ม.4 ครบปีและผ่านเกณฑ์สมัครที่จำลองไว้');
  if(currentState.player.education.currentEnrollment&&!transferring)return fail('INVALID_STATE','กำลังศึกษาอยู่ในหลักสูตรอื่นแล้ว');

  if (alreadyCompletedProgram(currentState.player.education.completedDegreeIds,prog)) {
    return fail('INVALID_STATE', 'สำเร็จการศึกษาหลักสูตรนี้ไปแล้ว');
  }

  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < prog.minAgeYears || ageYears > prog.maxAgeYears) {
    return fail('AGE_REQUIREMENT_NOT_MET', `หลักสูตรนี้สำหรับอายุ ${prog.minAgeYears}–${prog.maxAgeYears} ปี`);
  }

  for (const req of prog.requiredDegreeIds) {
    if (!hasEquivalentDegree(currentState.player.education.completedDegreeIds, req)) {
      return fail('MISSING_PREREQUISITE', 'วุฒิการศึกษาพื้นฐานยังไม่ครบตามเกณฑ์');
    }
  }

  if(requiresAdmission(prog)&&!validOffer(currentState,prog.id))return fail('MISSING_PREREQUISITE','ต้องผ่านรอบรับสมัครมหาวิทยาลัยก่อนยืนยันสิทธิ์');
  const intel = getEffectiveStat(currentState, 'intelligence');
  if (intel < prog.minIntelligence) {
    return fail('MISSING_PREREQUISITE', `ค่าความฉลาดไม่ถึงเกณฑ์รับเข้า (ต้องการ ${prog.minIntelligence})`);
  }

  if (command.useStudentLoan && !prog.allowsStudentLoan) {
    return fail('INVALID_STATE', 'หลักสูตรนี้ไม่รองรับการกู้ กยศ.');
  }

  if(prog.id==='edu.surgery_residency'&&(!currentState.player.licenses?.includes('doctor')||currentState.player.employment?.careerId!=='career.physician_surgeon'||currentState.player.employment.levelIndex<2))return fail('MISSING_PREREQUISITE','ต้องมีใบอนุญาตแพทย์และเป็นแพทย์ประจำบ้านก่อนฝึกอบรมศัลยศาสตร์');
  const funding = command.useStudentLoan ? 'LOAN' : command.fundingSource ?? (ageYears < 18 ? 'FAMILY' : 'SELF');
  if (funding==='FAMILY' && !householdCanFund(currentState,prog.monthlyTuitionSatang)) return fail('INSUFFICIENT_FUNDS','ครอบครัวไม่สามารถสนับสนุนค่าเรียนหลักสูตรนี้ได้');
  if (funding==='SCHOLARSHIP' && intel < 65) return fail('MISSING_PREREQUISITE','ยังไม่ผ่านเกณฑ์ทุนเรียนดี');
  if (funding==='SELF' && currentState.finance.cashSatang < prog.monthlyTuitionSatang) {
    return fail('INSUFFICIENT_FUNDS', `เงินสดไม่พอจ่ายค่าเทอมเดือนแรก (${formatThb(prog.monthlyTuitionSatang)})`);
  }

  const state = structuredClone(currentState);
  if(transferring&&state.player.education.currentEnrollment){const old=state.player.education.currentEnrollment;state.player.education.transcripts.push({programId:old.programId,completedMonth:state.simulationMonth,finalGpa:old.gpa,graduated:false});}
  beginEducation(state,prog,funding);
  if(funding==='SCHOLARSHIP'){queueCareerMilestone(state,'entry-scholarship:'+prog.id,'ได้รับทุนการศึกษา!','คุณได้รับทุนค่าเล่าเรียนสำหรับหลักสูตรใหม่','scholarship',[{label:'หลักสูตร',value:prog.nameTh},{label:'ค่าเล่าเรียนที่ทุนรับผิดชอบ/เดือน',value:formatThb(prog.monthlyTuitionSatang)}]);openCareerMilestone(state);}
  if(state.player.education.admission)delete state.player.education.admission[prog.id];
  state.revision += 1;
  return succeed(state, command.commandId, `เข้าศึกษา ${prog.nameTh}`, [
    { type: 'EDUCATION', message: `เข้าศึกษาต่อ "${prog.nameTh}" เรียบร้อย` },
  ]);
}

function handleApplyJob(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'APPLY_JOB' }>
): CommandResult {
  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < 18) {
    return fail('AGE_REQUIREMENT_NOT_MET', 'ต้องมีอายุ 18 ปีขึ้นไปจึงจะสมัครงานเต็มเวลาได้');
  }

  if(currentState.player.govService)return fail('INVALID_STATE','ต้องลาออกจากราชการก่อนสมัครงานเอกชน');
  const [careerId,firmId,levelText,...extra]=command.careerId.split('|');const levelIndex=levelText===undefined?0:Number(levelText);if(extra.length||!Number.isInteger(levelIndex)||levelIndex<0)return fail('INVALID_STATE','ตำแหน่งไม่ถูกต้อง');
  const career = PRIVATE_CAREERS.find((c) => c.id === careerId);
  if (!career) return fail('NOT_FOUND', 'ไม่พบตำแหน่งงานที่เลือก');
  if(specialCareer(career))return fail('INVALID_STATE','กรุณาคัดตัวและเซ็นสัญญาที่อาชีพพิเศษ');
  if(currentState.player.employment?.specialContract)return fail('INVALID_STATE','กรุณาจัดการสัญญาอาชีพพิเศษก่อนเปลี่ยนงาน');

  for (const req of career.requiredDegreeIds) {
    if (!hasEquivalentDegree(currentState.player.education.completedDegreeIds, req)) {
      return fail('MISSING_PREREQUISITE', 'ขาดวุฒิการศึกษาที่ตำแหน่งงานกำหนด');
    }
  }

  if(career.requiredField&&!currentState.player.education.completedDegreeIds.some(id=>EDUCATION_PROGRAMS.find(p=>p.id===id)?.field===career.requiredField))return fail('MISSING_PREREQUISITE','ต้องจบสาขาที่ตรงกับงาน');
  if(career.requiredLicense&&!currentState.player.licenses?.includes(career.requiredLicense))return fail('MISSING_PREREQUISITE','ต้องมีใบอนุญาตวิชาชีพตามเกณฑ์จำลอง');
  const skillLvl = currentState.player.skills[career.primarySkillId]?.level ?? 0;
  if (skillLvl < career.minSkillLevel) {
    return fail('MISSING_PREREQUISITE', 'ทักษะสายงานยังไม่ถึงเกณฑ์ ฝึกฝนเพิ่มเติมก่อนสมัคร');
  }

  const openings=localOpenings(currentState,career);
  const listing=firmId?jobListings(currentState,career).find(l=>l.id===firmId&&l.levelIndex===levelIndex):isStateCareer(career)?jobListings(currentState,career).find(l=>l.levelIndex===levelIndex):undefined;
  if((firmId||isStateCareer(career))&&!listing)return fail('INVALID_STATE','ประกาศนี้หมดอายุหรือยังไม่เปิดรับ');
  if(!levelEligible(currentState,career,levelIndex))return fail('MISSING_PREREQUISITE','ประสบการณ์ ทักษะ หรือวุฒิยังไม่ถึงระดับตำแหน่ง');
  const previousExperience=careerExperience(currentState,career);
  if(openings===0)return fail('INVALID_STATE','เดือนนี้ไม่มีตำแหน่งงานนี้ในจังหวัด');
  const attempt='job-application:'+career.id+':'+currentState.simulationMonth+':'+currentState.player.identity.currentProvinceId+(firmId?':'+firmId+':'+levelIndex:'');
  if(currentState.triggeredUniqueEvents.includes(attempt))return fail('INVALID_STATE','เดือนนี้สมัครตำแหน่งนี้แล้ว');
  const state = structuredClone(currentState);
  state.triggeredUniqueEvents.push(attempt);
  // Seeded competition vs NPC applicants
  const roll = nextRng(state.rngStates.npc);
  state.rngStates.npc = roll.nextState;

  const comm = getEffectiveStat(state, 'communication');
  const intel = getEffectiveStat(state, 'intelligence');
  const looks=career.appearanceWeight??0;
  const playerScore = skillLvl * (0.6-looks) + comm * 0.25 + intel * 0.15 + getEffectiveStat(state,'appearance')*looks + roll.value * 20 + portfolioBonus(state,career.primarySkillId) + internationalCareerBonus(state.player.education.completedDegreeIds) + Math.min(5,(state.player.careerExtras?.internshipCompleted??0)*3) + Math.min(12,previousExperience/12)+(state.player.interviewPrep?.careerId===career.id&&state.player.interviewPrep.month===state.simulationMonth?state.player.interviewPrep.bonus:0);
  const marketDifficulty = 45 + state.world.unemploymentRate * 400 - Math.min(8,Math.log2(openings+1)*3);

  const applicationId=attempt.replace('job-application:','job-application-');
  const accepted=playerScore>=marketDifficulty;
  const beforeHappiness=getEffectiveStat(state,'happiness');
  state.player=applyStatDelta(state,'happiness',accepted?5:-3).player;
  const happinessDelta=getEffectiveStat(state,'happiness')-beforeHappiness;
  const mood='ความสุข '+(happinessDelta>0?'+':'')+happinessDelta;
  if (!accepted) {
    state.timeline=prependTimeline(state.timeline,{id:applicationId,month:state.simulationMonth,ageYears,type:'CAREER',title:'สมัครงานไม่ผ่าน: '+career.nameTh,detail:'บริษัทไม่ได้เลือกฉันในรอบนี้ · '+mood});
    state.revision += 1;
    return succeed(state, command.commandId, 'ไม่ผ่านการคัดเลือกงาน '+career.nameTh, [
      { type: 'CAREER', message: 'สมัคร '+career.nameTh+' ไม่ผ่าน · '+mood },
    ]);
  }

  // Record previous job if switching
  if (state.player.employment) {
    state.player.workHistory.push({
      careerId:state.player.employment.careerId,
      title: state.player.employment.careerId,
      organization: state.player.employment.companyName,
      startedMonth: state.player.employment.startedMonth,
      endedMonth: state.simulationMonth,
      endReason: 'SWITCHED',
    });
  }
  state.player.govService = undefined;

  const entryLevel = career.levels[levelIndex];
  const employerId=listing?.id??chooseEmployer(state,career.sector);if(!employerId)return fail('INVALID_STATE','ไม่มีบริษัทที่เปิดรับในจังหวัดนี้');employerStatus(state,employerId,true);
  state.player.employment = {
    employerId,
    careerId: career.id,
    levelIndex,
    priorExperienceMonths:previousExperience,
    companyName: listing?.name??employerName(employerId,career.sector,provinceEconomy(state.player.identity.currentProvinceId).name),
    monthlySalarySatang: firmSalary(state,entryLevel.monthlySalarySatang,employerId),
    startedMonth: state.simulationMonth,
    performanceScore: 75,
  };
  state.timeline = prependTimeline(state.timeline, {
    id: applicationId,
    month: state.simulationMonth,
    ageYears,
    type: 'CAREER',
    title: `สมัครงานผ่าน: ${entryLevel.title}`,
    detail: `${career.nameTh} · ได้รับเข้าทำงานที่ ${state.player.employment.companyName} เงินเดือน ${formatThb(state.player.employment.monthlySalarySatang)} · ${mood}`,
  });
  state.revision += 1;

  return succeed(state, command.commandId, `ได้งาน ${entryLevel.title}`, [
    { type: 'CAREER', message: `ยินดีด้วย! คุณผ่านการคัดเลือกเข้าทำงาน "${entryLevel.title}" · ${mood}` },
  ]);
}

function handleResignJob(currentState: GameState, commandId: string): CommandResult {
  if (!currentState.player.employment && !currentState.player.govService) {
    return fail('INVALID_STATE', 'ยังไม่มีงานประจำให้ลาออก');
  }
  const state = structuredClone(currentState);
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);

  if (state.player.govService) {
    const g = state.player.govService;
    state.player.workHistory.push({
      title: `${g.rankName} (${g.positionTitle})`,
      organization: g.agencyName,
      startedMonth: g.joinedMonth,
      endedMonth: state.simulationMonth,
      endReason: 'RESIGNED',
    });
    state.player.govService = undefined;
  } else if (state.player.employment) {
    const e = state.player.employment;
    state.player.workHistory.push({
      title: e.careerId,
      organization: e.companyName,
      startedMonth: e.startedMonth,
      endedMonth: state.simulationMonth,
      endReason: 'RESIGNED',
    });
    state.player.employment = undefined;
  }

  state.timeline = prependTimeline(state.timeline, {
    id: `tl-resign-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'CAREER',
    title: 'ลาออกจากงานประจำ',
    detail: 'ยุติสัญญาจ้างงานและเงินเดือนประจำ',
  });
  state.revision += 1;
  return succeed(state, commandId, 'ลาออกจากงานแล้ว', [{ type: 'CAREER', message: 'ลาออกจากงานประจำเรียบร้อยแล้ว' }]);
}

function handleTakeGovExam(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'TAKE_GOV_EXAM' }>
): CommandResult {
  const side=careerExtras(currentState);
  if(side.partTime||side.freelance||side.business)return fail('INVALID_STATE','กรุณาจัดการงานเสริมและกิจการก่อนสมัครรับราชการ ระบบยังไม่รองรับการขออนุญาตทำงานควบคู่');
  const definition=GOV_EXAMS.find(e=>e.id===command.examId);if(!definition)return fail('NOT_FOUND','ไม่พบประกาศสอบราชการที่เลือก');
  const exam=governmentOffer(currentState,definition);if(!exam)return fail('INVALID_STATE','รอบนี้ยังไม่เปิดรับสมัคร');
  const attempt='gov-exam:'+exam.id+':'+Math.floor(currentState.simulationMonth/12);if(currentState.triggeredUniqueEvents.includes(attempt))return fail('INVALID_STATE','สอบตำแหน่งนี้แล้วในปีนี้');
  if(currentState.player.govService||currentState.player.employment?.specialContract)return fail('INVALID_STATE','ต้องลาออกจากตำแหน่งหรือสัญญาเดิมก่อนสมัครสอบ');
  if(!govExamQualified(currentState,exam))return fail('MISSING_PREREQUISITE','วุฒิ สาขา หรือใบอนุญาตไม่ตรงตามประกาศ');
  if(!recruitmentReady(currentState,exam))return fail('MISSING_PREREQUISITE','ยังไม่ผ่านขั้นตอนสอบตามประกาศ');

  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < exam.minAgeYears || ageYears > exam.maxAgeYears) {
    return fail('AGE_REQUIREMENT_NOT_MET', `เกณฑ์อายุสำหรับสนามสอบนี้คือ ${exam.minAgeYears}–${exam.maxAgeYears} ปี`);
  }

  for (const req of exam.requiredDegreeIds) {
    if (!hasEquivalentDegree(currentState.player.education.completedDegreeIds, req)) {
      return fail('MISSING_PREREQUISITE', 'วุฒิการศึกษาไม่ตรงตามประกาศรับสมัคร');
    }
  }

  const intel = getEffectiveStat(currentState, 'intelligence');
  const fitness = getEffectiveStat(currentState, 'fitness');
  if (intel < exam.minIntelligence) {
    return fail('MISSING_PREREQUISITE', `คะแนนความรู้/ความฉลาดยังไม่ถึงเกณฑ์ขั้นต่ำ (${exam.minIntelligence})`);
  }
  if (fitness < exam.minFitness) {
    return fail('MISSING_PREREQUISITE', `สมรรถภาพร่างกายยังไม่ผ่านเกณฑ์สอบ (${exam.minFitness})`);
  }

  const state = structuredClone(currentState);
  state.triggeredUniqueEvents.push(attempt);
  const disc = getEffectiveStat(state, 'discipline');
  const lawSkill = state.player.skills['skill.law']?.level ?? 0;

  const roll = nextRng(state.rngStates.npc);
  state.rngStates.npc = roll.nextState;

  const subject=exam.requiredField==='TECH'?'skill.programming':exam.requiredField==='EDUCATION'?'skill.study':exam.requiredField==='BUSINESS'?'skill.accounting':exam.requiredField==='ENGINEERING'||exam.requiredField==='SCIENCE'?'skill.science':'skill.law';
  const playerScore = recruitmentRoute(exam)==='UNIT'?(intel*.4+disc*.2+fitness*.25+lawSkill*.15+roll.value*15):intel*.4+disc*.2+getEffectiveStat(state,'communication')*.15+(state.player.govExamStage?.[exam.id]?.score??state.player.skills[subject]?.level??0)*.25+roll.value*15;

  // Simulate NPC applicant pool deterministically
  let betterApplicants = 0;
  for (let i = 0; i < exam.applicantPoolSize; i++) {
    const npcRoll = nextRng(state.rngStates.npc);
    state.rngStates.npc = npcRoll.nextState;
    const npcScore = 45 + npcRoll.value * 45;
    if (npcScore > playerScore) {
      betterApplicants += 1;
    }
  }

  const playerRank = betterApplicants + 1;
  if (playerRank > exam.openSlots) {
    state.player=applyStatDelta(state,'happiness',-3).player;
    state.timeline=prependTimeline(state.timeline,{id:attempt,month:state.simulationMonth,ageYears,type:'GOVERNMENT',title:'สอบไม่ผ่าน: '+exam.positionTitle,detail:exam.agencyName+' · อันดับ '+playerRank+' / รับ '+exam.openSlots+' อัตรา'});
    state.revision += 1;
    return succeed(state, command.commandId, `สอบไม่ติดอันดับที่รับ (${playerRank}/${exam.openSlots})`, [
      {
        type: 'GOVERNMENT',
        message: `สอบได้อันดับที่ ${playerRank} (รับเพียง ${exam.openSlots} อัตรา) — ไม่ผ่านการบรรจุในรอบนี้`,
      },
    ]);
  }

  const rankTree = GOV_RANK_TREES[exam.rankTreeId];
  const initialRank = rankTree[0];

  if(state.player.employment){const old=state.player.employment;state.player.workHistory.push({title:old.careerId,organization:old.companyName,startedMonth:old.startedMonth,endedMonth:state.simulationMonth,endReason:'SWITCHED'});}
  state.player=applyStatDelta(state,'happiness',5).player;
  state.player.employment = undefined;
  state.player.govService = {
    rankTreeId:exam.rankTreeId,
    branch: exam.branch,
    subBranch: exam.subBranch,
    agencyId: exam.agencyId,
    agencyName: exam.agencyName,
    track: exam.track,
    rankIndex: 0,
    rankId: initialRank.id,
    rankName: initialRank.nameTh,
    positionTitle: exam.positionTitle,
    joinedMonth: state.simulationMonth,
    monthsInRank: 0,
    totalServiceMonths: 0,
    baseSalarySatang: initialRank.baseSalarySatang,
    positionAllowanceSatang: initialRank.allowanceSatang,
    performanceScore: 78,
    disciplinaryPoints: 0,
  };

  state.timeline = prependTimeline(state.timeline, {
    id: `tl-gov-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'GOVERNMENT',
    title: `สอบบรรจุติดอันดับที่ ${playerRank}: ${exam.agencyName}`,
    detail: `บรรจุในยศ/ระดับ "${initialRank.nameTh}" ตำแหน่ง ${exam.positionTitle}`,
  });
  state.revision += 1;

  queueCareerMilestone(state,'gov:'+exam.id,'สอบบรรจุข้าราชการสำเร็จ!','คุณผ่านการสอบแข่งขันและได้รับการบรรจุเรียบร้อย','government',[{label:'หน่วยงาน',value:exam.agencyName},{label:'ตำแหน่ง',value:exam.positionTitle},{label:'ยศ/ระดับ',value:initialRank.nameTh},{label:'อันดับ',value:playerRank+' / รับ '+exam.openSlots+' อัตรา'},{label:'รายได้รวม/เดือน',value:formatThb(initialRank.baseSalarySatang+initialRank.allowanceSatang)}]);openCareerMilestone(state);
  return succeed(state, command.commandId, `สอบติดอันดับที่ ${playerRank}`, [
    {
      type: 'GOVERNMENT',
      message: `ยินดีด้วย! สอบติดอันดับที่ ${playerRank}/${exam.openSlots} บรรจุเป็น ${initialRank.nameTh} (${exam.agencyName})`,
    },
  ]);
}

function handleRelationship(currentState:GameState, command:Extract<GameCommand,{type:'INTERACT_RELATIONSHIP'}>):CommandResult {
 const state=structuredClone(currentState);
 const h=ensureHousehold(state);
 const r=state.social.relationships.find(p=>p.personId===command.personId&&p.alive);
 if(!r)return fail('NOT_FOUND','ไม่พบคนหรือสัตว์เลี้ยงที่ยังอยู่');
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const key=r.personId+':'+command.action,used=h.requestCounts[key]??0;
 const parent=isGuardian(r),pet=r.relation==='PET';
 if(command.action==='ASK_MONEY'&&(!parent||age<6))return fail('AGE_REQUIREMENT_NOT_MET','ยังไม่สามารถขอเงินได้');
 if(pet&&!['PLAY','FEED','VET'].includes(command.action))return fail('INVALID_STATE','กิจกรรมนี้ไม่เหมาะกับสัตว์เลี้ยง');
 if(!pet&&['PLAY','FEED','VET'].includes(command.action))return fail('INVALID_STATE','กิจกรรมนี้สำหรับสัตว์เลี้ยง');
 if(used>=2)return fail('MONTHLY_LIMIT_REACHED','ทำกิจกรรมนี้ครบแล้วในเดือนนี้');
 h.requestCounts[key]=used+1;
 let message='',delta=0;
 if(command.action==='ASK_MONEY'){
   const amount=command.amountSatang??thbToSatang(100);
   if(!Number.isSafeInteger(amount)||amount<=0||amount>thbToSatang(10000))return fail('INVALID_STATE','ขอเงินได้ครั้งละ 1–10,000 บาท');
   const allRequests=Object.entries(h.requestCounts).filter(([k])=>k.endsWith(':ASK_MONEY')).reduce((sum,[,n])=>sum+n,0);
   const max=extraPocketLimit(state);
   const roll=nextRng(state.rngStates.npc);state.rngStates.npc=roll.nextState;
   const chance=Math.max(0,Math.min(0.95,(r.affinity+20-(allRequests-1)*25-(r.personality==='FRUGAL'?15:0))/100));
   const paid=allRequests<=1&&roll.value<chance?Math.min(amount,max):0;
   if(paid>0&&householdSpend(state,paid)){
     state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'ALLOWANCE',amountSatang:paid,sourceId:r.personId,description:'เงินที่ขอจากครอบครัว',txSeq:10000+state.revision});
     message=r.name+' ให้เงิน '+formatThb(paid);
   }else{message=r.name+' ปฏิเสธการขอเงิน';delta=-1;}
 }else if(command.action==='OUTING'||command.action==='VET'||command.action==='FEED'){
   const cost=thbToSatang(command.action==='VET'?600:command.action==='OUTING'?300:50);
   const covered=age<18?householdSpend(state,cost):state.finance.cashSatang>=cost;
   if(!covered)return fail('INSUFFICIENT_FUNDS','เงินไม่พอสำหรับกิจกรรมนี้');
   if(age>=18)state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'ACTIVITY',amountSatang:-cost,sourceId:r.personId,description:'กิจกรรมร่วมกับ '+r.name,txSeq:10000+state.revision});
   if(pet)r.health=Math.min(100,(r.health??80)+(command.action==='VET'?15:4));
   message=command.action==='OUTING'?'ไปเที่ยวกับ '+r.name:command.action==='VET'?'พา '+r.name+' ไปหาสัตวแพทย์':'ให้อาหาร '+r.name;
   delta=4;
 }else{
   const labels={TALK:'พูดคุยกับ',ADVICE:'ปรึกษา',HELP:'ช่วยเหลือ',PLAY:'เล่นกับ',APOLOGIZE:'ขอโทษ'} as const;
   message=labels[command.action]+' '+r.name;delta=command.action==='HELP'?5:3;
 }
 r.affinity=Math.max(-100,Math.min(100,r.affinity+Math.round(delta*(used===0?1:0.5))));
 r.memories=[message,...r.memories].slice(0,12);
  r.lifeMemories=[{month:state.simulationMonth,kind:'INTERACTION' as const,text:message},...(r.lifeMemories??[])].slice(0,24);
 const next=applyStatDelta(state,'happiness',delta>0?(used===0?2:1):0);
 const prev=currentState.social.relationships.find(p=>p.personId===r.personId);
 const affinityDelta=r.affinity-(prev?.affinity??r.affinity);
 const happinessDelta=getEffectiveStat(next,'happiness')-getEffectiveStat(currentState,'happiness');
 const notes=[r.relation==='FATHER'?'พ่อ':r.relation==='MOTHER'?'แม่':r.relation==='PET'?'สัตว์เลี้ยง':r.contextRole==='COWORKER'?'เพื่อนร่วมงาน':r.contextRole==='BOSS'?'หัวหน้างาน':r.contextRole==='CLASSMATE'?'เพื่อนร่วมชั้น':r.contextRole==='TEACHER'?'ครูหรืออาจารย์':'',affinityDelta?'ความสัมพันธ์ '+(affinityDelta>0?'+':'')+affinityDelta:'',happinessDelta?'ความสุข '+(happinessDelta>0?'+':'')+happinessDelta:''].filter(Boolean);
 logActivity(next,command.commandId,message,notes.join(' · '));
 next.revision+=1;
 return succeed(next,command.commandId,message,[{type:'RELATIONSHIP',message}]);
}

function handleCareerAction(current:GameState,cmd:Extract<GameCommand,{type:'CAREER_ACTION'}>):CommandResult{
 const state=structuredClone(current), age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const e=state.player.careerExtras=careerExtras(state);
 let message='';
 const record=(title:string,org:string,start:number,reason:'RESIGNED'|'LAID_OFF'='RESIGNED')=>state.player.workHistory.push({title,organization:org,startedMonth:start,endedMonth:state.simulationMonth,endReason:reason});
 switch(cmd.action){
  case 'START_PARTTIME':{
   const [jobId,hours,days,...extra]=(cmd.targetId??'').split('|');const j=PART_TIME.find(j=>j.id===jobId);if(!j)return fail('NOT_FOUND','ไม่พบงาน');
   const custom=hours!==undefined||days!==undefined;if(extra.length||custom&&!validPartTimeShift(age,Number(hours),Number(days)))return fail('INVALID_STATE','จำนวนชั่วโมงหรือวันทำงานไม่ถูกต้อง');
   if(age<j.minAge)return fail('AGE_REQUIREMENT_NOT_MET','ต้องอายุ 15 ปีขึ้นไป');
   if(state.player.govService)return fail('INVALID_STATE','งานเสริมระหว่างรับราชการต้องได้รับอนุญาต เกมยังไม่รองรับ');
   if(e.partTime)return fail('INVALID_STATE','มีงานพาร์ทไทม์อยู่แล้ว');
   e.partTime={jobId:j.id,startedMonth:state.simulationMonth,...(custom?{hoursPerDay:Number(hours),daysPerWeek:Number(days)}:{})};message='เริ่มงานพาร์ทไทม์ '+j.name+' · '+partTimeHours(state,j)+' ชม./สัปดาห์';break;
  }
  case 'QUIT_PARTTIME':{
   if(!e.partTime)return fail('INVALID_STATE','ยังไม่มีงานพาร์ทไทม์');
   const j=PART_TIME.find(j=>j.id===e.partTime?.jobId);record('พาร์ทไทม์ '+(j?.name??e.partTime.jobId),j?.name??'นายจ้าง',e.partTime.startedMonth);e.partTime=undefined;message='ลาออกจากงานพาร์ทไทม์';break;
  }
  case 'ACCEPT_FREELANCE':case 'ACCEPT_RECURRING':{
   const j=FREELANCE.find(j=>j.id===cmd.targetId);if(!j)return fail('NOT_FOUND','ไม่พบงาน');
   if(age<j.minAge)return fail('AGE_REQUIREMENT_NOT_MET','อายุไม่ถึงเกณฑ์');
   if(state.player.govService)return fail('INVALID_STATE','งานเสริมระหว่างรับราชการต้องได้รับอนุญาต เกมยังไม่รองรับ');
   if(e.freelance)return fail('INVALID_STATE','มีงานที่รอส่งอยู่แล้ว');
   if(j.skill&&(state.player.skills[j.skill]?.level??0)<(j.minLevel??0))return fail('MISSING_PREREQUISITE','ต้องฝึกทักษะเพิ่มเติม');
   e.freelance={jobId:j.id,acceptedMonth:state.simulationMonth,recurring:cmd.action==='ACCEPT_RECURRING'};message='รับงาน '+j.name+' รอส่งงานเมื่อเวลาเดิน';break;
  }
  case 'CANCEL_FREELANCE':if(!e.freelance)return fail('INVALID_STATE','ไม่มีงานที่รับไว้');e.freelance=undefined;e.freelanceReputation=Math.max(0,e.freelanceReputation-3);message='ยกเลิกงานฟรีแลนซ์';break;
  case 'OPEN_BUSINESS':{
   const j=BUSINESSES.find(j=>j.id===cmd.targetId);if(!j)return fail('NOT_FOUND','ไม่พบกิจการ');
   if(age<18)return fail('AGE_REQUIREMENT_NOT_MET','เกมกำหนดให้เปิดกิจการได้เมื่ออายุ 18 ปี');
   if(state.player.govService)return fail('INVALID_STATE','ยังไม่รองรับการขออนุญาตประกอบธุรกิจระหว่างรับราชการ');
   if(e.business)return fail('INVALID_STATE','มีธุรกิจอยู่แล้ว');
   if(state.finance.cashSatang<thbToSatang(j.capital))return fail('INSUFFICIENT_FUNDS','เงินลงทุนไม่พอ');
   state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'BUSINESS',amountSatang:-thbToSatang(j.capital),sourceId:j.id,description:'เงินลงทุน '+j.name,txSeq:30000+state.revision});
   e.business={businessId:j.id,startedMonth:state.simulationMonth,manager:false,balanceSatang:Math.round(thbToSatang(j.capital)*.3),employees:0,branches:1,stock:100,marketing:0};message='เปิดกิจการ '+j.name;break;
  }
  case 'CLOSE_BUSINESS':if(!e.business)return fail('INVALID_STATE','ไม่มีกิจการ');record('เจ้าของกิจการ',BUSINESSES.find(j=>j.id===e.business?.businessId)?.name??e.business.businessId,e.business.startedMonth);if((e.business.balanceSatang??0)>0)state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'BUSINESS',amountSatang:e.business.balanceSatang!,sourceId:e.business.businessId,description:'คืนเงินทุนหมุนเวียน',txSeq:73000+state.revision});e.business=undefined;message='ปิดกิจการ';break;
  case 'HIRE_MANAGER':if(!e.business||e.business.manager)return fail('INVALID_STATE','ไม่สามารถจ้างผู้จัดการได้');if(state.finance.cashSatang<thbToSatang(MANAGER_MONTHLY_COST))return fail('INSUFFICIENT_FUNDS','เงินไม่พอจ้างผู้จัดการ');e.business.manager=true;message='จ้างผู้จัดการดูแลกิจการ';break;
  case 'FIRE_MANAGER':if(!e.business?.manager)return fail('INVALID_STATE','ยังไม่มีผู้จัดการ');e.business.manager=false;message='ยกเลิกการจ้างผู้จัดการ';break;
  case 'START_INTERNSHIP':{const enroll=state.player.education.currentEnrollment;if(age<17||!enroll||enroll.monthsCompleted<12||e.internship||state.player.govService)return fail('INVALID_STATE','ต้องกำลังศึกษาและมีคุณสมบัติฝึกงาน');e.internship={startedMonth:state.simulationMonth,remainingMonths:3,programId:enroll.programId};message='เริ่มฝึกงาน 3 เดือน';break;}
  case 'QUIT_INTERNSHIP':if(!e.internship)return fail('INVALID_STATE','ยังไม่ได้ฝึกงาน');e.internship=undefined;message='ยุติการฝึกงาน';break;
  case 'HIRE_STAFF':case 'FIRE_STAFF':case 'EXPAND_BRANCH':case 'BUY_STOCK':case 'MARKET_BUSINESS':case 'WITHDRAW_PROFIT':case 'FUND_BUSINESS':{
   const b=e.business,j=BUSINESSES.find(x=>x.id===b?.businessId);if(!b||!j)return fail('INVALID_STATE','ยังไม่มีกิจการ');
   b.balanceSatang??=0;b.employees??=0;b.branches??=1;b.stock??=100;b.marketing??=0;
   const spend=(amount:number)=>{if(b.balanceSatang!<amount)return false;b.balanceSatang!-=amount;return true;};
   if(cmd.action==='HIRE_STAFF'){if(b.employees>=30||b.balanceSatang<1200000)return fail('INVALID_STATE','เงินหมุนเวียนไม่พอจ้างพนักงาน');b.employees++;message='จ้างพนักงานเพิ่ม';}
   if(cmd.action==='FIRE_STAFF'){if(b.employees<=0)return fail('INVALID_STATE','ไม่มีพนักงาน');b.employees--;message='ลดจำนวนพนักงาน';}
   if(cmd.action==='EXPAND_BRANCH'){if(b.branches>=5||!spend(thbToSatang(j.capital)))return fail('INSUFFICIENT_FUNDS','เงินขยายสาขาไม่พอ');b.branches++;message='เปิดสาขาเพิ่ม';}
   if(cmd.action==='BUY_STOCK'){if(b.stock>=1000||!spend(thbToSatang(2000)))return fail('INSUFFICIENT_FUNDS','เงินซื้อวัตถุดิบหรือสินค้าไม่พอ');b.stock+=100;message='เติมสินค้า / วัตถุดิบ';}
   if(cmd.action==='MARKET_BUSINESS'){if(!spend(thbToSatang(3000)))return fail('INSUFFICIENT_FUNDS','เงินการตลาดไม่พอ');b.marketing=Math.min(100,b.marketing+15);message='ลงทุนประชาสัมพันธ์กิจการ';}
   if(cmd.action==='WITHDRAW_PROFIT'||cmd.action==='FUND_BUSINESS'){const amount=thbToSatang(5000),withdraw=cmd.action==='WITHDRAW_PROFIT';if(withdraw?!spend(amount):state.finance.cashSatang<amount)return fail('INSUFFICIENT_FUNDS','เงินไม่พอ');if(!withdraw)b.balanceSatang+=amount;state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'BUSINESS',amountSatang:withdraw?amount:-amount,sourceId:b.businessId,description:withdraw?'ถอนเงินกิจการ':'เติมทุนกิจการ',txSeq:74000+state.revision});message=withdraw?'ถอนเงินกิจการ':'เติมทุนกิจการ';}
   break;
  }
  case 'WORK_HARD':case 'REST':case 'ASK_RAISE':{
   const job=state.player.employment??state.player.govService;if(!job)return fail('INVALID_STATE','ยังไม่มีงานประจำ');
   if(cmd.action==='ASK_RAISE'&&!canRequestRaise(state))return fail('INVALID_STATE','ขอขึ้นเงินเดือนได้หลังทำงานครบปี และเว้นอย่างน้อย 12 เดือน (ไม่รวมสัญญาพิเศษ)');
   if(e.workActionsMonth!==state.simulationMonth){e.workActionsMonth=state.simulationMonth;e.workActions=[];}
   if(e.workActions?.includes(cmd.action))return fail('MONTHLY_LIMIT_REACHED','ทำรายการนี้แล้วในรอบนี้');
   if(cmd.action==='REST'&&paidLeave(state).remaining<2)return fail('MONTHLY_LIMIT_REACHED','วันลาพักผ่อนคงเหลือไม่พอ');
   (e.workActions??=[]).push(cmd.action);
   if(cmd.action==='WORK_HARD'){job.performanceScore=Math.min(100,job.performanceScore+8);message='ตั้งใจทำงาน ผลงานดีขึ้น';}
   else if(cmd.action==='REST'){const leave=paidLeave(state);e.paidLeave={year:leave.year,daysUsed:leave.used+2};state.player.stats.primary.stress.base=Math.max(0,state.player.stats.primary.stress.base-12);state.player.health.fatigue=Math.max(0,state.player.health.fatigue-15);message='ลาพักผ่อน 2 วัน';}
   else{const emp=state.player.employment!;emp.lastRaiseMonth=state.simulationMonth;const def=PRIVATE_CAREERS.find(c=>c.id===emp.careerId);const r=nextRng(state.rngStates.npc);state.rngStates.npc=r.nextState;const cap=def?salaryCeiling(state,def,emp.levelIndex,emp.employerId):emp.monthlySalarySatang;const offer=raiseOffer(emp.performanceScore,state.simulationMonth-emp.startedMonth,emp.monthlySalarySatang,cap);if(r.value<workplaceReviewChance(state,offer.chance)){const old=emp.monthlySalarySatang;emp.monthlySalarySatang=offer.proposedPay;message='ได้รับการปรับเงินเดือนจาก '+formatThb(old)+' เป็น '+formatThb(offer.proposedPay);}else message=offer.chance===0?'ยังไม่ได้รับการปรับเงินเดือน: ผลงานไม่ถึงเกณฑ์หรือถึงเพดานเงินเดือน':'บริษัทปฏิเสธการขอขึ้นเงินเดือน';}
   break;
  }
 }
 if(!message)return fail('INVALID_STATE','คำสั่งไม่ถูกต้อง');
 if(scheduleLoad(state).total>112&&scheduleLoad(state).total>scheduleLoad(current).total)return fail('INVALID_STATE','ตารางชีวิตเต็มเกินกว่าที่จะจัดสรรเวลาได้');
 state.timeline=prependTimeline(state.timeline,{id:'career-action-'+cmd.commandId,month:state.simulationMonth,ageYears:age,type:'CAREER',title:message,detail:''});
 state.revision++;
 return succeed(state,cmd.commandId,message,[{type:'CAREER',message}]);
}

function handleCoreCommand(current:GameState,cmd:Extract<GameCommand,{type:'SET_ROUTINE'|'SET_LIFESTYLE'|'SET_DIET'|'BANK_TRANSFER'}>):CommandResult{
 const s=structuredClone(current),age=getAgeInYears(s.simulationMonth,s.player.birthMonth);
 let message='';
 if(cmd.type==='SET_LIFESTYLE'){if(age<18||!Object.prototype.hasOwnProperty.call(LIFESTYLES,cmd.lifestyle))return fail('INVALID_STATE','เปลี่ยนรูปแบบชีวิตไม่ได้');s.player.lifestyle=cmd.lifestyle;message='เปลี่ยนระดับค่าครองชีพเป็น '+LIFESTYLES[cmd.lifestyle].name;}
 if(cmd.type==='SET_DIET'){if(age<15||!['BALANCED','PROTEIN','GAIN','MAINTAIN','UNSTRUCTURED'].includes(cmd.diet))return fail('INVALID_STATE','ยังไม่สามารถเลือกโภชนาการเอง');ensureCore(s).diet=cmd.diet;message='เปลี่ยนพฤติกรรมการกิน';}
 if(cmd.type==='BANK_TRANSFER'){
  const n=cmd.amountSatang;if(age<15||!Number.isSafeInteger(n)||n<=0||!['DEPOSIT','WITHDRAW'].includes(cmd.direction))return fail('INVALID_STATE','จำนวนเงินหรือสิทธิไม่ถูกต้อง');
  if(cmd.direction==='DEPOSIT'&&s.finance.cashSatang<n||cmd.direction==='WITHDRAW'&&s.finance.bankDepositSatang<n)return fail('INSUFFICIENT_FUNDS','ยอดเงินไม่เพียงพอ');
  const deposit=cmd.direction==='DEPOSIT';s.finance.bankDepositSatang+=deposit?n:-n;
  s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'INTEREST',amountSatang:deposit?-n:n,sourceId:'bank.transfer',description:deposit?'ฝากเงิน':'ถอนเงิน',txSeq:40000+s.revision});
  message=deposit?'ฝากเงินสำเร็จ':'ถอนเงินสำเร็จ';
 }
 if(cmd.type==='SET_ROUTINE'){
  const a=ACTIVITIES.find(a=>a.id===cmd.activityId);if(!a)return fail('NOT_FOUND','ไม่พบกิจกรรม');
  const routines=s.player.routines??(s.player.routines={});
  if(cmd.days===0){delete routines[a.id];message='หยุดกิจกรรมประจำ '+a.nameTh;}
  else{
   if(!a.skillXp&&a.category!=='SPORTS'&&!['act.skincare','act.sunscreen','act.meditation'].includes(a.id))return fail('INVALID_STATE','กิจกรรมนี้ทำเป็นประจำไม่ได้');
   if(age<a.minAgeYears||age>a.maxAgeYears||!Number.isInteger(cmd.days)||cmd.days<1||cmd.days>7||(!careRoutine(a.id)&&![30,60,90,120].includes(cmd.minutes)))return fail('INVALID_STATE','ช่วงวัยหรือตารางไม่เหมาะสม');
   const cost=routineMonthlyCost(s,a,cmd.days);
   const familyPaid=age<18&&cost>0;
   const marker='routine-request:'+a.id+':'+Math.floor((s.simulationMonth-s.player.birthMonth)/12);
   if(familyPaid&&s.triggeredUniqueEvents.includes(marker))return fail('INVALID_STATE','ปีนี้ผู้ปกครองปฏิเสธแล้ว');
   if(familyPaid&&!parentSupports(s,cost,true)){s.triggeredUniqueEvents.push(marker);logActivity(s,cmd.commandId,'ขอสมัครกิจกรรมประจำ '+a.nameTh,'ผู้ปกครองไม่อนุมัติค่าเรียนประจำ');s.revision++;return succeed(s,cmd.commandId,'ผู้ปกครองไม่อนุมัติค่าเรียนประจำ',[{type:'ACTIVITY',message:'ผู้ปกครองไม่อนุมัติค่าเรียนประจำ'}]);}
   if(!familyPaid&&s.finance.cashSatang<cost)return fail('INSUFFICIENT_FUNDS','เงินไม่พอสำหรับค่าเรียนเดือนแรก');
   routines[a.id]={activityId:a.id,days:cmd.days,minutes:routineMinutes(a.id,cmd.minutes),familyPaid,startedMonth:s.simulationMonth};
   if(scheduleLoad(s).total>112)return fail('INVALID_STATE','ตารางชีวิตแน่นเกินไป');
   message=(ownsInstrumentFor(s,a.id)?'ตั้งซ้อมเองประจำ ':'สมัครกิจกรรมประจำ ')+a.nameTh;
  }
 }
 if(!message)return fail('INVALID_STATE','คำสั่งไม่ถูกต้อง');
 s.timeline=prependTimeline(s.timeline,{id:'core-'+cmd.commandId,month:s.simulationMonth,ageYears:age,type:'LIFE',title:message,detail:''});
 s.revision++;return succeed(s,cmd.commandId,message,[{type:'LIFE',message}]);
}

function tradeAsset(current:GameState,cmd:Extract<GameCommand,{type:'ASSET_TRADE'|'MARKET_TRADE'}>):CommandResult{
 const s=structuredClone(current),age=getAgeInYears(s.simulationMonth,s.player.birthMonth);let name:string,amount:number;
 if(cmd.action!=='BUY'&&cmd.action!=='SELL')return fail('INVALID_STATE','คำสั่งไม่ถูกต้อง');
 if(cmd.type==='MARKET_TRADE'){
  const a=MARKET.find(x=>x.id===cmd.targetId),n=cmd.units;if(!a||age<18||!Number.isSafeInteger(n)||n<1)return fail('INVALID_STATE','จำนวนหรืออายุไม่ถูกต้อง');
  if(s.finance.market?.[a.id]?.bankrupt)return fail('INVALID_STATE','หลักทรัพย์ถูกเพิกถอนแล้ว');
  const value=marketPrice(s,a.id)*n;if(!Number.isSafeInteger(value))return fail('INVALID_STATE','มูลค่าเกินกำหนด');
  const h=s.finance.holdings??(s.finance.holdings={}),owned=h[a.id]??0;
  if(cmd.action==='BUY'&&s.finance.cashSatang<value)return fail('INSUFFICIENT_FUNDS','เงินไม่พอ');
  if(cmd.action==='SELL'&&owned<n)return fail('INVALID_STATE','หน่วยลงทุนไม่พอ');
  if(a.type==='stocks'){const costs=s.finance.stockCost??(s.finance.stockCost={});const entry=costs[a.id]??{costSatang:owned*marketPrice(s,a.id),realizedSatang:0,estimated:owned>0};if(cmd.action==='BUY'){if(!Number.isSafeInteger(entry.costSatang+value))return fail('INVALID_STATE','ต้นทุนเกินกำหนด');entry.costSatang+=value;}else{const soldCost=n===owned?entry.costSatang:Math.round(entry.costSatang*n/owned);entry.costSatang-=soldCost;entry.realizedSatang+=value-soldCost;if(!Number.isSafeInteger(entry.realizedSatang))return fail('INVALID_STATE','กำไรเกินกำหนด');}costs[a.id]=entry;}
  amount=cmd.action==='BUY'?-value:value;h[a.id]=owned+(cmd.action==='BUY'?n:-n);name=a.name;
 }else if(cmd.action==='BUY'){
  const a=findAssetOffer(s,cmd.targetId);if(!a)return fail('NOT_FOUND','ไม่พบทรัพย์สิน');
  if(age<a.minAge)return fail('AGE_REQUIREMENT_NOT_MET','อายุไม่ถึงเกณฑ์');
  if(s.finance.cashSatang<a.priceSatang)return fail('INSUFFICIENT_FUNDS','เงินไม่พอ');
  acquireAsset(s,a,'asset-'+s.revision+'-'+a.id,'PURCHASE');name=a.name;amount=-a.priceSatang;
 }else{
  const a=s.finance.assets?.find(x=>x.id===cmd.targetId);if(!a)return fail('NOT_FOUND','ไม่พบทรัพย์สิน');
  if(s.finance.loans.some(l=>l.collateralAssetId===a.id&&l.principalRemainingSatang>0))return fail('INVALID_STATE','ยังมีสินเชื่อคงค้าง');
  if(s.finance.housing?.assetId===a.id)s.finance.housing={mode:'RENT',rentType:'ROOM'};
  name=a.name;amount=Math.floor(a.valueSatang*.95);s.finance.assets=s.finance.assets!.filter(x=>x.id!==a.id);
 }
 const msg=(cmd.action==='BUY'?'ซื้อ ':'ขาย ')+name+' '+formatThb(Math.abs(amount));
 s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ASSET',amountSatang:amount,sourceId:cmd.targetId,description:msg,txSeq:50000+s.revision});
 s.timeline=prependTimeline(s.timeline,{id:'trade-'+cmd.commandId,month:s.simulationMonth,ageYears:age,type:'FINANCE',title:msg,detail:''});s.revision++;return succeed(s,cmd.commandId,msg,[{type:'FINANCE',message:msg}]);
}

function setBusinessPrice(s:GameState,id?:string){const b=s.player.careerExtras?.business,n=Number(id);if(!b||![.8,.9,1,1.1,1.2,1.3].includes(n))return {ok:false,message:'ไม่พบกิจการหรือระดับราคาไม่ถูกต้อง'};b.priceFactor=n;return {ok:true,message:'ปรับราคาขายเป็น '+Math.round(n*100)+'% ของราคาฐาน'};}
