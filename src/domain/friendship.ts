import type {GameState,RelationshipEdge} from './types.ts';
import {getAgeInYears} from './time.ts';
export function isPeer(r:RelationshipEdge){return ['FRIEND','COLLEAGUE'].includes(r.relation)&&!['TEACHER','BOSS'].includes(r.contextRole??'');}
export function isAcquaintance(r:RelationshipEdge){return r.alive&&['FRIEND','COLLEAGUE'].includes(r.relation)&&!r.friendshipConfirmed;}
export function isPersonalContact(r:RelationshipEdge){return !r.alive||!isAcquaintance(r);}
export function mayAskDate(s:GameState,r:RelationshipEdge){const age=getAgeInYears(s.simulationMonth,s.player.birthMonth);return r.alive&&isPeer(r)&&age>=12&&r.ageMonths>=144&&(age>=18?r.ageMonths>=216:r.ageMonths<216)&&!s.social.relationships.some(p=>p.alive&&['PARTNER','SPOUSE'].includes(p.relation));}
export function requestKey(action:string,r:RelationshipEdge){return 'social.request:'+action+':'+r.personId;}
