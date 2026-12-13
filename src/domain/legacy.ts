import type {GameState,RelationshipEdge} from './types.ts';
import {createNewHardcoreLife} from './characterGen.ts';
import {THAI_PROVINCES} from '../content/provinces.ts';
import {assetTotal} from './assetInventory.ts';
import {getAgeInYears} from './time.ts';
export function continueChild(old:GameState,id:string):GameState|null{
 if(old.phase!=='DECEASED')return null;const child=old.social.relationships.find(r=>r.personId===id&&r.relation==='CHILD'&&r.alive);if(!child)return null;
 const age=Math.floor(child.ageMonths/12),n=createNewHardcoreLife({seed:old.seed+':generation:'+id,provinces:THAI_PROVINCES,startingAgeYears:age});
 const heirs=old.social.relationships.filter(r=>r.relation==='CHILD'&&r.alive),net=Math.max(0,old.finance.cashSatang+old.finance.bankDepositSatang+assetTotal(old)-old.finance.loans.reduce((x,l)=>x+l.principalRemainingSatang,0)),inherit=Math.floor(net/Math.max(1,heirs.length));
 n.worldId=old.worldId;n.simulationMonth=old.simulationMonth;n.player.birthMonth=old.simulationMonth-child.ageMonths;n.world={...old.world};n.revision=old.revision+1;
 n.player.identity.firstName=child.name;n.player.identity.lastName=old.player.identity.lastName;n.player.identity.gender=child.gender??n.player.identity.gender;n.player.identity.currentProvinceId=old.player.identity.currentProvinceId;n.player.identity.birthProvinceId=old.player.identity.currentProvinceId;
 const deceased:RelationshipEdge={personId:'ancestor-'+old.playerId+'-'+old.revision,name:old.player.identity.firstName+' '+old.player.identity.lastName,relation:old.player.identity.gender==='FEMALE'?'MOTHER':'FATHER',ageMonths:old.simulationMonth-old.player.birthMonth,alive:false,affinity:child.affinity,memories:['ครอบครัวรุ่นก่อน'],gender:old.player.identity.gender};
 const otherParent=old.social.relationships.find(r=>r.personId===child.parentId)??old.social.relationships.find(r=>r.relation==='SPOUSE');
 const others:RelationshipEdge[]=old.social.relationships.filter(r=>r.personId!==id&&(r.relation==='CHILD'||r.personId===otherParent?.personId)).map(r=>({...structuredClone(r),relation:r.relation==='CHILD'?'SIBLING':deceased.relation==='MOTHER'?'FATHER':'MOTHER',caregiver:false}));
 const known:RelationshipEdge[]=old.social.relationships.filter(r=>['FATHER','MOTHER','SIBLING','GRANDCHILD'].includes(r.relation)).map(r=>({...structuredClone(r),relation:r.relation==='GRANDCHILD'&&r.parentId===id?'CHILD':'RELATIVE',kinship:r.relation==='FATHER'?(deceased.relation==='FATHER'?'PATERNAL_GRANDFATHER':'MATERNAL_GRANDFATHER'):r.relation==='MOTHER'?(deceased.relation==='FATHER'?'PATERNAL_GRANDMOTHER':'MATERNAL_GRANDMOTHER'):r.relation==='SIBLING'?'AUNT_UNCLE':r.parentId===id?undefined:'NIECE_NEPHEW',caregiver:false}));
 deceased.familyParentIds=known.filter(r=>r.kinship?.includes('GRAND')).map(r=>r.personId);
 const relatives=[deceased,...others,...known];const allowed=new Set([...relatives.map(r=>r.personId),n.playerId]);
 const remap=(x:string)=>x===old.playerId?deceased.personId:x===id?n.playerId:x;
 for(const r of relatives){r.familyParentIds=r.familyParentIds?.map(remap).filter(x=>allowed.has(x));r.parentId=r.parentId?remap(r.parentId):undefined;if(r.parentId&&!allowed.has(r.parentId))r.parentId=undefined;if(r.familyPartnerId&&!allowed.has(r.familyPartnerId))r.familyPartnerId=undefined;}
 n.social={relationships:relatives,familyTreeVersion:1};n.finance.cashSatang=inherit;n.finance.bankDepositSatang=0;n.finance.assets=[];n.finance.holdings={};n.finance.market=structuredClone(old.finance.market??{});n.finance.ledger=[{transactionId:'inherit-'+old.revision,month:n.simulationMonth,category:'INITIAL',amountSatang:inherit,balanceAfterSatang:inherit,sourceId:'legacy',description:'ส่วนแบ่งมรดกสุทธิหลังชำระหนี้'}];n.finance.taxYearSummary.buddhistYear=2569+Math.floor(n.simulationMonth/12);
 n.ancestors=[...(old.ancestors??[]),{name:deceased.name,age:getAgeInYears(old.simulationMonth,old.player.birthMonth),timeline:old.timeline}];n.timeline=[{id:'legacy-'+old.revision,month:n.simulationMonth,ageYears:age,type:'LIFE',title:'สานต่อชีวิตรุ่นลูก',detail:'ได้รับมรดกสุทธิส่วนแบ่งจากครอบครัว'}];return n;
}
