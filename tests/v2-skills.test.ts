import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {addSkillXp} from '../src/simulation/monthlyPipeline.ts';
import {skillTalent,skillProgress,MAX_SKILL_XP} from '../src/domain/skills.ts';
describe('Skill discovery and progression',()=>{
 const create=()=>createNewHardcoreLife({seed:'skill-v2',provinces:THAI_PROVINCES,startingAgeYears:20});
 it('talent is stable and individual by skill and all skills cap',()=>{
  const s=create();expect(skillTalent(s,'skill.guitar')).toBe(skillTalent(create(),'skill.guitar'));expect(skillTalent(s,'skill.guitar')).not.toBe(skillTalent(s,'skill.bass'));
  const n=addSkillXp(s,'skill.guitar',99999);expect(n.player.skills['skill.guitar'].xp).toBe(MAX_SKILL_XP);expect(skillProgress(n.player.skills['skill.guitar'].xp)).toBe(1);
 });
 it('first successful training discovers aptitude in timeline once, not each repetition',()=>{
  let s=create();expect(s.triggeredUniqueEvents).not.toContain('skill.discovered:skill.singing');
  for(let i=0;i<3;i++){const r=executeCommand(s,{type:'APPLY_ACTIVITY',activityId:'act.singing',commandId:'sing-'+i,actorId:s.playerId,expectedRevision:s.revision});expect(r.ok).toBe(true);if(r.ok)s=r.state;}
  expect(s.timeline.filter(t=>t.id==='talent-skill.singing')).toHaveLength(1);
  expect(s.timeline.find(t=>t.id==='talent-skill.singing')?.detail).toContain('ครั้งแรก');
  expect(s.player.skills['skill.singing'].xp).toBeGreaterThan(0);expect(s.player.skills['skill.guitar']).toBeUndefined();
 });
});
