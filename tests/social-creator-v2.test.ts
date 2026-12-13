import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {creatorAction,advanceCreator,PLATFORMS} from '../src/domain/creator.ts';
import type {GameState,GameCommand} from '../src/domain/types.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'social-v2-test',provinces:THAI_PROVINCES});s.simulationMonth=s.player.birthMonth+216;return s;};
const run=(s:GameState,action:Extract<GameCommand,{type:'CREATOR_ACTION'}>['action'],topic?:string,platform='youtube')=>creatorAction(s,{type:'CREATOR_ACTION',commandId:'social-test-'+action,actorId:s.playerId,expectedRevision:s.revision,platform,action,topic});
describe('social creator V2',()=>{
 it('supports eight channels while preserving existing accounts',()=>{const s=make();for(const p of PLATFORMS)expect(run(s,'CREATE',undefined,p).ok).toBe(true);expect(Object.keys(s.player.creator!)).toHaveLength(8);expect(run(s,'CREATE').ok).toBe(false);});
 it('uses actual posting and reply cooldowns and rejects invalid topics',()=>{const s=make();run(s,'CREATE');expect(run(s,'POST','INVALID').ok).toBe(false);expect(run(s,'POST','GAME').ok).toBe(true);expect(s.player.creator!.youtube.posts).toBe(1);expect(run(s,'POST','GAME').ok).toBe(false);expect(run(s,'REPLY','นักร้อง|PRAISE').ok).toBe(true);expect(run(s,'REPLY','นักร้อง|PRAISE').ok).toBe(false);});
 it('checks verification and sponsorship eligibility; inactive accounts earn nothing',()=>{const s=make();run(s,'CREATE');const a=s.player.creator!.youtube;expect(run(s,'VERIFY').ok).toBe(false);expect(run(s,'SPONSOR').ok).toBe(false);a.followers=10000;a.reputation=70;a.posts=1;a.lastPostYear=18;expect(run(s,'VERIFY').ok).toBe(true);expect(run(s,'SPONSOR').ok).toBe(true);s.simulationMonth++;advanceCreator(s);expect(a.incomeSatang).toBeGreaterThan(0);expect(run(s,'DEACTIVATE').ok).toBe(true);const income=a.incomeSatang;advanceCreator(s);expect(a.incomeSatang).toBe(income);expect(run(s,'CREATE').ok).toBe(false);s.simulationMonth++;expect(run(s,'CREATE').ok).toBe(true);expect(a.incomeSatang).toBe(income);});
 it('does not enable creator income for a minor',()=>{const s=make();s.simulationMonth=s.player.birthMonth+180;run(s,'CREATE');const a=s.player.creator!.youtube;a.followers=10000;a.posts=1;a.lastPostYear=15;expect(run(s,'SPONSOR').ok).toBe(false);advanceCreator(s);expect(a.incomeSatang).toBe(0);});
});
