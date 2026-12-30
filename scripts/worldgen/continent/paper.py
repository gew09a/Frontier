import pickle, campaign as K
w=pickle.load(open('campaign.pkl','rb')); Z=K.ZONES; near={z:[l for l in K.LINKS if z in l[:2]] for z in Z}; o=[]; p=o.append
other=lambda l,z: l[0] if l[1]==z else l[1]; pw=lambda t: K.step(t)
p(f"""# The continent: zones, roads, war and supply

Plan of 30 December 2026. {len(Z)} zones, {len(K.LINKS)} ways between them. Everything here is made from one table, `scripts/worldgen/continent/campaign.py`; the roads and gates were worked out on the land, so they run where a road would run. All names are working names.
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
|---|---|---|""")
for c,(nm,city) in K.COMMAND.items(): p(f"| {nm} | {city} | {', '.join(z for z in Z if Z[z][6]==c)} |")
p("""
**The four lines**
1. **Western Range.** Crossed by the Pine Pass, Northgate, the Western Gate, Kings Pass, the Timber Pass and the Timber Road on the coast. Kings Pass has the strongest garrison, because the emperor's road runs through it. Taking it from behind, out of Kingsford, is much easier than from the west.
2. **Great River and Great Marsh.** Only one bridge, at Northmouth, and three causeways that meet at Marshgate.
3. **Great Range.** The High Pass has a gate at each end. In the north there is only the Cliff Road, in the south only the Gulf Road and the Sky Pass. Whoever comes round through the north or south can take the eastern gate from behind and cut the pass off.
4. **Capital ring.** Desert Gate and Mesa Pass in the north, Redcliff harbor in the south. Then the city's own two gates.

## The three easiest ways east
Not a plan for the players, only where difficulty rises most evenly.
""")
for nm,r in K.ROUTES: p(f"- **{nm}:** {', '.join(r)}.")
p("""
What happens on one of them helps the others. Without Northmouth no barges reach Kingsford. With the southern fleet gone, Redcliff is easier to land at. The High Pass costs far less when somebody stands behind it. With hundreds of players there are always several fronts open at different difficulty, and each of them helps the others.

## Supply
**Coastal zones** live on ships. They are cut off by taking the port or by sinking what goes in and out.

**Zones without a coast** live on rivers, roads and what they grow themselves:

| Zone | Lives on | Cut it here |
|---|---|---|""")
for z,a,b in K.INLAND: p(f"| {z} | {a} | {b} |")
p("""
**What it does.** A zone that is cut off gets no reserves and no new weapons. The longer it lasts, the fewer men stand on its walls, and the weaker its gates. Never below half, so that a siege stays a fight. The same holds for us: a zone of ours with no way back to a port or to the portal cannot rebuild what it loses.

**What everything hangs on**
- **Northmouth** feeds the whole Great River. Without it Kingsford, the marsh and the foothills are on their own.
- **Kingsford Fields and Central Plains** feed the army of the west.
- **Rangefort** is the only place in the west where iron becomes weapons. Without it everything comes over the High Pass.
- **Redcliff** feeds the capital. As long as ships come in, Vharrak cannot be starved.

## Order of difficulty
| Step | Zones |
|---|---|""")
for t in range(1,11): p(f"| {pw(t)} | {', '.join(z for z in Z if Z[z][0]==t)} |")
p("""
This is only an order. What strength looks like, whether tiers of gear or something else, is open, and nothing in the land depends on it: each zone gets one entry in a table. The Fire Lands are the end for now. Icebay, the Eastern Woods and the steppe are where the map can go on later.

## Zone by zone""")
for z,v in sorted(Z.items(),key=lambda q:q[1][0]):
    p(f"\n### {z} ({pw(v[0])})\n- **Seat:** {v[1]}, {v[2]}. **Towns:** {', '.join(t[0] for t in v[10])}.\n- **Gives:** {v[7]}. **Lives on:** {v[8]}\n- **Defense:** {v[9]}\n- **Ways out:** "+'; '.join(f"{l[2]} ({l[3]}) to {other(l,z)}" for l in near[z])+'.')
p("""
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
- **Ships.** Sea lanes are only supply for now. Whether players can sail is a decision for later.""")
open('CONTINENT.md','w').write('\n'.join(o)+'\n')
