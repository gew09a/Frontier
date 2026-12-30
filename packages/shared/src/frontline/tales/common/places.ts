import type { PlaceKind } from '../../places/types.ts';
import type { NodeWords } from '../words.ts';

/** What people say about a place of theirs by what kind of place it is, whichever land it lies in. Before the words for everywhere (chain.ts), and after what a land says about its own. */
export const BY_KIND: Readonly<Partial<Record<PlaceKind, NodeWords>>> = {
  village: {
    go: {
      name: 'Scout {place}',
      text: '{place} is a Vhar village. There are soldiers camped around it, and the villagers will fight as well.\n\nOur scout is watching it from the road. Find out how many there are.',
      wait: 'The scout is beside the road, just before {place}.',
      done: 'The villagers all carry axes, but the soldiers in the camps are the real danger.',
    },
    camps: {
      name: 'Soldiers at {place}',
      text: 'The soldiers at {place} are in {n} camps around the village. We have to defeat them before we go in.\n\nBring a group of {size} and destroy the camps.',
      wait: 'All {n} camps are outside the village.',
      done: 'The soldiers are gone. That leaves the village and {captain}.',
    },
  },
  works: {
    go: {
      name: 'Scout {place}',
      text: 'The Vhar at {place} work day and night to supply their army. We need to stop them.\n\nFind our scout on the road there and learn how it is guarded.',
      wait: 'The scout is beside the road, just before {place}.',
      done: 'They work in two shifts, so there are always guards awake. I\'ll show you where the camps are.',
    },
    camps: {
      name: 'Stop the Work',
      text: 'Everything they make at {place} is used against us. The Vhar guard it with {n} camps.\n\nBring a group of {size} and destroy the camps so we can shut it down.',
      wait: 'The {n} camps are around {place}.',
      done: 'The work has stopped. Now we have to deal with {captain}.',
    },
  },
  post: {
    go: {
      name: 'Scout {place}',
      text: 'The Vhar can see every road in the area from {place}. We have to take it before our army can move.\n\nOne of our scouts is hidden nearby. Go and find out what is guarding it.',
      wait: 'The scout is hiding beside the road to {place}.',
      done: 'Stay low, or they\'ll see you from the towers. I know when they change the guard.',
    },
    camps: {
      name: 'Below the Towers',
      text: 'There are {n} camps below the towers at {place}. They will sound the alarm as soon as we attack.\n\nBring a group of {size} and destroy the camps first.',
      wait: 'The {n} camps are around {place}.',
      done: 'Nobody is left to warn the towers. Now we can go after {captain}.',
    },
  },
  town: {
    go: {
      name: 'Scout {place}',
      text: '{place} is the strongest Vhar fortress in this region. It has high walls and a large garrison.\n\nFind our scout on the road there and learn all you can about the defenses.',
      wait: 'The scout is beside the road, within sight of {place}.',
      done: 'It is bigger than anything we have attacked so far. We\'ll have to do it one step at a time.',
    },
    camps: {
      name: 'Outside the Walls',
      text: 'The Vhar have {n} camps outside the walls of {place}. We can\'t reach the gate while they are there.\n\nBring a group of {size} and destroy them.',
      wait: 'All {n} camps are outside the walls.',
      done: 'The way to the gate is clear. The Vhar are building barricades in the streets.',
      late: 'The {n} camps outside {place} are already destroyed. The Vhar inside have seen it.\n\nThey are building barricades in the streets. {captain} is still in there.',
    },
    captain: {
      name: 'Storm {place}',
      text: '{captain} commands the Vhar in this whole region from {place}. If we kill the warlord, they will lose it.\n\nBreak through the gate, fight through the streets and kill {captain}.',
      wait: '{captain} is at the far end of the streets. We keep every street you take.',
      over: '{captain} is dead and {place} has fallen. There is nothing left for you to do here.\n\nTake your share of the reward.',
      done: 'The fortress has fallen, and the whole region is ours. The captain wants to thank you in person.',
    },
  },
};
