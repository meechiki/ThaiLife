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
