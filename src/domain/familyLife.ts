import {npcFullName,inheritedSurname} from './thaiNames.ts';
import {settleNpcMonth} from './npcFinance.ts';
import {advanceAutonomousNpc} from './autonomousNpc.ts';
import type {GameState,RelationshipEdge,Gender} from './types.ts';import {getAgeInYears} from './time.ts';import {hashSeed,nextRng} from './rng.ts';import {recordLedgerTransaction,thbToSatang} from './money.ts';import {clampStat} from './invariants.ts';
const rng=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':family-life:'+key)).value;
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const partner=(s:GameState)=>s.social.relationships.find(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation));
export function prefers(pref:RelationshipEdge['datingPreference'],gender:Gender){return !pref||pref==='ANY'||pref===gender;}
export function canDate(s:GameState,r:RelationshipEdge){return prefers(s.player.datingPreference,r.gender??'NON_BINARY')&&prefers(r.datingPreference,s.player.identity.gender);}
const log=(s:GameState,title:string,detail='')=>s.timeline.unshift({id:'family-life-'+s.simulationMonth+'-'+s.revision+'-'+s.timeline.length,month:s.simulationMonth,ageYears:age(s),type:'LIFE',title,detail});
export function familyLifeAction(s:GameState,action:string,id?:string):{ok:boolean;message:string}{
 const bad=(message:string)=>({ok:false,message}),p=partner(s),a=age(s),child=s.social.relationships.find(r=>r.alive&&r.relation==='CHILD'&&r.personId===id);let message='';
 const mark='family-action:'+action+':'+(id??'')+':'+Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 if(action==='CHILD_NAME'||action==='CHILD_SCHOOL'){
 const [childId,value]=(id??'').split('|');const kid=s.social.relationships.find(r=>r.alive&&r.relation==='CHILD'&&r.personId===childId);
 if(!kid||a<18)return bad('ไม่พบลูก');
 if(action==='CHILD_NAME'){const name=value?.trim();if(kid.ageMonths>=12||!name||name.length>60||/[<>]/.test(name))return bad('ตั้งชื่อได้ในปีแรก');kid.name=name;message='ตั้งชื่อลูกเป็น '+name;}
 else{if(kid.ageMonths<36||kid.ageMonths>=216||!['PUBLIC','PRIVATE','INTERNATIONAL'].includes(value))return bad('ยังเลือกโรงเรียนไม่ได้');kid.educationStage=value;message='เลือกโรงเรียนให้ '+kid.name;}
 log(s,message);return {ok:true,message};
 }
 if(action==='DATING_PREF'){if(a<15||!['MALE','FEMALE','ANY'].includes(id??''))return bad('ยังตั้งค่าการหาคู่ไม่ได้');s.player.datingPreference=id as 'MALE'|'FEMALE'|'ANY';return {ok:true,message:'บันทึกความสนใจในการหาคู่'};}
 if(action==='DATING_MEET'){
 if(a<15||p)return bad('สำหรับคนโสดอายุ 15 ปีขึ้นไป');
 const place=datingPlaces(s).find(x=>x.id===id);if(!place)return bad('สถานที่ไม่เหมาะสม');
 const key='dating-meet:'+s.simulationMonth;
 if(s.triggeredUniqueEvents.includes(key))return bad('เดือนนี้ออกไปทำความรู้จักแล้ว');
 s.triggeredUniqueEvents.push(key);
 const r=datingProfile(s,0,'dating-meet-'+s.simulationMonth);
 r.ageMonths=a<18?Math.max(180,Math.min(215,s.simulationMonth-s.player.birthMonth+Math.round(rng(s,key+':age')*24)-12)):Math.max(216,r.ageMonths);
 r.occupation=a<18?'นักเรียน':place.id==='university'?'นักศึกษา':'พนักงานทั่วไป';
 r.affinity=35;r.memories=['พบกันที่'+place.label];
 if(rng(s,key+':meet')<.65){s.social.relationships.push(r);message='ได้รู้จัก '+r.name+' ที่'+place.label;}else message='ยังไม่ได้พบคนที่สนใจที่'+place.label;
 log(s,message);return {ok:true,message};
 }
 if(action==='DATING_APP'){
 if(a<18||p)return bad('แอปหาคู่สำหรับผู้ใหญ่ที่ยังไม่มีคู่');
 const swipe=id!==undefined;
 const index=swipe?Number(id?.split('|')[1]):0;
 if(!Number.isInteger(index)||index<0||index>=5||(swipe&&!['LIKE','PASS'].includes(id?.split('|')[0]??'')))return bad('ไม่พบโปรไฟล์');
 const key='dating-app:'+s.simulationMonth;
 const used=key+':'+index;
 if(s.triggeredUniqueEvents.includes(key)||s.triggeredUniqueEvents.includes(used))return bad('ดูโปรไฟล์นี้แล้ว');
 const r=datingProfile(s,index);
 s.triggeredUniqueEvents.push(swipe?used:key);
 if(id?.startsWith('PASS|'))return {ok:true,message:'ข้ามโปรไฟล์'};
 if(swipe&&rng(s,used+':match')>Math.min(.85,.25+(r.compatibility??50)*.004)){log(s,'ยังไม่แมตช์กับ '+r.name);return {ok:true,message:'ยังไม่แมตช์'};}
 s.social.relationships.push(r);message='แมตช์กับ '+r.name;log(s,message,'เริ่มจากทำความรู้จัก ไม่ได้เป็นแฟนโดยอัตโนมัติ');return {ok:true,message};
 }
 if(action==='INTIMACY'){
 const person=s.social.relationships.find(r=>r.personId===id?.split('|')[0]&&r.alive&&['PARTNER','SPOUSE'].includes(r.relation));
 if(a<18||!person||person.ageMonths<216)return bad('กิจกรรมนี้สำหรับคู่รักที่เป็นผู้ใหญ่ทั้งสองคน');
 const method=id?.split('|')[1]??'CONDOM';if(!['CONDOM','PILL','BOTH','NONE'].includes(method))return bad('ไม่พบวิธีคุมกำเนิด');
 const key='intimacy:'+person.personId+':'+s.simulationMonth+':'+s.revision;
 if(person.affinity<65||rng(s,key)>.95){message=person.name+' ยังไม่พร้อมมีเพศสัมพันธ์';log(s,message,'เคารพการตัดสินใจของคู่รัก');return {ok:true,message};}
 const rewardKey='intimacy-reward:'+person.personId+':'+s.simulationMonth;
 if(!s.triggeredUniqueEvents.includes(rewardKey)){s.triggeredUniqueEvents.push(rewardKey);person.affinity=Math.min(100,person.affinity+3);s.player.stats.primary.happiness.base=clampStat(s.player.stats.primary.happiness.base+2);}
 message='มีเพศสัมพันธ์กับ '+person.name;
 person.memories=[message,...person.memories].slice(0,12);
 const methods={CONDOM:'ใช้ถุงยาง',PILL:'ใช้ยาคุม',BOTH:'ใช้ถุงยางและยาคุม',NONE:'ไม่ได้คุมกำเนิด'} as const;
 const female=s.player.identity.gender==='FEMALE',male=s.player.identity.gender==='MALE';
 const carrierAge=female?a:Math.floor(person.ageMonths/12);
 const risk=ageFertility(carrierAge)*(method==='NONE'?1:method==='CONDOM'?.025/.18:method==='PILL'?.015/.18:.003/.18);
 const pregnant=!s.player.pregnancy&&carrierAge>=18&&carrierAge<50&&((female&&person.gender==='MALE')||(male&&person.gender==='FEMALE'))&&rng(s,key+':pregnancy')<risk;
 if(pregnant)s.player.pregnancy={partnerId:person.personId,carrier:female?'PLAYER':'PARTNER',dueMonth:s.simulationMonth+9};
 log(s,message,(person.relation==='SPOUSE'?'คู่สมรส':'คนรัก')+' · ยินยอมทั้งสองฝ่าย · '+methods[method as keyof typeof methods]+(pregnant?' · ตั้งครรภ์ (จำลอง)':''));
 return {ok:true,message};
 }
 if(s.triggeredUniqueEvents.includes(mark))return bad('ปีนี้ทำรายการนี้แล้ว');
 if(action==='COHABIT'){if(a<18||!p||p.affinity<75)return bad('ยังไม่พร้อมอยู่ด้วยกัน');if(p.cohabiting)return bad('พักด้วยกันอยู่แล้ว');p.cohabiting=true;message='ย้ายมาอยู่กับ '+p.name;}
 else if(action==='COHABIT_END'){if(!p?.cohabiting)return bad('ยังไม่ได้อยู่ด้วยกัน');p.cohabiting=false;message='แยกที่พัก';}
 else if(action==='PLAN_BABY'){
 if(a<18||a>60||!p||p.ageMonths<216||p.affinity<80||s.player.pregnancy)return bad('ยังไม่พร้อมวางแผนมีลูก');
 const playerFemale=s.player.identity.gender==='FEMALE',partnerFemale=p.gender==='FEMALE';
 if(!(playerFemale&&p.gender==='MALE'||partnerFemale&&s.player.identity.gender==='MALE'))return bad('คู่รักนี้สามารถวางแผนรับเลี้ยงลูกบุญธรรมได้');
 const carrier=playerFemale?'PLAYER':'PARTNER';const carrierAge=carrier==='PLAYER'?a:Math.floor(p.ageMonths/12);
 if(carrierAge<18||carrierAge>=50||s.finance.cashSatang<500000)return bad('อายุผู้ตั้งครรภ์หรือเงินเตรียมตัวไม่ผ่านเกณฑ์จำลอง');
 if(rng(s,mark)<Math.min(.7,.7*ageFertility(carrierAge)/.18)){s.player.pregnancy={partnerId:p.personId,carrier,dueMonth:s.simulationMonth+9};message='เริ่มตั้งครรภ์ · กำหนดคลอดประมาณ 9 เดือน';}else message='ยังไม่ตั้งครรภ์ในรอบนี้';
 }
 else if(action==='CHILD_SUPPORT'){if(!child||child.ageMonths<180||child.ageMonths>=300)return bad('ยังไม่อยู่ในวัยวางแผนเรียนหรือทำงาน');if(child.childSupport)return bad('สนับสนุนอยู่แล้ว');if(s.finance.cashSatang<300000)return bad('เงินไม่พอ');s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EDUCATION',amountSatang:-300000,sourceId:child.personId,description:'สนับสนุนการเรียนและอาชีพของลูก',txSeq:98000+s.revision});child.childSupport=true;child.affinity=Math.min(100,child.affinity+6);message='สนับสนุนแผนชีวิตของ '+child.name;}
 else if(action==='CHILD_CUSTODY'){if(!child||child.ageMonths>=216||!s.social.relationships.some(r=>r.alive&&r.personId===child.parentId&&r.relation==='EX_PARTNER'))return bad('ไม่มีเงื่อนไขการดูแลร่วมหลังแยกทาง');child.custody='SHARED';message='ตกลงแบ่งภาระดูแลลูกกับอดีตคู่รัก';}
 else return bad('ไม่พบกิจกรรม');
 s.triggeredUniqueEvents.push(mark);log(s,message);return {ok:true,message};
}
export function advanceFamilyLife(s:GameState){
 const p=partner(s),preg=s.player.pregnancy,a=age(s);let seq=98200;
 const book=(amount:number,sourceId:string,description:string)=>{s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'LIVING',amountSatang:amount,sourceId,description,txSeq:seq++});};
 if(p?.cohabiting&&a>=18){p.monthlyIncomeSatang??=thbToSatang(12000+Math.round(rng(s,p.personId+':salary')*10000));settleNpcMonth(s,p);}
 if(preg){book(-50000,'prenatal','ค่าฝากครรภ์และการดูแลระหว่างตั้งครรภ์ (จำลอง)');if(preg.carrier==='PLAYER')s.player.stats.primary.health.base=clampStat(s.player.stats.primary.health.base-.5);
 if(s.simulationMonth>=preg.dueMonth){const id='birth-'+s.simulationMonth;const child:RelationshipEdge={personId:id,name:npcFullName(s,id,rng(s,id+':gender')<.5?'MALE':'FEMALE',s.player.identity.lastName),relation:'CHILD',ageMonths:0,affinity:80,memories:[],alive:true,health:90,gender:rng(s,id+':gender')<.5?'MALE':'FEMALE',parentId:preg.partnerId,custody:'PLAYER'};s.social.relationships.push(child);book(-800000,id,'ค่าคลอดและเตรียมของใช้เด็ก (จำลอง)');s.player.pregnancy=undefined;log(s,'ลูก '+child.name+' เกิดแล้ว');}}
 const children=s.social.relationships.filter(r=>r.alive&&r.relation==='CHILD');
 for(const r of children){
 if(r.ageMonths<216){const years=r.ageMonths/12;const school=years>=3?(r.educationStage==='INTERNATIONAL'?18000:r.educationStage==='PRIVATE'?4000:500):0;const cost=(years<3?3500:years<12?3000:4500)+school;book(-thbToSatang(cost*(r.custody==='SHARED'?.5:1)),r.personId,'ค่าเลี้ยงดู '+r.name);if(rng(s,r.personId+':parenting:'+s.simulationMonth)<.08){const events=years<3?['เริ่มพูดคำใหม่','นอนหลับยาก','เริ่มเดินได้']:years<12?['ได้คำชมจากครู','ทะเลาะกับเพื่อน','สนใจงานอดิเรกใหม่']:['ขอคำปรึกษาเรื่องเรียน','เริ่มสนใจอาชีพใหม่','มีปัญหากับเพื่อน'];const event=events[Math.floor(rng(s,r.personId+':parenting-choice:'+s.simulationMonth)*events.length)];log(s,r.name+' '+event);}}
 if(r.ageMonths>=216&&!r.childPath){const x=rng(s,r.personId+':path'),score=(r.smarts??Math.round(rng(s,r.personId+':talent')*100))+(r.childSupport?15:0);r.childPath=score>=65&&x>.2?'UNIVERSITY':x<.45?'VOCATIONAL':'WORK';r.memories.unshift('เลือกเส้นทางชีวิตด้วยตัวเอง');log(s,r.name+' เลือก'+(r.childPath==='UNIVERSITY'?'เรียนมหาวิทยาลัย':r.childPath==='VOCATIONAL'?'เรียนสายอาชีพ':'เริ่มทำงาน'));}
 if(r.childPath){const years=r.ageMonths/12,working=r.childPath==='WORK'||years>=(r.childPath==='VOCATIONAL'?20:22);if(working){r.childCareer??=['พนักงานบริษัท','ช่างเทคนิค','ค้าขาย','นักพัฒนาซอฟต์แวร์'][Math.floor(rng(s,r.personId+':career')*4)];if(!r.autonomousLife?.employment){r.occupation=r.childCareer;r.monthlyIncomeSatang??=thbToSatang(12000+Math.round(rng(s,r.personId+':salary')*18000));}advanceAutonomousNpc(s,r);}else{r.occupation=r.childPath==='UNIVERSITY'?'นักศึกษามหาวิทยาลัย':'นักเรียนสายอาชีพ';r.monthlyIncomeSatang=0;}}
 if(r.ageMonths>=300&&r.ageMonths<480&&r.ageMonths%12===0&&!s.social.relationships.some(x=>x.relation==='GRANDCHILD'&&x.parentId===r.personId)&&rng(s,r.personId+':grandchild:'+r.ageMonths)<.12){const id='grandchild-'+r.personId;const n:RelationshipEdge={personId:id,name:npcFullName(s,id,rng(s,id+':gender')<.5?'MALE':'FEMALE',inheritedSurname(s,[r.personId],s.player.identity.lastName)),relation:'GRANDCHILD',ageMonths:0,affinity:65,memories:[],alive:true,health:90,parentId:r.personId,gender:rng(s,id+':gender')<.5?'MALE':'FEMALE'};s.social.relationships.push(n);log(s,'มีหลานชื่อ '+n.name);}
 }
}

export function datingProfile(s:GameState,index:number,profileKey?:string):RelationshipEdge{const key=profileKey??('dating-'+s.simulationMonth+'-'+index);const roll=rng(s,key),gender=s.player.datingPreference==='MALE'?'MALE':s.player.datingPreference==='FEMALE'?'FEMALE':roll<.5?'MALE':'FEMALE';const diff=Math.round(rng(s,key+':age')*72)-36;
 return {personId:key,name:npcFullName(s,key,gender),relation:'FRIEND',gender,ageMonths:Math.max(216,s.simulationMonth-s.player.birthMonth+diff),alive:true,affinity:60,memories:['ทำความรู้จักผ่านแอปหาคู่'],health:80,looks:Math.round(35+rng(s,key+':looks')*65),smarts:Math.round(30+rng(s,key+':smart')*70),compatibility:Math.round(rng(s,key+':compat')*100),datingPreference:s.player.identity.gender==='NON_BINARY'?'ANY':s.player.identity.gender,occupation:'พนักงานทั่วไป',monthlyIncomeSatang:thbToSatang(12000+Math.round(rng(s,key+':income')*18000))};
}

export function datingPlaces(s:GameState){const a=age(s);return [{id:'park',label:'สวนสาธารณะ',min:15},{id:'mall',label:'ห้างสรรพสินค้า',min:15},{id:'cafe',label:'ร้านกาแฟ',min:15},{id:'sport',label:'สนามกีฬา',min:15},{id:'game',label:'ร้านเกม',min:15},{id:'gym',label:'ฟิตเนส',min:15},{id:'school',label:'โรงเรียน',min:15,max:17},{id:'university',label:'มหาวิทยาลัย',min:18},{id:'work',label:'ที่ทำงาน',min:15},{id:'event',label:'งานสังคม',min:18},{id:'night',label:'สถานบันเทิงกลางคืน',min:20}].filter(x=>a>=x.min&&(x.max===undefined||a<=x.max)&&(!['school','university'].includes(x.id)||!!s.player.education.currentEnrollment)&&(x.id!=='work'||!!(s.player.employment||s.player.careerExtras?.partTime)));}

// Game balance only; not a clinical probability model.
export function ageFertility(a:number):number{return a<18?0:a<20?.18:a<25?.20:a<30?.18:a<35?.14:a<40?.09:a<45?.04:a<46?.01:a<50?Math.max(.001,.005-(a-46)*.004/3):0;}
