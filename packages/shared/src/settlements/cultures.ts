import type { RegionId } from '../continent/api.ts';

/**
 * How people build, by the country they build in: what there is to build with, what the weather is like, and what
 * grows. The generator only needs a few of these answers; the pictures ask for the rest.
 */
export type CultureId = 'vale' | 'marsh' | 'coast' | 'highland' | 'steppe' | 'jungle' | 'desert' | 'north' | 'gloom' | 'ash';
export interface Culture {
  id: CultureId;
  /** What lies outside the houses. */
  fields: 'crops' | 'paddocks' | 'none';
  /** Hedges, stone walls or rails between neighbours. */
  fence: 'hedge' | 'low_wall' | 'fence';
  /** What places are called here. */
  heads: readonly string[]; tails: readonly string[];
}
const c = (id: CultureId, fields: Culture['fields'], fence: Culture['fence'], heads: string, tails: string): Culture => ({ id, fields, fence, heads: heads.split(' '), tails: tails.split(' ').map((t) => t.replace('_', ' ')) });

export const CULTURES: Readonly<Record<CultureId, Culture>> = {
  vale: c('vale', 'crops', 'hedge', 'Millen Harrow Cobb Thistle Barley Oster Wick Fallow Tarn Linden Marl Hob Pell Sorrel Ashby Copper', "'s_Rest ford stead ham well bridge field ley 's_End cote combe 's_Acre"),
  marsh: c('marsh', 'paddocks', 'fence', 'Eel Reed Sallow Mire Peat Heron Gall Wade Sedge Lantern Mud Otter', "hythe stakes 's_Landing pool holm water 's_Dry fen 's_Plank"),
  coast: c('coast', 'paddocks', 'low_wall', 'Kell Gannet Wrack Salt Skerry Tern Anchor Bracken Gale Storm Widow Drift', "haven wick 's_Light ness hythe mouth 's_Rope bay cove"),
  highland: c('highland', 'paddocks', 'low_wall', 'Cairn Rowan Garr Bield Ram Heather Tor Bracken Hale Stane Corrie Ewe', "fell garth 's_Hold holt 's_Fold rigg stane shaw 's_Watch"),
  steppe: c('steppe', 'paddocks', 'fence', 'Tamar Orlok Saddle Amber Kesh Dun Marek Hazar Yarrow Ulan Temir Goldgrass', "'s_Tents 's_Well mark 's_Post kurgan 's_Halt run 's_Ring"),
  jungle: c('jungle', 'crops', 'fence', 'Jade Orchid Mako Teak Heron Vine Calla Oru Taro Parrot Tamarind Sunken', "'s_Steps pool 's_Landing rise 's_Shade court mouth 's_Rain"),
  desert: c('desert', 'none', 'low_wall', 'Asha Kasim Saffron Nadir Qadir Bitter Sahra Copper Vulture Zamir Salt Dry', "'s_Well 's_Shade gate 's_Rest mesa kasr 's_Cistern 's_Mercy"),
  north: c('north', 'paddocks', 'fence', 'Hrafn Frost Ulf Varg Elk Birk Sten Ember Skadi Iron Bear Aske', "heim gard 's_Hearth vik holt 's_Hall stead 's_Winter"),
  gloom: c('gloom', 'none', 'low_wall', 'Lantern Candle Vesper Nox Tallow Wane Shroud Last Ember Hollow Quill Moth', "'s_Light wick watch 's_Vigil close 's_Hope mourne 's_Wake"),
  ash: c('ash', 'none', 'low_wall', 'Cinder Slag Bell Soot Anvil Basalt Clinker Brand Scoria Kiln Char Smelt', "'s_Forge gate 's_Stand hold 's_Spite furnace 's_Luck wall"),
};
const OF: Readonly<Record<RegionId, CultureId>> = {
  hollowdown: 'vale', sallowfen: 'marsh', elderwood: 'vale', skerrow: 'coast', dawnreach: 'vale', highmarch: 'highland', amberveldt: 'steppe', jadewater: 'jungle',
  sunscar: 'desert', frostmere: 'north', gloamwood: 'gloom', palewaste: 'north', cinderlands: 'ash', stormcrown: 'highland', wyrmspine: 'ash', riven: 'ash',
};
export const cultureOf = (r: RegionId): Culture => CULTURES[OF[r] ?? 'steppe'];
