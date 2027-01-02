import type { NearId } from './zones.ts';

/**
 * The next tier of raw goods, one of each kind, spread over the four zones round the coast so that no zone has all of them. Names, places and looks only: nothing can be gathered yet, there are no recipes and
 * no gear made of it, and no table of the game asks this one. How they look as they stand there: client/src/render/crafts/looksFar.ts (`&goods=` in the preview).
 */
export interface NearGood { readonly id: string; readonly name: string; readonly family: 'metal' | 'timber' | 'fibre' | 'hide'; readonly zone: NearId; /** One line for whoever looks for it. */ readonly looks: string }
export const NEAR_GOODS: readonly NearGood[] = [
  { id: 'vale_redoak', name: 'Red Oak', family: 'timber', zone: 'eastwood', looks: 'Oaks with dark red leaves and red heartwood.' },
  { id: 'moor_silvergrass', name: 'Silvergrass', family: 'fibre', zone: 'moors', looks: 'Tall, nearly white grass in clumps.' },
  { id: 'cape_ram_hide', name: 'Ram Hide', family: 'hide', zone: 'westcape', looks: 'From the gray rams on the hills.' },
  { id: 'cape_cobalt', name: 'Cobalt Ore', family: 'metal', zone: 'southcape', looks: 'Dark blue veins in pale rock.' },
];
