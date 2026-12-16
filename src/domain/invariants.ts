import {lifestyleEffect} from './lifestyle.ts';
import type { GameState, PrimaryStatKey, SecondaryStatKey } from './types.ts';

export function getEffectiveStat(
  state: GameState,
  key: PrimaryStatKey | SecondaryStatKey
): number {
  const p = state.player.stats.primary[key as PrimaryStatKey];
  if (p) {const raw=clampStat(p.base+p.modifier),adjusted=clampStat(raw+lifestyleEffect(state,key));return key==='health'?raw===0?0:Math.max(1,adjusted):adjusted;}
  const s = state.player.stats.secondary[key as SecondaryStatKey];
  if (s) return clampStat(s.base + s.modifier);
  return 0;
}

export function clampStat(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function verifyStateInvariants(state: GameState): string[] {
  const errors: string[] = [];

  const ids=state.social.relationships.map(r=>r.personId);
  if(new Set(ids).size!==ids.length)errors.push('Duplicate NPC ID');
  if(state.social.relationships.some(r=>!Number.isSafeInteger(r.ageMonths)||r.ageMonths<0))errors.push('Invalid NPC age');
  const household = state.social.household;
  if (household && [household.cashSatang,household.debtSatang,household.monthlyIncomeSatang,household.monthlyExpensesSatang].some(v => !Number.isSafeInteger(v) || v < 0)) errors.push('Invalid household finances');

  for(const r of state.social.relationships){const f=r.personalFinance;if(!f)continue;
    if([r.savingsSatang??0,f.monthlyExpensesSatang,f.debtSatang,f.householdContributionSatang,f.playerContributionSatang,...f.assets.map(a=>a.valueSatang),...f.loans.flatMap(l=>[l.principalSatang,l.paymentSatang,l.missed])].some(v=>!Number.isSafeInteger(v)||v<0))errors.push('Invalid NPC finances: '+r.personId);
    if(f.playerLoan&&(!Number.isSafeInteger(f.playerLoan.principalSatang)||f.playerLoan.principalSatang<0||f.playerLoan.principalSatang>f.playerLoan.originalSatang))errors.push('Invalid NPC social loan: '+r.personId);
    if(f.loans.some(l=>!f.assets.some(a=>a.id===l.assetId)))errors.push('Invalid NPC loan collateral: '+r.personId);
  }
  const members=new Set<string>();
  for(const h of Object.values(state.social.independentHouseholds??{})){if([h.cashSatang,h.debtSatang,h.incomeSatang,h.expenseSatang].some(v=>!Number.isSafeInteger(v)||v<0))errors.push('Invalid independent household balance: '+h.id);if(h.active)for(const id of h.adultIds){if(members.has(id)||!ids.includes(id))errors.push('Invalid independent household member: '+id);members.add(id);}}
  for(const r of state.social.relationships){if(r.lifeHistory&&r.lifeHistory.length>96)errors.push('NPC history overflow');if(r.dimensions&&Object.values(r.dimensions).some(v=>!Number.isInteger(v)||v<0||v>100))errors.push('Invalid NPC dimensions: '+r.personId);}
  for(const b of Object.values(state.social.npcSocialBonds??{}))if(b.a===b.b||!ids.includes(b.a)||!ids.includes(b.b)||b.affinity < -100||b.affinity>100)errors.push('Invalid NPC social bond');
  if((state.finance.assets??[]).some(a=>!Number.isSafeInteger(a.valueSatang)||a.valueSatang<0))errors.push('Invalid asset value');
  if(Object.values(state.finance.holdings??{}).some(n=>!Number.isSafeInteger(n)||n<0))errors.push('Invalid holdings');
  if(Object.values(state.finance.stockCost??{}).some(x=>!Number.isSafeInteger(x.costSatang)||x.costSatang<0||!Number.isSafeInteger(x.realizedSatang)))errors.push('Invalid stock cost');
  if (!Number.isInteger(state.finance.cashSatang)) {
    errors.push('cashSatang must be an integer');
  }
  if (!Number.isInteger(state.finance.bankDepositSatang)) {
    errors.push('bankDepositSatang must be an integer');
  }
  if (state.finance.ledger.length > 0) {
    const lastEntry = state.finance.ledger[state.finance.ledger.length - 1];
    if (lastEntry.balanceAfterSatang !== state.finance.cashSatang) {
      errors.push(
        `Ledger mismatch: last entry balance (${lastEntry.balanceAfterSatang}) !== cashSatang (${state.finance.cashSatang})`
      );
    }
  }

  for (const [k, v] of Object.entries(state.player.stats.primary)) {
    if (!Number.isFinite(v.base) || !Number.isFinite(v.modifier)) {
      errors.push(`Non-finite primary stat: ${k}`);
    }
  }

  if (state.player.deceasedAtMonth !== undefined && state.phase !== 'DECEASED') {
    errors.push('Deceased player must have phase === DECEASED');
  }

  if (state.simulationMonth < state.player.birthMonth) {
    errors.push('simulationMonth cannot be earlier than birthMonth');
  }

  return errors;
}

export function computeSimpleStateHash(state: GameState): string {
  const canonical = JSON.stringify({
    worldId: state.worldId,
    world:state.world,
    social:state.social,
    simulationMonth: state.simulationMonth,
    phase: state.phase,
    rngStates: state.rngStates,
    cashSatang: state.finance.cashSatang,
    bankDepositSatang: state.finance.bankDepositSatang,
    ancestors:state.ancestors,creator:state.player.creator,celebrity:state.player.celebrity,pregnancy:state.player.pregnancy,datingPreference:state.player.datingPreference,housing:state.finance.housing,favorites:state.player.favoriteActivities,achievements:state.player.achievements,
    loans:state.finance.loans,pendingEvents:state.pendingEvents,
    assets:state.finance.assets,holdings:state.finance.holdings,stockCost:state.finance.stockCost,market:state.finance.market,
    primaryStats: state.player.stats.primary,
    skills: state.player.skills,
    completedDegrees: state.player.education.completedDegreeIds,
    employment: state.player.employment,
    specialSkills:state.player.specialSkills,specialFame:state.player.specialFame,entertainment:state.player.entertainment,specialOffers:state.player.specialOffers,clubExperience:state.player.clubExperience,universityClubExperience:state.player.universityClubExperience,specialNextSigningMonth:state.player.specialNextSigningMonth,
    careerExtras: state.player.careerExtras,
    careerMilestones:state.player.careerMilestones,nationalTeam:state.player.nationalTeam,govGeneralPassed:state.player.govGeneralPassed,govExamStage:state.player.govExamStage,leagueImpact:state.player.leagueImpact,leagueHistory:state.player.leagueHistory,leagueMoves:state.player.leagueMoves,
    core:state.player.core,routines:state.player.routines,annualActivityCounts:state.player.annualActivityCounts,annualHomePractice:state.player.annualHomePractice,lifestyle:state.player.lifestyle,lifestyleEffects:state.player.lifestyleEffects,
    govService: state.player.govService,
    pendingEventIds: state.pendingEvents.map((e) => e.eventId),
  });
  let hash = 5381;
  for (let i = 0; i < canonical.length; i++) {
    hash = ((hash << 5) + hash + canonical.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}
