# The ground of a dungeon

What a dungeon stands on, written so that whoever plans one (`dungeons/<id>/`) and whoever draws one (`client/render/env/dungeon/`) can
start before all of it works. **docs/DUNGEON_WORLDS.md says what a dungeon has to be; this says what there is to build it from.** What stands
here keeps its names. The last section says what works already.

Metres, x east, z south, y up, yaw 0 looks south. All types are in `packages/shared/src/dungeons/types.ts`.

## In short

- **Land** (`lands`): sculpted ground on a grid. Valleys, terraces, streets that fall and bend, scree, islands of rock.
- **Floors** (`floors`): flat pieces, ramps, stairs, as before. Houses, naves, bridges. They lie on the land and in it, and meet it without a seam.
- **Tiers** (`tier: 'walk'`): one above the other. A bridge over a court, a gallery over an aisle, a cellar under a church, a stair round a tower.
- **Edges** (`edge`, `sides`): what the outline is. Rock, masonry, a parapet, a kerb one can jump over, or nothing.
- **Falls** (`falls`, `deeps`): what it costs to fall, and where whoever falls into the deep comes back.
- **Ways back** (`fixtures` with `leads`), **stretches** (`stretches`), **the map** (`sheets`).

A dungeon without any of it is what it was. The old ones run on unchanged.

## Land

```ts
interface LandDef {
  /** The room (place) it is, where `places` does not say otherwise. */
  room: string;
  tier?: string;
  /** In order, as many corners as it takes; it may bend in. Where it ends, `edge` begins. */
  outline: readonly Pt[];
  /** Metres between two corners of the grid: 1 unless said. 0.5 for small places with fine steps. */
  cell?: 0.5 | 1 | 2;
  /** What it is before anything is done to it. */
  y: number;
  /** One after the other, as with a spade: the later one works on what the earlier ones have left. */
  forms: readonly LandForm[];
  /** Parts of it that are other rooms: the later one wins. Rooms carry name, light, sound and height. */
  places?: readonly { room: string; shape: readonly Pt[] }[];
  /** What it is covered with: 'earth' unless said. Words of the drawing side. */
  paving?: string;
  edge?: EdgeKind;
  sides?: Readonly<Record<number, EdgeKind>>;
}

type LandForm =
  /** Flat at `y` inside, and over into what lies round it within `bank` metres. bank 0: a cliff (one cell wide on the grid). */
  | { k: 'level'; shape: readonly Pt[]; y: number; bank: number; paving?: string }
  /** Tilted: y[0] at `from`, y[1] at `to`. */
  | { k: 'slope'; shape: readonly Pt[]; from: Pt; to: Pt; y: readonly [number, number]; bank: number; paving?: string }
  /** A street, a causeway, a towpath: level across, along knots with a height each. Bends are round. */
  | { k: 'way'; line: readonly Knot3[]; wide: number; bank: number; paving?: string }
  /** Dug out along a line, by so much: a stream, a ditch, a sunken lane. */
  | { k: 'bed'; line: readonly Knot3[]; wide: number; bank: number; paving?: string }
  /** Added on: a spoil heap, scree, a mound. `flat`: how much of its radius is level on top. */
  | { k: 'heap'; x: number; z: number; r: number; h: number; flat?: number; paving?: string }
  /** Added on along a line: a dyke, a spur of rock. */
  | { k: 'ridge'; line: readonly Knot3[]; wide: number; paving?: string }
  /** Uneven by so much, in waves so long. */
  | { k: 'rough'; amp: number; wave: number; shape?: readonly Pt[]; seed?: number }
  /** Nobody gets in there: a stack, a pillar, the island in the mere. Its edge is like the outline. */
  | { k: 'rock'; shape: readonly Pt[]; edge?: EdgeKind }
  /** Only what it is covered with. */
  | { k: 'cover'; shape: readonly Pt[]; paving: string };
/** x, z, and a height (way), a depth (bed) or how much is added (ridge). */
type Knot3 = readonly [x: number, z: number, y: number];
```

The land is triangles, split along (0,0)-(1,1) like every other ground of ours (`heightfield.ts`). Feet, eyes and picture use the same ones.

**What one gets up.** Up to 40 degrees one walks. Steeper land is a wall: nobody gets up, whoever stands on it slides down, and one may jump
down. A terrace of 5 m is therefore a `level` with `bank: 0`: down in one leap, up only by the ramp. Floors keep their old rule (stairs up to 47
degrees).

**Land or floor?** Land for whatever has grown or slid. A floor for whatever somebody has built with a straight edge. On a grid of one metre a cliff is
one metre wide at its foot; a dry wall that has to be sharp is a floor that lies on the land (its side is then exact, and told in `drops`).

```ts
// A valley that falls from the gate to the mere, a street in it that bends, and two terraces on its west side.
lands: [{
  room: 'valley', outline: VALLEY, y: 4,
  forms: [
    { k: 'slope', shape: VALLEY, from: [0, -140], to: [0, 120], y: [9, -3], bank: 0 },
    { k: 'rough', amp: 0.35, wave: 17 },
    { k: 'level', shape: TERRACE_1, y: 11, bank: 0, paving: 'orchard' },
    { k: 'level', shape: TERRACE_2, y: 16, bank: 0, paving: 'orchard' },
    { k: 'way', line: [[-40, -30, 11], [-46, -8, 13.5], [-52, 4, 16]], wide: 5, bank: 2 },
    { k: 'way', line: [[4, -120, 8], [-6, -70, 6.5], [10, -20, 4.5], [8, 30, 3]], wide: 9, bank: 3, paving: 'cobble' },
    { k: 'heap', x: 34, z: -12, r: 14, h: 6, paving: 'rubble' },
  ],
  places: [{ room: 'street', shape: STREET }, { room: 'shore', shape: SHORE }],
  edge: 'rock',
}],
```

### A piece of the country

A dungeon under the open sky lies somewhere, and one sees it from the road. Then its land is the country's own:

```ts
lands: [{ room: 'cove', outline: COVE, y: 0, country: { grows: true, cleared: [YARD] }, forms: [ /* what has been done to it since */ ] }],
```

`x` and `z` are the country's own numbers then, everywhere in the dungeon: outline, floors, packs, marks, all of it. The heights are the country's to less than a hair (its own grid of 2 m; `cell: 1` has the same ground
and room for finer work), and feet go the same way inside and outside. `grows`: its trees and rocks stand there too, and are walked round, but not under floors and not in `cleared`; the drawing side finds them in
`DungeonGround.wild`. Beyond the outline `contHeight(x, z)` goes on as ever: hills, towns and towers stand where they stand. More than one land with `country` may lie side by side; the box round the outline should not
be more than about 600 m wide. Water of the country is not taken over: write `pools`, or a `deeps` for the sea. `forms` that change the ground also change what one sees from the road, so the drawing of the open world has to
know them: keep them to what the country's makers put there as well, or to what cannot be seen from outside.

**Before anything is built:** `npx tsx scripts/dungeon-cutout.ts <outline.json> [picture.png]` looks at an outline (`[[x, z], ...]`): how large and how high it is, how much of it one can walk on, what stands there, and side by side
what keeps people out: rock nobody gets up, deep water, a drop, a road, or nothing. Where it says OPEN the country has to do something about it first (docs/DUNGEON_WORLDS.md, "Where it lies"); a wall of our own is no answer.

The land has to be there before anybody asks for such a ground. The server has it from the start; the browser fetches it on the way in, if it has not yet been on the continent.

## Floors

As before, and three things more:

```ts
interface FloorPiece {
  …
  tier?: string;
  /** A stretch of a way or of a winding stair: `y` along the first side (corners 0 and 1), this along the opposite one (2 and 3). Four corners. */
  rise?: number;
  /** What its outline is where nothing carries on: 'wall' unless said. */
  edge?: EdgeKind;
  /** For single sides: by the corner the side begins at. */
  sides?: Readonly<Record<number, EdgeKind>>;
}
```

A floor that lies on land wins there, whatever its height: a church on a hill needs no hole in the hill. Where its side stands above the land there is
a face, where the land is higher the land is the face; where both are level one walks over.

Helpers, so that nobody works out corners:

```ts
band(line: readonly Knot3[], wide: number, more): FloorPiece[]            // a way with bends and heights, mitred
wind(x, z, r, wide, from: number, to: number, y0, y1, more): FloorPiece[] // a stair round something, angles in turns (0 to 1 once round)
rect, ngon, strip                                                          // as before; any yaw is as good as any other
```

## Tiers: one above the other

Whatever has `tier: 'name'` lies on a tier of its own; without one it is on the ground. Land, floors, gates, props, pools, fixtures, packs, traps, marks,
checkpoints, bosses, pans, turns can have one. `x` and `z` are always the true place.

```ts
// A walk 22 m over the court. It ends on the roofs at both sides, which are ground there.
floors: [
  { room: 'roof_w', shape: rect(-60, 10, -30, 40), y: 22 },
  { room: 'court', tier: 'walk', shape: strip(-30, 25, 20, 25, 3.4), y: 22, edge: 'parapet' },
  { room: 'roof_e', shape: rect(20, 10, 50, 40), y: 22 },
  { room: 'court', shape: rect(-30, 0, 20, 60), y: 0 },
],
packs: [{ id: 'walk_watch', room: 'court', tier: 'walk', x: -5, z: 25, … }],
// A stair once round the tower, 9 to 40 m up, open to the outside.
...wind(70, -40, 9, 3.4, 0.25, 1.2, 9, 40, { room: 'tower', tier: 'stair', sides: OUTSIDE_OPEN }),
```

**Which floor somebody is on** is decided by his feet: the highest one that is not more than a step (0.6 m) above them. So nobody writes down where a
bridge begins: where its end is level with what it meets (0.3 m), one walks over, and there it has no edge. Whoever jumps down onto a bridge lands on
it; whoever goes over its side falls to what is below.

**A bridge begins** with its first side (corners 0 and 1) or its last on the line where the floor it comes from ends, or a hand's breadth over it. A stair that
ends under the floor it leads to bumps one's head: let that floor begin at the stair's last side.

**What two floors over one another need:** 4 m between them, 3 at the least, except in the last two metres before they meet. A tier never lies
over itself: a stair that goes round twice is two tiers.

**What goes from one to the other.** One sees, shoots and is shot at across tiers, if nothing is in between. Circles, cones, blows and things that move
through a room reach 3 m up and down, no further. Enemies find their way over stairs and bridges like people. They do not jump down.

## Edges

```ts
type EdgeKind =
  /** Masonry up to the room's `top`. What every outline was until now. */ 'wall'
  /** The same for feet and eyes, as high as the drawing side likes. */ | 'rock'
  /** 1.1 m: nobody gets over it, not in a jump and not in a dash; one sees and shoots over it. */ | 'parapet'
  /** 0.5 m: whoever wants to jumps over it. */ | 'kerb'
  /** Nothing. */ | 'open';
```

Floors: `'wall'` if nothing is said. Land: `'rock'`. Fights stand on ground whose edges are not open, unless falling is what the fight is about.

## Falling, and the deep

```ts
/** A share of full health for every metre beyond the first ones. Left out: { free: 7, per: 0.03, most: 0.6 }. Never the whole of what is left. */
falls?: { free: number; per: number; most: number };
/** Whoever comes below `y` here is brought back. */
deeps?: readonly DeepDef[];
interface DeepDef {
  id: string;
  /** Left out: everywhere where there is nothing else. */
  shapes?: readonly (readonly Pt[])[];
  y: number;
  /** After this long, to where he last stood firmly; or to a mark. */
  back?: 'edge' | string;  ms?: number;
  /** Share of full health. */
  hurt: number;
  /** Only until this has happened; only from this on (a sea that has come in); only while a clock is in this phase (a swell). */
  until?: string;  from?: string;  during?: 'clock:phase';
  /** For drawing: 'mere', 'dark', 'cloud', 'fire'. */
  look?: string;
}
```

Somebody who falls off a causeway into the mere goes under, and stands on the causeway again a second later, wet and poorer by `hurt`. Where a deep comes in later or only at
times nobody counts as standing firmly: he is brought back to where he walked in. Nobody swims in a dungeon and nobody is ever stuck. A **drop into the next stretch** is an open edge with ground below it and no way up: write a `gate` or a rope for the way back.

## Ways back, stretches, the map

```ts
interface FixtureDef { … /** Brings whoever uses it to this mark: a rope, a ladder, a crane. With `needs` it only works from the other side at first. */ leads?: string }
interface CheckpointDef { … tier?: string }
/** Two or three parts one can stop between. The first room of each has a checkpoint. */
stretches?: readonly { id: string; name: string; rooms: readonly string[] }[];
/** Pages of the map. Left out: one for each `storey`, as before. */
sheets?: readonly { id: string; name: string; rooms: readonly string[] }[];
interface RoomDef { … /** Which district it belongs to: a word of the drawing side for light, air and sound beyond `style`. */ district?: string }
```

`RoomDef.roof` knows `'rock'` and `'water'` beside the old ones and `'open'`. `'open'` over a laid floor is a yard: the rock stands back behind its walls. Over land it is open country, and the rock comes up to its edge. `RoomDef.top` is how high 'wall' edges go; what is above it is the drawing side's.

## What goes on there

Everything here is data. The types say the rest (`types.ts`); what is tested stands in `server/test/widePulse.test.ts`.

**A clock** is what a whole place goes by: a bell, a wheel, a swell. Both sides work it out from the time, so a stroke is heard, seen and felt in the same moment.

```ts
clocks: [{ id: 'bell', phases: [{ id: 'toll', ms: 81_000 }, { id: 'still', ms: 9_000 }] }],
rules: [
  { on: 'clock:bell:still', do: [{ t: 'gate', id: 'ward_4', open: true }, { t: 'water', pool: 'garth', level: 'low', seconds: 6 }] },
  { on: 'clock:bell:toll', do: [{ t: 'gate', id: 'ward_4', open: false }] },   // `spares: 'some_pack'`: not while that pack fights; the next time, then
  { on: 'use:rope', do: [{ t: 'clock', id: 'bell', to: 'still', run: false }] },   // it stands still for good
],
```

The drawing side: `clockAt(def, state.clocks[id], now)` gives phase, how long it has lasted and how long it will. `isPhase(def, state.clocks, 'bell:still', now)`.

**Senses.** `sight` on a pack: how far they notice somebody, metres. `senses` are hands on all that: whose (packs, rooms, districts), how much (`see`, `hear`, `pace`), and when
(`during` a phase, `near` somebody who has gone by, or turned by the act `senses`). All that lie on somebody at once are multiplied.

```ts
senses: [
  { id: 'deafened', districts: ['rock'], see: 0.6, hear: 0, during: 'bell:toll' },
  { id: 'sent_to_sleep', districts: ['ward'], see: 0.5, hear: 0, near: { pack: 'the_round', m: 8, ms: 45_000 } },
],
packs: [{ id: 'dormitory', sleeps: 'bell:toll', doing: 'sit', sight: 9, … }],         // asleep but for the stroke; `sleeps: true`: until somebody walks into them
hiding: { by: ['bed', 'bundle'], m: 3, ms: 2000 },                                   // whoever keeps still there is not noticed; `look: 'sheet'`: and everybody sees a sheet lie over him
```

**Rounds.** `round` instead of `path`: over slopes, stairs and bridges, a thousand metres if need be. Where they are follows from how far they have gone, so they cost nothing, go on
where nobody is, are seen from the other end of the valley, and are the same every time.

```ts
round: { line: [[-34, -12], [-14, -6, 'walk'], [22, -6, 'walk'], [33, -4, 'ground']], pace: 1.7, file: 1.6, halts: 'bell:still',
  stops: [{ at: 1, ms: 4000, doing: 'watch' }, { at: 3, until: 'bell:toll', word: 'at_the_gate' }] },     // round:<pack>:at_the_gate
```

`gates: 'open'` on a round: its way is looked up as if every gate stood open. They have the keys: they go through one that is shut, and do not walk round half the place because of it. Without it they go round, and where
there is no way round straight through.

Act `{ t: 'send', pack, to: mark, ms }`: they go there, stay, and go back to what they were at. In a fight they do not listen, unless it says `breaks: true`: then they leave it as they
are, wounds and all, nobody can touch them on the way there, and they go back to where they stood before the fight. For packs only: a host has `away`.

**Calls for help.** `linked` come at once, as before. `calls: { packs, abil: 'e_horn', by: 2, afterMs: 1500 }`: one of them has to get a cast out first (`e_whistle` 1.3 s, `e_shout` 1.6, `e_horn` 2.6,
`e_ring_alarm` 3.2; or one of your own). Broken off, or he is dead, and nobody comes. They come from any distance. Who sleeps or hears less than half does not come. Act `{ t: 'rouse', packs }`: they come anyhow.

**What has been left out.** `{ t: 'if', has: 'pack:ringers:down', not: 'use:candle_3', do, else }`, also in the phases of a boss: that is how the last one knows who is still on duty. `{ t: 'word', word }` says a word of
your own. A `line` on the floor says `line:<id>` when somebody steps over it, and not when he jumps. A boss can have enough: `{ t: 'away' }`, and `boss:<id>:away` happens instead of `down`.

**People who are nobody's enemies.** `folk`: a body, a place, what he is at, a round with stops. Nobody can speak to him or strike him; he is drawn, and the drawing side asks `folkAt(f, now - state.startedAt, out)` where he is, so he costs the server
nothing and everybody sees him in the same place. `waits` and `until`: when he comes and goes. He goes from corner to corner in a straight line. `clock`: his time begins when that (stopped) clock is started, he goes his way once and stays at its end: that is how a last scene is played.

**Being carried.** A fixture with `rides` (and `leads`): a boat, a basket, a line across a ward. `line` is x, z and height of whoever is on it; `boards: 2500` waits so long and takes along whoever stands within 4 m.
One looks about, has no hand free, and nobody strikes. The drawing side: `state.riders[entity]` with `rideOf`, `onRide`. `pose`: how he is on it, one of the pastimes, or `lies`.

**Whoever does not want to fight any more.** `{ t: 'peace', boss }`: he counts as down, with everything that waits for it, and stays where he is; `boss:<id>:peace` happens first, so that other rules can tell the two apart. `{ t: 'truce' }`: from now on no pack is
anybody's enemy; they sit down where they are, and what needs one of them to fall is free. Of the bosses only the last one still looks for a fight; the others leave one alone. `friend: true` on a pack: nobody's enemy from the beginning. It has a round like any other.
`{ t: 'follow', pack, who: 'use:whistle' }`: runs after whoever did that first; without `who` it stays. `{ t: 'gone', pack, unseen: true }`: is not there any more, but never before anybody's eyes; then `gone:<pack>` happens.

**Being taken for one of them.** `guise: { aura, still: 'bell:still', graceMs, off }`: whoever has that effect is noticed by nobody for as long as he does not jump, cast or fight, and stands while the clock is in that phase. Then he loses it, and has `graceMs` before anybody understands.
The effect itself is an ordinary one: its `speedMult` makes him walk. `besides: [{ id, pack, m, during?, wears? }]`: somebody has come within so many metres of the last one of a calm pack: `beside:<id>`, once each time he comes. `last: { aside, behind }` on a round with `file`: the last one walks by himself.

**What one can take hold of, and when.** On a fixture: `during: 'song:rest'` (nobody is even asked outside of that phase), `wears` (only with this effect; everybody else reads `else`), `lone` (not while somebody inside has its effect already), `until` (gone once that has happened),
`mine: 'use:horn'` (what lies there is for whoever did that first). `loot` works on a `thing` as well as on a chest, and `sure: [id]` in a loot table gives exactly that. A clock may have the same phase several times in a round: three tries are three `rest`s.

**Said by nobody one sees.** `{ t: 'voice', text, at: mark, m, by? }`: whoever is within so many metres reads it in the middle of the picture; `by`: not while that boss is fighting. `{ t: 'say', text, by: 'watch', last: true }`: somebody of a calm pack says it. `{ t: 'face', packs, mark, ms }`: they turn their heads.

**What stays.** `leaves: { on: 'use:bell', mark: 'tale:<region>:<quest>#<word>' }`: whoever was inside then remembers it for good. People outside may have words for him (`after: { '<quest>#<word>': [...] }`), and `been` happens when he comes in again.

**Floors that go up and down.** A hoist, a raft on a swell, the tip of a bough: a tier of its own. One steps onto it where it lies level with something, and whoever stands where it comes up or down stands on it; nobody is ever crushed. Enemies do not take it.

```ts
lifts: [{ id: 'hoist', room: 'shaft', shape: […], levels: { down: 0, up: 24 }, start: 'down', seconds: 9, gates: { up: ['landing'] } }],     // a cord: { t: 'cord', lift: 'hoist', here: 'down', there: 'up', boards: 2500 }
lifts: [{ id: 'bough', room: 'crown', shape: […], levels: { low: 31, level: 36 }, start: 'low', seconds: 2, by: { clock: 'wind', at: { gust: 'level', lull: 'low' } } }],
```

**Floors that let go.** A sail over a street, a trapdoor, ice: a lift that is `loose` at one of its levels. It sinks there under those who stand on it (that is the warning), and then carries nobody. `costs`: what it takes to fall
through it, instead of what the height would take. `rise`: it leans.

```ts
lifts: [{ id: 'sail_3', room: 'street', shape: […four corners…], levels: { tight: 9, slack: 7.8 }, start: 'slack', loose: ['slack'], seconds: 1.5, rise: 1.2, costs: 0.04 }],
rules: [{ on: 'use:winch_3', do: [{ t: 'lift', lift: 'sail_3', to: 'tight' }, { t: 'wait', ms: 45_000 }, { t: 'lift', lift: 'sail_3', to: 'slack' }] }],      // the winch: `again: true`
```

`vents`: air out of the floor, up with so many m/s, or (below 0) one falls no faster than that and lands softly. `winds`: carries whoever is in the air, `during` a phase, `until` something has happened. The drawing side: `liftHeight(def, lift, state, now)`, and `liftHolds(…)`: does it carry anybody.

**Doors and beds,** without being asked: a door that shuts on a fight lets in whoever stands before it for a moment, and whoever dies wakes up at that checkpoint already reached which is nearest to most of the living.

**Far off** (more than 62 m, up to 150): whoever stands under an open sky, under a river, or with more than 15 m of air over him (`roof: 'open'` or `'water'`, or `top`) is told of five times a second at most and in short: where, what kind, what he is at. In a house he is told of from 62 m on. Nobody further
than 52 m from every player fidgets or thinks; rounds and clocks go on.

## What the drawing side reads

`groundOf(id)` gives it, worked out once (true places everywhere in a `Tier`):

```ts
interface DungeonGround {
  readonly tiers: readonly Tier[];   // tiers[0] is the ground
  … height(x, z), inside(x, z), roomAt(x, z), colliders: as before, for the game. x there is the place on the tier's sheet: onSheet(x, tier.sheet).
}
interface Tier {
  readonly id: string;               // 'ground', or what the dungeon calls it
  readonly sheet: number;            // for onSheet and trueX (caves/under.ts); 0 for the ground
  readonly bounds: Bounds;
  readonly lands: readonly Land[];
  readonly pieces: readonly FloorPiece[];
  height(x: number, z: number): number;                // 0.2 µs or less on land, ask as often as you like
  inside(x: number, z: number): boolean;
  at(x: number, z: number): Spot | null;               // { y, room: RoomDef, paving: string | null, land: Land | null }
  /** Where nothing carries on: straight stretches, the normal looking in. `kind` says what stands there. */
  readonly walls: readonly WallSeg[];                  // WallSeg gets kind: EdgeKind; 'open' ones are not in here
  /** Where one can go over: higher and lower ground at both ends. Side of a floor, open edge, side of a bridge. */
  readonly drops: readonly DropSeg[];                  // LedgeSeg plus to: string | null (the tier below; null: a deep)
  readonly ledges: readonly LedgeSeg[]; readonly lintels: readonly LintelSeg[];   // as before
}
interface Land {
  readonly def: LandDef;
  /** Corners row by row from (minX, minZ), `cell` apart. */
  readonly minX: number; readonly minZ: number; readonly cell: number; readonly cols: number; readonly rows: number;
  readonly y: Float32Array;
  /** Per corner: an index into `pavings`, and into `rooms`. */
  readonly paving: Uint8Array; readonly pavings: readonly string[];
  readonly room: Uint8Array; readonly rooms: readonly RoomDef[];
  /** Per cell: 0 outside, 1 inside, 2 the outline goes through it (cut it along `walls`), 3 inside and all of it under a floor of the same tier. */
  readonly cover: Uint8Array;
}
```

Exported as `DungeonLand` and `DungeonSpot`, for `Land` and `Spot` are taken. `groundFor(def)` gives the same for a dungeon that is not in `list.ts` yet.

Cliffs inside the land are steep triangles; they are not in `drops` (they are not edges, one slides). Water is `pools` (level by level, as before) and `deeps`.
Free height over a place is `RoomDef.top` for masonry and otherwise the drawing side's affair, the camera's roof as well.

## Answers to what has been asked

- *Which height counts where there are two floors?* The highest one not more than 0.6 m above the feet.
- *Do props say which floor they stand on?* Yes: `tier`. Without it, the ground.
- *A pit one looks down into from its rim* needs no tier as long as its walls do not lean: it is one floor with a hole and a lower one in it.
- *Houses at any yaw, many small solids:* yes. 1000 solid pieces are no trouble, they are filed by place.
- *Low walls and sight:* what ends below 1.6 m hides nobody. From a terrace one looks over a wall of 3 m if one stands high enough: with land, sight goes by height.
- *150 to 180 enemies:* that is what it is made for; whoever is further than 60 m from everybody and has nothing to do sleeps. Measured when it stands.

## The measure

`npx tsx scripts/dungeon-measure.ts [id]` prints for each dungeon what a machine can say about docs/DUNGEON_WORLDS.md: ground in m², the way from the door to the
last boss and how straight it is, heights from lowest to highest, width of the way at its narrowest and in the mean, the four longest views along it, districts and
the way through each, packs, how many of them can be gone round, and where 30 m of the way pass without anything new.

## What works

| | |
|---|---|
| Land, edges, floors with `rise`, `band`, `wind`, `Tier` and `Land` for the drawing side | stands, tested (`shared/test/dungeonGround.test.ts`) |
| Tiers for feet: walking over, falling off, landing on, on both sides alike | stands, tested |
| Tiers for everybody else: who sees, notices, reaches and strikes whom, and the ways of enemies over stairs and bridges | stands, tested (`server/test/wideDungeon.test.ts`) |
| Falls and deeps, `leads` | stands, tested |
| Speed, for a valley of 43 000 m2 with six tiers and 34 gates: ground 0.3 s, ways 0.35 s, both once per start of the server; a height 0.3 µs; the way to somebody 25 m off 0.4 ms | measured in processor time |
| Seen in the real client, in the abbey's valley: steps, town, mere, bridges over streets, tiers over tiers, the camera between two floors, the map | walked from the door to the undercroft without one correction of the feet, on plain graphics. **Not seen:** the distance shown on a target across tiers |
| Clocks, senses, rounds, calls, words, lines, hiding, rides, doors that let in, beds near the living | stands, tested on the server (`server/test/widePulse.test.ts`); in the real client only the line and the clock have been seen |
| Many people in one place: the abbey's valley with 256 heads in 52 packs, ten rounds, five players in five corners: 0.4 to 0.9 ms a tick, 17 to 26 kB a second for each player | measured in processor time |
| Floors that go up and down by a cord or a clock (`lifts`), air that lifts or lets one down slowly (`vents`), wind that carries whoever jumps (`winds`) | stands, tested; hoist, raft and sail seen in the real client, but nothing draws them yet |
| Land cut out of the country (`country`) | stands, tested against the real country (`server/test/countryDungeon.test.ts`) |
| The proof-reader knows clocks, senses, rounds, calls, lines, lifts, rides | stands, tested (`shared/test/widePulse.test.ts`) |
| People who are nobody's enemies (`folk`): where they are | stands, tested; nobody draws them yet |
| Map by `sheets` (a page for each part), a veil that opens room by room, checkpoints by stretch | stands, tested (`client/test/wide-map.test.ts`), seen in the game |
| What a machine can say about DUNGEON_WORLDS.md: `npx tsx scripts/dungeon-measure.ts <id>` | stands |
| A look at a piece of the country before it is cut out: `npx tsx scripts/dungeon-cutout.ts <outline.json>` | stands |
| Stopping after a stretch and going on another evening | not built |

**Steps onto a floor.** Whoever walks against a floor whose side stands no more than 0.45 m above the land steps up onto it: a doorstep, a quay, a pavement need no ramp. For enemies the same.

**For whoever writes server code:** `playedOf(def)` is the dungeon as the server plays it. People, marks, traps, pools and checkpoints of a tier have the `x` of that tier's
sheet there; floors, land, gates and furniture stay in their true places. `trueX`, `trueDx` and `around` are for everything that asks how far away somebody is.
