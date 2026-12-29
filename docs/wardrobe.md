# The wardrobe

What a player wears is seen on the character, piece by piece, by everybody. This is how it works and how to add to it.
Code: `packages/client/src/render/characters/outfits/`. Words for looks: `packages/shared/src/items/looks.ts`.

## From an item to a picture

1. Every item carries `look` = `<slot>/<style>/<palette>`, e.g. `chest/footman/iron`. The server sends the visible ones of every player as `EntityFull.gear` (slot → look) and sends the whole list again when one changes.
2. `Actors.ts` hands it to the character: `createCharacter({ …, gear, later })` and `view.setGear(gear)`. `null` or missing: the class as everybody knows it (`CLASSIC` in `dress.ts`). `{}`: shirt and breeches.
3. `catalogue.ts` turns a look into a `Garment`: a `Piece` (how it is cut) and a `Palette`. It never fails. An unknown style follows `like`, then becomes the plain thing for that place and class; an unknown palette becomes the style's first one.
4. `dress.ts` makes a plan: which regions of the bare body are still to be seen, which pieces, which clips. Each step is sewn once (`tailor.ts`), packed small (`pack.ts`) and kept; then all of them are merged into **one mesh, one material, one draw call** (plus ink and shadow, as for every other body).
5. The body (skin, face, hair, beard, jaw, shirt) comes from the name (`body/person.ts`): the same person for everybody, always.

Garments are sewn part by part (`stitches()`), so strangers are dressed in slices of 2.5 ms per picture, shared by all who wait, and appear when they are finished; whoever changes clothes keeps the old ones on until then. My own character is made at once. Outfits are shared by people who look the same, counted, and thrown away when nobody wears them (the last ten are kept). Beyond 24 m the parts drawn inside `b.fine()` are left out.

## Adding a style

1. Name it in `looks.ts` (`note`: what one recognises from ten steps away). Styles are added, never renamed: items in the database carry them.
2. Write a `Family`: one `Piece` per slot. Put it in `cloth/`, `leather/`, `mail/` or `specials/` and register it in that folder's `index.ts`.

```ts
export const heron: Family = {
  shoulders: {
    home: 'ranger',            // whose body it is drawn on; it is refitted to the other two by itself
    hides: [], tells: ['bulk'], // regions not drawn under it; what it tells hoods and capes
    build(b) { b.both('pad', loft([{ y: -0.1, rx: 0.13, rz: 0.15 }, { y: 0.08, rx: 0.05, rz: 0.06 }], { n: 8 }), hide_(b.pal.main)); },
  },
  // Out of what another family has: `dyed` changes colours, `plus` sews something on.
  chest: plus(scout.chest!, (b) => b.part('chest', feather(0.2, 0.05), trim_(b.pal.pale))),
};
```

- `b.part(bone, poly, paint)`: coordinates are relative to the joint, y up, z forward, metres. `b.both('pad' | 'arm' | 'fore' | 'hand' | 'leg' | 'shin' | 'foot', …)` draws the left one and mirrors it. `b.fine(() => …)` for rivets and stitches. `b.own(() => …)` for what must not be refitted (weapons).
- Forms are in `kit.ts` (skirts, capes, lames, horns, feathers, fur, scales, buckles) and in `forms.ts` of each folder. Skirts and capes hang on joints that swing: use `skirt()`, `hang()` and `cape()`.
- Paint names a role, never a colour: `cloth_(b.pal.main)`, `plate_(b.pal.metal)`, `gem_(b.pal)`, `rune_(b.pal)`. `gem_` and `rune_` shine by themselves only in palettes that have a `glow`.
- `asks: ['cloak']` and then `b.with.cloak`: for spines and tails that would stick through a cloak. It costs one more version in the cache, so ask only for what you need.

3. Look at it: `npm run dev:client`, then `/preview.html?mode=wear&who=ranger%232:heron/moss&yaw=20,200&anim=idle,run`. More below.
4. `npx vitest run packages/client/test/outfits.test.ts`. It builds every style of `looks.ts` by itself: size, triangles, weights, colours, and whether it differs in shape from its relatives in at least five of eight pieces.

What makes a good one: it must be known from behind, nine metres away, in one dark tone. So first a silhouette (hat, shoulders, hem), then two big areas of colour and one accent, details last. A palette that is one metal all over gets a second colour in `SPICE` (`palettes.ts`).

### A weapon

Style `<type>_<make>` or, with a name, an entry in `weapons/named.ts`. Weapons are drawn upright, y along the blade, the hand at 0, edge to −x; `held()`, `heldHaft()`, `staff()`, `bow()`, `shield()` and `off()` put them into the hand and say where shots leave (`reach`). The kind decides the clips (`stance.ts`): fists, one, shield, pair, two, staff, wand, bow. A new way to hold something is a new `AnimSet` in `clips/hero.ts`; contact is always at 0.35 of a strike.

## A person in a window

`createDoll(canvas, { classId, seed, looks, yaw?, ready?, drag? })` in `outfits/doll.ts`: `setLooks`, `setWho`, `turn`, `resize`, `dispose`. `seed` is `hashString(name)`. It draws itself, 30 times a second, only while the canvas is on the page; mouse and arrow keys turn it. The character window uses it through `render/portrait.ts`.

## In the saddle

How somebody rides follows from the same grip: `RIDING` in `clips/ride.ts`, handed over as `AnimSet.saddle`. Skirts swing out with the thighs (`seated` in `secondary.ts`). To look at it: `?mode=cells&cells=mage%2Bmainhand/wand_runed/storm@mount_wyvern~cruise~0.3~50~8~2.3`.

## What a crowd costs

Thirty strangers in thirty different outfits (`?mode=wear&crowd=30`): one mesh and one material each, about 6,300 triangles, 16.5 MB together, 0.4 ms per picture to pose them all. Dressing one of them the first time takes about 23 ms of processor time, in parts of which 99 of 100 are shorter than 2.5 ms.

**Whoever is not dressed piece by piece** (enemies, soldiers, townsfolk) has no mesh of his own: all who have the same body are drawn in one go, `render/characters/ranks.ts`. Each keeps his pose, his state and his line of bones; `Member` is what the ranks know of him. Three bands by distance, the second and third with fewer triangles (`thin.ts`), in each one draw for bodies, one for ink and one for shadows, so a battle of three hundred is about forty calls. Whoever becomes unlike the others (a ghost, somebody in the saddle) calls `alone()` and has a mesh again. A shader for bodies has to go through `materials/ranked.ts`, or it draws one and not many.

With many about, the nearest are posed in every picture and the others less often (`POSES` in `game/Actors.ts`), names are given to my target, to whoever is about to strike me and to the nearest of the rest (`ui/parts/nameplates.ts`), and on Potato only the nearest of those far off have a body (`afar` in `render/graphics.ts`). What the server tells of a crowd: `server/src/net/crowd.ts`.

To try it: `/army 300`, `/army 300 come`, `/army away`; `?mode=army&world=frontline&n=300` and `?mode=army&world=frontline&side=1` in the preview. To measure: `WORLD=frontline npx tsx tests/bots/battle.ts` (server and wire), `npx tsx tests/bots/battlePage.ts --bare` (page; without `--bare` a machine that has no graphics card spends most of a fight painting the numbers over the heads, and that wait then looks like our own work). `--trace` says what lay in the longest waits.

## Preview

`/preview.html?mode=wear` and

- `kind=mail|leather|cloth|cloak|sword|…` `[&special=1][&pal=gold][&more=<garments>]` all styles of a kind, plainest first;
- `who=warrior%233:footman/iron%2Bmainhand/mace_fine/bronze;mage…` anybody in anything (`%23` is `#`, `%2B` is `+`);
- `yaw=20,200` `anim=idle,ready,run,attack,dead` `t=0,0.2` one row each; `cam=game` as one plays;
- `bust` heads only, as large as they go; `crowd=30` that many strangers dressed differently, and what it cost; `doll=<people>` windows.

## The select screen

`GET /api/characters` gives every character its visible `gear`, in the same words. Who has never been in the world is shown in the starting clothes. `entryScene.ts` puts the chosen one on the stage, with the face that goes with the name.

## Decisions

- Three bodies with the same joints in the same order. So one garment fits all, and changing clothes never touches the skeleton.
- Things found one by one never match, so the chest leads: the other clothes lean a third of the way toward its colours (`beside()`); trim, light, cloak and weapons stay what they are.
- Rings, neck and trinkets are never drawn.
- A two-hander hides whatever the off hand holds. A bow without a quiver gets a plain one.
- The off hand of a mage always casts: wand, orb, tome and dagger share one set of clips.
- Starting clothes are styles of their own (`recruit`, `novice`, `woodsman`): the class at a glance, and room to grow.
