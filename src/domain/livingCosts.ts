import {macroIndex,regionalFactors} from './macroEconomy.ts';
import type {GameState} from './types.ts';
import {LIFESTYLES} from './coreStats.ts';
import {getProvinceById} from '../content/provinces.ts';
import {thbToSatang} from './money.ts';
import {housingCost} from './housing.ts';
import {confined,transportCost} from './worldLife.ts';

/** Amount before conditional family support; the same quote is used by the ledger and UI. */
export function monthlyLivingCosts(s:GameState){
 const province=getProvinceById(s.player.identity.currentProvinceId);
 const base=Math.round(thbToSatang(LIFESTYLES[s.player.lifestyle??'BASIC'].cost)*province.costMultiplier*(s.world.costOfLivingIndex*.8+macroIndex(s,'utility')*.2)/100*regionalFactors(s).cost);
 const livingBase=Math.round(base*.9);
 const housingAndDaily=confined(s)?thbToSatang(500):housingCost(s,livingBase);
 const transport=confined(s)?0:transportCost(s);
 return {housingAndDailySatang:housingAndDaily,transportSatang:transport,totalSatang:housingAndDaily+transport};
}
