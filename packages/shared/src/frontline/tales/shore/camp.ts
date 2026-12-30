import { atan2, cos, sin } from '../../../exact.ts';
import { FRONT_HOME, FRONT_PLAN } from '../../plan.ts';
import type { Spot } from '../../types.ts';
import type { Moods } from '../mood.ts';
import type { PersonRow } from '../people.ts';
import { THRESHOLD } from './nodes.ts';

/**
 * The camp at the portal, as it lives: people who want nothing, or hardly anything, and have something to say about how the war goes (mood.ts). The seven who
 * were there first stand in ../../camp.ts. Whoever comes back here after something has happened hears of it from everybody he asks, and from everybody something else.
 */
const { banner: B } = FRONT_HOME, { portal: P } = FRONT_PLAN;
/** So far right of the banner and ahead of it, looking at the banner or at the portal. Free ground whatever has been built there by then (server/test/frontTales.test.ts). */
const spot = (right: number, ahead: number, looks: { x: number; z: number } = B): Spot => { const c = cos(B.yaw), s = sin(B.yaw), x = B.x + right * c + ahead * s, z = B.z - right * s + ahead * c; return { x, z, yaw: atan2(looks.x - x, looks.z - z) }; };
/** What they say as the war goes on. */
const WAR: Moods = {
  begun: ['We hold {place} now. That is a good start.'],
  far: ['I heard that we took {place}.'],
  lost: ['The Vhar have taken {place} back.'],
  won: ['The whole coast is ours now.'],
};
const soul = (id: string, name: string, title: string, look: string, at: Spot, line: string): PersonRow => ({ id: `shore:${id}`, name, title, look, node: THRESHOLD, at, lines: [line], says: WAR });

export const CAMP_LIFE: readonly PersonRow[] = [
  soul('hollis', 'Hollis Wray', 'Registrar', 'folk_corporal', spot(52, -6, P), 'I write down the name of everybody who comes through the portal.'),
  soul('hanna', 'Hanna Cobb', 'Cook', 'folk_innkeeper', spot(-16, 8), 'There\'s food at the fire if you\'re hungry.'),
  soul('pim', 'Pim', '', 'folk_child', spot(14, -4), 'I want to be a soldier when I grow up.'),
  soul('hamo', 'Hamo Dask', 'Sergeant', 'folk_sergeant', spot(-24, -8), 'Keep your weapon ready. The Vhar are good fighters.'),
  soul('sorrel', 'Silas Sorrel', 'Sawmill Owner', 'folk_farmer', spot(30, -16), 'We\'ll need a lot of timber before winter.'),
  soul('kit', 'Kit Farrow', 'Stable Hand', 'folk_carter', spot(42, 32), 'The horses are fed and rested.'),
  soul('dorcas', 'Dorcas Penn', 'Washerwoman', 'folk_farmwife', spot(60, 24), 'Leave your bloody clothes with me.'),
  soul('edwin', 'Edwin Marsh', 'Scholar', 'folk_reeve', spot(-10, 20), 'I\'m trying to learn the language of the Vhar.'),
  soul('lettice', 'Lettice Moon', 'Seamstress', 'folk_grocer', spot(8, -12), 'Bring me flax and I can make cloth.'),
  soul('rufus', 'Rufus Tame', 'Lamplighter', 'folk_warden', spot(18, -26), 'I light the lamps at dusk.'),
  soul('toby', 'Toby Vell', 'Barber', 'folk_peddler', spot(-2, -12), 'Need a haircut, or a wound stitched?'),
  soul('nob', 'Nob Tully', 'Guard', 'folk_corporal', spot(-10, -12), 'Sister Oda says my leg needs another week.'),
  soul('agnes', 'Agnes Lidd', 'Farmer', 'folk_farmwife', spot(34, -10), 'The soil here is good enough for beans.'),
];

/** The seven of the first morning say the same. */
export const CAMP_SAYS: Readonly<Record<string, Moods>> = Object.fromEntries(['captain', 'quartermaster', 'smith', 'healer', 'carter', 'scout'].map((id) => [`front:${id}`, WAR]));
