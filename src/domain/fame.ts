import type {GameState} from './types.ts';
export function fameSummary(state:GameState){
 const careerFame=Math.max(0,...Object.values(state.player.specialFame??{}));
 const followers=Math.max(0,...Object.values(state.player.creator??{}).filter(a=>!a.inactive).map(a=>a.followers));
 const creatorFame=100*Math.min(1,Math.pow(followers/5000000,.25));
 const fame=Math.min(100,Math.max(0,careerFame,creatorFame,state.player.employment?.specialContract?10:0));
 const tier=fame<10?'บุคคลทั่วไป':fame<25?'เริ่มเป็นที่รู้จัก':fame<45?'คนดังเฉพาะกลุ่ม':fame<65?'คนดังระดับประเทศ':fame<85?'ซูเปอร์สตาร์':'คนดังระดับสูงสุด';
 return {fame,followers,tier};
}
