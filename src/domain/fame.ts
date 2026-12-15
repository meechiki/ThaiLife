import type {GameState} from './types.ts';
export function fameSources(state:GameState){
 const careerFame=Math.max(0,...Object.values(state.player.specialFame??{}));
 const followers=Math.max(0,...Object.values(state.player.creator??{}).filter(a=>!a.inactive).map(a=>a.followers));
 const creatorFame=100*Math.min(1,Math.pow(followers/5000000,.25));
 const businessFame=Math.min(55,Math.max(0,((state.player.careerExtras?.business?.branches??1)-1)*4+Math.log10(Math.max(1,state.player.careerExtras?.business?.revenueSatang??0))*2-8));
 return {careerFame,followers,creatorFame,businessFame};
}
export function fameSummary(state:GameState){
 const {careerFame,followers,creatorFame,businessFame}=fameSources(state);
 const profile=state.player.celebrity;
 const fame=Math.min(100,Math.max(0,careerFame,creatorFame,businessFame,profile?.fame??0,state.player.employment?.specialContract?10:0));
 const tier=fame<10?'บุคคลทั่วไป':fame<25?'เริ่มเป็นที่รู้จัก':fame<45?'คนดังเฉพาะกลุ่ม':fame<65?'คนดังระดับประเทศ':fame<85?'ซูเปอร์สตาร์':'คนดังระดับสูงสุด';
 const publicImage=profile?.publicImage??50,credibility=profile?.credibility??50,notoriety=profile?.notoriety??0;
 const sentiment=notoriety>=60||publicImage<30?'ชื่อเสียงด้านลบ':publicImage>=70&&credibility>=65?'ภาพลักษณ์ดีมาก':'ภาพลักษณ์ผสม';
 return {fame,followers,tier,publicImage,credibility,notoriety,sentiment};
}
