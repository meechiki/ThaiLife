import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {PixelSprite} from '../src/ui/components/PixelSprite.tsx';
import {NpcPortrait} from '../src/ui/components/NpcPortrait.tsx';
import {PixelScene} from '../src/ui/components/PixelScene.tsx';
import {ProductArt} from '../src/ui/components/ProductArt.tsx';
import {PixelIcon} from '../src/ui/components/PixelIcon.tsx';
import {HeaderBar} from '../src/ui/components/HeaderBar.tsx';
import {FinancePanel} from '../src/ui/components/FinancePanel.tsx';
const life=()=>createNewHardcoreLife({seed:'cozy-qa',provinces:THAI_PROVINCES});
describe('Cozy V2 presentation',()=>{
 it('renders the same saved identity as a portrait or full-body sprite without mutating it',()=>{const s=life(),before=JSON.stringify(s);const portrait=renderToStaticMarkup(<PixelSprite state={s}/>),full=renderToStaticMarkup(<PixelSprite state={s} size={128} full/>);expect(portrait).toContain('viewBox="2 0 28 34"');expect(portrait).toContain('data-body="infant"');expect(full).toContain('0 0 32 38');expect(full).toContain(s.player.appearance.skinTone);expect(JSON.stringify(s)).toBe(before);});
 it('renders stable NPC portraits and distinct animal icons',()=>{const s=life(),r=s.social.relationships[0],before=JSON.stringify(r);expect(renderToStaticMarkup(<NpcPortrait person={r}/>)).not.toEqual(renderToStaticMarkup(<NpcPortrait person={r} full/>));expect(JSON.stringify(r)).toBe(before);expect(renderToStaticMarkup(<PixelIcon icon="🐈"/>)).not.toEqual(renderToStaticMarkup(<PixelIcon icon="🐕"/>));});
 it('renders location-specific scenes and category-specific original product art',()=>{expect(renderToStaticMarkup(<PixelScene kind="school"/>)).not.toEqual(renderToStaticMarkup(<PixelScene kind="office"/>));expect(renderToStaticMarkup(<ProductArt kind="CAR" icon="🚗"/>)).not.toEqual(renderToStaticMarkup(<ProductArt kind="HOUSE" icon="🏠"/>));});
 it('keeps all four stat controls and renders the personal cash summary',()=>{const s=life();const header=renderToStaticMarkup(<HeaderBar state={s} saveStatus="บันทึกแล้ว" onOpenSettings={()=>{}}/>);for(const key of ['ความสุข','ความฉลาด','สุขภาพ','รูปลักษณ์'])expect(header).toContain('รายละเอียด'+key);expect(header).not.toContain('รายละเอียดตัวละคร');const finance=renderToStaticMarkup(<FinancePanel state={s}/>);expect(finance).toContain('เงินสดคงเหลือ');expect(finance).toContain('ดู Dashboard และรายละเอียดทั้งหมด');});
});

it('keeps player portrait neutral for non-finite effective happiness and health',()=>{const s=life();const stats=s.player.stats.primary;stats.happiness.base=50;stats.happiness.modifier=0;stats.health.base=50;stats.health.modifier=0;const render=()=>renderToStaticMarkup(<PixelSprite state={s}/>);const neutral=render();for(const invalid of [Infinity,-Infinity,NaN]){stats.happiness.modifier=invalid;stats.health.modifier=invalid;expect(render()).toBe(neutral);}});

it('keeps adult player portrait build neutral when legacy BMI is non-finite',()=>{const s=life();s.simulationMonth=s.player.birthMonth+25*12;const core=s.player.core!;core.heightCm=170;core.weightKg=60;const render=()=>renderToStaticMarkup(<PixelSprite state={s} size={128} full/>);const neutral=render();for(const invalid of [Infinity,-Infinity,NaN]){core.weightKg=invalid;expect(render()).toBe(neutral);}});


it('does not mark a player ill solely because legacy base health is non-finite',()=>{const s=life();s.simulationMonth=s.player.birthMonth+25*12;s.player.health.conditions=[];const health=s.player.stats.primary.health;health.base=50;health.modifier=0;s.player.lifestyleEffects=undefined;const render=()=>renderToStaticMarkup(<PixelSprite state={s} size={128} full/>);const neutral=render();for(const invalid of [NaN,Infinity,-Infinity]){health.base=invalid;expect(render()).toBe(neutral);}health.base=20;expect(render()).not.toBe(neutral);});

 it('keeps adult portrait neutral for invalid legacy height or nonpositive weight',()=>{const s=life();s.simulationMonth=s.player.birthMonth+25*12;const core=s.player.core!;core.heightCm=170;core.weightKg=60;const render=()=>renderToStaticMarkup(<PixelSprite state={s} size={128} full/>);const neutral=render();for(const height of [Infinity,-Infinity,NaN,0,-170]){core.heightCm=height;expect(render()).toBe(neutral);}core.heightCm=170;for(const weight of [0,-60]){core.weightKg=weight;expect(render()).toBe(neutral);}});

 it('uses effective health consistently for portrait illness tint',()=>{const s=life();s.simulationMonth=s.player.birthMonth+25*12;s.player.health.conditions=[];s.player.lifestyleEffects=undefined;s.player.stats.primary.happiness.base=60;s.player.stats.primary.happiness.modifier=0;const h=s.player.stats.primary.health;h.base=50;h.modifier=-20;const render=()=>renderToStaticMarkup(<PixelSprite state={s}/>);const low=render();expect(low).toContain('#8e4b45');h.base=30;h.modifier=0;expect(render()).toBe(low);h.base=20;h.modifier=30;expect(render()).not.toContain('#8e4b45');});

 it('matches canonical effective stat thresholds and ignores stale childhood lifestyle effects',()=>{const s=life();const h=s.player.stats.primary.health;h.base=50;h.modifier=0;s.player.stats.primary.happiness.base=60;s.player.stats.primary.happiness.modifier=0;s.player.health.conditions=[];s.player.lifestyleEffects={health:-30,happiness:0,appearance:0};const render=()=>renderToStaticMarkup(<PixelSprite state={s}/>);s.simulationMonth=s.player.birthMonth+12*12;expect(render()).not.toContain('data-expression="frailty"');s.simulationMonth=s.player.birthMonth+25*12;expect(render()).toContain('data-expression="frailty"');h.base=0;h.modifier=0;s.player.lifestyleEffects.health=50;expect(render()).toContain('data-expression="weakness"');});
