import {CozyCharacter} from './CozyCharacter.tsx';
import {PixelIcon} from './PixelIcon.tsx';
import type {RelationshipEdge} from '../../domain/types.ts';import {hashSeed} from '../../domain/rng.ts';import {petSpec} from '../../domain/pets.ts';
export function NpcPortrait({person,size=48,full=false}:{person:RelationshipEdge;size?:number;full?:boolean}){
 const n=hashSeed(person.personId),skin=['#e7b88b','#c58c61','#a96d49','#edc8a0'][n%4],hair=person.ageMonths>=720?'#c2bcb0':['#3d2923','#594136','#2d2928'][Math.floor(n/4)%3],shirt=['#507b95','#6a975e','#b96f5c','#d4a44f'][Math.floor(n/12)%4],long=(n%3===0);
 if(person.relation==='PET')return <PixelIcon icon={petSpec(person).icon} size={size}/>;
 return <CozyCharacter skin={skin} hair={hair} style={long?'long_straight':n%2?'side_part':'short_neat'} shirt={person.contextRole==='CLASSMATE'?'#fff9eb':shirt} age={Math.floor(person.ageMonths/12)} size={size} full={full} alive={person.alive} build={n%3-1}/>;
}
