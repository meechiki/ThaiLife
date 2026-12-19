import {CozyCharacter} from './CozyCharacter.tsx';
import type { GameState } from '../../domain/types.ts';
import { getAgeInYears } from '../../domain/time.ts';

interface PixelSpriteProps {
  state: GameState;
  size?: 64 | 128;
  full?:boolean;
}

/**
 * Layered Cozy V2 Pixel Art Character Sprite (32-unit grid).
 * Renders skin tone, hair, age posture, health mood, and uniform (Civil / Military / Police / Private).
 */
export function PixelSprite({ state, size = 64,full=size===128 }: PixelSpriteProps) {
  const { player } = state;
  const ageYears = getAgeInYears(state.simulationMonth, player.birthMonth);
  const skin = player.appearance.skinTone;
  const hair = ageYears >= 60 ? '#D8D4CE' : player.appearance.hairColor;

  let shirtColor = '#75B9F0'; // Default casual
  let accentColor = '#594536';
  let hatColor: string | null = null;

  if (player.govService) {
    if (player.govService.branch === 'MILITARY') {
      shirtColor = '#3F5E36'; // Army olive
      accentColor = '#E8B83E';
      hatColor = '#2E4727';
    } else if (player.govService.branch === 'POLICE') {
      shirtColor = '#5C4636'; // Thai Police khaki
      accentColor = '#E8B83E';
      hatColor = '#3B2C22';
    } else {
      shirtColor = '#D9D2C5'; // Civil service white/cream
      accentColor = '#287D46';
    }
  } else if (player.employment) {
    shirtColor = '#287D46';
    accentColor = '#FFF8EB';
  } else if (player.education.currentEnrollment) {
    shirtColor = '#FFFFFF';
    accentColor = '#2B4C7E';
  }

  const core=player.core;const bmi=core&&Number.isFinite(core.heightCm)&&core.heightCm>0&&Number.isFinite(core.weightKg)&&core.weightKg>0?core.weightKg/(core.heightCm/100)**2:21;
  const build=ageYears<13||!Number.isFinite(bmi)?0:bmi>=28?2:bmi>=24?1:bmi<18.5?-1:0;
  const isDeceased = state.phase === 'DECEASED';
  const isUnwell = player.health.conditions.length > 0 || (Number.isFinite(player.stats.primary.health.base) && player.stats.primary.health.base < 35);

  const effective=(key:'health'|'happiness')=>{const stat=player.stats.primary[key];const value=stat.base+stat.modifier+(player.lifestyleEffects?.[key]??0);return Number.isFinite(value)?Math.max(0,Math.min(100,value)):50;};
  return <CozyCharacter skin={skin} hair={hair} style={player.appearance.hairStyle} shirt={shirtColor} accent={accentColor} age={ageYears} size={size} full={full} build={build} hat={hatColor??undefined} alive={!isDeceased} unwell={isUnwell} happiness={effective('happiness')} health={effective('health')} skinHealth={core?.skin} intelligence={player.stats.primary.intelligence.base+player.stats.primary.intelligence.modifier} label={'ภาพตัวละคร '+player.identity.firstName}/>;
}
