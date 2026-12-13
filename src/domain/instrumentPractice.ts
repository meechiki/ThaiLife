import {indexedCost} from './macroEconomy.ts';
import type {GameState} from './types.ts';

// Offer IDs represent physical instruments. Ownership survives save/load and gifts.
const INSTRUMENT_FOR_ACTIVITY:Readonly<Record<string,readonly string[]>>={
 'act.play_music':['instrument-guitar-f310'],
 'act.bass':['instrument-bass-trbx174'],
 'act.drums':['instrument-drums-dtx452k'],
 'act.piano':['instrument-keyboard-psr-e383','instrument-piano-p145'],
 'act.violin':['instrument-violin-v3ska'],
};
export function ownsInstrumentFor(s:GameState,activityId:string){
 const ids=INSTRUMENT_FOR_ACTIVITY[activityId];
 return !!ids&&s.finance.assets?.some(a=>ids.includes(a.offerId))===true;
}
export function activitySessionCost(s:GameState,activity:{id:string;costSatang:number}){
 return ownsInstrumentFor(s,activity.id)?0:indexedCost(s,activity.costSatang,'service');
}

// Shared annual budget for free manual sessions and free recurring practice.
// Further practice remains possible for fun but grants no mechanical benefits.
export const HOME_PRACTICE_ANNUAL_XP=600;
export function homePracticeRemaining(s:GameState,activityId:string){
 const year=Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 const used=s.player.annualHomePractice?.year===year?(s.player.annualHomePractice.usedXp[activityId]??0):0;
 return Math.max(0,HOME_PRACTICE_ANNUAL_XP-used);
}
export function takeHomePracticeXp(s:GameState,activityId:string,requested:number){
 const allowed=Math.min(Math.max(0,Math.floor(requested)),homePracticeRemaining(s,activityId));
 if(allowed<=0)return 0;
 const year=Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 if(s.player.annualHomePractice?.year!==year)s.player.annualHomePractice={year,usedXp:{}};
 const used=s.player.annualHomePractice.usedXp;
 used[activityId]=(used[activityId]??0)+allowed;
 return allowed;
}
