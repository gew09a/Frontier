import type { Work } from '../work.ts';

/** What hangs on a war board. `{place}` is where it is to be done, `{here}` where it hangs. */
export interface Notice { name: string; text: string; wait: string; done: string }
/** Where the front moves there are outposts instead of checkpoints and of the line. */
export const RING_NOTICES: readonly Notice[] = [
  { name: 'Outpost near {place}', text: 'The Vhar hold an outpost near {place}, and our lines can\'t move forward past it.\n\nClear it. One to three people are enough for a campfire.', wait: 'The outposts around {place} are marked on your map.', done: 'Good to see you back.' },
  { name: 'Push toward {place}', text: 'We want our lines closer to {place}. Every outpost the Vhar lose helps.\n\nTake one of them, and hold it until our soldiers arrive.', wait: 'Look for the smoke of their campfires near {place}.', done: 'Our soldiers have moved up. Well done.' },
];
export const NOTICES: Readonly<Record<Work, readonly Notice[]>> = {
  thin: [
    { name: 'Vhar at {place}', text: 'The Vhar are gathering more soldiers around {place}. We have to keep their numbers down until we are ready to attack.\n\nKill eight of them.', wait: 'Look for Vhar around {place}.', done: 'That will slow them down.' },
    { name: 'Weaken {place}', text: 'Our scouts report many Vhar soldiers in the camps around {place}.\n\nKill eight of them before they can attack our roads.', wait: 'The camps around {place} are full of Vhar.', done: 'Good work.' },
  ],
  picket: [
    { name: 'Clear the Checkpoint', text: 'The Vhar have a checkpoint on a road to {place}. It protects their supply wagons.\n\nGet behind their line and clear it. This is a job for one to three people.', wait: 'The checkpoint is beside the road, behind the Vhar line.', done: 'Their wagons have no protection there now.' },
    { name: 'Checkpoint near {place}', text: 'We need somebody to slip past the Vhar line and clear a checkpoint on a road to {place}.\n\nGo alone or in a small group, so they don\'t notice you.', wait: 'Go around the line, or through the gate when it opens for a wagon.', done: 'Good to see you back.' },
  ],
  breach: [
    { name: 'The Line at {place}', text: 'The Vhar line at {place} is closed again, and our wagons can\'t get through.\n\nGather a group of five and break through the gate.', wait: 'Attack the gate where the road goes through the line.', done: 'The road is open again.' },
    { name: 'Open the Road', text: 'The Vhar have repaired their line at {place}. We have to open the road again.\n\nGather a group of five and defeat the guards at the gate.', wait: 'If the watch fire is lit, more Vhar will come to help.', done: 'Well done. Our wagons are already on their way.' },
  ],
  bring: [
    { name: 'Siege Camp Supplies', text: 'Our siege camp at {place} is running out of materials.\n\nBring iron, wood, hides or meat to its stores.', wait: 'The siege camp is beside the road, on our side of {place}.', done: 'The builders can continue.' },
    { name: 'Materials for the Siege Camp', text: 'The builders at our siege camp near {place} can\'t continue without materials.\n\nBring them iron, wood, hides or meat.', wait: 'Hand the materials in at the stores of the siege camp.', done: 'Thank you, that is what they needed.' },
  ],
  fire: [
    { name: 'Camps at {place}', text: 'The Vhar camps around {place} send patrols against our roads every day.\n\nPick one of the camps and destroy it.', wait: 'Any of the camps around {place} will do.', done: 'That is one camp less to worry about.' },
    { name: 'Attack at {place}', text: 'We want to keep the Vhar at {place} busy so they can\'t prepare an attack.\n\nDestroy one of their camps.', wait: 'The camps are around {place}. Kill everybody in one of them.', done: 'They will need time to recover from that.' },
  ],
  load: [
    { name: 'Wagons for {place}', text: 'The wagons for {place} are here in the yard, and we don\'t have enough people to load them.\n\nLend us a hand.', wait: 'The wagons are in the yard.', done: 'Thank you. The wagons can leave sooner now.' },
    { name: 'Load the Wagons', text: 'Our settlers are waiting to leave for {place}, but the wagons aren\'t loaded yet.\n\nGo to the yard and help load them.', wait: 'The crates are next to the wagons in the yard.', done: 'All of the wagons are loaded now.' },
  ],
  walk: [
    { name: 'Escort a Wagon', text: 'Our supply wagons are often attacked on the road.\n\nStay with one of them until it reaches its destination.', wait: 'Any of our supply wagons will do. They leave from the yards of our towns.', done: 'The wagon arrived safely.' },
    { name: 'Guard the Supplies', text: 'The Vhar have robbed several of our wagons, and the drivers are afraid to go without protection.\n\nEscort one of them to its destination.', wait: 'Stay close to the wagon until it arrives.', done: 'The driver spoke well of you.' },
  ],
  raid: [
    { name: 'Raiders near {place}', text: 'A Vhar warband is on the road and heading for {place}.\n\nStop it before it gets here.', wait: 'Look for the warband on the road to {place}.', done: 'You kept us safe today.' },
  ],
  column: [
    { name: 'Soldiers for {place}', text: 'Vhar soldiers are marching to {place} to strengthen the garrison.\n\nGather a group and stop them before they arrive.', wait: 'The soldiers are on the road to {place}.', done: 'The garrison will get no help from them.' },
    { name: 'No Help for {place}', text: 'The Vhar at {place} have asked for more soldiers, and they are already on the way.\n\nGather a group and attack them on the road.', wait: 'Look for the soldiers on the Vhar side of {place}.', done: 'That makes our next attack a lot easier.' },
  ],
  stuff: [
    { name: 'Materials for {here}', text: 'The stores at {here} are low on {stuff}, and the builders can\'t go on with their work.\n\nBring us {n} pieces.', wait: 'Look for {stuff} in the area around {here}.', done: 'Thank you, we\'ll put it to use.' },
    { name: 'Supplies for {here}', text: 'We have used up most of our {stuff} at {here}, and the next wagon may take days.\n\nBring {n} pieces to the stores.', wait: 'We still need {stuff} for the stores at {here}.', done: 'That will last until the next wagon.' },
  ],
  thief: [
    { name: 'Thief on the Road', text: 'Goods keep disappearing from our wagons on the road to {place}. The drivers say it was {thief}.\n\nFind the thief and put a stop to it.', wait: 'The thief was seen beside the road, about halfway to {place}.', done: 'We found the missing goods.' },
    { name: 'Wanted: {thief}', text: 'A thief has been robbing our wagons between {here} and {place}.\n\nLook for {thief} beside the road, about halfway there.', wait: 'The hideout is close to the road to {place}.', done: 'The drivers will be relieved to hear it.' },
  ],
  feeds: [
    { name: 'Clear {hall}', text: '{hall} near {place} supplies the Vhar at {whom} with food, so they can keep more soldiers there.\n\nGather a group and clear it.', wait: 'The entrance is near {place}.', done: 'The Vhar will go hungry for a while.' },
    { name: 'Cut Off Their Food', text: 'The Vhar at {whom} get their food from {hall}.\n\nGather a group, go inside and kill everybody who works there.', wait: 'You will find {hall} near {place}.', done: 'They will have to send some of their soldiers away.' },
  ],
  arms: [
    { name: 'Clear {hall}', text: 'The Vhar at {whom} get their weapons and armor from {hall}, near {place}.\n\nGather a group and clear it, so their soldiers are easier to fight.', wait: 'The entrance is near {place}.', done: 'They won\'t get any new weapons for a while.' },
    { name: 'Stop the Weapons', text: 'The Vhar make weapons in {hall} and send them to {whom}.\n\nGather a group, go inside and kill the smiths.', wait: 'You will find {hall} near {place}.', done: 'The fires in there are out.' },
  ],
  mends: [
    { name: 'Clear {hall}', text: 'The Vhar take their wounded to {hall}, near {place}. A few hours later they are back in the fight at {whom}.\n\nGather a group and clear it.', wait: 'The entrance is near {place}.', done: 'Their wounded won\'t be back so soon.' },
    { name: 'Stop the Healers', text: 'The magic in {hall} heals the Vhar who were wounded at {whom}.\n\nGather a group and put an end to it.', wait: 'You will find {hall} near {place}.', done: 'That will make a difference in the next battle.' },
  ],
  quiet: [
    { name: 'Undead in {hall}', text: 'We drove the Vhar out of {hall}, near {place}, but now the undead have taken it over.\n\nGather a group and clear it before they come outside.', wait: 'The entrance is near {place}.', done: 'It should stay quiet for a while.' },
    { name: 'Return to {hall}', text: 'Our guards have seen undead near {hall}, although the Vhar are long gone.\n\nGather a group and find out what is going on inside.', wait: 'You will find {hall} near {place}.', done: 'Now we know what was in there.' },
  ],
  hunt: [
    { name: 'Danger near {place}', text: 'Wild animals, bandits and undead have moved into the old camps around {place}. They attack anybody who goes outside.\n\nKill six of them.', wait: 'Look in the abandoned camps around {place}.', done: 'The farmers can work outside again.' },
    { name: 'Protect the Livestock', text: 'We lose animals almost every night at {place}. Whatever takes them is hiding in the old Vhar camps.\n\nGo there and kill six of what you find.', wait: 'The old camps are just outside {place}.', done: 'Our animals are safe for now.' },
  ],
  rift: [
    { name: 'Close the War Gate', text: 'The Vhar have opened a war gate near {here}, behind our front. Three war drums keep it open.\n\nGo to {what} and destroy the drums before more soldiers come through.', wait: 'Destroy all three drums. The gate gets stronger the longer it stays open.', done: 'With the gate closed, we can concentrate on the front again.' },
    { name: 'War Gate near {here}', text: 'Vhar soldiers are coming out of a war gate near {here}. If we don\'t close it soon, they will attack us from behind.\n\nDestroy the war drums at {what}.', wait: 'New soldiers come through whenever a drum breaks, so bring help.', done: 'No more soldiers will come through that gate.' },
  ],
  den: [
    { name: 'Beasts near {here}', text: 'A large beast has settled in {what} near {here} and is killing our livestock.\n\nKill it, and the rest of the pack will leave.', wait: 'The den is near {here}. Kill the largest beast.', done: 'Our livestock is safe again.' },
    { name: 'Clear the Den', text: 'Something breaks into the stores of {here} at night. The tracks lead to {what}.\n\nGo there and kill the beast.', wait: 'The den is near {here}.', done: 'The stores should be safe now.' },
  ],
  ruin: [
    { name: 'The Dead near {here}', text: 'The dead are rising in {what} near {here}. One of our guards is already missing.\n\nGo to the ruin and put them to rest.', wait: 'The ruin is near {here}.', done: 'The nights are quiet again.' },
    { name: 'Undead in the Ruins', text: 'Our guards at {here} have seen undead walking at night. They come from {what}.\n\nDestroy them before they reach us.', wait: 'Look for the undead at the ruin near {here}.', done: 'The guards will be glad to hear it.' },
  ],
};
