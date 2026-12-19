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
 it('shows occasional confusion only below 25 and respects reduced motion',()=>{
 const low=renderToStaticMarkup(<CozyCharacter {...base} intelligence={24}/>);
 expect(low).toContain('data-expression="confusion"');
 expect(low).toContain('prefers-reduced-motion:reduce');
 expect(renderToStaticMarkup(<CozyCharacter {...base} intelligence={25}/>)).not.toContain('data-expression="confusion"');
 expect(renderToStaticMarkup(<CozyCharacter {...base} intelligence={NaN}/>)).not.toContain('data-expression="confusion"');
 expect(renderToStaticMarkup(<CozyCharacter {...base} alive={false} intelligence={0}/>)).not.toContain('data-expression="confusion"');
 });
 it('distinguishes severe health tiers without changing skin identity',()=>{
 const render=(health:number)=>renderToStaticMarkup(<CozyCharacter {...base} health={health}/>);
 expect(render(25)).not.toContain('data-expression="frailty"');
 expect(render(24)).toContain('data-expression="frailty"');
 expect(render(10)).not.toContain('data-expression="weakness"');
 expect(render(9)).toContain('data-expression="weakness"');
 expect(render(9)).toContain(base.skin);
 });
 it('distinguishes happiness tiers and combines sadness with fatigue',()=>{
 const render=(happiness:number)=>renderToStaticMarkup(<CozyCharacter {...base} happiness={happiness} health={24}/>);
 expect(render(24)).toContain('data-expression="sadness"');
 expect(render(24)).toContain('data-expression="frailty"');
 expect(render(25)).toContain('data-expression="frown"');
 expect(render(49)).toContain('data-expression="frown"');
 expect(render(50)).not.toContain('data-expression="frown"');
 expect(render(79)).not.toContain('data-expression="joy"');
 expect(render(80)).toContain('data-expression="joy"');
 });
 it('furrows brows only below neutral happiness for living characters',()=>{
 const render=(happiness:number,alive=true)=>renderToStaticMarkup(<CozyCharacter {...base} happiness={happiness} alive={alive}/>);
 expect(render(49)).toContain('data-expression="furrow"');
 expect(render(24)).toContain('data-expression="furrow"');
 expect(render(50)).not.toContain('data-expression="furrow"');
 expect(render(0,false)).not.toContain('data-expression="furrow"');
 });
 it('paints tears above frailty and age shading',()=>{
 const markup=renderToStaticMarkup(<CozyCharacter {...base} age={70} happiness={24} health={9}/>);
 expect(markup.indexOf('data-expression="tear"')).toBeGreaterThan(markup.indexOf('data-expression="frailty"'));
 expect(markup).toContain('data-expression="tear"');
 expect(renderToStaticMarkup(<CozyCharacter {...base} happiness={25}/>)).not.toContain('data-expression="tear"');
 });
 it('blinks only for living characters without severe weakness and respects reduced motion',()=>{
 const markup=renderToStaticMarkup(<CozyCharacter {...base}/>);
 expect(markup).toContain('data-animation="blink"');
 expect(markup).toContain('.cozy-blink{animation:none;opacity:0}');
 expect(renderToStaticMarkup(<CozyCharacter {...base} health={9}/>)).not.toContain('data-animation="blink"');
 expect(renderToStaticMarkup(<CozyCharacter {...base} alive={false}/>)).not.toContain('data-animation="blink"');
 });
 it('uses a distinct infant swaddle in both portrait modes',()=>{
 for(const full of [false,true]){
 const infant=renderToStaticMarkup(<CozyCharacter {...base} age={0} full={full}/>);
 expect(infant).toContain('data-body="infant"');
 expect(infant).toContain('transform="translate(0 0)"');
 expect(infant).toContain('x="14" y="29"');
 expect(infant).toContain(full?'viewBox="0 0 32 38"':'viewBox="2 0 28 34"');
 expect(renderToStaticMarkup(<CozyCharacter {...base} age={3} full={full}/>)).toContain(full?'viewBox="0 0 32 38"':'viewBox="2 0 28 28"');
 expect(infant).not.toMatch(/height="-/);
 expect(renderToStaticMarkup(<CozyCharacter {...base} age={3} full={full}/>)).not.toContain('data-body="infant"');
 }
 });
 it('keeps infant swaddles clear of long hair while retaining later hairstyle rendering',()=>{
 for(const full of [false,true]){
 const render=(age:number,style:string)=>renderToStaticMarkup(<CozyCharacter {...base} age={age} style={style} full={full}/>);
 for(const style of ['long_straight','wavy','ponytail','bun']){
 expect(render(2,style)).toBe(render(2,'short_neat'));
 expect(render(3,style)).not.toBe(render(3,'short_neat'));
 }
 }
 });
 it('keeps child body width independent of adult build categories',()=>{
 for(const full of [false,true]){
 const render=(age:number,build:number)=>renderToStaticMarkup(<CozyCharacter {...base} age={age} build={build} full={full}/>);
 for(const age of [0,3,12]){
 expect(render(age,-1)).toBe(render(age,0));
 expect(render(age,2)).toBe(render(age,0));
 }
 expect(render(13,2)).not.toBe(render(13,0));
 }
 });
 it('uses neutral body width for non-finite legacy build values',()=>{
 for(const full of [false,true]){
 const render=(build:number)=>renderToStaticMarkup(<CozyCharacter {...base} build={build} full={full}/>);
 for(const invalid of [NaN,Infinity,-Infinity])expect(render(invalid)).toBe(render(0));
 }
 });
 it('uses neutral visual defaults for non-finite legacy stats',()=>{
 const neutral=renderToStaticMarkup(<CozyCharacter {...base}/>);
 for(const invalid of [NaN,Infinity,-Infinity]){
 expect(renderToStaticMarkup(<CozyCharacter {...base} happiness={invalid} health={invalid} skinHealth={invalid} intelligence={invalid}/>)).toBe(neutral);
 }
 });
 it('keeps deceased portrait shading independent of health stats',()=>{
 const render=(health:number)=>renderToStaticMarkup(<CozyCharacter {...base} alive={false} health={health}/>);
 expect(render(0)).toBe(render(100));
 expect(renderToStaticMarkup(<CozyCharacter {...base} alive={false} unwell health={0}/>)).toBe(render(100));
 });
 it('suppresses active expression overlays for deceased characters',()=>{
 expect(renderToStaticMarkup(<CozyCharacter {...base} alive={false} happiness={10} health={10} skinHealth={10}/>)).not.toContain('data-expression=');
 });
});
