# Parties, private copies and dungeons

Status and design notes of the `party` stream. The last part explains how to build another dungeon.

## Decisions
- **A zone has a key.** `Zone.key` is the `ZoneId`, or `id#n` for a private copy. `World.zones` is keyed by it, `PlayerEntity.zoneKey` says where somebody is. Clients only hear the `ZoneId`.
- **Copies are made on entering** and belong to a party, or to one player. A solo copy becomes the party's when its owner joins one. Kept while anybody is inside and 10 minutes after, at most 40 at once, reset by the leader while nobody is inside.
- **Saving**: whoever is inside a copy is stored as standing before the entrance (`PlayerEntity.outside`). Where they stood inside is only remembered by the copy itself. So nothing new is stored and there is no migration 011.
- **Parties live in memory**, by character id, so a dropped line does not end one. A restart does.
- **Interiors are made of convex pieces of floor.** The walls are the outline of all pieces together, so a room cannot leak. One height per place: rooms lie on several levels, but never one exactly above another. Ledges are real, one can jump down.
- **Everything that moves in a dungeon** (doors, water) is a small state both sides rebuild the same colliders from, as towns in the frontier do.
- **Numbers of dungeon enemies are for one player.** `dungeonScale` makes them stronger for two to five.

## The Drowned Abbey, plan
x east, z south, entrance in the south. Levels 10 to 14.

    porch (0,62) --great door, barred from inside--> nave (0,29) --> crossing with the pit (0,-10) --> choir (0,-32)
      |                                               |  crypt stair, west                ^ night stair, east
    parlour (17,61) -> cloister (36,34) -> day stair (51,6) -> scriptorium (39,-3), one floor up
                         |                                     crypt (-40, 5), one floor down -> pit
                       refectory (67,34) -> kitchen -> cellar (optional boss)
