import type { EntityKind } from '@frontier/shared';
import type { CharacterDefinition } from './body.ts';
import { cinderling, worldboss } from './bodies/beasts.ts';
import { barrowCook, barrowGuard, skeleton, wight } from './bodies/barrow.ts';
import { cutthroat, poacher, rusk } from './bodies/bandits.ts';
import { bear } from './bodies/bear.ts';
import { boar } from './bodies/boar.ts';
import { boglingBoots, boglingNetted, bogling, boglingCaller, mudwallow } from './bodies/boglings.ts';
import { brute } from './bodies/brute.ts';
import { burrowkin, fusetosser, tallowick } from './bodies/burrowkin.ts';
import { CARRIED } from './bodies/carried.ts';
import { champion, commander } from './bodies/champion.ts';
import { cultist } from './bodies/cultist.ts';
import * as Out from './bodies/folk/outskirts.ts';
import * as Way from './bodies/folk/pilgrims.ts';
import * as Town from './bodies/folk/town.ts';
import { DAWN_THINGS } from './bodies/dawnThings.ts';
import { FEN_THINGS } from './bodies/fenThings.ts';
import { FIXTURE_BODIES } from './bodies/fixtures.ts';
import { FRONT_ARMS } from './bodies/frontArms.ts';
import { FRONT_CHORUS } from './bodies/frontChorus.ts';
import { hollowKing } from './bodies/hollow.ts';
import { hound, houndPale } from './bodies/hounds.ts';
import { ownCamp } from './bodies/ownCamp.ts';
import { elder, guard, merchant, supplies, villager, wanderer } from './bodies/npcs.ts';
import { campBrazier, campTent, siegeEngine, storehouseChest, supplyCrate, travelStone, warStandard } from './bodies/objects.ts';
import { BEASTS } from './registryBeasts.ts';
import { COAST_THINGS } from './bodies/coastThings.ts';
import { MARCH_COWS } from './bodies/marchCow.ts';
import { REALM_THINGS } from './bodies/realmThings.ts';
import { skirmisher } from './bodies/skirmisher.ts';
import { silkmother, spiderling, spinner } from './bodies/spiders.ts';
import { blaze, cookPot, dampBracken, eggSac, fishingNet, fortyPuffs, goose, lakeLantern, looseLeaf, lostHen, lyingCoat, practiceDummy, moonpetal, powderKeg, restlessGrave, seedSack, smallFire, stolenCrate, wolfSnare } from './bodies/things.ts';
import { HEROES } from './outfits/heroes.ts';
import { warFire, warWagon } from './bodies/warThings.ts';
import { FRONT_BODIES } from '../frontline/bodies.ts';
import { greymaw, wolf } from './bodies/wolves.ts';
import { MONSTERS } from './registryMonsters.ts';

const DEFS: Readonly<Record<string, CharacterDefinition>> = {
  ...MONSTERS, hound, hound_pale: houndPale,
  ...HEROES, skirmisher, cultist, brute, champion, cinderling, commander, worldboss, villager, guard, elder, merchant,
  boar, wolf, greymaw, bear, spinner, spiderling, silkmother, burrowkin, fusetosser, tallowick,
  bogling, bogling_caller: boglingCaller, bogling_netted: boglingNetted, bogling_boots: boglingBoots, mudwallow, cutthroat, poacher, rusk,
  skeleton, wight, barrow_guard: barrowGuard, barrow_cook: barrowCook, hollow_king: hollowKing,
  folk_reeve: Town.reeve, folk_sergeant: Town.sergeant, folk_captain: Town.sergeant, folk_knight: Town.knight, folk_magister: Town.magister, folk_huntress: Town.huntress, folk_smith: Town.smith, folk_armorer: Town.armorer, folk_innkeeper: Town.innkeeper, folk_grocer: Town.grocer, folk_priestess: Town.priestess, folk_child: Town.child,
  folk_farmer: Out.farmer, folk_farmwife: Out.farmwife, folk_trapper: Out.trapper, folk_webbed: Out.webbed, folk_fisher: Out.fisher, folk_miner: Out.miner, folk_warden: Out.warden, folk_corporal: Out.corporal, folk_monk: Out.monk, folk_peddler: Out.peddler, folk_carter: Out.carter, pilgrim: Way.pilgrim, pilgrim_wife: Way.pilgrimWife, pilgrim_porter: Way.pilgrimPorter,
  practice_dummy: practiceDummy, heath_fire: smallFire, heath_blaze: blaze, goose, lake_lantern: lakeLantern, lying_coat: lyingCoat, loose_leaf: looseLeaf, cook_pot: cookPot, damp_bracken: dampBracken, forty_puffs: fortyPuffs, seed_sack: seedSack, lost_hen: lostHen, wolf_snare: wolfSnare, fishing_net: fishingNet, powder_keg: powderKeg, moonpetal, egg_sac: eggSac, stolen_crate: stolenCrate, restless_grave: restlessGrave,
  /** Finds: what one sees is a building of the land; this is only there to be pressed F on. */
  find: moonpetal,
  supply_crate: supplyCrate, storehouse_chest: storehouseChest, siege_engine: siegeEngine, war_standard: warStandard, war_tent: campTent, ember_brazier: campBrazier, waystone: travelStone, war_fire: warFire, war_wagon: warWagon,
  ...BEASTS, ...FIXTURE_BODIES, ...REALM_THINGS, ...MARCH_COWS, ...FEN_THINGS, ...DAWN_THINGS, ...CARRIED, ...COAST_THINGS, ...FRONT_BODIES, ...FRONT_ARMS, ...FRONT_CHORUS, own_camp: ownCamp,
};
export const KNOWN_CHARACTERS: readonly string[] = Object.keys(DEFS);

/**
 * Exact id first, then a known word inside it ('guard_north', 'smith-merchant'), then a readable
 * stand-in by kind, so content can ship an NPC before it has bespoke art.
 */
export function definitionFor(def: string, kind: EntityKind): CharacterDefinition {
  // `folk_warden_m`: the same trade, and a man; ours do not tell the two apart.
  const trade = def.replace(/^(folk_\w+?)_[fm]$/, '$1'), exact = Object.hasOwn(DEFS, trade) ? DEFS[trade] : undefined;
  if (exact) return exact;
  const near = def.toLowerCase().split(/[^a-z]+/).find((w) => Object.hasOwn(DEFS, w));
  if (near) return DEFS[near]!;
  if (kind === 'object') return supplies;
  return kind === 'enemy' ? skirmisher : wanderer;
}
