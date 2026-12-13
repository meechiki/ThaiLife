import type {GameState,PendingEventInstance} from './types.ts';
type Preview=NonNullable<PendingEventInstance['milestonePreview']>;
export function queueCareerMilestone(s:GameState,key:string,title:string,description:string,kind:Preview['kind'],rows:Preview['rows']){
 const id='career-milestone:'+key+':'+s.simulationMonth;
 if(s.triggeredUniqueEvents.includes(id))return;
 s.triggeredUniqueEvents.push(id);
 (s.player.careerMilestones??=[]).push({eventId:'evt.career-milestone-'+kind,eventInstanceId:id,triggeredMonth:s.simulationMonth,title,description,milestonePreview:{kind,rows},choices:[{id:'continue',label:'ยินดีด้วย! ดำเนินชีวิตต่อ',effects:{logText:'รับทราบความสำเร็จ'}}]});
}
export function nextCareerMilestone(s:GameState,remainingYearTicksAfter=0):PendingEventInstance|undefined{const e=s.player.careerMilestones?.shift();return e?{...e,remainingYearTicksAfter}:undefined;}
export function openCareerMilestone(s:GameState){if(s.phase!=='ACTIVE'||s.pendingEvents.length)return;const e=nextCareerMilestone(s);if(e){s.pendingEvents=[e];s.phase='AWAITING_EVENT';}}
