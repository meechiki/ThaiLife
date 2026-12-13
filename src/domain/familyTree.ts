import {liquidateNpcEstate} from './npcFinance.ts';
import type {GameState,RelationshipEdge,Gender} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
import {recordLedgerTransaction,formatThb,thbToSatang} from './money.ts';
type Kin=NonNullable<RelationshipEdge['kinship']>;
const names={MALE:['วิชัย','สมชาย','ธนา','ต้น','ก้อง','ภาคิน','นที','ธีร์'],FEMALE:['มาลี','อรุณี','ศิริพร','ฟ้า','อิง','พลอย','ณดา','ขวัญ'],NON_BINARY:['ต้นน้ำ','ฟ้า','ข้าว','อิน']};
const draw=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':family-tree:'+key)).value;
const n=(s:GameState,key:string,min:number,max:number)=>min+Math.floor(draw(s,key)*(max-min+1));
const clamp=(x:number)=>Math.max(-100,Math.min(100,x));
const playerAge=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const biological=(r:RelationshipEdge)=>r.relation==='FATHER'||r.relation==='MOTHER';
const grandparents:Kin[]=['PATERNAL_GRANDFATHER','PATERNAL_GRANDMOTHER','MATERNAL_GRANDFATHER','MATERNAL_GRANDMOTHER'];
export const kinshipLabel:Record<Kin,string>={PATERNAL_GRANDFATHER:'ปู่',PATERNAL_GRANDMOTHER:'ย่า',MATERNAL_GRANDFATHER:'ตา',MATERNAL_GRANDMOTHER:'ยาย',AUNT_UNCLE:'ลุง / ป้า / น้า / อา',COUSIN:'ลูกพี่ลูกน้อง',STEP_PARENT:'พ่อเลี้ยง / แม่เลี้ยง',SIBLING_SPOUSE:'คู่สมรสของพี่น้อง',NIECE_NEPHEW:'หลาน (ลูกพี่น้อง)'};
export function familyLabel(s:GameState,r:RelationshipEdge){
 if(r.kinship==='STEP_PARENT')return r.gender==='MALE'?'พ่อเลี้ยง':r.gender==='FEMALE'?'แม่เลี้ยง':'ผู้ปกครองใหม่';
 if(r.kinship==='AUNT_UNCLE'){const parent=s.social.relationships.find(p=>biological(p)&&p.familyParentIds?.some(id=>r.familyParentIds?.includes(id)));return parent&&r.ageMonths>parent.ageMonths?(r.gender==='MALE'?'ลุง':'ป้า'):parent?.relation==='FATHER'?'อา':'น้า';}
 if(r.relation==='SIBLING'&&r.familyParentIds?.length===2){const parents=s.social.relationships.filter(biological).map(p=>p.personId);if(r.familyParentIds.some(id=>s.social.relationships.some(p=>p.personId===id&&p.kinship==='STEP_PARENT'))||parents.length===2&&r.familyParentIds.filter(id=>parents.includes(id)).length===1)return 'พี่น้องต่างพ่อแม่';}
 return r.kinship?kinshipLabel[r.kinship]:undefined;
}
const log=(s:GameState,key:string,title:string,detail:string)=>s.timeline.unshift({id:'family-tree-'+s.simulationMonth+'-'+key,month:s.simulationMonth,ageYears:playerAge(s),type:'LIFE',title,detail});
const memory=(r:RelationshipEdge,text:string)=>{r.memories=[text,...r.memories].slice(0,20);};
const find=(s:GameState,id?:string)=>s.social.relationships.find(r=>r.personId===id);
function create(s:GameState,id:string,kinship:Kin|undefined,ageMonths:number,gender:Gender,parents:string[]=[],relation:RelationshipEdge['relation']='RELATIVE',historical=false){
 const prior=find(s,id);if(prior)return prior;
 const years=Math.floor(ageMonths/12),alive=years<115&&(!historical||years<65||draw(s,id+':survival')>Math.min(.98,(years-60)*.019));
 const r:RelationshipEdge={personId:id,name:names[gender][n(s,id+':name',0,names[gender].length-1)],relation,kinship,gender,ageMonths:Math.max(0,ageMonths),affinity:n(s,id+':affinity',45,85),alive,health:years>=65?65:85,memories:[],familyParentIds:parents};
 if(years>=18&&alive){r.monthlyIncomeSatang=thbToSatang(years>=60?n(s,id+':pension',4000,18000):n(s,id+':income',12000,36000));r.occupation=years>=60?'เกษียณ':'พนักงาน / ค้าขาย';r.savingsSatang=thbToSatang(n(s,id+':savings',10000,160000));r.autonomousLife={employment:years>=60?'RETIRED':'EMPLOYED',educationPath:'WORK'};}
 if(!alive){r.monthlyIncomeSatang=0;r.savingsSatang=0;}
 s.social.relationships.push(r);return r;
}
const pairKey=(a:string,b:string)=>JSON.stringify([a,b].sort());
export function familyBond(s:GameState,a:string,b:string){return s.social.familyBonds?.[pairKey(a,b)]??60;}
function bond(s:GameState,a:string,b:string,value:number){if(a!==b)(s.social.familyBonds??={})[pairKey(a,b)]=clamp(value);}
function pair(s:GameState,a:RelationshipEdge,b:RelationshipEdge,since:number){a.familyPartnerId=b.personId;b.familyPartnerId=a.personId;a.familyPartnerSince=since;b.familyPartnerSince=since;bond(s,a.personId,b.personId,75);}
function unlink(s:GameState,a:RelationshipEdge){const b=find(s,a.familyPartnerId);if(b?.familyPartnerId===a.personId)b.familyPartnerId=undefined;a.familyPartnerId=undefined;}
export function syncFamilyLinks(s:GameState){
 const parents=s.social.relationships.filter(biological);
 for(const r of s.social.relationships){
  if(r.relation==='SIBLING'&&!r.familyParentIds)r.familyParentIds=parents.map(p=>p.personId);
  if(r.relation==='CHILD'&&!r.familyParentIds)r.familyParentIds=[s.playerId,...(r.parentId?[r.parentId]:[])];
  if(r.relation==='GRANDCHILD'&&!r.familyParentIds&&r.parentId)r.familyParentIds=[r.parentId];
  for(const id of r.familyParentIds??[]){if(id!==s.playerId&&find(s,id)&&s.social.familyBonds?.[pairKey(id,r.personId)]===undefined)bond(s,id,r.personId,70);}
 }
}
export function ensureFamilyTree(s:GameState){
 if(s.social.familyTreeVersion===1){syncFamilyLinks(s);return;}
 const parents=s.social.relationships.filter(biological);
 for(const p of parents){
  const paternal=p.relation==='FATHER',prefix='kin-'+p.personId;
  const grandIds:string[]=[];
  for(const gender of ['MALE','FEMALE'] as const){
   const role:Kin=paternal?(gender==='MALE'?'PATERNAL_GRANDFATHER':'PATERNAL_GRANDMOTHER'):(gender==='MALE'?'MATERNAL_GRANDFATHER':'MATERNAL_GRANDMOTHER');
   if(draw(s,prefix+':'+gender+':known')<.1)continue;
   const gp=create(s,prefix+'-grand-'+gender,role,p.ageMonths+n(s,prefix+gender+':age',21,34)*12,gender,[],'RELATIVE',true);grandIds.push(gp.personId);
  }
  p.familyParentIds=grandIds;
  if(grandIds.length===2){const a=find(s,grandIds[0])!,b=find(s,grandIds[1])!;if(a.alive&&b.alive)pair(s,a,b,s.simulationMonth);}
  const count=n(s,prefix+':siblings',0,2);
  for(let i=0;i<count;i++){
   const id=prefix+'-aunt-'+i,gender=draw(s,id+':gender')<.5?'MALE':'FEMALE';
   const aunt=create(s,id,'AUNT_UNCLE',Math.max(216,p.ageMonths+n(s,id+':age',-7,8)*12),gender,grandIds,'RELATIVE',true);
   const children=aunt.ageMonths>=288?n(s,id+':children',0,2):0;
   for(let j=0;j<children;j++){const cid=id+'-cousin-'+j,childAge=Math.max(0,Math.min(aunt.ageMonths-216,(playerAge(s)+n(s,cid+':age',-6,6))*12));create(s,cid,'COUSIN',childAge,draw(s,cid+':gender')<.5?'MALE':'FEMALE',[aunt.personId],'RELATIVE',true);}
  }
 }
 if(parents.length===2&&parents.every(p=>p.alive)&&s.social.parentRelationship?.status!=='SEPARATED')pair(s,parents[0],parents[1],s.simulationMonth);
 s.social.familyTreeVersion=1;syncFamilyLinks(s);
}
function makeSiblingFamily(s:GameState){
 for(const r of s.social.relationships.slice().filter(x=>x.alive&&x.relation==='SIBLING')){
  const life=r.autonomousLife;if(!life?.married)continue;
  let spouse=find(s,r.familyPartnerId);
  if(!spouse){const id='kin-'+r.personId+'-spouse';spouse=create(s,id,'SIBLING_SPOUSE',Math.max(216,r.ageMonths+n(s,id+':age',-4,5)*12),r.gender==='FEMALE'?'MALE':'FEMALE');if(spouse.alive)pair(s,r,spouse,s.simulationMonth);}
  if(!spouse.alive)continue;
  const count=Math.min(3,life.children??0);
  for(let i=0;i<count;i++){const id='kin-'+r.personId+'-child-'+i;if(find(s,id))continue;const child=create(s,id,'NIECE_NEPHEW',0,draw(s,id+':gender')<.5?'MALE':'FEMALE',[r.personId,spouse.personId]);child.parentId=r.personId;}
 }
}
function parentMarriage(s:GameState){
 const parents=s.social.relationships.filter(biological),alive=parents.filter(p=>p.alive),rel=s.social.parentRelationship;
 if(alive.length===2&&rel?.status!=='SEPARATED'&&alive.every(p=>!p.familyPartnerId||alive.some(q=>q.personId===p.familyPartnerId))){if(alive[0].familyPartnerId!==alive[1].personId)pair(s,alive[0],alive[1],s.simulationMonth);return;}
 for(const p of alive){
  let spouse=find(s,p.familyPartnerId);
  if(spouse&&(biological(spouse)||!spouse.alive)){unlink(s,p);spouse=undefined;}
  const key=p.personId+':'+Math.floor(s.simulationMonth/12);
  if(!spouse&&p.ageMonths<720&&s.simulationMonth%12===0&&(!rel||s.simulationMonth-rel.changedMonth>=12)&&draw(s,key+':remarry')<.13){
   const id='kin-step-'+p.personId+'-'+s.simulationMonth;spouse=create(s,id,'STEP_PARENT',Math.max(216,p.ageMonths+n(s,id+':age',-6,6)*12),p.gender==='FEMALE'?'MALE':'FEMALE');pair(s,p,spouse,s.simulationMonth);memory(p,'แต่งงานใหม่กับ '+spouse.name);log(s,id,p.name+' แต่งงานใหม่',familyLabel(s,spouse)+' '+spouse.name+' เข้าสู่ครอบครัว');
  }
  if(spouse?.kinship==='STEP_PARENT'&&spouse.alive&&s.simulationMonth%12===0&&s.simulationMonth-(p.familyPartnerSince??s.simulationMonth)>=12&&Math.min(p.ageMonths,spouse.ageMonths)<540&&Math.max(p.ageMonths,spouse.ageMonths)<660&&!s.social.relationships.some(r=>r.relation==='SIBLING'&&r.familyParentIds?.includes(spouse!.personId))&&draw(s,key+':half-sibling')<.18){
   const id='kin-half-'+p.personId+'-'+s.simulationMonth;const child=create(s,id,undefined,0,draw(s,id+':gender')<.5?'MALE':'FEMALE',[p.personId,spouse.personId],'SIBLING');log(s,id,'มีน้องต่างพ่อแม่ชื่อ '+child.name,'สมาชิกใหม่จากครอบครัวของ '+p.name);
  }
 }
}
export function selectCaregiver(s:GameState){
 const current=find(s,s.social.caregiverId);
 const needs=playerAge(s)<18&&!s.social.relationships.some(r=>biological(r)&&r.alive);
 if(!needs){if(current)current.caregiver=false;s.social.caregiverId=undefined;return;}
 if(current?.alive)return;
 if(current)current.caregiver=false;s.social.caregiverId=undefined;
 const options=s.social.relationships.filter(r=>r.alive&&r.ageMonths>=216&&r.ageMonths<900&&r.affinity>=40&&(r.relation==='SIBLING'||r.kinship==='AUNT_UNCLE'||r.kinship==='STEP_PARENT'||(r.kinship&&grandparents.includes(r.kinship)))).sort((a,b)=>b.affinity-a.affinity||a.personId.localeCompare(b.personId));
 const p=options.find(r=>draw(s,r.personId+':caregiver:'+Math.floor(s.simulationMonth/12))<.85);if(!p)return;
 p.caregiver=true;s.social.caregiverId=p.personId;memory(p,'รับหน้าที่ดูแลผู้เล่น');log(s,p.personId+'-care','ญาติรับดูแล '+s.player.identity.firstName,p.name+' รับหน้าที่เป็นผู้ดูแล ไม่ใช่การรับบุตรบุญธรรมตามกฎหมาย');
}
export function advanceFamilyTree(s:GameState){
 ensureFamilyTree(s);makeSiblingFamily(s);parentMarriage(s);selectCaregiver(s);syncFamilyLinks(s);for(const r of s.social.relationships)if(!r.alive&&r.familyPartnerId)unlink(s,r);
 if(s.simulationMonth%12!==0)return;
 const couples=s.social.relationships.filter(r=>r.alive&&r.familyPartnerId&&r.personId<r.familyPartnerId);
 for(const a of couples){const b=find(s,a.familyPartnerId);if(!b?.alive)continue;const key=pairKey(a.personId,b.personId),value=familyBond(s,a.personId,b.personId);const delta=n(s,key+':'+s.simulationMonth,-5,5);bond(s,a.personId,b.personId,value+delta);
 if(draw(s,key+':conflict:'+s.simulationMonth)<.06){bond(s,a.personId,b.personId,value-12);memory(a,'มีเรื่องไม่เข้าใจกับ '+b.name);memory(b,'มีเรื่องไม่เข้าใจกับ '+a.name);if(biological(a)||biological(b))log(s,key+'-conflict',a.name+' มีเรื่องไม่เข้าใจกับ '+b.name,'ความสัมพันธ์ระหว่างสมาชิกครอบครัวลดลง');}
 }
}
export function settleRelativeInheritance(s:GameState,r:RelationshipEdge){
 if(r.alive||r.relation==='PET'||r.estateSettledMonth!==undefined)return;
 r.estateSettledMonth=s.simulationMonth;
 const isGrandparent=r.relation==='RELATIVE'&&!!r.kinship&&grandparents.includes(r.kinship);
 if(!isGrandparent){
  let heirs=s.social.relationships.filter(x=>x.alive&&x.personId!==r.personId&&(x.familyParentIds?.includes(r.personId)||x.personId===r.familyPartnerId));
  let player=biological(r)||r.relation==='SPOUSE';
  if(!heirs.length&&!player){heirs=s.social.relationships.filter(x=>x.alive&&r.familyParentIds?.includes(x.personId));player=r.relation==='CHILD';}
  if(!heirs.length&&!player)return; // no identified heir: retain the estate as archived, not accessible cash
  const estate=liquidateNpcEstate(r);r.savingsSatang=0;const count=heirs.length+Number(player),each=Math.floor(estate/count),remainder=estate%count;
  for(const [i,h] of heirs.sort((a,b)=>a.personId.localeCompare(b.personId)).entries())h.savingsSatang=(h.savingsSatang??0)+each+(i<remainder?1:0);
  if(player){const part=each+(heirs.length<remainder?1:0);if(part){s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:part,sourceId:r.personId,description:'ส่วนแบ่งมรดกสุทธิจาก '+r.name+' (จำลอง)',txSeq:96000+s.social.relationships.indexOf(r)});log(s,r.personId+'-inherit','ได้รับมรดกจาก '+r.name,formatThb(part)+' · แบ่งทรัพย์สินส่วนตัว ไม่รวมกองกลางครัวเรือน');}}
  return;
 }
 const estate=liquidateNpcEstate(r);r.savingsSatang=0;if(!estate)return;
 const children=s.social.relationships.filter(x=>x.familyParentIds?.includes(r.personId));
 const branches=children.filter(x=>x.alive||s.social.relationships.some(g=>g.alive&&g.familyParentIds?.includes(x.personId))||biological(x));
 if(!branches.length)return;
 const share=Math.floor(estate/branches.length);let playerShare=0;
 for(const child of branches){if(child.alive){child.savingsSatang=(child.savingsSatang??0)+share;continue;}
 const heirs=s.social.relationships.filter(x=>x.alive&&x.familyParentIds?.includes(child.personId));const player=biological(child);const part=Math.floor(share/Math.max(1,heirs.length+(player?1:0)));for(const h of heirs)h.savingsSatang=(h.savingsSatang??0)+part;if(player)playerShare+=part;}
 if(playerShare){s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:playerShare,sourceId:r.personId,description:'ส่วนแบ่งมรดกจาก '+r.name+' (จำลอง)',txSeq:96000+s.social.relationships.indexOf(r)});log(s,r.personId+'-inherit','ได้รับมรดกจาก '+r.name,formatThb(playerShare)+' · สูตรแบ่งมรดกจำลอง');}
}
export function linkedFamily(s:GameState,r:RelationshipEdge){return s.social.relationships.filter(x=>x.personId!==r.personId&&(r.familyParentIds?.includes(x.personId)||x.familyParentIds?.includes(r.personId)||r.familyPartnerId===x.personId||x.familyPartnerId===r.personId));}
