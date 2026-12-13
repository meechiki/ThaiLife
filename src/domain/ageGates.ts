import type {GameState,GameCommand} from './types.ts';
import {getAgeInYears} from './time.ts';
import {ACTIVITIES} from '../content/activities.ts';
import {EDUCATION_PROGRAMS} from '../content/education.ts';
import {GOV_EXAMS} from '../content/government.ts';
import {PART_TIME,FREELANCE} from '../content/careerExtras.ts';
import {findAssetOffer} from './assetInventory.ts';
export const AGE={school:3,social:6,dating:12,creator:13,partTime:15,internship:17,adult:18,credit:20,retirement:55} as const;
const lifeMinimum:Record<string,number>={GIFT_ASSET:6,COMPLIMENT:3,ARGUE:3,PRANK:6,RUMOR:6,SPEND_TIME:6,GIFT:6,GIVE_MONEY:15,MOVIE:6,ANNIVERSARY:12,COUNSEL:18,ASK_BIKE:6,ALL_TIME:3,SCHOOL_PEOPLE:3,STUDY:3,SKIP:3,CLUB:6,CLUB_PRACTICE:6,CLUB_TRIAL:6,LEAVE_CLUB:6,COMPETE:6,NURSE:3,DROPOUT:15,TUITION_SELF:18,WORK_PEOPLE:18,HOURS:18,HR:18,RETIRE:55,CAREER_PRACTICE:18,INTERVIEW_PREP:18,TRANSPORT:6,VEHICLE_USE:18,LEGAL_COUNSEL:18,INSURE_HEALTH:18,INSURE_ASSET:18,MEDICAL_CARE:18,TRIP:18,DEBT_REFINANCE:20,DEBT_PAY:18,DATING_PREF:15,DATING_APP:18,COHABIT:18,COHABIT_END:18,INTIMACY:18,PLAN_BABY:20,CHILD_SUPPORT:18,CHILD_CUSTODY:18,BUSINESS_PRICE:18,HOME_SHELTER:18,HOME_FAMILY:18,HOME_RENT:18,HOME_OWN:18,RENT_OUT:18,STOP_RENT:18,PET_TRAIN:6,PET_COMPETE:12,SPORT_BELT:7,SPORT_COMPETE:7,SHOW:15,RECORDING:15,AUDITION:15};
export function commandAgeRange(s:GameState,c:GameCommand):{min:number;max?:number}{
 switch(c.type){
 case 'APPLY_ACTIVITY':case 'SET_ROUTINE':{if(c.type==='SET_ROUTINE'&&c.days===0)return {min:0};const a=ACTIVITIES.find(a=>a.id===c.activityId);return {min:a?.minAgeYears??0,max:a?.maxAgeYears};}
 case 'ENROLL_EDUCATION':{const a=EDUCATION_PROGRAMS.find(a=>a.id===c.programId);return {min:a?.minAgeYears??3,max:a?.maxAgeYears};}
 case 'TAKE_GOV_EXAM':{const a=GOV_EXAMS.find(a=>a.id===c.examId);return {min:a?.minAgeYears??18,max:a?.maxAgeYears};}
 case 'FINANCE_ASSET':return {min:20};
 case 'MOVE_PROVINCE':case 'MARKET_TRADE':case 'SET_LIFESTYLE':case 'APPLY_JOB':case 'RESIGN_JOB':return {min:18};
 case 'SET_DIET':case 'BANK_TRANSFER':return {min:15};
 case 'ASSET_TRADE':{if(c.action==='BUY')return {min:findAssetOffer(s,c.targetId)?.minAge??6};const a=s.finance.assets?.find(a=>a.id===c.targetId);return {min:a&&['BICYCLE','VALUABLE'].includes(a.kind)?6:18};}
 case 'CREATOR_ACTION':return {min:c.action==='SPONSOR'?18:13};
 case 'SOCIAL_ACTION':return {min:c.action==='DATE'||c.action==='BREAKUP'?12:c.action==='MARRY'?18:c.action==='CHILD'?20:6,max:c.action==='CHILD'?60:undefined};
 case 'INTERACT_RELATIONSHIP':return {min:c.action==='TALK'||c.action==='PLAY'?0:c.action==='APOLOGIZE'?3:6};
 case 'CAREER_ACTION':return {min:c.action==='START_PARTTIME'?PART_TIME.find(a=>a.id===c.targetId)?.minAge??15:c.action==='ACCEPT_FREELANCE'||c.action==='ACCEPT_RECURRING'?FREELANCE.find(a=>a.id===c.targetId)?.minAge??15:['QUIT_PARTTIME','CANCEL_FREELANCE'].includes(c.action)?15:['START_INTERNSHIP','QUIT_INTERNSHIP'].includes(c.action)?17:18};
 case 'LIFE_ACTION':return {min:lifeMinimum[c.action]??(c.action==='SPECIAL_TRAIN'?12:(c.action.startsWith('SPECIAL_')||c.action.startsWith('ENT_')||c.action.startsWith('GOV_'))?18:c.action.startsWith('PET_')?6:0),max:c.action==='ASK_BIKE'?17:undefined};
 case 'ADVANCE_MONTH':case 'ADVANCE_YEAR':case 'ADVANCE_TIME':case 'RESOLVE_EVENT_CHOICE':case 'CONTINUE_CHILD':return {min:0};
 }
}
export function commandAgeAllowed(s:GameState,c:GameCommand){const age=getAgeInYears(s.simulationMonth,s.player.birthMonth),range=commandAgeRange(s,c);return age>=range.min&&(range.max===undefined||age<=range.max);}
