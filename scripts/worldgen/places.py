"""Whose country is where, and what stands in it. Middles are wishes: the land decides within a few hundred metres."""

# Where each region begins to spread from. It stops where the going gets hard: at crests and rivers.
CORES = {
    'hollowdown': [(-3400, 1650), (-2900, 1500), (-2300, 1700), (-1700, 1700), (-1300, 2100), (-1700, 2600), (-2700, 2250), (-3400, 2300)],
    'sallowfen': [(-3600, 3300), (-3000, 3500), (-2400, 3600), (-2900, 4200), (-2300, 4150), (-2450, 3050)],
    'elderwood': [(-4200, -400), (-3500, -700), (-3100, -200), (-3600, 300), (-4000, 700), (-3150, 450), (-3250, -1180)],
    'skerrow': [(-4300, -3300), (-3800, -3200), (-4300, -2400), (-3800, -2300), (-3500, -2350), (-3650, -1650)],
    'dawnreach': [(-2100, -900), (-1500, -800), (-1200, -200), (-1900, 0), (-1500, 600), (-2100, 500), (-900, -900), (-900, 300), (-2350, -1300), (-1150, -1450)],
    'highmarch': [(-200, -1200), (0, -500), (-100, 300), (300, 700), (-100, 1100), (200, 1500), (-300, 1800)],
    'amberveldt': [(2300, -900), (2200, -100), (2700, 300), (2300, 900), (3100, 900), (2800, 1500), (3500, 1750), (2150, 1700)],
    'jadewater': [(700, 2500), (0, 2800), (-500, 3200), (700, 3300), (-600, 4000), (300, 4100), (1300, 3900), (1500, 3200)],
    'sunscar': [(2200, 2650), (2900, 2450), (3900, 2300), (3400, 3300), (2500, 3300), (4300, 3300), (3700, 4200), (2700, 4000)],
    'frostmere': [(-1200, -3250), (-500, -3450), (100, -2800), (-300, -2450), (-900, -2450), (0, -2200), (300, -3400), (-1550, -3500)],
    'gloamwood': [(-2800, -3050), (-2300, -2750), (-2500, -2300), (-2050, -2150), (-1720, -1880), (-3000, -2500)],
    'palewaste': [(-2500, -4250), (-1950, -3950), (-1050, -4050), (-450, -4250), (400, -4150), (900, -4350)],
    'cinderlands': [(2400, -3600), (3100, -3300), (3700, -3800), (3300, -4200), (4000, -2900), (3100, -2500), (2500, -2600)],
    'stormcrown': [(1100, -1900), (1250, -1200), (1200, -600), (1450, 0), (800, -1300), (800, -300)],
    'wyrmspine': [(1200, -3700), (1100, -3200), (1300, -2700), (1700, -3000), (1500, -2400), (2100, -2700), (1950, -2250), (1000, -3500)],
    'riven': [(3500, -1000), (4300, -1100), (3700, -400), (4300, 100), (3800, 300), (4200, 600)],
}
REGIONS = list(CORES)

# id, kind, region, wished x, z, metres of building ground, name.
SETTLEMENTS = [
    ('hollowdown_town', 'town', 'hollowdown', -2520, 1480, 70, 'Harrowmill'), ('oxcombe', 'village', 'hollowdown', -1480, 2150, 44, 'Oxcombe'), ('netherby_down', 'village', 'hollowdown', -3280, 1780, 42, 'Netherby Down'),
    ('sallowfen_town', 'town', 'sallowfen', -2950, 3080, 62, 'Reedwick'), ('stilts', 'village', 'sallowfen', -2350, 3950, 42, 'The Stilts'), ('mudhaven', 'village', 'sallowfen', -3950, 3500, 42, 'Mudhaven'),
    ('elderwood_town', 'town', 'elderwood', -3480, -200, 64, 'Rootholm'), ('mossmouth', 'village', 'elderwood', -4450, 180, 42, 'Mossmouth'), ('thornglade', 'village', 'elderwood', -3150, 560, 42, 'Thornglade'),
    ('skerrow_town', 'town', 'skerrow', -3330, -2520, 62, 'Gannet Haven'), ('wrackstead', 'village', 'skerrow', -4380, -2230, 42, 'Wrackstead'), ('cold_skerry', 'village', 'skerrow', -4300, -3350, 42, 'Cold Skerry'),
    ('dawnhold', 'capital', 'dawnreach', -1210, -40, 180, 'Dawnhold'), ('dawnreach_town', 'town', 'dawnreach', -2150, 420, 64, 'Fairlode'), ('aldercote', 'village', 'dawnreach', -1850, -950, 44, 'Aldercote'), ('millrace', 'village', 'dawnreach', -1400, 980, 44, 'Millrace'),
    ('highmarch_town', 'town', 'highmarch', -250, 420, 62, 'Stanmoor'), ('galehold', 'village', 'highmarch', 0, -620, 42, 'Galehold'), ('craghollow', 'village', 'highmarch', 200, 1450, 42, 'Craghollow'),
    ('amberveldt_town', 'town', 'amberveldt', 2550, 1000, 66, 'Haysend'), ('windrest', 'village', 'amberveldt', 2250, -450, 44, 'Windrest'), ('drywell', 'village', 'amberveldt', 3350, 1400, 44, 'Drywell'),
    ('jadewater_town', 'town', 'jadewater', 120, 4120, 64, 'Verdance'), ('lantern_steps', 'village', 'jadewater', 560, 2950, 42, 'Lantern Steps'), ('low_palms', 'village', 'jadewater', -900, 3750, 42, 'Low Palms'),
    ('sunscar_town', 'town', 'sunscar', 2700, 2750, 64, 'Saltgate'), ('last_shade', 'village', 'sunscar', 2300, 3650, 42, 'Last Shade'), ('hook_harbour', 'village', 'sunscar', 4350, 4450, 42, 'Hook Harbour'),
    ('frostmere_town', 'town', 'frostmere', -520, -2420, 62, 'Hearthmere'), ('pikestead', 'village', 'frostmere', -1200, -3000, 42, 'Pikestead'), ('elkford', 'village', 'frostmere', 150, -2350, 42, 'Elkford'),
    ('gloamwood_town', 'town', 'gloamwood', -2500, -2080, 60, 'Candlecross'), ('dimhollow', 'village', 'gloamwood', -2850, -2700, 42, 'Dimhollow'), ('lastlight', 'village', 'gloamwood', -1750, -2150, 42, 'Lastlight'),
    ('palewaste_town', 'town', 'palewaste', -1000, -3950, 60, 'Rimewatch'), ('whitefall', 'village', 'palewaste', -2300, -4250, 42, 'Whitefall'), ('bonechapel', 'village', 'palewaste', 250, -4300, 42, 'Bonechapel'),
    ('cinderlands_town', 'town', 'cinderlands', 2420, -3560, 60, 'Slagholm'), ('ember_quay', 'village', 'cinderlands', 4100, -2420, 42, 'Ember Quay'), ('cinderwell', 'village', 'cinderlands', 3050, -2150, 42, 'Cinderwell'),
    ('stormcrown_town', 'town', 'stormcrown', 760, -1780, 60, 'Highanvil'), ('eyrie', 'village', 'stormcrown', 1750, -950, 40, 'The Eyrie'), ('thunder_steps', 'village', 'stormcrown', 900, -250, 40, 'Thunder Steps'),
    ('wyrmspine_town', 'town', 'wyrmspine', 1150, -2560, 60, 'Drakewatch'), ('ribgate', 'village', 'wyrmspine', 1760, -2880, 40, 'Ribgate'), ('scalers_rest', 'village', 'wyrmspine', 850, -3500, 40, "Scaler's Rest"),
    ('riven_town', 'town', 'riven', 3450, -650, 60, 'Edge'), ('sunder_quay', 'village', 'riven', 4250, 860, 42, 'Sunder Quay'), ('fourwinds', 'village', 'riven', 3900, -1100, 42, 'Fourwinds'),
]
GATE = ('briarvale_gate', 'gate', 'hollowdown', -3420, 1420, 24, 'The Briarvale Gate')
DUNGEONS = [
    ('drowned_abbey', 'hollowdown', -1950, 2380, 'The Drowned Abbey'), ('wetherbarrow', 'hollowdown', -3300, 2350, 'Wetherbarrow'),
    ('sunken_mill', 'sallowfen', -2550, 4150, 'The Sunken Mill'), ('hagmother_mound', 'sallowfen', -3350, 3900, "The Hagmother's Mound"),
    ('hollow_heart', 'elderwood', -3800, -750, 'The Hollow Heart'), ('silkfall', 'elderwood', -3000, -900, 'Silkfall'),
    ('wreckers_deep', 'skerrow', -4400, -2750, "Wreckers' Deep"), ('stormglass_light', 'skerrow', -4350, -1650, 'The Stormglass Light'),
    ('undercroft', 'dawnreach', -1900, -300, 'The Old Undercroft'), ('deserters_keep', 'dawnreach', -900, 900, "Deserters' Keep"),
    ('ogre_halls', 'highmarch', 350, -950, 'The Ogre Halls'), ('griffon_shaft', 'highmarch', 350, 1000, 'Griffon Shaft'),
    ('buried_herd', 'amberveldt', 3000, 300, 'The Buried Herd'), ('red_kraal', 'amberveldt', 2250, 1500, 'The Red Kraal'),
    ('temple_of_rain', 'jadewater', 900, 3600, 'The Temple of Rain'), ('serpent_stair', 'jadewater', -250, 3300, 'The Serpent Stair'),
    ('forgotten_kings', 'sunscar', 3950, 2650, 'Tomb of the Forgotten Kings'), ('glass_pit', 'sunscar', 3000, 3900, 'The Glass Pit'),
    ('mammoth_vault', 'frostmere', 350, -3000, 'The Mammoth Vault'), ('giants_kettle', 'frostmere', -350, -3450, "The Giant's Kettle"),
    ('unlit_abbey', 'gloamwood', -2350, -2900, 'The Unlit Abbey'), ('wake_house', 'gloamwood', -2950, -2100, 'The Wake House'),
    ('winter_court', 'palewaste', -400, -4350, 'The Winter Court'), ('ice_crypts', 'palewaste', -1700, -4250, 'The Ice Crypts'),
    ('old_mothers_throat', 'cinderlands', 3200, -2900, "Old Mother's Throat"), ('ash_foundry', 'cinderlands', 3600, -3300, 'The Ash Foundry'),
    ('anvil_of_storms', 'stormcrown', 1150, -1300, 'The Anvil of Storms'), ('cloud_vault', 'stormcrown', 1300, -350, 'The Cloud Vault'),
    ('wyrmgrave', 'wyrmspine', 1450, -3500, 'Wyrmgrave'), ('red_hatchery', 'wyrmspine', 1550, -2700, 'The Red Hatchery'),
    ('the_sundering', 'riven', 4100, -300, 'The Sundering'), ('fourfold_gate', 'riven', 3800, 200, 'The Fourfold Gate'),
]
# Camps, ruins and landmarks find their own ground; these are their names, three or more to a region. Landmarks also say what they are.
NAMES = {
    'hollowdown': (["Tinker's Rest", 'Sheepwash', 'Bristle Copse', 'The Hanging Oak'], ['Old Toll House', 'Fallow Manor', 'The Broken Fold'], [('The Long Man', 'top'), ('Gibbet Down', 'top'), ('Three Aunts', 'ridge'), ('The White Bend', 'bend')]),
    'sallowfen': (["Eelcatchers' Raft", 'Peat Landing', 'Lantern Island'], ['The Leaning Chapel', 'Sunk Village', "Reeve's Folly"], [('The Hundred Mouths', 'shore'), ('Kettle Mere', 'pool'), ('The Drowned Oak', 'bend')]),
    'elderwood': (["Woodward's Fire", 'Fern Bivouac', 'Sap Camp'], ['Ivy Court', 'The Swallowed Tower', 'Moss Gate'], [('The Grandfather', 'deep'), ('Speaking Stones', 'top'), ('Greenfall', 'falls')]),
    'skerrow': (["Wreckers' Beach", 'Gull Camp', 'Tarpot Cove'], ['Cape Light', 'Widowhouse', 'The Salt Chapel'], [('The Needles', 'stack'), ("Drowned Men's Stair", 'shore'), ('Cape Skerry', 'cape')]),
    'dawnreach': (["Drovers' Green", 'Deserters\' Wood', 'Hopyard Camp'], ['The Old Customs House', 'Saint Orrin\'s', 'Burnt Farm'], [('Crown Hill', 'top'), ('The Meeting of Waters', 'meet'), ('Gallows Elm', 'ridge')]),
    'highmarch': (["Clansmen's Ring", 'Cairn Camp', 'The High Shieling'], ['Broken Broch', 'Old March Wall', 'Tollgate Tower'], [('The Clatter Falls', 'falls'), ("Giant's Chair", 'top'), ('Seven Cairns', 'ridge')]),
    'amberveldt': (["Riders' Halt", 'Yellow Tents', 'Bone Fire'], ['The Fallen Yurt-King', 'Wellhead Ruin', 'The Dry Shrine'], [('The Lone Baobab', 'open'), ('Lying Lion', 'top'), ('The Grass Sea', 'open')]),
    'jadewater': (['Vine Landing', "Diver's Camp", "Fever Camp"], ['The Leaning Pagoda', 'Mossback Court', 'Sunken Steps'], [('The Green Teeth', 'top'), ('Hest Falls', 'falls'), ('Mirror of Hest', 'lake')]),
    'sunscar': (['Red Awning', "Salt Cutters' Camp", 'The Dry Wells'], ['The Half-Buried', 'Colossus Feet', 'Sand Gate'], [("The King's Table", 'top'), ("The Needle's Eye", 'ridge'), ('The White Pan', 'pan')]),
    'frostmere': (["Trappers' Lodge", 'Ice Holes', 'Reindeer Camp'], ['Frozen Longhouse', 'The Stave Church', "Giant's Larder"], [('Drum Hills', 'ridge'), ('The Leaning Ice', 'top'), ('Moot Stone', 'lake')]),
    'gloamwood': (['The Last Lantern', 'Pilgrim Fire', 'Black Tents'], ['The Blind Church', 'Ashgarden', 'House of Curtains'], [('The Unlit Tree', 'deep'), ("Mourners' Row", 'ridge'), ('The Still Pool', 'lake')]),
    'palewaste': (['Sledge Camp', 'The Windbreak', 'Seal Camp'], ['Gate of the Pale King', 'The Iced Hall', 'Frozen Quay'], [('The Blue Wall', 'shore'), ("King's Teeth", 'top'), ('The Long Silence', 'open')]),
    'cinderlands': (["Smelters' Camp", 'Clinker Halt', 'Ashfall Tents'], ['The Black Forge', 'Glass Chapel', 'Buried Bastion'], [('Old Mother', 'rim'), ('The Red Seam', 'lava'), ('Pumice Fields', 'open')]),
    'stormcrown': (['Cloud Camp', "Climbers' Rest", 'Rod Camp'], ['The Lightning School', 'Fallen Observatory', 'The Stone Choir'], [('The Crown', 'peak'), ('Widow Tarn', 'lake'), ('Hammerhead', 'ridge')]),
    'wyrmspine': (["Bonepickers' Camp", 'Scorched Tents', 'The Molt'], ["Dragonslayer's Tomb", 'Burnt Watch', 'The Egg Vault'], [('The Ribs', 'ridge'), ('The Skull', 'top'), ('Red Terraces', 'deep')]),
    'riven': (['Ember and Tide', 'Fault Camp', 'The Last Fire'], ['The Split Temple', 'Broken Causeway', 'Hall of Four'], [('The Great Rift', 'chasm'), ('Floating Stones', 'top'), ("World's Edge", 'cape')]),
}
# Which places a road ties together. Every region has at least two ways in.
LINKS = [
    ('briarvale_gate', 'netherby_down', 1), ('briarvale_gate', 'hollowdown_town', 1), ('netherby_down', 'hollowdown_town', 0), ('hollowdown_town', 'millrace', 1), ('millrace', 'dawnhold', 1), ('hollowdown_town', 'oxcombe', 0), ('hollowdown_town', 'sallowfen_town', 0),
    ('oxcombe', 'craghollow', 0), ('sallowfen_town', 'mudhaven', 0), ('sallowfen_town', 'stilts', 0), ('mudhaven', 'netherby_down', 0), ('stilts', 'oxcombe', 0), ('netherby_down', 'thornglade', 0), ('oxcombe', 'low_palms', 0),
    ('thornglade', 'elderwood_town', 0), ('elderwood_town', 'mossmouth', 0), ('elderwood_town', 'dawnreach_town', 0), ('elderwood_town', 'wrackstead', 0), ('dawnreach_town', 'dawnhold', 1), ('dawnreach_town', 'hollowdown_town', 0), ('dawnhold', 'aldercote', 1),
    ('aldercote', 'gloamwood_town', 0), ('aldercote', 'elderwood_town', 0), ('wrackstead', 'skerrow_town', 0), ('skerrow_town', 'cold_skerry', 0), ('skerrow_town', 'dimhollow', 0), ('dimhollow', 'gloamwood_town', 0), ('gloamwood_town', 'lastlight', 0), ('lastlight', 'frostmere_town', 0),
    ('dawnhold', 'highmarch_town', 1), ('dawnhold', 'galehold', 0), ('galehold', 'highmarch_town', 0), ('highmarch_town', 'craghollow', 0), ('craghollow', 'amberveldt_town', 0), ('highmarch_town', 'amberveldt_town', 0), ('galehold', 'stormcrown_town', 0), ('thunder_steps', 'highmarch_town', 0), ('thunder_steps', 'eyrie', 0),
    ('stormcrown_town', 'elkford', 0), ('stormcrown_town', 'wyrmspine_town', 0), ('eyrie', 'windrest', 0), ('windrest', 'amberveldt_town', 0), ('amberveldt_town', 'drywell', 0), ('amberveldt_town', 'sunscar_town', 0), ('drywell', 'sunscar_town', 0), ('drywell', 'sunder_quay', 0), ('windrest', 'riven_town', 0),
    ('craghollow', 'lantern_steps', 0), ('lantern_steps', 'jadewater_town', 0), ('jadewater_town', 'low_palms', 0), ('jadewater_town', 'last_shade', 0), ('last_shade', 'sunscar_town', 0), ('last_shade', 'hook_harbour', 0), ('hook_harbour', 'sunscar_town', 0),
    ('dawnhold', 'frostmere_town', 0), ('frostmere_town', 'elkford', 0), ('frostmere_town', 'pikestead', 0), ('pikestead', 'palewaste_town', 0), ('palewaste_town', 'whitefall', 0), ('palewaste_town', 'bonechapel', 0), ('bonechapel', 'scalers_rest', 0), ('elkford', 'wyrmspine_town', 0), ('whitefall', 'dimhollow', 0),
    ('wyrmspine_town', 'scalers_rest', 0), ('wyrmspine_town', 'ribgate', 0), ('ribgate', 'cinderlands_town', 0), ('wyrmspine_town', 'cinderwell', 0), ('cinderlands_town', 'cinderwell', 0), ('cinderwell', 'ember_quay', 0), ('cinderwell', 'fourwinds', 0), ('cinderwell', 'windrest', 0),
    ('riven_town', 'fourwinds', 0), ('riven_town', 'sunder_quay', 0), ('riven_town', 'amberveldt_town', 0), ('ember_quay', 'fourwinds', 0), ('ember_quay', 'cinderlands_town', 0), ('hook_harbour', 'drywell', 0), ('last_shade', 'amberveldt_town', 0),
    ('thunder_steps', 'windrest', 0), ('sunder_quay', 'fourwinds', 0), ('wrackstead', 'cold_skerry', 0), ('mossmouth', 'briarvale_gate', 0), ('lastlight', 'aldercote', 0), ('stilts', 'mudhaven', 0), ('pikestead', 'dimhollow', 0),
]
# Where boats come in: which settlement, what it is called.
HARBOURS = [('mudhaven', 'Mudhaven Staithe'), ('mossmouth', 'Mossmouth Quay'), ('skerrow_town', 'Gannet Haven Pier'), ('wrackstead', 'Wrackstead Hard'), ('jadewater_town', 'Verdance Roads'), ('hook_harbour', 'The Hook'), ('ember_quay', 'Ember Quay'), ('sunder_quay', 'Sunder Quay'), ('bonechapel', 'The Frozen Landing')]
