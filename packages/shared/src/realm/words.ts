/**
 * Names that belong to somebody else. Structure and feel may come from old games; names never do. Whole
 * words, whatever their case, except where a common word is only taken with a capital.
 */
const TAKEN = [
  'azeroth', 'kalimdor', 'northrend', 'outland', 'draenor', 'pandaria', 'stormwind', 'ironforge', 'darnassus', 'orgrimmar', 'thunder bluff', 'silvermoon', 'exodar', 'dalaran', 'gnomeregan', 'elwynn', 'goldshire', 'westfall', 'duskwood', 'darkshire', 'raven hill',
  'redridge', 'lakeshire', 'stranglethorn', 'booty bay', 'grom.?gol', 'tanaris', 'gadgetzan', 'un.?goro', 'winterspring', 'everlook', 'ashenvale', 'felwood', 'desolace', 'feralas', 'azshara', 'silithus', 'teldrassil', 'durotar', 'mulgore', 'tirisfal', 'brill', 'silverpine',
  'hillsbrad', 'tarren mill', 'southshore', 'arathi', 'hinterlands', 'plaguelands', 'stratholme', 'scholomance', 'naxxramas', 'arthas', 'lich king', 'frostmourne', 'thrall', 'jaina', 'sylvanas', 'illidan', 'illidari', 'kel.?thuzad', 'ragnaros', 'onyxia', 'nefarian', 'deathwing', 'alexstrasza',
  'hogger', 'vancleef', 'edwin van', 'deadmines', 'defias', 'murlocs?', 'worgen', 'draenei', 'tauren', 'gilneas', 'theramore', 'dustwallow', 'loch modan', 'thelsamar', 'dun morogh', 'kharanos', 'wetlands', 'menethil', 'badlands inn', 'searing gorge', 'burning steppes', 'blasted lands', 'swamp of sorrows', 'deadwind',
  'karazhan', 'medivh', 'khadgar', 'gul.?dan', 'mankrik', 'nesingwary', 'timbermaw', 'furbolgs?', 'quilboars?', 'troggs?', 'kirin tor', 'argent dawn', 'argent crusade', 'silver hand', 'frostwol(?:f|ves)', 'warsong', 'stormpike', 'bloodsail', 'venture co', 'dark iron', 'twilight.?s hammer', 'cenarion', 'cenarius', 'malfurion', 'tyrande', 'uther',
  'molten core', 'blackwing', 'blackrock', 'ulduar', 'ahn.?qiraj', 'zul.?\\w+', 'maraudon', 'razorfen', 'wailing caverns', 'shadowfang', 'dire maul', 'uldaman', 'gnomish', 'drakkari', 'hearthstone', 'shattrath', 'nagrand', 'zangarmarsh', 'terokkar', 'netherstorm', 'hellfire peninsula', 'icecrown', 'grizzly hills', 'howling fjord',
  'borean', 'dragonblight', 'sholazar', 'wintergrasp', 'storm peaks', 'nerubians?', 'vrykul', 'tuskarr', 'bolvar', 'varian', 'anduin', 'garrosh', 'vol.?jin', 'cairne', 'magni', 'muradin', 'velen', 'kael.?thas', 'vashj', 'archimonde', 'kil.?jaeden', 'sargeras', 'azjol', 'horadric', 'tristram', 'warcraft', 'blizzard',
];
const WITH_CAPITAL = ['Scourge', 'Forsaken', 'Horde', 'Alliance', 'Burning Legion', 'Barrens', 'Undercity', 'Crossroads', 'Old Gods?', 'Naga', 'Syndicate', 'Dragonflight', 'Death Knights?'];
const small = new RegExp(`\\b(?:${TAKEN.join('|')})\\b`, 'i'), large = new RegExp(`\\b(?:${WITH_CAPITAL.join('|')})\\b`);
/** The first name in a text that is not ours, or null. */
export const takenName = (text: string): string | null => small.exec(text)?.[0] ?? large.exec(text)?.[0] ?? null;

/** What no text of the game may hold: long dashes, dots in one sign, notes to oneself, words a machine likes too much. */
const UGLY: readonly (readonly [RegExp, string])[] = [
  [/[—–]/, 'a long dash'], [/…|\.\.\./, 'three dots'], [/\b(?:TODO|FIXME|XXX|lorem)\b/i, 'a note to oneself'], [/[^\S\n]{2,}|[^\S\n]\n/, 'stray spaces'], [/[“”‘’]/, 'curly quotes'], [/!!|\?\?|\?!/, 'doubled marks'],
  [/\b(?:testament to|tapestry|delve|realm of|ancient evil|dark forces|brave adventurer|hero(?:es)? of|chosen one|foul creatures?|vile)\b/i, 'a worn-out phrase'],
];
export const uglyIn = (text: string): string | null => UGLY.find(([re]) => re.test(text))?.[1] ?? null;
