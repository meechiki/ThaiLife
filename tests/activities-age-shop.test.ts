import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {availableAssetOffers,activityGroupVisible} from '../src/ui/ageUnlocks.ts';
import {ActivitiesPanel} from '../src/ui/components/ActivitiesPanel.tsx';
import {ShopPanel,vehicleGroups} from '../src/ui/components/ShopPanel.tsx';
import {executeCommand} from '../src/simulation/commandHandler.ts';

const life=(age:number)=>createNewHardcoreLife({seed:'activity-ages',provinces:THAI_PROVINCES,startingAgeYears:age});
const menu=(age:number)=>renderToStaticMarkup(createElement(ActivitiesPanel,{state:life(age),onApplyActivity:()=>{},onBuy:()=>{}}));

describe('activities and shopping unlock with age',()=>{
 it('shows only usable groups, including a planner at school age',()=>{
  const baby=menu(0);expect(baby).toContain('ดูแลตัวเอง');expect(baby).not.toContain('ซื้อของ');expect(baby).not.toContain('ตารางชีวิต');expect(baby).not.toContain('ท่องเที่ยว');
  const child=menu(6);expect(child).toContain('ซื้อของ');expect(child).toContain('ตารางชีวิต');expect(child).not.toContain('สอบใบอนุญาต');
  const adult=menu(18);expect(adult).toContain('ท่องเที่ยว');expect(adult).toContain('สอบใบอนุญาต');
  expect(adult).toContain('ดูแลตัวเอง');expect(adult).not.toContain('>สุขภาพ<');expect(adult).not.toContain('>รูปลักษณ์<');expect(adult).not.toContain('>สังคม<');expect(adult).not.toContain('>สัตว์เลี้ยง<');expect(adult).not.toContain('>แข่งขันกีฬา<');
  expect(activityGroupVisible(life(0),'SOCIAL')).toBe(false);
  expect(activityGroupVisible(life(4),'SOCIAL')).toBe(true);
 });
 it('only offers vehicle and property shelves when those assets unlock',()=>{
  const six=life(6),eighteen=life(18),twenty=life(20);
  expect(vehicleGroups(availableAssetOffers(six)).map(x=>x.kind)).toEqual(['BICYCLE']);
  expect(vehicleGroups(availableAssetOffers(eighteen)).map(x=>x.kind)).toEqual(['BICYCLE','MOTORCYCLE','CAR']);
  expect(availableAssetOffers(eighteen).some(x=>x.kind==='HOUSE')).toBe(false);
  expect(vehicleGroups(availableAssetOffers(twenty)).map(x=>x.kind).sort()).toEqual(['BICYCLE','BOAT','CAR','HELICOPTER','MOTORCYCLE','PLANE']);
  const childShop=renderToStaticMarkup(createElement(ShopPanel,{state:six,busy:false,onBuy:()=>{},onPet:()=>{}}));
  expect(childShop).toContain('สัตว์เลี้ยง');expect(childShop).toContain('อุปกรณ์ดนตรี');expect(childShop).not.toContain('บ้านและที่ดิน');
  const adultShop=renderToStaticMarkup(createElement(ShopPanel,{state:twenty,busy:false,onBuy:()=>{}}));
  expect(adultShop).toContain('บ้านและที่ดิน');
 });
 it('rejects a purchase even when a command bypasses the hidden menu',()=>{
  const s=life(17);s.finance.cashSatang=100_000_000;
  const result=executeCommand(s,{type:'ASSET_TRADE',action:'BUY',targetId:'motorbike',actorId:s.playerId,expectedRevision:s.revision,commandId:'underage-vehicle'});
  expect(result.ok).toBe(false);
  expect(s.finance.assets??[]).toHaveLength(0);
 });
});
