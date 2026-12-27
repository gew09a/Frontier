# party_map

Asked for by a player: the marks of the party on the round map and the big one are too large, and not always where the people are.

**Why they stood in the wrong place**
- **Round map, whoever is further off than it reaches.** The mark was made smaller with `scale: .82`. That property is applied outside `transform`, which holds the place, so the way from the corner of the map was shrunk with it: the further from that corner, the further off. Measured in `/ui-preview.html`: somebody 60 m east and 90 m north stood 55 px *west*, outside the ring; in the abbey somebody due east stood to the north.
- **The dots for things to gather** had the same fault with `rotate: 45deg`: one meant for (300, 200) was drawn at (71, 354).
- **Big maps.** Marks pushed one another, and mine, 26 px apart. On the map of the land one pixel is about six metres, so somebody beside me was drawn 150 m away.
- **On changing land**, the new land was told at once and the new place up to a quarter of a second later, so for that long the old place was read on the new map.

**What it is now**
- Big map 16 px instead of 28, round map 14 instead of 18. Too far off for the round map: a plain dot at the rim with a point on it that says which way.
- A mark leaves its place by 6 px at most. Names still go one below the other.
- Whoever is behind a door of this land (Briarvale, a dungeon) has a dashed mark at that door on the round map too, as on the big one.
- The place is sent together with the news of the new land. No new message, no new field.
- `placedMarks.test.ts` fails when a mark on a map is scaled or turned from outside.

**Not done:** on the old map of the frontier, people inside a settlement's picture still stand at its rim, as my own mark does (`besideSpots`). Not looked at in a running game with two players, only in the preview and in server tests.
