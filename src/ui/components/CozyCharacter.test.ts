import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {HAIR_STYLES,validateLifeCustomization} from '../../domain/characterGen.ts';
import {CozyCharacter} from './CozyCharacter.tsx';
describe('character hairstyle portraits',()=>{
 it('accepts all approved styles and preserves legacy choices',()=>{
  expect(HAIR_STYLES).toHaveLength(12);
  for(const hairStyle of HAIR_STYLES) expect(validateLifeCustomization({hairStyle},[]).hairStyle).toBe(hairStyle);
  expect(()=>validateLifeCustomization({hairStyle:'invalid'},[])).toThrow();
 });
 it('renders a distinct adult portrait for each selectable style',()=>{
  const portraits=HAIR_STYLES.map(style=>renderToStaticMarkup(createElement(CozyCharacter,{skin:'#E8B896',hair:'#1F1B18',shirt:'#45576d',age:20,style})));
  expect(new Set(portraits).size).toBe(HAIR_STYLES.length);
 });
});
