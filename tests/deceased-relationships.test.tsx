import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {RelationshipsPanel} from '../src/ui/components/RelationshipsPanel.tsx';
describe('deceased relationship grouping',()=>{
 it('moves deceased relatives to the last group, exactly once, without changing saved data',()=>{
  const state=createNewHardcoreLife({seed:'deceased-group-regression',provinces:THAI_PROVINCES});
  const father=state.social.relationships.find(r=>r.relation==='FATHER')!;
  const mother=state.social.relationships.find(r=>r.relation==='MOTHER')!;
  father.alive=false;father.name='บุคคลทดสอบเสียชีวิต';mother.alive=true;mother.name='บุคคลทดสอบยังมีชีวิต';
  const before=JSON.stringify(state);
  const html=renderToStaticMarkup(<RelationshipsPanel state={state} busy={false} onAction={()=>{}}/>);
  const heading=html.indexOf('คนที่เสียชีวิตแล้ว');
  expect(heading).toBeGreaterThan(html.indexOf('บุคคลทดสอบยังมีชีวิต'));
  expect(html.indexOf('บุคคลทดสอบเสียชีวิต')).toBeGreaterThan(heading);
  expect(html.match(/<strong>บุคคลทดสอบเสียชีวิต<\/strong>/g)).toHaveLength(1);
  expect(JSON.stringify(state)).toBe(before);
 });
});
