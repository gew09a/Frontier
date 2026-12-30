# The continent: zones, roads, war and supply

Plan of 30 December 2026. 30 zones, 49 ways between them. Everything here is made from one table, `scripts/worldgen/continent/campaign.py`; the roads and gates were worked out on the land, so they run where a road would run. All names are working names.
Pictures: `docs/continent/roads.jpg`, `docs/continent/war.jpg`, `docs/continent/supply.jpg`.

## The short version
- **One empire, the Vhar.** They came from the uncharted east, crossed the Great Range and conquered the old kingdom in the west, whose royal city was Kingsford. Their capital is in the east.
- **We arrive at the far western end**, through the portal on the Saltmouth Coast. The capital, Vharrak, is at the other end of the emperor's road. That is the final target.
- **Three routes lead there:** north along the coast, straight through the center, and south along the Inner Sea. They meet at the capital.
- **Four lines of defense** lie across them: the Western Range, the Great River, the Great Range, and the ring around the capital.
- **Power goes from 100 to 400**, 30 for each step away from the portal.

## How a zone works
1. **A zone has a seat:** a city or fortress. Whoever holds the seat holds the zone.
2. **Every way into the next zone goes through one point:** a pass, a gate, a bridge or a causeway. There is a garrison on it.
3. **A gate opens for good when two things are ours:** the seat on our side and the gate itself. Until then the fortress is the end of the road, and the mountains or the river do the rest. No invisible walls.
4. **Between seat and gates lie towns, farms, camps and patrols.** They are fought over every day, whoever holds the seat.
5. **A zone we hold is never quiet.** The enemy comes back by sea, over the passes and out of the uncharted land, always at the power of that zone. So a new player still has a war on the Saltmouth Coast when others are at the Great Range.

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
1. **Western Range.** Crossed by the Pine Pass, Northgate, the Western Gate, Kings Pass, the Timber Pass and the Timber Road on the coast. Kings Pass is the strongest and is not meant to be stormed from the west. It falls when Kingsford falls behind it, and then the emperor's road is open from the portal to Kingsford.
2. **Great River and Great Marsh.** Only one bridge, at Northmouth, and three causeways that meet at Marshgate.
3. **Great Range.** The High Pass has a gate at each end. In the north there is only the Cliff Road, in the south only the Gulf Road and the Sky Pass. Whoever comes round through the north or south can take the eastern gate from behind and cut the pass off.
4. **Capital ring.** Desert Gate and Mesa Pass in the north, Redcliff harbor in the south. Then the city's own two gates.

## Our three routes
- **Northern route:** Saltmouth Coast, Western Moors, Norhaven Woods, Pinewatch Highlands, North Coast, Northmouth, Frozen Highlands, Frosthaven Woods, Drywater Steppe, Eastwatch, Mesa Desert, Fire Lands.
- **Center route:** Saltmouth Coast, Eastwood Vale, Western Moors, Central Plains, Kingsford Fields, Great Marsh, Range Foothills, High Peaks, Dry Hills, Mesa Desert, Fire Lands.
- **Southern route:** Saltmouth Coast, Southwest Cape, Giant Forest, Southport Coast, Stonebridge, Redcliff Coast, Fire Lands.

No route can be finished without help from another. The center cannot hold Kingsford while barges still come from Northmouth. The south cannot land at Redcliff while the southern fleet is in Southport. The High Pass costs far less when somebody stands behind it. With hundreds of players there are always several fronts open at different power, and each of them helps the others.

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

## Power
| Power | Zones |
|---|---|
| 100 to 130 | Saltmouth Coast |
| 130 to 160 | Southwest Cape, Western Cape, Eastwood Vale |
| 160 to 190 | Western Moors, Mist Lakes, Giant Forest |
| 190 to 220 | Norhaven Woods, Central Plains |
| 220 to 250 | Pinewatch Highlands, Kingsford Fields, Southport Coast, North Coast |
| 250 to 280 | Northmouth, Great Marsh, Range Foothills |
| 280 to 310 | Frozen Highlands, High Peaks, Floating Mountains |
| 310 to 340 | Western Steppe, Dry Hills, Stonebridge, Frosthaven Woods |
| 340 to 370 | Drywater Steppe, Eastwatch, Redcliff Coast, Mesa Desert, Icebay |
| 370 to 400 | Eastern Woods, Fire Lands |

Today the whole game ends at 170. So the first three steps are roughly what exists now, spread over real land. Each later step needs its own materials and its own equipment. The Fire Lands are the end for now. Icebay, the Eastern Woods and the steppe are where the map can go on later.

## Zone by zone

### Saltmouth Coast (100 to 130)
- **Seat:** Saltmouth, port town. **Towns:** Greenfield, Longbridge, Eastbrook.
- **Gives:** grain, salt, fish. **Lives on:** Its own farms, and ships into Saltmouth.
- **Defense:** One garrison per village, a war camp inland and a fortress in the river gap. The coast itself is badly guarded: nobody expected an attack out of a portal.
- **Ways out:** Coast Road (road) to Western Cape; Cape Road (road) to Southwest Cape; Moor Pass (pass) to Western Moors; Eastgate (gate) to Eastwood Vale.

### Southwest Cape (130 to 160)
- **Seat:** Capewatch, harbor fort. **Towns:** Millbrook, Sandhaven.
- **Gives:** fish, stone. **Lives on:** Ships, and the Cape Road.
- **Defense:** A harbor fort and a row of watchtowers along the cliffs that report ships.
- **Ways out:** Cape Road (road) to Saltmouth Coast; South Road (road) to Giant Forest.

### Western Cape (130 to 160)
- **Seat:** Westcape, port. **Towns:** Stonecove, Hillcrest.
- **Gives:** fish, wool. **Lives on:** Ships, and the Coast Road.
- **Defense:** A small walled port. The mountains do the rest.
- **Ways out:** Coast Road (road) to Saltmouth Coast; Cape Pass (pass) to Mist Lakes.

### Eastwood Vale (130 to 160)
- **Seat:** Eastwood, walled town. **Towns:** Vale Mill, Northfold.
- **Gives:** timber, charcoal. **Lives on:** Everything comes over the two passes. There is no farmland.
- **Defense:** Shut in by mountains. Both roads are blocked by a gate, and the garrison camps between them.
- **Ways out:** Eastgate (gate) to Saltmouth Coast; Vale Pass (pass) to Western Moors; Kings Pass (pass) to Kingsford Fields; Forest Pass (pass) to Giant Forest.

### Western Moors (160 to 190)
- **Seat:** Moorhaven, market town. **Towns:** Highmoor, Stonefield.
- **Gives:** wool, horses, meat. **Lives on:** Its own herds. Weapons come from Kingsford through the Western Gate.
- **Defense:** Cavalry patrols on open ground, few walls.
- **Ways out:** Moor Pass (pass) to Saltmouth Coast; Lake Bridge (bridge) to Mist Lakes; Lakes End Road (road) to Norhaven Woods; Western Gate (pass) to Central Plains; Vale Pass (pass) to Eastwood Vale.

### Mist Lakes (160 to 190)
- **Seat:** Lakewatch, lake fortress. **Towns:** Northshore, Fishers Landing.
- **Gives:** fish, silver. **Lives on:** Boats on the lakes, and ships on the north shore.
- **Defense:** A fortress on the lake shore that closes the only road, with patrol boats on the water.
- **Ways out:** Cape Pass (pass) to Western Cape; Lake Bridge (bridge) to Western Moors; North Shore Road (road) to Norhaven Woods.

### Giant Forest (160 to 190)
- **Seat:** Timberhold, river port. **Towns:** Deepwood, Westfall Camp.
- **Gives:** ship timber. **Lives on:** Ships, and the road from Southport.
- **Defense:** Log forts deep in the forest and a stockade around the port. The timber for the whole fleet is cut here.
- **Ways out:** Forest Pass (pass) to Eastwood Vale; South Road (road) to Southwest Cape; Timber Road (road) to Southport Coast; Timber Pass (pass) to Kingsford Fields.

### Norhaven Woods (190 to 220)
- **Seat:** Norhaven, port and shipyard. **Towns:** Pinehill, Lakes End.
- **Gives:** ships, timber, iron. **Lives on:** Ships.
- **Defense:** The northern shipyard. A harbor wall, a chain across the entrance and a barracks town behind it.
- **Ways out:** North Shore Road (road) to Mist Lakes; Lakes End Road (road) to Western Moors; Pine Pass (pass) to Pinewatch Highlands; Northgate (pass) to Central Plains.

### Central Plains (190 to 220)
- **Seat:** Midfield, walled city. **Towns:** Oakfield, Barleyton.
- **Gives:** grain. **Lives on:** Its own fields. This and Kingsford feed the whole army.
- **Defense:** Open country without natural cover, so fortified granaries, one every few miles, and riders who come quickly.
- **Ways out:** Western Gate (pass) to Western Moors; Northgate (pass) to Norhaven Woods; Dunfield Road (road) to North Coast; Grain Road (road) to Kingsford Fields; Northmouth Road (gate) to Northmouth.

### Pinewatch Highlands (220 to 250)
- **Seat:** Pinewatch, mining town. **Towns:** Silver Hill, Oldmine.
- **Gives:** iron, silver. **Lives on:** Carts from Norhaven and the North Coast.
- **Defense:** Mines held as strongholds. Whoever holds the passes above holds the town.
- **Ways out:** Pine Pass (pass) to Norhaven Woods; Silver Pass (pass) to North Coast.

### Kingsford Fields (220 to 250)
- **Seat:** Kingsford, city, Western Command. **Towns:** Riverside, Southfield, Westbridge.
- **Gives:** grain, horses, soldiers. **Lives on:** Its own fields, and barges up the river from Northmouth.
- **Defense:** The old royal city: double walls, a river on one side, and the reserve army of the west in camps around it.
- **Ways out:** Kings Pass (pass) to Eastwood Vale; Timber Pass (pass) to Giant Forest; Grain Road (road) to Central Plains; West Causeway (causeway) to Great Marsh; South Pass (pass) to Southport Coast.

### Southport Coast (220 to 250)
- **Seat:** Southport, port, southern fleet. **Towns:** Eastport, Vineyard Hill.
- **Gives:** wine, oil, ships. **Lives on:** Ships across the Inner Sea.
- **Defense:** Home of the southern fleet. A sea fort on each headland and a wall across the neck of land behind the city.
- **Ways out:** Timber Road (road) to Giant Forest; South Pass (pass) to Kingsford Fields; Southern Gap (gate) to Range Foothills; Gulf Road (road) to Stonebridge.

### North Coast (220 to 250)
- **Seat:** Whitecliff, harbor fort. **Towns:** Dunfield, Greycliff.
- **Gives:** fish, horses. **Lives on:** Ships, and the road from Northmouth.
- **Defense:** Coastal batteries and signal towers that cover the way into the Northern Gulf.
- **Ways out:** Silver Pass (pass) to Pinewatch Highlands; Dunfield Road (road) to Central Plains; Northmouth Bridge (bridge) to Northmouth.

### Northmouth (250 to 280)
- **Seat:** Northmouth, great port, Northern Command. **Towns:** Barge Landing, Gulfview.
- **Gives:** trade, barges, soldiers. **Lives on:** Ships. It supplies everything up the river.
- **Defense:** The second largest city. It closes the mouth of the great river, and its bridge is the only one below the marsh.
- **Ways out:** Northmouth Road (gate) to Central Plains; Northmouth Bridge (bridge) to North Coast; North Causeway (causeway) to Great Marsh; Cliff Road (gate) to Frozen Highlands.

### Great Marsh (250 to 280)
- **Seat:** Marshgate, causeway fortress. **Towns:** Reedford, Ferry Post.
- **Gives:** nothing. **Lives on:** Barges on the river. Nothing grows here.
- **Defense:** No army can leave the causeways. Three of them meet at one fortress.
- **Ways out:** North Causeway (causeway) to Northmouth; West Causeway (causeway) to Kingsford Fields; East Causeway (causeway) to Range Foothills.

### Range Foothills (250 to 280)
- **Seat:** Rangefort, depot and ironworks. **Towns:** Foothill Landing, Ironton, Upper Mill.
- **Gives:** iron, weapons, charcoal. **Lives on:** Barges to Foothill Landing, then carts.
- **Defense:** The storehouse of the western armies: walled depots, foundries, and a ring of hill forts.
- **Ways out:** East Causeway (causeway) to Great Marsh; Southern Gap (gate) to Southport Coast; West Gate of the High Pass (gate) to High Peaks; Sky Pass (pass) to Floating Mountains.

### Frozen Highlands (280 to 310)
- **Seat:** Northfort, mountain fortress. **Towns:** Icefall, Cliff End.
- **Gives:** furs, iron. **Lives on:** One road along the cliffs, and ships in summer.
- **Defense:** Few soldiers. Cold, cliffs, and one road that can be brought down on whoever walks it.
- **Ways out:** Cliff Road (gate) to Northmouth; Frost Pass (pass) to Western Steppe; Ice Road (road) to Frosthaven Woods.

### High Peaks (280 to 310)
- **Seat:** High Pass, pass fortress, Range Command. **Towns:** Upper Gate, Watchers Camp.
- **Gives:** nothing. **Lives on:** Carts from Rangefort in the west and Stonefort in the east.
- **Defense:** The strongest wall on the continent: a gate at each end of the pass and a fortress between them.
- **Ways out:** West Gate of the High Pass (gate) to Range Foothills; East Gate of the High Pass (gate) to Dry Hills.

### Floating Mountains (280 to 310)
- **Seat:** Skyhold, fortress. **Towns:** Lower Skyhold, Chain Bridge.
- **Gives:** crystal. **Lives on:** Carts from Rangefort and Stonebridge.
- **Defense:** Lifts and bridges between the rocks, which the garrison can cut.
- **Ways out:** Sky Pass (pass) to Range Foothills; Lower Lifts (gate) to Stonebridge.

### Western Steppe (310 to 340)
- **Seat:** Westmark, cavalry town. **Towns:** Long Camp, North Camp.
- **Gives:** horses, meat. **Lives on:** Its own herds.
- **Defense:** The empire's cavalry is raised here. There are no walls, but there is always an army on the move.
- **Ways out:** Frost Pass (pass) to Frozen Highlands; Steppe Road (road) to Dry Hills; Forest Gate (gate) to Frosthaven Woods; Steppe Bridge (bridge) to Eastwatch.

### Dry Hills (310 to 340)
- **Seat:** Stonefort, walled town. **Towns:** Copper Hill, Wells.
- **Gives:** stone, copper. **Lives on:** Carts from Eastwatch, water from the river in the north.
- **Defense:** It guards the eastern foot of the High Pass and the water on the road to the capital.
- **Ways out:** East Gate of the High Pass (gate) to High Peaks; Steppe Road (road) to Western Steppe; Eastwatch Road (road) to Eastwatch; Desert Gate (gate) to Mesa Desert.

### Stonebridge (310 to 340)
- **Seat:** Stonebridge, port city. **Towns:** Palm Point, Greyrock.
- **Gives:** oil, stone, fruit. **Lives on:** Ships across the Inner Sea.
- **Defense:** The only bridge on the southern coast road, with a citadel on each bank.
- **Ways out:** Gulf Road (road) to Southport Coast; Lower Lifts (gate) to Floating Mountains; Southern Coast Road (gate) to Redcliff Coast.

### Frosthaven Woods (310 to 340)
- **Seat:** Frosthaven, port, northern fleet. **Towns:** Birchwood, Rivermeet.
- **Gives:** timber, furs, ships. **Lives on:** Ships, except when the bay freezes.
- **Defense:** The northern fleet, and the mouth of the eastern river. From here barges supply the whole steppe.
- **Ways out:** Ice Road (road) to Frozen Highlands; Forest Gate (gate) to Western Steppe; Frost River Road (road) to Drywater Steppe; Icebay Road (road) to Icebay.

### Drywater Steppe (340 to 370)
- **Seat:** Drywater, river city. **Towns:** Caravan Rest, Salt Wells.
- **Gives:** meat, hides, salt. **Lives on:** Barges from Frosthaven.
- **Defense:** A fortified river crossing where all the caravans from the uncharted east arrive.
- **Ways out:** River Bridge (bridge) to Eastwatch; Frost River Road (road) to Frosthaven Woods.

### Eastwatch (340 to 370)
- **Seat:** Eastwatch, fortress, Eastern Command. **Towns:** Drill Fields, Hillwatch.
- **Gives:** soldiers. **Lives on:** Barges from Frosthaven and Drywater.
- **Defense:** The reserve army of the east. It can reach the capital, the High Pass or the steppe within a day.
- **Ways out:** Steppe Bridge (bridge) to Western Steppe; Eastwatch Road (road) to Dry Hills; River Bridge (bridge) to Drywater Steppe; Mesa Pass (pass) to Mesa Desert.

### Redcliff Coast (340 to 370)
- **Seat:** Redcliff, war harbor, home fleet. **Towns:** Cliffside, Southern Light.
- **Gives:** ships. **Lives on:** Ships.
- **Defense:** The harbor of the capital: a sea wall, the home fleet, and forts on both cliffs.
- **Ways out:** Southern Coast Road (gate) to Stonebridge; Sea Gate (gate) to Fire Lands; Cliff Pass (pass) to Eastern Woods.

### Mesa Desert (340 to 370)
- **Seat:** Redrock, oasis fortress. **Towns:** Dry Wells, East Wells.
- **Gives:** copper, glass. **Lives on:** Water and grain up and down the river. Everything else by caravan.
- **Defense:** The desert is the defense. There are four wells, and a fort on each.
- **Ways out:** Desert Gate (gate) to Dry Hills; Mesa Pass (pass) to Eastwatch; River Gate (gate) to Fire Lands; Eastmarch Road (road) to Eastern Woods.

### Icebay (340 to 370)
- **Seat:** Icebay, whaling port. **Towns:** Seal Point.
- **Gives:** oil, furs. **Lives on:** Ships in summer.
- **Defense:** A far outpost. Hard to reach, and guards something in the ice.
- **Ways out:** Icebay Road (road) to Frosthaven Woods.

### Eastern Woods (370 to 400)
- **Seat:** Eastmarch, fortress. **Towns:** Last Post.
- **Gives:** timber, soldiers. **Lives on:** Caravans from the uncharted east.
- **Defense:** It guards the road the Vhar came by, and the way their last army would come.
- **Ways out:** Eastmarch Road (road) to Mesa Desert; Cliff Pass (pass) to Redcliff Coast.

### Fire Lands (370 to 400)
- **Seat:** Vharrak, capital of the empire. **Towns:** The Forges.
- **Gives:** weapons, armor. **Lives on:** The river from Redrock, the river road from Redcliff.
- **Defense:** Under the volcano, in the gorge where the desert river breaks through to the sea. Two gates: the River Gate in the north and the Sea Gate in the south.
- **Ways out:** River Gate (gate) to Mesa Desert; Sea Gate (gate) to Redcliff Coast.

## Still open
- **Scale.** At 61 by 41 km the zones are too big to fill. A fifth smaller gives 49 by 33 km and zones of mostly 10 to 40 km2. The largest eastern ones run off the map's edge.
- **Too small.** The Fire Lands (8 km2) and Eastwatch (6 km2) are too small for what they are meant to be. Both take land from the Mesa Desert and the steppe when it is their turn.
- **Red borders.** Some borders around the Great Marsh and in the steppe are still open ground and need hills, water or dense forest before those zones are built.
- **Ships.** Sea lanes are only supply for now. Whether players can sail is a decision for later.
