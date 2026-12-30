# The continent: zones, roads, war and supply

Plan of 30 December 2026. 30 zones, 49 ways between them. Everything here is made from one table, `scripts/worldgen/continent/campaign.py`; the roads and gates were worked out on the land, so they run where a road would run. All names are working names.
Pictures: `docs/continent/roads.jpg`, `docs/continent/war.jpg`, `docs/continent/supply.jpg`.

## The short version
- **One empire, the Vhar.** They came from the uncharted east, crossed the Great Range and conquered the old kingdom in the west, whose royal city was Kingsford. Their capital is in the east.
- **We arrive at the far western end**, through the portal on the Saltmouth Coast. The capital, Vharrak, is at the other end of the emperor's road. That is the final target.
- **Players go where they want.** Nothing is locked and there is no required order. Difficulty makes three ways easier than the others: north along the coast, through the center, and south along the Inner Sea.
- **Four lines of defense** lie across them: the Western Range, the Great River, the Great Range, and the ring around the capital.
- **Difficulty goes in ten steps**, from the portal to the capital. How players grow stronger along the way is not decided yet.

## How a zone works
1. **A zone has a seat:** a city or fortress. Whoever holds the seat holds the zone.
2. **Every way into the next zone goes through one point:** a pass, a gate, a bridge or a causeway. There is a garrison on it.
3. **No way is ever locked.** A gate is a garrison. It can be stormed, slipped past or taken from behind, from either side, by anybody, on the first day. The mountains only decide where the ways are. The one exception is land that is not built yet: its gate stays shut until it is.
4. **Going deep is allowed, staying there is hard.** Whoever breaks through five zones ahead can raid, burn and steal. To hold a seat there he needs a line back for supply, and the enemy's reserves come for him first.
5. **Between seat and gates lie towns, farms, camps and patrols.** They are fought over every day, whoever holds the seat.
6. **A zone we hold is never quiet.** The enemy comes back by sea, over the passes and out of the uncharted land, always as strong as that zone. So a new player still has a war on the Saltmouth Coast when others are at the Great Range.

## How the empire is organized
Five commands. Each has a reserve army that marches to any zone of its own that is under attack. When the city of a command falls, its zones get no more reserves.

| Command | City | Zones |
|---|---|---|
| Western Command | Kingsford | Saltmouth Coast, Southwest Cape, Western Cape, Eastwood Vale, Western Moors, Mist Lakes, Giant Forest, Central Plains, Kingsford Fields, Southport Coast |
| Northern Command | Northmouth | Norhaven Woods, Pinewatch Highlands, North Coast, Northmouth, Great Marsh |
| Range Command | High Pass | Range Foothills, Frozen Highlands, High Peaks, Floating Mountains |
| Eastern Command | Eastwatch | Western Steppe, Dry Hills, Frosthaven Woods, Drywater Steppe, Eastwatch, Icebay |
| Capital Guard | Vharrak | Stonebridge, Redcliff Coast, Mesa Desert, Eastern Woods, Fire Lands |

**The four lines**
1. **Western Range.** Crossed by the Pine Pass, Northgate, the Western Gate, Kings Pass, the Timber Pass and the Timber Road on the coast. Kings Pass has the strongest garrison, because the emperor's road runs through it. Taking it from behind, out of Kingsford, is much easier than from the west.
2. **Great River and Great Marsh.** Only one bridge, at Northmouth, and three causeways that meet at Marshgate.
3. **Great Range.** The High Pass has a gate at each end. In the north there is only the Cliff Road, in the south only the Gulf Road and the Sky Pass. Whoever comes round through the north or south can take the eastern gate from behind and cut the pass off.
4. **Capital ring.** Desert Gate and Mesa Pass in the north, Redcliff harbor in the south. Then the city's own two gates.

## The three easiest ways east
Not a plan for the players, only where difficulty rises most evenly.

- **Northern route:** Saltmouth Coast, Western Moors, Norhaven Woods, Pinewatch Highlands, North Coast, Northmouth, Frozen Highlands, Frosthaven Woods, Drywater Steppe, Eastwatch, Mesa Desert, Fire Lands.
- **Center route:** Saltmouth Coast, Eastwood Vale, Western Moors, Central Plains, Kingsford Fields, Great Marsh, Range Foothills, High Peaks, Dry Hills, Mesa Desert, Fire Lands.
- **Southern route:** Saltmouth Coast, Southwest Cape, Giant Forest, Southport Coast, Stonebridge, Redcliff Coast, Fire Lands.

What happens on one of them helps the others. Without Northmouth no barges reach Kingsford. With the southern fleet gone, Redcliff is easier to land at. The High Pass costs far less when somebody stands behind it. With hundreds of players there are always several fronts open at different difficulty, and each of them helps the others.

## Supply
**Coastal zones** live on ships. They are cut off by taking the port or by sinking what goes in and out.

**Zones without a coast** live on rivers, roads and what they grow themselves:

| Zone | Lives on | Cut it here |
|---|---|---|
| Eastwood Vale | carts from Kingsford | Kings Pass |
| Western Moors | carts from Midfield | Western Gate |
| Central Plains | weapons from Kingsford and Northmouth | Grain Road, Northmouth Road |
| Kingsford Fields | barges from Northmouth, weapons from Rangefort | Marshgate, or Northmouth itself |
| Great Marsh | barges from Northmouth | the river at Barge Landing |
| Range Foothills | barges to Foothill Landing, grain from Kingsford | East Causeway and the river |
| High Peaks | carts from Rangefort in the west and Stonefort in the east | both gates of the High Pass |
| Floating Mountains | carts from Rangefort and Stonebridge | Sky Pass and Lower Lifts |
| Western Steppe | weapons from Eastwatch | Steppe Bridge |
| Dry Hills | carts from Redrock and Eastwatch | Desert Gate and Eastwatch Road |
| Drywater Steppe | barges from Frosthaven | the river at Rivermeet |
| Eastwatch | barges from Frosthaven, weapons from Redrock | River Bridge and Mesa Pass |
| Mesa Desert | barges from Redcliff past the capital | the Sea Gate |
| Fire Lands | barges and carts from Redcliff; grain comes by sea from Southport and Frosthaven | Redcliff harbor |

**What it does.** A zone that is cut off gets no reserves and no new weapons. The longer it lasts, the fewer men stand on its walls, and the weaker its gates. Never below half, so that a siege stays a fight. The same holds for us: a zone of ours with no way back to a port or to the portal cannot rebuild what it loses.

**What everything hangs on**
- **Northmouth** feeds the whole Great River. Without it Kingsford, the marsh and the foothills are on their own.
- **Kingsford Fields and Central Plains** feed the army of the west.
- **Rangefort** is the only place in the west where iron becomes weapons. Without it everything comes over the High Pass.
- **Redcliff** feeds the capital. As long as ships come in, Vharrak cannot be starved.

## Order of difficulty
| Step | Zones |
|---|---|
| step 1 | Saltmouth Coast |
| step 2 | Southwest Cape, Western Cape, Eastwood Vale |
| step 3 | Western Moors, Mist Lakes, Giant Forest |
| step 4 | Norhaven Woods, Central Plains |
| step 5 | Pinewatch Highlands, Kingsford Fields, Southport Coast, North Coast |
| step 6 | Northmouth, Great Marsh, Range Foothills |
| step 7 | Frozen Highlands, High Peaks, Floating Mountains |
| step 8 | Western Steppe, Dry Hills, Stonebridge, Frosthaven Woods |
| step 9 | Drywater Steppe, Eastwatch, Redcliff Coast, Mesa Desert, Icebay |
| step 10 | Eastern Woods, Fire Lands |

This is only an order. What strength looks like, whether tiers of gear or something else, is open, and nothing in the land depends on it: each zone gets one entry in a table. The Fire Lands are the end for now. Icebay, the Eastern Woods and the steppe are where the map can go on later.

## Zone by zone

### Saltmouth Coast (step 1)
- **Seat:** Saltmouth, port town. **Towns:** Greenfield, Longbridge, Eastbrook.
- **Gives:** grain, salt, fish. **Lives on:** Its own farms, and ships into Saltmouth.
- **Defense:** One garrison per village, a war camp inland and a fortress in the river gap. The coast itself is badly guarded: nobody expected an attack out of a portal.
- **Ways out:** Coast Road (road) to Western Cape; Cape Road (road) to Southwest Cape; Moor Pass (pass) to Western Moors; Eastgate (gate) to Eastwood Vale.

### Southwest Cape (step 2)
- **Seat:** Capewatch, harbor fort. **Towns:** Millbrook, Sandhaven.
- **Gives:** fish, stone. **Lives on:** Ships, and the Cape Road.
- **Defense:** A harbor fort and a row of watchtowers along the cliffs that report ships.
- **Ways out:** Cape Road (road) to Saltmouth Coast; South Road (road) to Giant Forest.

### Western Cape (step 2)
- **Seat:** Westcape, port. **Towns:** Stonecove, Hillcrest.
- **Gives:** fish, wool. **Lives on:** Ships, and the Coast Road.
- **Defense:** A small walled port. The mountains do the rest.
- **Ways out:** Coast Road (road) to Saltmouth Coast; Cape Pass (pass) to Mist Lakes.

### Eastwood Vale (step 2)
- **Seat:** Eastwood, walled town. **Towns:** Vale Mill, Northfold.
- **Gives:** timber, charcoal. **Lives on:** Everything comes over the two passes. There is no farmland.
- **Defense:** Shut in by mountains. Both roads are blocked by a gate, and the garrison camps between them.
- **Ways out:** Eastgate (gate) to Saltmouth Coast; Vale Pass (pass) to Western Moors; Kings Pass (pass) to Kingsford Fields; Forest Pass (pass) to Giant Forest.

### Western Moors (step 3)
- **Seat:** Moorhaven, market town. **Towns:** Highmoor, Stonefield.
- **Gives:** wool, horses, meat. **Lives on:** Its own herds. Weapons come from Kingsford through the Western Gate.
- **Defense:** Cavalry patrols on open ground, few walls.
- **Ways out:** Moor Pass (pass) to Saltmouth Coast; Lake Bridge (bridge) to Mist Lakes; Lakes End Road (road) to Norhaven Woods; Western Gate (pass) to Central Plains; Vale Pass (pass) to Eastwood Vale.

### Mist Lakes (step 3)
- **Seat:** Lakewatch, lake fortress. **Towns:** Northshore, Fishers Landing.
- **Gives:** fish, silver. **Lives on:** Boats on the lakes, and ships on the north shore.
- **Defense:** A fortress on the lake shore that closes the only road, with patrol boats on the water.
- **Ways out:** Cape Pass (pass) to Western Cape; Lake Bridge (bridge) to Western Moors; North Shore Road (road) to Norhaven Woods.

### Giant Forest (step 3)
- **Seat:** Timberhold, river port. **Towns:** Deepwood, Westfall Camp.
- **Gives:** ship timber. **Lives on:** Ships, and the road from Southport.
- **Defense:** Log forts deep in the forest and a stockade around the port. The timber for the whole fleet is cut here.
- **Ways out:** Forest Pass (pass) to Eastwood Vale; South Road (road) to Southwest Cape; Timber Road (road) to Southport Coast; Timber Pass (pass) to Kingsford Fields.

### Norhaven Woods (step 4)
- **Seat:** Norhaven, port and shipyard. **Towns:** Pinehill, Lakes End.
- **Gives:** ships, timber, iron. **Lives on:** Ships.
- **Defense:** The northern shipyard. A harbor wall, a chain across the entrance and a barracks town behind it.
- **Ways out:** North Shore Road (road) to Mist Lakes; Lakes End Road (road) to Western Moors; Pine Pass (pass) to Pinewatch Highlands; Northgate (pass) to Central Plains.

### Central Plains (step 4)
- **Seat:** Midfield, walled city. **Towns:** Oakfield, Barleyton.
- **Gives:** grain. **Lives on:** Its own fields. This and Kingsford feed the whole army.
- **Defense:** Open country without natural cover, so fortified granaries, one every few miles, and riders who come quickly.
- **Ways out:** Western Gate (pass) to Western Moors; Northgate (pass) to Norhaven Woods; Dunfield Road (road) to North Coast; Grain Road (road) to Kingsford Fields; Northmouth Road (gate) to Northmouth.

### Pinewatch Highlands (step 5)
- **Seat:** Pinewatch, mining town. **Towns:** Silver Hill, Oldmine.
- **Gives:** iron, silver. **Lives on:** Carts from Norhaven and the North Coast.
- **Defense:** Mines held as strongholds. Whoever holds the passes above holds the town.
- **Ways out:** Pine Pass (pass) to Norhaven Woods; Silver Pass (pass) to North Coast.

### Kingsford Fields (step 5)
- **Seat:** Kingsford, city, Western Command. **Towns:** Riverside, Southfield, Westbridge.
- **Gives:** grain, horses, soldiers. **Lives on:** Its own fields, and barges up the river from Northmouth.
- **Defense:** The old royal city: double walls, a river on one side, and the reserve army of the west in camps around it.
- **Ways out:** Kings Pass (pass) to Eastwood Vale; Timber Pass (pass) to Giant Forest; Grain Road (road) to Central Plains; West Causeway (causeway) to Great Marsh; South Pass (pass) to Southport Coast.

### Southport Coast (step 5)
- **Seat:** Southport, port, southern fleet. **Towns:** Eastport, Vineyard Hill.
- **Gives:** wine, oil, ships. **Lives on:** Ships across the Inner Sea.
- **Defense:** Home of the southern fleet. A sea fort on each headland and a wall across the neck of land behind the city.
- **Ways out:** Timber Road (road) to Giant Forest; South Pass (pass) to Kingsford Fields; Southern Gap (gate) to Range Foothills; Gulf Road (road) to Stonebridge.

### North Coast (step 5)
- **Seat:** Whitecliff, harbor fort. **Towns:** Dunfield, Greycliff.
- **Gives:** fish, horses. **Lives on:** Ships, and the road from Northmouth.
- **Defense:** Coastal batteries and signal towers that cover the way into the Northern Gulf.
- **Ways out:** Silver Pass (pass) to Pinewatch Highlands; Dunfield Road (road) to Central Plains; Northmouth Bridge (bridge) to Northmouth.

### Northmouth (step 6)
- **Seat:** Northmouth, great port, Northern Command. **Towns:** Barge Landing, Gulfview.
- **Gives:** trade, barges, soldiers. **Lives on:** Ships. It supplies everything up the river.
- **Defense:** The second largest city. It closes the mouth of the great river, and its bridge is the only one below the marsh.
- **Ways out:** Northmouth Road (gate) to Central Plains; Northmouth Bridge (bridge) to North Coast; North Causeway (causeway) to Great Marsh; Cliff Road (gate) to Frozen Highlands.

### Great Marsh (step 6)
- **Seat:** Marshgate, causeway fortress. **Towns:** Reedford, Ferry Post.
- **Gives:** nothing. **Lives on:** Barges on the river. Nothing grows here.
- **Defense:** No army can leave the causeways. Three of them meet at one fortress.
- **Ways out:** North Causeway (causeway) to Northmouth; West Causeway (causeway) to Kingsford Fields; East Causeway (causeway) to Range Foothills.

### Range Foothills (step 6)
- **Seat:** Rangefort, depot and ironworks. **Towns:** Foothill Landing, Ironton, Upper Mill.
- **Gives:** iron, weapons, charcoal. **Lives on:** Barges to Foothill Landing, then carts.
- **Defense:** The storehouse of the western armies: walled depots, foundries, and a ring of hill forts.
- **Ways out:** East Causeway (causeway) to Great Marsh; Southern Gap (gate) to Southport Coast; West Gate of the High Pass (gate) to High Peaks; Sky Pass (pass) to Floating Mountains.

### Frozen Highlands (step 7)
- **Seat:** Northfort, mountain fortress. **Towns:** Icefall, Cliff End.
- **Gives:** furs, iron. **Lives on:** One road along the cliffs, and ships in summer.
- **Defense:** Few soldiers. Cold, cliffs, and one road that can be brought down on whoever walks it.
- **Ways out:** Cliff Road (gate) to Northmouth; Frost Pass (pass) to Western Steppe; Ice Road (road) to Frosthaven Woods.

### High Peaks (step 7)
- **Seat:** High Pass, pass fortress, Range Command. **Towns:** Upper Gate, Watchers Camp.
- **Gives:** nothing. **Lives on:** Carts from Rangefort in the west and Stonefort in the east.
- **Defense:** The strongest wall on the continent: a gate at each end of the pass and a fortress between them.
- **Ways out:** West Gate of the High Pass (gate) to Range Foothills; East Gate of the High Pass (gate) to Dry Hills.

### Floating Mountains (step 7)
- **Seat:** Skyhold, fortress. **Towns:** Lower Skyhold, Chain Bridge.
- **Gives:** crystal. **Lives on:** Carts from Rangefort and Stonebridge.
- **Defense:** Lifts and bridges between the rocks, which the garrison can cut.
- **Ways out:** Sky Pass (pass) to Range Foothills; Lower Lifts (gate) to Stonebridge.

### Western Steppe (step 8)
- **Seat:** Westmark, cavalry town. **Towns:** Long Camp, North Camp.
- **Gives:** horses, meat. **Lives on:** Its own herds.
- **Defense:** The empire's cavalry is raised here. There are no walls, but there is always an army on the move.
- **Ways out:** Frost Pass (pass) to Frozen Highlands; Steppe Road (road) to Dry Hills; Forest Gate (gate) to Frosthaven Woods; Steppe Bridge (bridge) to Eastwatch.

### Dry Hills (step 8)
- **Seat:** Stonefort, walled town. **Towns:** Copper Hill, Wells.
- **Gives:** stone, copper. **Lives on:** Carts from Eastwatch, water from the river in the north.
- **Defense:** It guards the eastern foot of the High Pass and the water on the road to the capital.
- **Ways out:** East Gate of the High Pass (gate) to High Peaks; Steppe Road (road) to Western Steppe; Eastwatch Road (road) to Eastwatch; Desert Gate (gate) to Mesa Desert.

### Stonebridge (step 8)
- **Seat:** Stonebridge, port city. **Towns:** Palm Point, Greyrock.
- **Gives:** oil, stone, fruit. **Lives on:** Ships across the Inner Sea.
- **Defense:** The only bridge on the southern coast road, with a citadel on each bank.
- **Ways out:** Gulf Road (road) to Southport Coast; Lower Lifts (gate) to Floating Mountains; Southern Coast Road (gate) to Redcliff Coast.

### Frosthaven Woods (step 8)
- **Seat:** Frosthaven, port, northern fleet. **Towns:** Birchwood, Rivermeet.
- **Gives:** timber, furs, ships. **Lives on:** Ships, except when the bay freezes.
- **Defense:** The northern fleet, and the mouth of the eastern river. From here barges supply the whole steppe.
- **Ways out:** Ice Road (road) to Frozen Highlands; Forest Gate (gate) to Western Steppe; Frost River Road (road) to Drywater Steppe; Icebay Road (road) to Icebay.

### Drywater Steppe (step 9)
- **Seat:** Drywater, river city. **Towns:** Caravan Rest, Salt Wells.
- **Gives:** meat, hides, salt. **Lives on:** Barges from Frosthaven.
- **Defense:** A fortified river crossing where all the caravans from the uncharted east arrive.
- **Ways out:** River Bridge (bridge) to Eastwatch; Frost River Road (road) to Frosthaven Woods.

### Eastwatch (step 9)
- **Seat:** Eastwatch, fortress, Eastern Command. **Towns:** Drill Fields, Hillwatch.
- **Gives:** soldiers. **Lives on:** Barges from Frosthaven and Drywater.
- **Defense:** The reserve army of the east. It can reach the capital, the High Pass or the steppe within a day.
- **Ways out:** Steppe Bridge (bridge) to Western Steppe; Eastwatch Road (road) to Dry Hills; River Bridge (bridge) to Drywater Steppe; Mesa Pass (pass) to Mesa Desert.

### Redcliff Coast (step 9)
- **Seat:** Redcliff, war harbor, home fleet. **Towns:** Cliffside, Southern Light.
- **Gives:** ships. **Lives on:** Ships.
- **Defense:** The harbor of the capital: a sea wall, the home fleet, and forts on both cliffs.
- **Ways out:** Southern Coast Road (gate) to Stonebridge; Sea Gate (gate) to Fire Lands; Cliff Pass (pass) to Eastern Woods.

### Mesa Desert (step 9)
- **Seat:** Redrock, oasis fortress. **Towns:** Dry Wells, East Wells.
- **Gives:** copper, glass. **Lives on:** Water and grain up and down the river. Everything else by caravan.
- **Defense:** The desert is the defense. There are four wells, and a fort on each.
- **Ways out:** Desert Gate (gate) to Dry Hills; Mesa Pass (pass) to Eastwatch; River Gate (gate) to Fire Lands; Eastmarch Road (road) to Eastern Woods.

### Icebay (step 9)
- **Seat:** Icebay, whaling port. **Towns:** Seal Point.
- **Gives:** oil, furs. **Lives on:** Ships in summer.
- **Defense:** A far outpost. Hard to reach, and guards something in the ice.
- **Ways out:** Icebay Road (road) to Frosthaven Woods.

### Eastern Woods (step 10)
- **Seat:** Eastmarch, fortress. **Towns:** Last Post.
- **Gives:** timber, soldiers. **Lives on:** Caravans from the uncharted east.
- **Defense:** It guards the road the Vhar came by, and the way their last army would come.
- **Ways out:** Eastmarch Road (road) to Mesa Desert; Cliff Pass (pass) to Redcliff Coast.

### Fire Lands (step 10)
- **Seat:** Vharrak, capital of the empire. **Towns:** The Forges.
- **Gives:** weapons, armor. **Lives on:** The river from Redrock, the river road from Redcliff.
- **Defense:** Under the volcano, in the gorge where the desert river breaks through to the sea. Two gates: the River Gate in the north and the Sea Gate in the south.
- **Ways out:** River Gate (gate) to Mesa Desert; Sea Gate (gate) to Redcliff Coast.

## Behind the lines
This is to be encouraged: good loot and resources, freely given, because it makes for good stories.
- **The pay is in the place.** Everything behind the front drops what its own zone drops, whoever takes it. A weak group that gets a chest out of a zone far ahead of it keeps what is in it, and may wear it.
- **More the deeper it is.** The farther from the nearest ground of ours, the better the chests, stores and officers pay.
- **Targets everywhere, each worth a trip:** supply wagons, barges, depots, pay chests, officers on the road, prisoners, siege yards, signal towers. Few guards in the rear, because the soldiers are at the front.
- **It counts in the war.** A burnt depot or a lost wagon train weakens the zone it was meant for, for hours. Freed prisoners fight for us.
- **Ways in beside the gates:** a bad path over the ridge, a cave through it, a landing beach at night. They are not on the map until somebody finds them. Fine for five people, useless for an army.
- **Somewhere to stay:** the camp players can already set up works behind the lines too, with its fire and bench. The enemy looks for it after a while.
- **Getting home is half of it.** What goes into the bag is safe. Heavy things (crates, wagons, siege parts, prisoners) are worth the most and have to be brought back to ground of ours, and the enemy knows they are gone.
- **Everybody hears of it.** A big raid goes into the war news with the names of those who did it.

## What this asks of the game
- **The enemy reacts to where players are,** not to where a story says they should be. Each command sends its reserves to whatever is under attack, and tries to take back what was lost.
- **Every zone stands on its own.** Its quests, seat and gates work whether it is the second zone to fall or the twentieth. No quest needs another zone to be free.
- **Seats can fall in any order,** the capital included. If a few hundred players want to try Vharrak in the first week, they may. It should simply be a very bad idea.

## Still open
- **Scale.** At 61 by 41 km the zones are too big to fill. A fifth smaller gives 49 by 33 km and zones of mostly 10 to 40 km2. The largest eastern ones run off the map's edge.
- **Too small.** The Fire Lands (8 km2) and Eastwatch (6 km2) are too small for what they are meant to be. Both take land from the Mesa Desert and the steppe when it is their turn.
- **Red borders.** Some borders around the Great Marsh and in the steppe are still open ground and need hills, water or dense forest before those zones are built.
- **Ships.** Sea lanes are only supply for now. Whether players can sail is a decision for later.
