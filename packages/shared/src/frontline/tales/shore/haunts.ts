import type { EnemyId } from '../../../data/enemies.ts';
import type { TaleDef } from '../../../realm/tale.ts';
import { frontHides } from '../../gear/materials.ts';
import { allWho } from '../../haunts/foes.ts';
import { FRONT_ON } from '../../outposts/switch.ts';
import { ALWAYS, place, type Pen } from '../write.ts';
import { COUNTRY, THRESHOLD } from './nodes.ts';

/**
 * What people of ours want done on the grounds nobody fights a war over (../../haunts), and about the beasts between here and there: so many of these, those things
 * off them, the one at the back. No place changes hands for it. One of them is a page of the first evening, so that everybody has stood among them after ten minutes.
 */
const foe = (...ids: string[]): readonly EnemyId[] => ids.flatMap(allWho).map((id) => `front:${id}` as EnemyId), FELLING = place(THRESHOLD, '_felling'), DIG = place(THRESHOLD, '_scratchings'), GRAVES = place(THRESHOLD, '_graves'), KENNELS = place(THRESHOLD, '_kennels'), ROWS = place(THRESHOLD, '_rows'), DROVES = place(THRESHOLD, '_droves'), PICKED = place(THRESHOLD, '_picked'), FLAX = 'red_flax', IRON = 'strand_iron', ROUND = place(THRESHOLD, '_round');
/**
 * How many there are at a time is settled here, by what comes after what, and by nothing else: no counting of anybody's log. Everybody at the portal has one thing at a time and the next when it is done (docs/FRONTLINE.md, "Who has what").
 * What lies beyond their ring comes when somebody has a weapon, armor and an hour behind him (the ninth page); and he is told that there is somebody in the way.
 */
const beyond = (before: string): string[] => [FRONT_ON ? 'counted' : before], past = (words: string): string => (FRONT_ON ? words : '');
const YARD = foe('feller', 'hauler', 'barker'), HIDE = frontHides(COUNTRY[THRESHOLD])[0]![1], WOOD = 'wreck_oak';
export const haunts = ({ quest }: Pen): readonly TaleDef[] => [
  quest(THRESHOLD, 'felling', {
    page: 4, name: 'Clear the Sawmill', giver: 'shore:sorrel', after: ['pot'], open: ALWAYS, deeds: 60, goods: { potion: 2, [WOOD]: 4 },
    text: 'I built a sawmill by the road east of here, outside our line. The Vhar took it over and are cutting timber for their siege works.\n\nWe need that timber ourselves. Kill twelve of the Vhar working there.',
    wait: 'Go out through the east gate and follow the road. Take them on one at a time.',
    done: 'That gives us a chance to haul some timber back. Take a share of it.',
    goals: [{ t: 'kill', enemies: YARD, count: 12, label: 'Vhar at the sawmill', area: FELLING }],
  }),
  quest(THRESHOLD, 'saws', {
    aside: true, name: 'Stolen Saw Blades', giver: 'shore:sorrel', after: ['felling'], open: ALWAYS, deeds: 50, goods: { potion: 1, [WOOD]: 4 },
    text: 'The Vhar took my saw blades when they took the mill. I can\'t cut planks for the palisade without them.\n\nBring back six blades.',
    wait: 'The Vhar at the sawmill carry them.',
    done: 'All six, and still sharp. I can get back to work.',
    goals: [{ t: 'collect', from: YARD, chance: 0.6, count: 6, label: 'Saw blades', area: FELLING }],
  }),
  quest(THRESHOLD, 'yard_hounds', {
    aside: true, name: 'Hounds at the Mill', giver: 'shore:hamo', after: ['ladders', 'saws'], open: ALWAYS, deeds: 40, goods: { potion: 2, [HIDE]: 3 },
    text: 'We want to send a crew to the sawmill tonight to bring back timber, but the Vhar keep hounds there.\n\nKill four of them so my people can get in.',
    wait: 'The hounds lie around the edge of the sawmill.',
    done: 'Good. The crew leaves after dark.',
    goals: [{ t: 'kill', enemies: foe('yard_hound'), count: 4, label: 'Yard Hounds', area: FELLING }],
  }),
  quest(THRESHOLD, 'kerf', {
    aside: true, name: 'Overseer Kerf', giver: 'shore:sorrel', after: ['saws'], open: ALWAYS, deeds: 90, goods: { potion: 2, [WOOD]: 6 }, gear: { slot: 'waist', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'The Vhar at the sawmill answer to an overseer named Kerf. He killed my brother when they took the mill.\n\nKill him. He has two guards, so be ready.',
    wait: 'Kerf is by the tents at the back of the sawmill.',
    done: 'Thank you. This belt was my brother\'s. I want you to have it.',
    goals: [{ t: 'kill', enemies: foe('kerf'), count: 1, label: 'Overseer Kerf', area: FELLING }],
  }),
  quest(THRESHOLD, 'followers', {
    aside: true, name: 'Predators Near Camp', giver: 'shore:kit', after: ['first'], open: ALWAYS, deeds: 50, goods: { potion: 2, [HIDE]: 4 },
    text: 'Wolves and other predators have followed us to the camp, and they\'re after the horses. They have already killed one of them.\n\nKill eight of the predators.',
    wait: 'Wolves roam the forest. Lynxes and wild dogs hunt along the shore.',
    done: 'The horses are calmer already. Keep the hides.',
    goals: [{ t: 'kill', enemies: foe('wild_trunk_wolf', 'wild_wrack_hound', 'wild_gull_cat', 'wild_low_wolf', 'wild_bark_bear', 'wild_reed_cat'), count: 8, label: 'Predators near the camp', area: ROUND }],
  }),
  // ── The Scratchings ──
  quest(THRESHOLD, 'scratchings', {
    aside: true, name: 'The Iron Diggings', giver: 'front:smith', after: ['yard_hounds'], open: ALWAYS, deeds: 60, goods: { potion: 2, [IRON]: 5 },
    text: 'The Vhar are digging for iron in the valley south of our line. Every load becomes weapons they\'ll use against us.\n\nKill ten of the workers there.',
    wait: 'Go out through our line in the south. The diggings are in the valley behind the hill, by the stream.',
    done: 'That will slow them down. Here, take some of the ore.',
    goals: [{ t: 'kill', enemies: foe('digger', 'hauler', 'sifter'), count: 10, label: 'Vhar at the diggings', area: DIG }],
  }),
  quest(THRESHOLD, 'samples', {
    aside: true, name: 'Strange Fossils', giver: 'front:quartermaster', after: ['scratchings', 'crates'], open: ALWAYS, deeds: 50, goods: { potion: 2, [IRON]: 4 },
    text: 'The Vhar at the iron diggings are throwing away good ore and keeping something else they find in the rock. I want to know what it is.\n\nBring me five samples.',
    wait: 'The diggers and sifters carry them.',
    done: 'These are teeth, turned to stone. I don\'t know what the Vhar want with them, but I\'ll keep them safe.',
    goals: [{ t: 'collect', from: foe('digger', 'sifter'), chance: 0.5, count: 5, label: 'Fossils', area: DIG }],
  }),
  quest(THRESHOLD, 'old_seam', {
    aside: true, name: 'Overseer Grund', giver: 'front:smith', after: ['miners'], open: ALWAYS, deeds: 90, goods: { potion: 2, [IRON]: 6 }, gear: { slot: 'wrists', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'The diggings are run by an overseer named Grund. He knows how to find iron, and the Vhar forge axes from every cart he sends them.\n\nKill him, and the digging stops for a while.',
    wait: 'Grund is by the tents at the back of the diggings. Step aside when he raises his hammer.',
    done: 'That leaves them short of iron. I made these for you.',
    goals: [{ t: 'kill', enemies: foe('old_seam'), count: 1, label: 'Overseer Grund', area: DIG }],
  }),
  // ── The Low Graves ──
  quest(THRESHOLD, 'graves', {
    aside: true, name: 'The Restless Dead', giver: 'front:healer', after: ['blankets'], open: ALWAYS, deeds: 60, goods: { potion: 3 },
    text: 'There is an old burial ground on the shore to the west, outside our line. The dead there have been rising since the portal opened.\n\nPut ten of them to rest before they reach the camp.',
    wait: 'Go out through our line in the west. The burial ground is further along the shore.',
    done: 'Thank you. May they stay at rest this time.',
    goals: [{ t: 'kill', enemies: foe('well_dressed', 'hired_mourner'), count: 10, label: 'Restless dead', area: GRAVES }],
  }),
  quest(THRESHOLD, 'names', {
    aside: true, name: 'Names of the Dead', giver: 'shore:edwin', after: ['graves'], open: ALWAYS, deeds: 50, goods: { potion: 2, stew: 2 },
    text: 'The dead in the burial ground wear name plates in a language I\'ve never seen. They could tell us who lived here before the Vhar.\n\nBring me six of them.',
    wait: 'The restless dead wear them around the neck.',
    done: 'These are names and trades. People lived here for a long time. I\'ll copy them down and have the plates returned.',
    goals: [{ t: 'collect', from: foe('well_dressed'), chance: 0.6, count: 6, label: 'Name plates', area: GRAVES }],
  }),
  quest(THRESHOLD, 'sexton', {
    aside: true, name: 'The Gravedigger', giver: 'front:healer', after: ['graves'], open: ALWAYS, deeds: 90, goods: { potion: 3 }, gear: { slot: 'neck', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'Something in the burial ground is digging new graves every night, and more of the dead rise from them.\n\nFind the Gravedigger and destroy it.',
    wait: 'It is at the barrow at the far end of the burial ground.',
    done: 'Then the dead can rest. This amulet was blessed, take it with you.',
    goals: [{ t: 'kill', enemies: foe('sexton'), count: 1, label: 'The Gravedigger', area: GRAVES }],
  }),
  // ── The Kennels ──
  quest(THRESHOLD, 'kennels', {
    aside: true, name: 'The Vhar Kennels', giver: 'front:scout', after: beyond('felling'), open: ALWAYS, deeds: 70, goods: { potion: 3, [HIDE]: 5 },
    text: `The Vhar breed war hounds southeast of our line, and they use them to hunt our scouts. Two of mine didn't come back.\n\nKill eight hounds and four of their keepers.${past(' Their posts stand all around us, so pass between two of them where nobody sees you.')}`,
    wait: `The kennels are southeast of our line, south of the sawmill.${past(' Stay well away from the Vhar campfires on the way.')}`,
    done: 'That gives my scouts some room. Well done.',
    goals: [{ t: 'kill', enemies: foe('kennel_hound'), count: 8, label: 'Kennel Hounds', area: KENNELS }, { t: 'kill', enemies: foe('houndkeeper'), count: 4, label: 'Houndkeepers', area: KENNELS }],
  }),
  quest(THRESHOLD, 'old_mother', {
    aside: true, name: 'The Pack Mother', giver: 'front:scout', after: ['scouts'], open: ALWAYS, deeds: 90, goods: { potion: 3, [HIDE]: 8 }, gear: { slot: 'shoulders', ilvl: 12, rarity: 'uncommon' }, hard: true,
    text: 'The hounds in the kennels all come from one old female. As long as she lives, the Vhar will breed more.\n\nKill the Pack Mother.',
    wait: 'She is between the tents at the back of the kennels.',
    done: 'The kennels won\'t recover from that. I had her hide made into something for you.',
    goals: [{ t: 'kill', enemies: foe('old_mother'), count: 1, label: 'Pack Mother', area: KENNELS }],
  }),
  // ── The Red Rows ──
  quest(THRESHOLD, 'rows', {
    aside: true, name: 'The Flax Fields', giver: 'shore:lettice', after: ['counted', 'droves'], open: ALWAYS, deeds: 70, goods: { potion: 3, [FLAX]: 8 },
    text: 'The Vhar are clearing the flax fields to the northeast, and it\'s the only cloth we can make here.\n\nKill twelve of them before it\'s all gone.',
    wait: `The flax fields are on the farmland south of Greenfield. Watch out for the flamecallers.${past(' Pass between the Vhar posts to get there.')}`,
    done: 'That saved a good part of the harvest. This is your share.',
    goals: [{ t: 'kill', enemies: foe('gleaner', 'row_caller'), count: 12, label: 'Vhar in the flax fields', area: ROWS }],
  }),
  quest(THRESHOLD, 'combs', {
    aside: true, name: 'Flax Combs', giver: 'shore:lettice', after: ['rows'], open: ALWAYS, deeds: 60, goods: { potion: 2, [FLAX]: 6 },
    text: 'I need combs to turn flax into thread, and mine was lost in the crossing. The Vhar harvesters use the same kind.\n\nBring me six.',
    wait: 'The harvesters in the flax fields carry them.',
    done: 'These will do. I can start on proper cloth.',
    goals: [{ t: 'collect', from: foe('gleaner'), chance: 0.55, count: 6, label: 'Flax combs', area: ROWS }],
  }),
  quest(THRESHOLD, 'mother_tow', {
    aside: true, name: 'Matron Urla', giver: 'front:scout', after: ['rows', 'old_mother'], open: ALWAYS, deeds: 100, goods: { potion: 3, [FLAX]: 8 }, gear: { slot: 'back', ilvl: 14, rarity: 'uncommon' }, hard: true,
    text: 'A Vhar witch named Urla drives the workers in the flax fields. Her songs keep them on their feet until they die.\n\nKill her. Interrupt her songs if you can.',
    wait: 'She is by the fire behind the last row, with two guards.',
    done: 'Without her the fields will be empty for a while. This cloak was hers.',
    goals: [{ t: 'kill', enemies: foe('mother_tow'), count: 1, label: 'Matron Urla', area: ROWS }],
  }),
  // ── The Droves ──
  quest(THRESHOLD, 'droves', {
    aside: true, name: 'Stolen Herds', giver: 'shore:hanna', after: ['counted', 'kennels'], open: ALWAYS, deeds: 70, goods: { potion: 2, stew: 4, [HIDE]: 6 },
    text: 'The Vhar are driving all the game off the grassland. If they keep at it, we won\'t have any meat left.\n\nKill ten of the drovers and six of their hounds.',
    wait: `They are on the pastures south of the camp, east of the coast road.${past(' Pass between the Vhar posts to get there.')}`,
    done: 'The herds are coming back already. We\'ll eat well tonight.',
    goals: [{ t: 'kill', enemies: foe('drover'), count: 10, label: 'Vhar Drovers', area: DROVES }, { t: 'kill', enemies: foe('drove_dog'), count: 6, label: 'Herding Hounds', area: DROVES }],
  }),
  quest(THRESHOLD, 'hask', {
    aside: true, name: 'Hask the Drover', giver: 'shore:kit', after: ['drover_tents'], open: ALWAYS, deeds: 100, goods: { potion: 3, [HIDE]: 8 }, gear: { slot: 'legs', ilvl: 14, rarity: 'uncommon' }, hard: true,
    text: 'The chief of the drovers is a Vhar named Hask. He was seen near our horses, and I\'m sure he means to take them next.\n\nKill him first.',
    wait: 'He is by the tents at the drovers\' camp.',
    done: 'My horses are safe then. These were his, they\'re good for riding.',
    goals: [{ t: 'kill', enemies: foe('hask'), count: 1, label: 'Hask the Drover', area: DROVES }],
  }),
  // ── The Picked Field ──
  quest(THRESHOLD, 'picked', {
    aside: true, name: 'The Old Battlefield', giver: 'shore:dorcas', after: ['counted', 'names'], open: ALWAYS, deeds: 80, goods: { potion: 4 },
    text: 'There was a battle on the farmland before we came. Ghouls are feeding on the dead, and some of the fallen soldiers have risen.\n\nKill eight ghouls and put eight of the soldiers to rest.',
    wait: `The battlefield is far to the east, just before Longbridge.${past(' Pass between the Vhar posts to get there.')}`,
    done: 'Good. We\'ll go out and bury them properly.',
    goals: [{ t: 'kill', enemies: foe('picker'), count: 8, label: 'Scavenger Ghouls', area: PICKED }, { t: 'kill', enemies: foe('not_relieved'), count: 8, label: 'Fallen Soldiers', area: PICKED }],
  }),
  quest(THRESHOLD, 'paymaster', {
    aside: true, name: 'Captain Morn', giver: 'shore:hollis', after: ['picked'], open: ALWAYS, deeds: 110, goods: { potion: 4 }, gear: { slot: 'ring', ilvl: 15, rarity: 'rare' }, hard: true,
    text: 'The fallen soldiers on the battlefield still follow their captain. While he stands, they\'ll keep rising.\n\nPut Captain Morn to rest.',
    wait: 'He is by the cart in the middle of the battlefield.',
    done: 'Then it\'s over for them. This ring was his. Wear it well.',
    goals: [{ t: 'kill', enemies: foe('paymaster'), count: 1, label: 'Captain Morn', area: PICKED }],
  }),
];
