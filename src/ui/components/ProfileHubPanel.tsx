import type { GameState } from '../../domain/types.ts';
import { FamilyHealthPanel } from './FamilyHealthPanel.tsx';
export function ProfileHubPanel({state}: {state: GameState}) { return <FamilyHealthPanel state={state} />; }
