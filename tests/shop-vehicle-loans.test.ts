import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {assetOffers} from '../src/domain/assetInventory.ts';
import {creditQuote,financeAsset} from '../src/domain/assetCredit.ts';
import {shopCategory,vehicleGroups,estimatedMonthlyMaintenance} from '../src/ui/components/ShopPanel.tsx';

const life=()=>createNewHardcoreLife({seed:'vehicle-shop',provinces:THAI_PROVINCES,startingAgeYears:25});
describe('vehicle shelves and secured purchase plans',()=>{
 it('separates every vehicle type by increasing starting price, then each type by actual offer price',()=>{
  const offers=assetOffers(life()),groups=vehicleGroups(offers);
  expect(groups.map(g=>g.kind).sort()).toEqual(['BICYCLE','BOAT','CAR','HELICOPTER','MOTORCYCLE','PLANE']);
  expect(groups.map(g=>g.startPriceSatang)).toEqual(groups.map(g=>g.startPriceSatang).sort((a,b)=>a-b));
  for(const g of groups)expect(offers.filter(a=>shopCategory(a,'vehicle',g.kind)).every(a=>a.kind===g.kind)).toBe(true);
  expect(estimatedMonthlyMaintenance(offers.find(a=>a.id==='car')!)).toBe(Math.round(56900000*.0015));
 });
 it('explains loan ineligibility and accepts a revised down payment before creating debt',()=>{
  const s=life();s.player.employment={careerId:'fixture',levelIndex:0,companyName:'fixture',monthlySalarySatang:4000000,startedMonth:s.simulationMonth,performanceScore:75};
  s.finance.cashSatang=200000000;
  for(let i=0;i<30&&!assetOffers(s).some(a=>a.id==='bmw-x1');i++)s.simulationMonth+=12;
  const first=creditQuote(s,'bmw-x1|20|60')!;
  expect(first.eligible).toBe(false);
  expect(first.reasons).toContain('ยอดผ่อนรวมเกิน 40% ของรายได้ประจำ');
  const revised=creditQuote(s,'bmw-x1|70|84')!;
  expect(revised.eligible).toBe(true);
  expect(revised.payment).toBeLessThan(first.payment);
  const asset=financeAsset(s,'bmw-x1|70|84')!;
  expect(asset.name).toContain('BMW X1');
  expect(s.finance.loans.at(-1)).toMatchObject({collateralAssetId:asset.id,monthlyPaymentSatang:revised.payment});
  expect(s.finance.cashSatang).toBe(200000000-revised.down);
  expect(creditQuote(life(),'plane')?.reasons).toContain('ยังไม่มีรายได้ประจำที่ระบบใช้ประเมิน');
 });
});
