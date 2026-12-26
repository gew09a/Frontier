# How a place is made

One set of rules for every village and every town: those the realm begins with, and those that people found and that grow. Nobody
draws a town by hand. Somebody says what is wanted (`TownInput`: a name, a spot, how large it is now and how large it may
ever become, which buildings have to be there, whether there is a wall), the land says where roads and water are, and
`packages/shared/src/town/` works out the rest: the same place, stone by stone, on the server and in every browser.

## What is this place for?

That is the first question, because nobody ever settled anywhere for the view.

- **There is a reason, and everything begins at it.** Two roads meet, a brook can be forded, boats can land, there is a mill, a
  chapel, a mine, a lord's barn. The builder looks for the roads that pass and for the water. Where there is water, the first
  lane keeps to the dry side of the bank, boats and stages lie where the bank is nearest to the green, and one lane goes
  through the ford to the fields on the other side.
- **The roads of the land are there first.** If one passes within fifty metres, the middle of the place lies on it. Every road that
  comes in is a street as far as the last house: the two that are most nearly one road make the main street, others leave from
  the back of the market, and one that joins ours before the gate or runs past behind the houses is a street as well. People
  stray a little to either side of it, never so far that the road itself would run through somebody's hedge; where no street lies on a
  road nobody builds there all the same, and over a market place it stays wide enough for a cart.
- **Neighbours have settled long ago whose field ends where.** Where two places lie close together each keeps to its side, and the
  larger one has more of the land between them (`TownInput.beside`).
- **Ways come from feet.** House to well, field to barn, everybody to church. So no way is straight, none is as wide here as it is
  there, and where many ways meet the ground stays open.
- **Things stand where the work is.** The smith a little apart, because of sparks. The inn where the carts stop. The church where there is
  room for the dead. Stables and watch at the gate. The barn at the edge, next to the corn.
- **What does not feed anybody is trodden earth.** There are no lawns, no front gardens and no flower beds along a pavement,
  because there is no pavement.

If a picture looks like a suburb, one of these has been forgotten: even plots, houses set back behind something pretty, streets of
one width, lamps at even distances.

## A village (stages 3 and 4)

- **The green.** Open ground of no particular shape beside the main lane. On it lies what everybody needs and nobody owns: a
  pond, a well or a fire, the bread oven, the stocks, the great tree with benches under it, the pinfold for whoever's cow has been
  in the corn, a board for news. Paths cross it where it is shortest.
- **Lanes** of earth, three to four and a half metres wide, with two ruts, stones that come up every winter and puddles in the
  hollows. The one or two roads that pass, and up to four lanes that leave them for the fields and end there.
- **Farms in clusters.** Two, three or four side by side where the first brothers settled, then a gap that belongs to everybody, then
  the next ones. A farm is a *toft*: house, byre and what else there is round a yard of mud with a dung heap, a woodpile, a cart,
  hens. It stands to the lane in one of three ways (gable to the lane; eaves to the lane; set back at an angle behind its yard),
  never the same way as its neighbour. By the door a few cabbages and herbs behind a hurdle.
- **The croft** behind it: long narrow strips from the yard to the end of the plot, beans, cabbages, corn, fruit trees, a pig.
- **Hurdles, dry stone, thorn hedges** between them, with holes where nobody has got round to it.
- **The open field.** Outside lie the furlongs, each of them five to eight strips, forty to sixty metres long, bent because an ox team
  needs room to turn, ploughed up into ridges, and beside each other whatever does not ripen at the same time.
- **The lord's farm**: a hall and a tithe barn inside a wall of their own, with a dovecote.

## A market town (stage 5)

- **The green has become the market**: not a square beside the street but the street itself, opening like a wedge, because the
  houses have come as close as the carts would let them. At the wide end the hall on its stone piers with the scales under it, in the
  middle the cross, where it is narrow the stalls in one row, so that everybody has to come past.
- **The front is what costs money.** Plots are five to six metres wide and up to forty-five deep. Houses stand wall to wall with the
  gable to the street, two or three storeys, each a little further out than the one below. No house stands beside one like it, none
  stands quite in line, and every third or fourth has a covered passage to the yards.
- **Behind the front**: a yard with a workshop, a byre, wood and whatever the trade leaves lying about; then the garden in strips;
  then a wall, a gate, and the back lane, so that the dung need not go through the house. Beside the mouth of a side street plots
  are short, or nobody could live in it.
- **Streets** are three to six metres wide, crooked, cobbled from wall to wall, and fall towards one gutter in the middle. Towards
  the houses the stones get fewer. The back lanes are earth, and along them stands only a cottage here and there.
- **Light** is where strangers come after dark: at the inn, the hall, the church, the gate. Oil costs money. So the streets themselves are lit by whoever
  lives there (`lanternsBeside` in `client/render/env/continent/lanterns.ts`): a lantern on a crook at the edge of the way, never before a door, close enough
  on the high street and round the market that the next one is always in sight, farther apart in the side streets, and one here and there where a lane
  would otherwise be dark for long. Only the picture knows of them; nothing walks into one.
- **The wall** goes from back yard to back yard and is not much larger than the town. Inside it, along the edge, are orchards and
  bushes; outside it the open field begins again.

## A city (stages 6 and 7)

The same rules where ground is dearest of all, so that even the air over the street is let.

- **Streets are narrower than in a market town**, four to five and a half metres, cobbled from wall to wall with one gutter. There is no kerb
  and no footway. They lie closer together, three or four rows of them, with a corner every twenty-five metres.
- **Houses of three and four storeys**, gable by gable, each storey a hand's breadth or two further out than the one below, until the
  street is half roofed over (`high_house`). Below, work is done and sold: a workshop open to the street with a board let down, an arcade
  one walks under, steps up to a door with a hatch for barrels beside them. No passages between them: one goes through the house.
- **Rooms over the lanes** (`lane_arch`): where a lane leaves a street, somebody has built from his house to the one across.
- **One sees the city from afar** (`views.ts`). Its landmark, the tallest thing the author has asked for (mage tower, keep, church, hall),
  chooses its plot before everybody: where the high street leads straight to it, close to the market. The fountain stands on the market where most of
  that street has it straight ahead. And the last stretch before a gate does not wander, so that the gate with its towers closes the street.
- **Whoever has a corner turns to both streets.** A side wall at a street gets a front of its own: a counter let down, a door with steps and a small
  roof, the wide door of a store, or stairs outside to whoever lives above (`corner_front`, `outer_stair`). Where a room goes over the lane, that is front enough.
- No grass along the streets, and what has no house on it lies behind a wall. (To do: several cores that have grown into one another, a second wall.)

## Growing

- Streets and plots are laid out once for the largest size a place may ever reach (`most`), and every plot and every street knows the
  stage at which it comes (`from`). So a town of stage 5 contains the village it was: the lanes stay where they were, and nothing
  that somebody has built is ever moved.
- A town that becomes a city builds upwards: on the same plot, with its front where it was, a house of three storeys takes the place of
  the old one, here and there one at a time. A plot may lose its house that way, never its place.
- **Places that people found grow this way** (`docs/cities.md`). Their plan is made on the first day for the largest size (`planSteps`), and `growing.ts` gives
  everything in the middle its place for good: the fire of the first evening burns where the fountain will stand, the pond lies where the hall will be, the
  tents stand on the green. The ground the steward will want is kept for him (`TownInput.lots`); until he builds there somebody makes hay on it.
- A hamlet has about eight farms, a village about twenty-four (`FARMS`). Of the narrow plots the town will want, two or three together make one farm until
  then. Beside ground kept for the steward there is either room for a farm or nothing is left over; and where the first road has no room for six families,
  they live along the second one, too.
- The nearest to the middle comes first. Ground nobody lives on yet, next to somebody's house, is an orchard or a piece of corn.
- **What a place has become is seen at once** (`landmarks.ts`), from its green and from the road. A town (5) has a hall with a belfry and a clock. A city (6)
  has pulled down the lord's old barn and built a minster there, thirty metres high, and has begun a tower on the nearest of its small squares; at a cliff,
  where nobody would build a church, the tower has to do. The largest (7) have both, houses of five and six storeys round the market with an arcade below,
  the town's colours round the market and from almost every front, and on every high road a gate nobody forgets. All of it stands on ground that was there
  before, belongs to nobody, costs nobody anything, and never takes a lot from the steward. Each country has its own crown for them: a spire, a dome, or
  roofs one above the other.

## Round houses that stand already

Larkwell, Goldmeadow and Stillmere were built by hand before there were rules, and everybody knows where to find whom. There the rules
work the other way round (`vale/dress.ts`): the houses are given, and what belongs to a house grows round it.

- Every house takes as much ground as there is, a step at a time and all of them in turn, until it meets a road, water, a wall or its
  neighbour. Before it lies the yard, behind it the croft; a town house stands on the stones of the street and has strips behind it.
- Fences and flower beds laid by hand make way inside such a plot. Nothing else is moved or taken away.
- From every door a path leads to the lane, in a village another one to the well.
- Larkwell ploughs outside its south wall, in strips like everybody (`furlongs` in `town.ts`), and a cart track leads there from the east
  gate. Nobody ploughs beyond the brook.
- Where a lane goes past the back or the side of a house, something leans on the wall: wood, barrels, crates, a bush.
- `keptSpots()` lists where people stand, walk, sit, wake up, practise and find things. Nothing is put there, and
  `test/vale-villages.test.ts` asks that nobody has less room than he had.
- The square of Larkwell stays a square with its fountain. The three streets run into it, cobbled, a little crooked, with one gutter.

## What must always be true

`faultsOf(town, land)` in `check.ts` asks, and `test/town.test.ts` asks it over random land and over the towns of the realm:

- Nothing stands or grows where people walk and drive.
- From the market one comes on foot to every door and to every gate.
- **A way leads to every gate.** In the realm it is the land's road or a lane, and where neither comes by a track is trodden to the nearest one, round the
  town if need be (`atGates` in `realm/approach.ts`); where people found a town, the way they came goes on outside as a track, to the next road if one is
  near, and otherwise until it loses itself in the grass (`outward.ts`). Only a gate before a cliff or the sea is a gate to look out of.
- **No street ends in water.** Where a lane comes to a brook too deep for a cart there are boards (`bridged` in `realm/spans.ts`); one bridge serves everybody near.
- **Where a cart does not get up there are steps** between kerbstones, a hand and a half high each, as deep as the hill lets them be; and where the ground
  breaks off there is no street: it goes on above (`client/render/env/continent/stairs.ts`). The picture asks the ground for that. No plan changes. A lane
  up a rock face on which nobody lives is not there at all.
- **Everything has one way to stand**, said once for every kind in `sense/stand.ts`, and a kind that is missing there does not compile. *Level*: whatever has a
  plinth, a floor, legs, water or a flame in it is upright, on a base that goes down to the ground (`client/render/env/kit/base.ts`; how wide it is says
  `sense/base.ts`, written by `scripts/sense/base.ts` from the models of both worlds: run that after a change to a model). No more than 0.4 m of the base
  shows, the rest of the hill goes in on the upper side. *Along*: walls, fences, racks, beds and paving follow the ground. *Lies*: carts, crates, logs, tents
  are turned with the hill as one piece. *Grown*: upright, with roots that go along. Nothing else is ever skewed. Where it is steeper than 20 percent nobody
  digs a well or sets up a table or an oven, but a few paces on (`mostUnder` in `realm/sense.ts`). `tests/integration/landStands.test.ts` measures it on
  everything that stands on the continent.
- **A gate stands level**, on two piers, and the hill rises beside it (`gateSeat` in `sense/lean.ts`); walls and fences follow the hill. The post with the
  arms beside it stands on dry ground, on whichever side that is. A pond lies only where the green is level.
- **One earth, one edge.** Lanes, yards and trodden paths in a town are made of the country's own dust, the same as its roads and tracks (`landDirt` in
  `continent/ground.ts`), and what frays into the grass at their edges is the ground itself. A track before a gate is a track like every other one.
- No house stands in another, in the water or on a cliff; nothing stands in a house.
- No plot has been forgotten: something is done with every piece of ground.
- One gets through on every road of the land, and nobody stands in a barrel: neither the people of a tale nor the watch.
- For forty metres from the last fence nobody attacks, nor in the corn, wherever the border runs (`realm/quiet.ts`).
- Carters, latecomers and other people's haystacks (`realm/filling.ts`) lie outside the gardens, the corn and the streets.
- No house turns a wall without windows to a street: every wall of every house has some, behind as well as before.
- Every street comes out somewhere: on another street, on the market, or in the fields.

## Which house is open

Inn, shops, smithy, hall, church and whatever a quest needs are open. The others are shut. A house carries a sign only if somebody
sells something in it. `realm/signs.ts` asks the people of the country who sells what and where he stands, so a forge without a merchant has
a fire and no sign. Below a house in a city work is done with the flap let down; that is somebody's living, not a shop, and it has no sign.

## Where to change what

| What | Where |
| --- | --- |
| Roads that come in, lanes, green and market place | `streets.ts` |
| How wide a plot is, how deep, who stands where | `plots.ts` (`TOWN`, `LAND`, `NEEDS`) |
| What stands on a plot: farm, town house, lord's farm, churchyard, trades | `furnish.ts` |
| What stands on the green and on the market | `market.ts` |
| Landing place, lamps, open field, trees in the gaps | `town.ts` |
| The track before a gate | `outward.ts`; for the realm `realm/approach.ts` |
| What the ground is made of and how high one stands on it | `surface.ts`; how it is drawn: `client/render/env/continent/paving.ts` |
| Houses that stand already (Briarvale) | `vale/dress.ts` |
| The middle of a town that grows, and its camp | `growing.ts` |
| By what one tells its stage from afar | `landmarks.ts`; the models: `client/render/env/kit/town/landmarks.ts`, by country `kit/city/index.ts` (`CROWN`) |
| How far a model really goes, with its eaves | `spans.ts` |
| Which hub of the realm is built this way | `realm/builtTown.ts` (`isBuilt`); then raise `TOWN_VERSION` in `bake.ts` and bake the country |
