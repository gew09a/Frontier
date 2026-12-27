# Things with a name for five countries (`named_items`)

Five suits and 76 single things for the open land. Between the abbey (item level 16) and the Sunscar (36), and again between 37 and 48 outside of dungeons, nothing had a name of its own, and the named enemies out there dropped only what any champion drops.

| | item levels | suit |
|---|---|---|
| Skerrow Coast | 17 to 22 | **Thursday's Best**, leather with haste, for a ranger |
| Dawnreach | 19 to 24 | **The Night Clerk's Fair Copy**, cloth, for a mage who hurts things |
| Highmarch | 21 to 26 | **Armour for Verse Sixty-Four**, mail for whoever would rather hit |
| Pale Waste | 39 to 42 | **Just Stepped Out**, cloth, for a mage who heals |
| Stormcrown | 44 to 47 | **Four Hours On**, mail, for a warrior who stands in front |

Strength comes from `make.ts` and nowhere else. No new looks, pictures or sounds. To look at them: `/ui-preview.html?scene=gear&set=thursdays_best&hold=9000` (or `fair_copy`, `verse_sixty_four`, `just_stepped_out`, `four_hours_on`) and `scene=uniques`.

## Who drops them

Fifteen lists, three in each country, carried by 48 named enemies: 40 champions and 8 elites. `NAMED_FINDS` holds the lists, `withNames` in `items/tables.ts` makes tables of them, and each enemy has one `loot:` entry. One goes round all three lists of a country for the whole suit, which is meant.

- **Champions:** half of the kills give a thing with a name, in place of the second of the two usual finds. Epic pieces come no more often than from any other champion, one kill in six: what the lists hold of them is taken off the usual finds. A kill is worth 0.86 to 1.30 of what it was (tried on the pieces before they were joined).
- **The rare elites** (`..._seldom`): their usual finds, and for certain one of the things with a name, but never an epic one. That is what Briarvale's rare ones do. An epic piece for whoever walks past alone would be better than what he may find alone in a dungeon.

## Unsure

- The chance of 0.5 is taken from Briarvale (0.4 to 0.6). Whether it feels right nobody has played.
- Some texts touch on what the tales turn out to be about: the letter, the hatch cover and the tide table (Skerrow), `the_roll` (Dawnreach), `unaccustomed`, `scissors_for_snowflakes` and `menu_with_a_horse` (Pale Waste), `bell_a_finger_wider`, `the_other_shoe` and `one_cup` (Stormcrown). None gives an ending away. If it is too much, those lines can go plainer.
- Nothing here is named after anybody who stands in a dungeon that is still open to be built.
- Not measured: `tests/bots/gearWorth.ts`.
