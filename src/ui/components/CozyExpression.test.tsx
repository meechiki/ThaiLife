import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {CozyCharacter} from './CozyCharacter.tsx';
const base={skin:'#e7b88b',hair:'#3d2923',style:'short_neat',shirt:'#507b95',age:25};
describe('portrait expression layers',()=>{
 it('combines low health and skin without changing identity',()=>{
 const markup=renderToStaticMarkup(<CozyCharacter {...base} happiness={20} health={49} skinHealth={49}/>);
 expect(markup).toContain('data-expression="fatigue"');
 expect(markup).toContain('data-expression="skin"');
 expect(markup).toContain(base.skin);
 });
 it('uses neutral fallback and respects threshold boundaries',()=>{
 const neutral=renderToStaticMarkup(<CozyCharacter {...base}/>);
 expect(neutral).toBe(renderToStaticMarkup(<CozyCharacter {...base} happiness={50} health={50} skinHealth={50}/>));
 expect(neutral).not.toContain('data-expression=');
 expect(renderToStaticMarkup(<CozyCharacter {...base} happiness={80}/>)).not.toBe(neutral);
 });
 it('suppresses active expression overlays for deceased characters',()=>{
 expect(renderToStaticMarkup(<CozyCharacter {...base} alive={false} happiness={10} health={10} skinHealth={10}/>)).not.toContain('data-expression=');
 });
});
