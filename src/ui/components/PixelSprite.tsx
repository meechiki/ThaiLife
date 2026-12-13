import type { GameState } from '../../domain/types.ts';
import { getAgeInYears } from '../../domain/time.ts';

interface PixelSpriteProps {
  state: GameState;
  size?: 64 | 128;
}

/**
 * 16-bit Layered Pixel Art Character Sprite (SVG 16x16 pixel grid scaled cleanly).
 * Renders skin tone, hair, age posture, health mood, and uniform (Civil / Military / Police / Private).
 */
export function PixelSprite({ state, size = 64 }: PixelSpriteProps) {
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

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className="pixel-art"
      aria-label={`ภาพตัวละคร ${player.identity.firstName}`}
    >
      <g transform="scale(2)">
      {/* Background sky/room tile */}
      <rect x="0" y="0" width="16" height="16" fill={isDeceased ? '#3B3632' : '#E7F3FA'} />
      <rect x="0" y="13" width="16" height="3" fill={isDeceased ? '#26221F' : '#8FC070'} />

      {/* Outline shadow */}
      <rect x="4" y="2" width="8" height="1" fill="#2E2118" />
      <rect x="3" y="3" width="1" height="5" fill="#2E2118" />
      <rect x="12" y="3" width="1" height="5" fill="#2E2118" />

      {/* Hat for Military / Police */}
      {hatColor && (
        <>
          <rect x="4" y="2" width="8" height="2" fill={hatColor} />
          <rect x="3" y="3" width="10" height="1" fill={hatColor} />
          <rect x="7" y="2" width="2" height="1" fill={accentColor} />
        </>
      )}

      {/* Hair */}
      {!hatColor && (
        <>
          <rect x="4" y="3" width="8" height="2" fill={hair} />
          {['long_straight','bob_cut'].includes(player.appearance.hairStyle) && (
            <>
              <rect x="3" y="4" width="1" height={player.appearance.hairStyle==='bob_cut'?3:5} fill={hair} />
              <rect x="12" y="4" width="1" height="5" fill={hair} />
            </>
          )}
        </>
      )}

      {/* Face */}
      <rect x="4" y="4" width="8" height="4" fill={skin} />
      {!hatColor && <rect x="4" y="3" width="8" height="1" fill={hair} />}

      {!hatColor&&player.appearance.hairStyle==='side_part'&&<rect x="4" y="4" width="3" height="1" fill={hair}/>}
      {!hatColor&&player.appearance.hairStyle==='curly'&&<><rect x="5" y="2" width="2" height="1" fill={hair}/><rect x="9" y="2" width="2" height="1" fill={hair}/><rect x="4" y="4" width="1" height="1" fill={hair}/><rect x="11" y="4" width="1" height="1" fill={hair}/></>}
      {/* Eyes */}
      {isDeceased ? (
        <>
          <rect x="5" y="5" width="2" height="1" fill="#2E2118" />
          <rect x="9" y="5" width="2" height="1" fill="#2E2118" />
        </>
      ) : (
        <>
          <rect x="5" y="5" width="1" height="1" fill="#2E2118" />
          <rect x="10" y="5" width="1" height="1" fill="#2E2118" />
        </>
      )}

      {/* Mouth */}
      <rect
        x="7"
        y="7"
        width="2"
        height="1"
        fill={isUnwell || isDeceased ? '#8C4A3E' : '#C96A5B'}
      />

      {/* Torso / Outfit */}
      <rect x="4" y="8" width="8" height="5" fill={shirtColor} />
      <rect x="3" y="9" width="1" height="3" fill={skin} />
      <rect x="12" y="9" width="1" height="3" fill={skin} />
      {/* Rank / Collar accent */}
      <rect x="7" y="8" width="2" height="2" fill={accentColor} />
      {player.govService && <rect x="4" y="8" width="2" height="1" fill="#E8B83E" />}

      <rect x="5" y="9" width="1" height="3" fill="#ffffff" opacity=".17"/>
      <rect x="10" y="5" width="1" height="1" fill="#fff5dc" opacity=".45"/>
      {/* Legs */}
      <rect x="5" y="13" width="2" height="2" fill="#3B332E" />
      <rect x="9" y="13" width="2" height="2" fill="#3B332E" />
      </g>
      <rect x="1" y="1" width="30" height="30" fill="none" stroke="#49372d" strokeWidth="1"/>
    </svg>
  );
}
