/**
 * The rare things a mark is made of (marks/list.ts). A leaf: the oldest tables of the game ask it. Each comes from one certain
 * source and from nowhere else; who that is follows from what they are, not from a name, so a further land brings its own.
 */
export type RareSource =
  /** The old one of a country that has this in its line (gear/goods/): one of a kind, every day somewhere else. */
  | { readonly k: 'old' }
  /** Captains of theirs who fight in this way, whichever land they hold, and whoever the game master sends that does. */
  | { readonly k: 'captain'; readonly kinds: readonly ('fighter' | 'brute' | 'archer' | 'caster')[] }
  /** One of a kind that comes again and again, by its id. `met`: when and where, in words. */
  | { readonly k: 'foe'; readonly who: string; readonly met: string }
  /** Whoever is there when the last one in this hall falls (halls/list.ts), in either of its lives. `chance` is for five of them. */
  | { readonly k: 'hall'; readonly hall: string }
  /** The last stone of a way one has to jump. */
  | { readonly k: 'cache' };
export interface RareDef {
  readonly id: string; readonly name: string; readonly desc: string; readonly from: RareSource;
  /** How often whoever has it on him leaves it, for everybody who had a part in it. */ readonly chance: number;
  /** What people say of where it is found, as one would tell it by a fire. */ readonly said: string;
}
export const RARES: readonly RareDef[] = [
  // ── Old beasts ──
  { id: 'split_tusk', name: 'Split Tusk', desc: 'The tusk of an old boar. Used for the Cleave mark.', from: { k: 'old' }, chance: 0.6, said: 'There is an old boar out there with a split tusk. Be careful, it charges.' },
  { id: 'ledge_claw', name: 'Lynx Claw', desc: 'The claw of an old lynx. Used for the Execution mark.', from: { k: 'old' }, chance: 0.6, said: 'An old lynx has been following the herds. It goes after the weak ones first.' },
  { id: 'crown_point', name: 'Antler Tip', desc: 'The tip of an old stag\'s antler. Used for the Swiftness mark.', from: { k: 'old' }, chance: 0.6, said: 'There is an old stag that nobody has been able to catch.' },
  { id: 'salt_horn', name: 'Ram Horn', desc: 'The horn of an old ram. Used for the Thorns mark.', from: { k: 'old' }, chance: 0.6, said: 'An old ram injured three of our guards. Stay out of its way.' },
  { id: 'ninth_ear', name: 'Alpha Hound\'s Ear', desc: 'The ear of an old hound. Used for the Evasion mark.', from: { k: 'old' }, chance: 0.6, said: 'I shot at that old hound from close up and still missed. It is very fast.' },
  { id: 'bread_paw', name: 'Bear Paw', desc: 'The paw of an old bear. Used for the Guardian mark.', from: { k: 'old' }, chance: 0.6, said: 'There is an old bear around here. It takes a lot to bring it down.' },
  // ── What captains keep ──
  { id: 'cut_tongue', name: 'Dried Tongue', desc: 'A trophy of a Vhar sorcerer. Used for the Silence mark.', from: { k: 'captain', kinds: ['caster'] }, chance: 1, said: 'Vhar sorcerers keep the tongues of their enemies.' },
  { id: 'great_knuckle', name: 'Brute\'s Knuckle', desc: 'The knuckle of a huge Vhar. Used for the Power mark.', from: { k: 'captain', kinds: ['brute', 'fighter'] }, chance: 1, said: 'Some of the Vhar captains hit so hard that they can break a wagon.' },
  { id: 'far_eyes_knot', name: 'Marksman\'s Charm', desc: 'A knotted charm of a Vhar marksman. Used for the Shadow mark.', from: { k: 'captain', kinds: ['archer'] }, chance: 1, said: 'You hardly ever see their marksmen. They say it\'s because of a charm.' },
  // ── Out of a war gate ──
  { id: 'door_chain', name: 'War Gate Cord', desc: 'A cord that held a war gate open. Used for the Vengeance mark.', from: { k: 'foe', who: 'front:road_chief', met: 'comes out of a war gate that is fully open' }, chance: 1, said: 'The leader of that war gate got faster every time we hit him.' },
  // ── From under the stones ──
  { id: 'sleepers_heel', name: 'Sleeper Stone', desc: 'A cold piece of a Stone Sleeper. Used for the Frost mark.', from: { k: 'foe', who: 'front:stone_sleeper', met: 'two of them appear at haunted ruins near peaceful settlements' }, chance: 0.6, said: 'The ground freezes wherever a Stone Sleeper stands.' },
  { id: 'eaten_light', name: 'Grave Candle', desc: 'A candle from an old tomb that never burns down. Used for the Shadow Lining mark.', from: { k: 'foe', who: 'front:first_king', met: 'appears at a haunted ruin when the dead have risen' }, chance: 1, said: 'The undead stay away from the light of a grave candle.' },
  // ── Out of the halls ──
  { id: 'dead_weight', name: 'Iron Weight', desc: 'A heavy weight from the Granary. Used for the Desperation mark.', from: { k: 'hall', hall: 'tally' }, chance: 0.35, said: 'Harl and Dunn in the Granary fight in turns. Attack the one who is down.' },
  { id: 'cold_punch', name: 'Smith\'s Punch', desc: 'A tool from the Foundry. Used for the Exposure mark.', from: { k: 'hall', hall: 'hammer' }, chance: 0.35, said: 'The smiths in the Foundry know every weak spot in Vhar armor.' },
  { id: 'unlit_wick', name: 'Lamp Wick', desc: 'A wick from the Beacon Tower that is always warm. Used for the Warding mark.', from: { k: 'hall', hall: 'lamp' }, chance: 0.35, said: 'I saw a dead Vhar get up again in the light of the Beacon Tower.' },
  // ── And elsewhere ──
  { id: 'singers_ash', name: 'Shaman\'s Ash', desc: 'Vhar shamans rub this ash on their hands to protect them from fire. Used for the Fire Lining mark.', from: { k: 'foe', who: 'front:singer', met: 'found in most Vhar camps' }, chance: 0.08, said: 'Vhar shamans hold fire in their bare hands. It must be the ash they use.' },
  { id: 'shared_cup', name: 'Ancient Cup', desc: 'A cup from an ancient cache. Used for the Healing mark.', from: { k: 'cache' }, chance: 1, said: 'There are ancient caches high up in the rocks. You have to climb to reach them.' },
];
export const RARE: Readonly<Record<string, RareDef>> = Object.fromEntries(RARES.map((r) => [r.id, r]));
