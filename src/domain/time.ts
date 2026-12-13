const BASE_BUDDHIST_YEAR = 2569; // 2026 CE

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

export function getCalendarFromSimulationMonth(simulationMonth: number): {
  buddhistYear: number;
  monthIndex: number; // 0-11
  monthNameTh: string;
} {
  const yearOffset = Math.floor(simulationMonth / 12);
  const monthIndex = ((simulationMonth % 12) + 12) % 12;
  return {
    buddhistYear: BASE_BUDDHIST_YEAR + yearOffset,
    monthIndex,
    monthNameTh: THAI_MONTHS[monthIndex],
  };
}

export function getAgeInMonths(simulationMonth: number, birthMonth: number): number {
  return Math.max(0, simulationMonth - birthMonth);
}

export function getAgeInYears(simulationMonth: number, birthMonth: number): number {
  return Math.floor(getAgeInMonths(simulationMonth, birthMonth) / 12);
}

export function formatThaiDate(simulationMonth: number): string {
  const { buddhistYear, monthNameTh } = getCalendarFromSimulationMonth(simulationMonth);
  return `${monthNameTh} พ.ศ. ${buddhistYear}`;
}

/** Month-level calendar; no invented day of birth for legacy saves. */
export function lifeCalendar(month:number,birthMonth:number){
 const date=getCalendarFromSimulationMonth(month),m=date.monthIndex;
 const season=m>=2&&m<=4?'ฤดูร้อน':m>=5&&m<=9?'ฤดูฝน':'ฤดูหนาว';
 const holidays:Record<number,string[]>={0:['ปีใหม่'],1:['วาเลนไทน์'],3:['สงกรานต์'],7:['วันแม่'],10:['ลอยกระทง (เดือนจำลอง)'],11:['วันพ่อ','สิ้นปี']};
 const birthday=month>=birthMonth&&(month-birthMonth)%12===0;
 return {...date,season,holidays:holidays[m]??[],birthday};
}

/** Existing NPC ages are month-precise; do not invent dates or mutate saves. */
export function npcBirthdays<T extends {alive:boolean;ageMonths:number;relation:string}>(people:readonly T[]):T[]{
 return people.filter(p=>p.alive&&p.relation!=='PET'&&Number.isInteger(p.ageMonths)&&p.ageMonths>=12&&p.ageMonths%12===0);
}
