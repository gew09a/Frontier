import type { GoodDef, VendorId } from '@frontier/shared';
import { VENDORS } from '@frontier/shared';

/**
 * Pictures for goods and shops nobody has drawn one for. The regions carry hundreds of odds and ends; what
 * they are called says well enough what they look like. The first word that fits wins.
 */
const LOOKS: readonly (readonly [RegExp, string])[] = [
  [/fish|perch|pike|trout|eel on|smoked|crab in|cockle/i, 'trout'], [/pie|pasty|stew|broth|soup|porridge|leaves/i, 'stew'],
  [/feather|quill|plume/i, 'feather'], [/letter|page|ticket|receipt|scrip|note|promise|slip|label|paper|map|writ|tag\b/i, 'paper'],
  [/button|bead|bangle|braid|pin\b|token|tally/i, 'button'], [/penny|coin/i, 'coinage'], [/horn|antler/i, 'horn'],
  [/wood|bark|oak\b|timber|splinter|pencil|resin|acorn|straw/i, 'wood'], [/rope|cord|weed|vine|grapple|grapnel|chain|collar/i, 'rope'],
  [/wool|lint|fleece|glove|braid|shroud|woven/i, 'wool'], [/shell|wing.case|plate|scale|carapace/i, 'shell'],
  [/stone|glass|ice\b|jade|clear|drop|crystal|shard|heart/i, 'stone'], [/hook|bell|spoon|nail|comb|bowl|lamp/i, 'key_ring'],
  [/tooth|fang/i, 'fang'], [/claw|talon/i, 'bearclaw'], [/tusk|ivory/i, 'tusk'], [/bone|skull|rib/i, 'bone'], [/pelt|fur|hide|skin|bladder/i, 'pelt'],
  [/ash|ember|cinder|soot|wick/i, 'ashrag'], [/venom|poison/i, 'venom'], [/silk|web/i, 'silk'], [/slime|ooze|jelly/i, 'slime'], [/wax|candle|tallow/i, 'wax'], [/ore\b|iron|slag/i, 'ore'], [/pearl/i, 'pearl'], [/dust|meal|chaff|breeze|dusk|tide|powder/i, 'purse'],
];
/** What marks are made of (the second world): each drawn by something there is. */
const RARE_ART: Readonly<Record<string, string>> = { split_tusk: 'tusk', ledge_claw: 'bearclaw', crown_point: 'horn', salt_horn: 'shell', ninth_ear: 'pelt', bread_paw: 'fang', cut_tongue: 'rope', great_knuckle: 'bone', far_eyes_knot: 'silk', door_chain: 'key_ring', eaten_light: 'pearl', sleepers_heel: 'stone', unlit_wick: 'wax', dead_weight: 'ore', cold_punch: 'fang', singers_ash: 'ashrag', shared_cup: 'button' };
/** What comes off a beast, and the kit of one's own camp (the second world). */
const FIELD_ART: Readonly<Record<string, string>> = { game_meat: 'trout', camp_roast: 'stew', beast_bone: 'bone', camp_kit: 'rope' };
/** `has`: which pictures there are. */
export function artOfGood(d: Pick<GoodDef, 'id' | 'name' | 'kind'>, has: (id: string) => boolean): string {
  if (has(d.id)) return d.id;
  if (Object.hasOwn(FIELD_ART, d.id) && has(FIELD_ART[d.id]!)) return FIELD_ART[d.id]!;
  if (d.kind === 'rare') return has(RARE_ART[d.id] ?? '') ? RARE_ART[d.id]! : 'trinket';
  if (d.kind === 'recipe' && has('paper')) return 'paper';
  const hit = LOOKS.find(([re, art]) => re.test(d.name) && has(art));
  if (d.kind === 'potion') return 'potion';
  return hit && (d.kind === 'food' ? hit[1] === 'trout' || hit[1] === 'stew' : true) ? hit[1] : d.kind === 'food' ? 'bread' : 'trinket';
}

const shops = new Map<VendorId, string>();
/** What hangs over a shop: its own sign, or one that says what is sold there. */
export function signOfShop(v: VendorId, has: (id: string) => boolean): string {
  if (has(v)) return v;
  if (VENDORS[v]?.sign) return VENDORS[v].sign;
  let sign = shops.get(v);
  if (!sign) {
    const d = VENDORS[v], slots = new Set((d?.racks ?? []).map((r) => r.slot as string)), eats = d?.goods.some((g) => /bread|stew|trout/.test(g)), drinks = d?.goods.some((g) => /potion|swift|bark|might/.test(g));
    shops.set(v, sign = slots.has('weapon') ? 'weapons' : slots.size > 1 ? 'armor' : drinks && !eats ? 'herbs' : eats && !drinks ? 'inn' : 'general');
  }
  return sign;
}
