import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {scheduleLoad} from '../src/domain/careerLoad.ts';
import {ScheduleMeter} from '../src/ui/components/CareerExtrasPanel.tsx';
describe('schedule meter',()=>{
 it('shows calculated personal and free weekly hours without changing the save',()=>{
  const state=createNewHardcoreLife({seed:'schedule-meter',provinces:THAI_PROVINCES,startingAgeYears:25});
  const before=JSON.stringify(state);
  const load=scheduleLoad(state);
  const html=renderToStaticMarkup(<ScheduleMeter state={state}/>);
  expect(html).toContain('เวลาส่วนตัว '+load.personal+' ชม.');
  expect(html).toContain('เวลาว่าง '+load.freeHours.toFixed(1)+' ชม./สัปดาห์');
  expect(html).toContain('aria-valuenow="'+Math.round(load.ratio*100)+'"');
  expect(JSON.stringify(state)).toBe(before);
 });
});
