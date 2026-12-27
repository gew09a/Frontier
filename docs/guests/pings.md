# pings

Asked for by a player: a party can point at places on the map, and set waypoints.

**What it does**
- On every big map (Briarvale, the Aldermark, a dungeon, the old frontier): **right click** is a ping, **double click** sets my waypoint, double click on it takes it away. On the round map a right click pings. Without a party nothing of it is there.
- A ping is seen and heard for 8 seconds by those of the party who are in the same land, and the same copy of a dungeon. A waypoint stays until its owner moves it, takes it away or leaves the party. One of each for every member, in the colour of the class, with the name. On the round map whatever is too far off lies at the rim.

**On the wire**
- New from the client: `partyMark` with `ping`, `way` or `unway`. A message of its own so that it has its own limit in `net/validate.ts`: 2 a second, 6 at once. The client keeps to one of each kind in 0.6 s.
- New from the server: `partyPing`. Waypoints travel inside the `party` message (`WireMember.way`), so joining, coming back and changing land need nothing extra.
- The server checks: in a party, the land the sender is in, within its bounds. What does not pass is dropped, and the sender is told again how things are. Nothing is saved.

**Where**: `server/src/world/party/marks.ts`, `client/src/ui/map/marks.ts`, `client/src/ui/css/partyMarks.css`; a line or a few in the maps, `Intents`, `Session`, `State`, `parties.ts`.

**Tests**: `party.test.ts` and `validate.test.ts` (server), `ui-marks.test.ts` (client), `m17-party-marks.spec.ts`: a browser and a bot in one party, on Briarvale's map. Pictures: scenes `valemarks`, `landmarks`, `roundmarks`.

**Not done, not seen**: nothing in the world itself (no pillar of light) and nothing on the compass. A right click with two fingers has not been tried on a real Chromebook. The sound is the one of a spell that is ready again.
