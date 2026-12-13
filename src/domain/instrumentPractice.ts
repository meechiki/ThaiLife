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
 return ownsInstrumentFor(s,activity.id)?0:activity.costSatang;
}
