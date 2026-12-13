import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {lifeAction,ensureContextPeople,contextPopularity} from '../src/domain/lifeContext.ts';
import {schoolPopularity,popularityBoost,clubAcceptanceChance} from '../src/domain/popularity.ts';
import {memberships,clubSkill,offeredClubs} from '../src/domain/clubs.ts';
import {ContextPanel} from '../src/ui/components/ContextPanel.tsx';
import {EducationPanel} from '../src/ui/components/EducationPanel.tsx';
const make=()=>{const s=createNewHardcoreLife({seed:'school-compact-test',provinces:THAI_PROVINCES});s.simulationMonth=s.player.birthMonth+192;s.player.education.currentEnrollment={programId:'edu.upper_secondary',enrolledMonth:s.simulationMonth-12,monthsCompleted:12,gpa:3,attendance:90,usesStudentLoan:false};s.player.stats.primary.happiness.base=50;ensureContextPeople(s);return s;};
describe('compact education and popularity',()=>{
 it('skipping raises happiness and school popularity but lowers grades and attendance',()=>{const s=make(),e=s.player.education.currentEnrollment!,before=schoolPopularity(s);expect(lifeAction(s,'SKIP').ok).toBe(true);expect(s.player.stats.primary.happiness.base).toBe(55);expect(e.attendance).toBe(80);expect(e.gpa).toBeCloseTo(2.85);expect(contextPopularity(s,true)).toBeGreaterThan(before);expect(lifeAction(s,'SKIP').ok).toBe(false);});
 it('popularity increases bounded club and social odds',()=>{expect(popularityBoost(100)-popularityBoost(0)).toBeCloseTo(.2);expect(clubAcceptanceChance(0)).toBe(.65);expect(clubAcceptanceChance(100)).toBe(.95);});
 it('only members can practice, training adds actual XP and leaving removes membership',()=>{const s=make(),e=s.player.education.currentEnrollment!,name=offeredClubs(s)[0].name,skill=clubSkill(name)!;expect(lifeAction(s,'CLUB_PRACTICE',name).ok).toBe(false);e.clubs=[{name,joinedMonth:s.simulationMonth,role:'MEMBER',level:0}];const xp=s.player.skills[skill]?.xp??0;expect(lifeAction(s,'CLUB_PRACTICE',name).ok).toBe(true);expect(s.player.skills[skill].xp).toBeGreaterThan(xp);expect(lifeAction(s,'CLUB_PRACTICE',name).ok).toBe(false);expect(lifeAction(s,'LEAVE_CLUB',name).ok).toBe(true);expect(memberships(s)).toHaveLength(0);});
 it('hides repeated progress, nurse and enrollment options during school',()=>{const s=make(),html=renderToStaticMarkup(<ContextPanel state={s} school busy={false} onLife={()=>{}} onRelation={()=>{}} onResign={()=>{}}/>);expect(html).toContain('ผู้คนในสถานศึกษา');expect(html).toContain('หาชมรม');expect(html).not.toContain('ความก้าวหน้าการศึกษา');expect(html).not.toContain('ห้องพยาบาล');expect(renderToStaticMarkup(<EducationPanel state={s} onEnroll={()=>{}}/>)).not.toContain('สมัครเรียนต่อ');});
});
