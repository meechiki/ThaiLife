import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {scheduleLoad,previewRoutineBudget} from '../src/domain/careerLoad.ts';
import {ActivitiesPanel} from '../src/ui/components/ActivitiesPanel.tsx';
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

describe('activity planner weekly budget',()=>{
 it('shows the same weekly budget as the career schedule without mutating the save',()=>{
  const state=createNewHardcoreLife({seed:'planner-budget',provinces:THAI_PROVINCES,startingAgeYears:25});
  const before=JSON.stringify(state),load=scheduleLoad(state);
  const html=renderToStaticMarkup(<ActivitiesPanel state={state} initialGroup="PLANNER" onApplyActivity={()=>{}}/>);
  expect(html).toContain('เวลาในหนึ่งสัปดาห์ (168 ชม.)');
  expect(html).toContain('นอน '+load.sleep+' ชม.');
  expect(html).toContain('เวลาส่วนตัว '+load.personal+' ชม.');
  expect(html).toContain('เวลาว่าง '+load.freeHours.toFixed(1)+' ชม.');
  expect(JSON.stringify(state)).toBe(before);
 });
});

it('previews new routine time and overflow without mutating the save',()=>{
 const state=createNewHardcoreLife({seed:'routine-preview',provinces:THAI_PROVINCES,startingAgeYears:25});
 const before=JSON.stringify(state),load=scheduleLoad(state);
 const remaining=168-load.sleep-load.personal-load.total-7;
 expect(previewRoutineBudget(state,'act.running',7,60)).toEqual({freeHours:Math.max(0,remaining),overflow:Math.max(0,-remaining)});
 expect(JSON.stringify(state)).toBe(before);
});

it('shows normalized legacy care duration and previews replacement without double counting',()=>{
 const state=createNewHardcoreLife({seed:'legacy-care-preview',provinces:THAI_PROVINCES,startingAgeYears:25});
 state.player.routines={'act.skincare':{activityId:'act.skincare',days:6,minutes:60,familyPaid:false,startedMonth:state.simulationMonth}};
 const before=JSON.stringify(state),load=scheduleLoad(state);
 const html=renderToStaticMarkup(<ActivitiesPanel state={state} initialGroup="PLANNER" onApplyActivity={()=>{}}/>);
 expect(html).toContain('6 วัน × 10 นาที');
 const remaining=168-load.sleep-load.personal-load.total+1-0.5;
 const preview=previewRoutineBudget(state,'act.skincare',3,120);
 expect(preview.freeHours).toBeCloseTo(Math.max(0,remaining));
 expect(preview.overflow).toBeCloseTo(Math.max(0,-remaining));
 expect(JSON.stringify(state)).toBe(before);
});
