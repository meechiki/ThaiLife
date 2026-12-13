import {CozyCharacter} from './CozyCharacter.tsx';
import type { GameState } from '../../domain/types.ts';
import { getAgeInYears } from '../../domain/time.ts';

interface PixelSpriteProps {
  state: GameState;
  size?: 64 | 128;
  full?:boolean;
}

/**
 * 16-bit Layered Pixel Art Character Sprite (SVG 16x16 pixel grid scaled cleanly).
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

  const isDeceased = state.phase === 'DECEASED';
  const isUnwell = player.health.conditions.length > 0 || player.stats.primary.health.base < 35;

  return <CozyCharacter skin={skin} hair={hair} style={player.appearance.hairStyle} shirt={shirtColor} accent={accentColor} age={ageYears} size={size} full={full} hat={hatColor??undefined} alive={!isDeceased} unwell={isUnwell} label={'ภาพตัวละคร '+player.identity.firstName}/>;
}
