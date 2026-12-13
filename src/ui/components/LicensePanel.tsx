import {drivingCooldown,isDrivingLicense} from '../../domain/drivingExam.ts';
import type {GameState} from '../../domain/types.ts';
import {visibleLicenses,licenseEligible,hasLicense} from '../../domain/profession.ts';
import {formatThb,thbToSatang} from '../../domain/money.ts';
import {PixelIcon} from './PixelIcon.tsx';
const icons:Record<string,string>={driver_car:'🚗',driver_motorcycle:'🏍️',boat_operator:'🚤',pilot_plane:'✈️',pilot_helicopter:'🚁'};
export function LicensePanel({state,busy,onLife}:{state:GameState;busy:boolean;onLife:(action:string,id:string)=>void}){
 const offers=visibleLicenses(state);
 return <div className="space-y-3"><p className="text-xs">การฝึกและสอบแบบจำลองในเกม ไม่ใช่เกณฑ์จริง ค่าใช้จ่ายรวมการฝึกสำหรับเรือและอากาศยาน</p>{offers.map(x=>{const passed=hasLicense(state,x.id),wait=isDrivingLicense(x.id)?drivingCooldown(state,x.id):0,attempted=isDrivingLicense(x.id)?wait>0:state.triggeredUniqueEvents.includes('license:'+x.id+':'+Math.floor(state.simulationMonth/12));return <div className="menu-row border-b" key={x.id}><span className="menu-icon"><PixelIcon icon={icons[x.id]??'📜'}/></span><div className="flex-1"><strong>{x.name}</strong><p className="text-xs">{passed?'มีใบอนุญาตแล้ว':attempted?(wait>0?'สอบใหม่ได้อีก '+wait+' เดือน':'สอบไปแล้วในปีนี้'):!licenseEligible(state,x.id)?'ต้องพัฒนาทักษะหรือวุฒิเพิ่ม':(isDrivingLicense(x.id)?'ค่าสอบจ่ายเอง ':'ค่าฝึกและสอบ ')+formatThb(thbToSatang(x.cost))}</p></div><button className="pixel-btn" disabled={busy||passed||attempted||!licenseEligible(state,x.id)||state.finance.cashSatang<thbToSatang(x.cost)} onClick={()=>onLife('LICENSE',x.id)}>{passed?'ผ่านแล้ว':'สอบ'}</button></div>})}</div>
}
