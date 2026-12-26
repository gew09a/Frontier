# How a cave is made

One set of rules for everything one walks into under the continent: workings, caves, crypts under a hill. (The abbey and its kind are
dungeons, docs/party.md: a world of their own for one party. A cave belongs to the land, and whoever is out there can come in.)

A cave is one entry in `packages/shared/src/caves/list.ts`. Out of it the server makes what one stands on, the browser what one sees, and
both the same.

## What is it for?

- **The land has asked a question, and the answer is down there.** Nobody digs for the view. Who mows round the White Ewe? Below her are
  the mowers.
- **Somebody made it, or something did.** Workings follow what was dug for: low where the seam is thin, wide where it was good. Water makes
  other caves: smooth, with shelves, and always downhill. Say which, before the first knot.
- **It is small.** Two or three minutes there and back for somebody who only runs, twenty with everybody who is in it. Three rooms one
  remembers are worth more than ten one does not.

## The way

- **Round the bend before anybody can look further.** From the grass one sees no more than thirty metres in; so the first bend comes after
  about fifteen. Past it the land is not drawn any more, and that is what pays for the cave.
- **No tube and no circle.** Every few metres a passage is wider or narrower, higher or lower than before. Two halls that run into each
  other are a room; one knot with a large radius is a pond. A pillar left standing makes a hall out of a hole.
- **Where people fight it is three metres wide at least**, and 3 m high. Lower and narrower than that only for a few steps, with nobody in it to be
  fought, and with another way round: nobody is ever shut in because somebody stands in a crawl.
- **The light leads.** Flames stand where somebody goes on, one in sight of the next, and never in a blind passage: dark means wrong
  way. A ray of daylight is for the place where one is meant to arrive.
- **Nothing blind without a reason**: somebody gave it up, and what he left lies there.
- **Storeys** lie on sheets of their own (`sheet: 2`), joined by mouths like the one to the land. One sheet has one floor over every place.

## The mouth

- **It goes into a bank**: the ground behind the line rises by three metres within two. A hole in level ground is a pit, and a pit has no roof.
- The land has a hole exactly where the cave has air, and the cave ends exactly where the land does; both shaders read the same small
  sheet (`cutSteps` in `render/env/caves/shell.ts`). Nothing has to be put before it to hide a seam.
- Two metres before the line and four behind it the ground is the same on both sheets, and nothing stands there.
- Two mouths are at least 60 m apart: at one time only one hill is cut open.

## How it is laid

**The underland.** The same map once more, 12,288 m to the east (`UNDER_M`). A cave lies there exactly beneath its true place: true x and that
on top, z and height as they are. From x alone everybody knows whether somebody is below (`sheetOf`), and where he truly is (`trueX`). The
line in a mouth is crossed inside `stepMovement`, so server and prediction do it in the same step.

- Server and prediction reckon with x on the sheet. Everything that is drawn, heard, mapped or pointed at is in true places.
- Whoever asks how far two are from each other asks `trueDx`, and `joined` whether they have to do with each other at all: on one sheet, or
  both within 45 m of the mouth between them. A plain `a.x - b.x` is right only between two who are surely on the same sheet.
- **Nothing else is ever laid between 6 and 18 km east.** `caves.test.ts` holds it.
- Nobody flies or rides below. Who logs out below comes back where he was; if there is rock by then, before the mouth.

**The shape** is a list of knots, `[x, z, floor, half width, height]`, in arms that run into each other, plus pillars and shelves. From it comes a sheet of
floor and roof heights every half metre (`bakeCave`). Feet, sight, the ways of creatures, the lens and the rock one sees all go by
that sheet.

**Life** (`life`) hangs on the cave and not on the plan of its region: spawns, people, things, each by its name in the region's book. Words, quests
and rewards stand in the region (`realm/regions/<region>/<cave>.ts`, as `below`). So a cave needs no new plan, and PLAN_VERSION stays.
Creatures stand alone or in twos, and nobody within ten metres of the mouth.

**What stands in it** is in `render/env/caves/dress.ts`, made of the pieces in `pieces.ts`. What one has to walk round is in the plan's
`colliders` as well, at the same place.

## Light and lens

- Light is painted on once, by every flame and with what stands in its way; daylight is kept apart, because it comes and goes. No real lamps:
  their number is part of every shader in the game.
- People are lit by what is painted round them, and never less than one needs to see an enemy by.
- The lens stays in the air of the cave (`caves/closed.ts`), and goes by it for fifteen metres out on the grass as well, or it would have to be under
  the hill and over it in the same picture. Beams it has to dip under are in `beams`.
- Along the rock one slides, whichever way it bends (`CollisionWorld.wall`). Nobody is ever held by a wall.

## Before it goes in

`packages/client/test/caves.test.ts` holds every cave there is to this page: rock over every roof, a bank before the mouth, how far one sees in from
outside, everybody on the floor with a way out, and a run to its far end and back with the game's own feet and lens, which turns round along the
walls as well and never takes a picture from outside the rock. `packages/server/test/caves.test.ts` plays it: fights through the mouth, dying,
coming back, a dozen on each other's heels. And somebody has looked at it: from the grass, at each bend, and back out again.
