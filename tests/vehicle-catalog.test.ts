import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {assetOffers,acquireAsset} from '../src/domain/assetInventory.ts';
import {VEHICLE_CATALOG} from '../src/content/vehicleCatalog.ts';

describe('sourced vehicle and property offers',()=>{
 const life=()=>createNewHardcoreLife({seed:'catalog',provinces:THAI_PROVINCES,startingAgeYears:20});
 it('has distinct six-brand catalogue with a stable legacy ID and cited prices',()=>{
  const s=life(),offers=assetOffers(s);
  expect(new Set(VEHICLE_CATALOG.map(x=>x.brand))).toEqual(new Set(['Honda','Toyota','Mazda','Mercedes-Benz','BMW','GWM']));
  expect(offers.find(x=>x.id==='sedan')).toMatchObject({name:'Honda City S',priceSatang:59900000});
  expect(offers.find(x=>x.id==='car')).toMatchObject({name:'Toyota Yaris ATIV Sport',priceSatang:56900000});
  expect(offers.find(x=>x.id==='bmw-x1')?.sourceUrl).toContain('bmw.co.th');
  expect(offers.find(x=>x.id==='ap-goodday-bangmod')?.priceSatang).toBe(219000000);
  expect(new Set(offers.map(x=>x.id)).size).toBe(offers.length);
 });
 it('does not reprice or rename a vehicle already owned on a previous save',()=>{
  const s=life();s.finance.assets=[{id:'old',offerId:'sedan',kind:'CAR',name:'รถยนต์ Sedan',detail:'รถใหม่',icon:'🚘',valueSatang:85000000,acquiredMonth:0,condition:80,mileage:20000,modelYear:2565,source:'PURCHASE'}];
  acquireAsset(s,assetOffers(s).find(x=>x.id==='sedan')!,'new','PURCHASE');
  expect(s.finance.assets[0]).toMatchObject({name:'รถยนต์ Sedan',valueSatang:85000000});
  expect(s.finance.assets[1]).toMatchObject({name:'Honda City S',valueSatang:59900000});
 });
});
