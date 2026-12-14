import {AGE} from '../domain/ageGates.ts';
import type {GameState} from '../domain/types.ts';
import {getAgeInYears} from '../domain/time.ts';
import {GOV_EXAMS} from '../content/government.ts';
import {COMPETITIVE_SPORTS} from '../domain/performanceLife.ts';
import {assetOffers,GENERAL,SPECIAL,PROPERTY} from '../domain/assetInventory.ts';
import {ACTIVITIES} from '../content/activities.ts';
import {visibleLicenses} from '../domain/profession.ts';
// UI discovery rules. Engine remains authoritative for eligibility.
export const lifeAge=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
export function careerVisible(s:GameState,id:string){const a=lifeAge(s),p=s.player,e=p.careerExtras;switch(id){
 case 'education':return a>=AGE.school||!!p.education.currentEnrollment||p.education.transcripts.length>0;
 case 'freelance':return a>=AGE.partTime||!!e?.freelance;
 case 'parttime':return a>=AGE.partTime||!!e?.partTime;
 case 'occupation':return a>=12||!!p.employment||!!p.govService||GOV_EXAMS.some(x=>a>=x.minAgeYears&&a<=x.maxAgeYears);
 case 'business':return a>=AGE.adult||!!e?.business;
 case 'internship':return !!e?.internship||(a>=17&&!!p.education.currentEnrollment);
 case 'licenses':return a>=18||!!p.licenses?.length;
 case 'history':return p.workHistory.length>0;
 default:return false;}}
export function jobVisible(s:GameState,id:string){const a=lifeAge(s);return id==='current'?!!(s.player.employment||s.player.govService):id==='special'?a>=12:(id==='private'||id==='state')?a>=18:id==='government'?GOV_EXAMS.some(x=>a>=x.minAgeYears&&a<=x.maxAgeYears):false;}
export function peopleVisible(s:GameState,id:string){const a=lifeAge(s);return id==='relationships'||id==='social'&&(a>=AGE.creator||!!Object.keys(s.player.creator??{}).length)||id==='dating'&&a>=15||id==='tinder'&&a>=AGE.adult;}
export function assetVisible(s:GameState,id:string){const a=lifeAge(s),f=s.finance,owned=(f.assets??[]);switch(id){
 case 'finance':return true;
 case 'invest':return a>=15||f.bankDepositSatang>0||Object.values(f.holdings??{}).some(n=>n>0);
 case 'insurance':return a>=18||!!f.insurance?.health||!!f.insurance?.vehicleIds?.length||!!f.insurance?.propertyIds?.length;
 case 'property':return a>=AGE.credit||owned.some(x=>PROPERTY.includes(x.kind));
 case 'vehicles':return a>=6||owned.some(x=>[...GENERAL,...SPECIAL].includes(x.kind));
 case 'valuables':return a>=6||owned.some(x=>x.kind==='VALUABLE');
 default:return false;}}
export function investmentVisible(s:GameState,id:string){return id==='bank'?lifeAge(s)>=15||s.finance.bankDepositSatang>0:lifeAge(s)>=18;}
export function availableAssetOffers(s:GameState){return assetOffers(s).filter(x=>lifeAge(s)>=x.minAge);}
export function activityGroupVisible(s:GameState,id:string){
 const age=lifeAge(s);
 if(id==='PETS')return age>=6;
 if(id==='SHOP')return age>=6||availableAssetOffers(s).length>0;
 if(id==='PLANNER')return age>=5||Object.values(s.player.routines??{}).some(r=>r.days>0);
 if(id==='TRAVEL')return age>=18;
 if(id==='LICENSES')return visibleLicenses(s).length>0;
 if(id==='COMPETITIONS')return performanceVisible(s);
 if(id==='PERFORMANCES')return performanceVisible(s,true);
 const activities=ACTIVITIES.filter(a=>a.category!=='WORK'&&age>=a.minAgeYears&&age<=a.maxAgeYears);
 return activities.some(a=>id==='FAVORITES'?(s.player.favoriteActivities??[]).includes(a.id):id==='LEARN'?['EDUCATION','SKILL'].includes(a.category):id==='MUSIC'?['skill.drums','skill.guitar','skill.bass','skill.singing','skill.piano','skill.violin'].includes(a.skillXp?.skillId??''):id==='ART'?a.category==='MUSIC_ART'&&!['skill.drums','skill.guitar','skill.bass','skill.singing','skill.piano','skill.violin'].includes(a.skillXp?.skillId??''):a.category===id);
}
export function performanceVisible(s:GameState,music=false){const a=lifeAge(s);const keys=music?['skill.guitar','skill.drums','skill.bass','skill.singing','skill.piano','skill.violin','skill.communication']:COMPETITIVE_SPORTS;return a>=(music?15:7)&&(!music?a<=70:true)&&keys.some(id=>(s.player.skills[id]?.xp??0)>0);}
