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
  { id: 'split_tusk', name: 'Split Tusk', desc: 'One tusk, two points. He never did decide which one to use.', from: { k: 'old' }, chance: 0.6, said: 'He does not gore one man. He gores whoever is standing there.' },
  { id: 'ledge_claw', name: 'Ledge Claw', desc: 'Hooked, and still patient.', from: { k: 'old' }, chance: 0.6, said: 'It follows a herd for days. It only ever takes the one that limps.' },
  { id: 'crown_point', name: 'Crown Point', desc: 'The last finger of a red antler. It is warm on one side.', from: { k: 'old' }, chance: 0.6, said: 'Two of ours had it between them. Then they had each other between them.' },
  { id: 'salt_horn', name: 'Salt Horn', desc: 'Ridged like a sea wall, and about as friendly.', from: { k: 'old' }, chance: 0.6, said: 'Three of the watch hit it. All three are in the sick tent, and it is not in ours.' },
  { id: 'ninth_ear', name: 'Ninth Hound\'s Ear', desc: 'It turned when you said its name. You put it in a box.', from: { k: 'old' }, chance: 0.6, said: 'I threw at it from four paces. I have never missed from four paces.' },
  { id: 'bread_paw', name: 'Bread Paw', desc: 'Broad as a shovel. It smells of honey and somebody\'s porch.', from: { k: 'old' }, chance: 0.6, said: 'They leave bread out so that it looks at them and not at the children. It works, too.' },
  // ── What captains keep ──
  { id: 'cut_tongue', name: 'Tongue on a Cord', desc: 'Dried, and tied to eleven others. You left the others.', from: { k: 'captain', kinds: ['caster'] }, chance: 1, said: 'Their word-speakers keep the tongues of those they have shouted down.' },
  { id: 'great_knuckle', name: 'Great Knuckle', desc: 'From a hand that only ever did one thing.', from: { k: 'captain', kinds: ['brute', 'fighter'] }, chance: 1, said: 'The big ones wait, and wait, and then there is a hole where the cart was.' },
  { id: 'far_eyes_knot', name: 'Far Eye\'s Knot', desc: 'Tied so that nobody sees it is tied.', from: { k: 'captain', kinds: ['archer'] }, chance: 1, said: 'Have you ever seen one of their marksmen? No. That is what the knot is for.' },
  // ── Out of a war gate ──
  { id: 'door_chain', name: 'Gate Lace', desc: 'Gut and hair, three strands. It held a gate up, and it still pulls.', from: { k: 'foe', who: 'front:road_chief', met: 'comes out of a war gate that has been left alone until there is a road through it' }, chance: 1, said: 'He was bleeding when he came out, and with every drop he got quicker.' },
  // ── From under the stones ──
  { id: 'sleepers_heel', name: 'Sleeper\'s Heel', desc: 'Stone, and cold enough to leave the skin of your thumb on it.', from: { k: 'foe', who: 'front:stone_sleeper', met: 'two of them get up where a ruin stirs, in a place at peace' }, chance: 0.6, said: 'Where it had stood nobody could walk for a while. We tried. It was undignified.' },
  { id: 'eaten_light', name: 'Grave Candle', desc: 'Somebody lit it under the stones before there was a road here. It burns, and it gets no shorter.', from: { k: 'foe', who: 'front:first_king', met: 'gets up in a ruin that has been left alone until the dead walk' }, chance: 1, said: 'What it shines on, they leave alone. Melt some into a hood, and the dark looks elsewhere.' },
  // ── Out of the halls ──
  { id: 'dead_weight', name: 'Dead Weight', desc: 'One of the big ones off the scale. Somebody has filed it, so that it lies.', from: { k: 'hall', hall: 'tally' }, chance: 0.35, said: 'They have a hoist in there. One goes up when the other comes down. Hit the one that is down, and see what the other does.' },
  { id: 'cold_punch', name: 'Cold Punch', desc: 'For making a hole in a plate that somebody is going to wear.', from: { k: 'hall', hall: 'hammer' }, chance: 0.35, said: 'Every mail they make in there has one ring that is not closed. The smith knows which. He is not telling us, so somebody had to take the tool.' },
  { id: 'unlit_wick', name: 'Unlit Wick', desc: 'It has never been lit. It is warm.', from: { k: 'hall', hall: 'lamp' }, chance: 0.35, said: 'I saw him fall under that light. I saw him get up again. I have stopped telling people.' },
  // ── And elsewhere ──
  { id: 'singers_ash', name: 'Singer\'s Ash', desc: 'They rub it on their hands before they pick up the fire.', from: { k: 'foe', who: 'front:singer', met: 'in every camp of theirs, but not every one has enough of it on him' }, chance: 0.08, said: 'Watch a Bone Singer\'s hands. He holds the thing. He is not burnt.' },
  { id: 'shared_cup', name: 'Shared Cup', desc: 'Six people have bitten the rim. One after the other, by the look of it.', from: { k: 'cache' }, chance: 1, said: 'Whoever put those caches up there had friends. Nobody climbs that for himself.' },
];
export const RARE: Readonly<Record<string, RareDef>> = Object.fromEntries(RARES.map((r) => [r.id, r]));
