import type { PlaceKind } from '../../places/types.ts';
import type { NodeWords } from '../words.ts';

/** What people say about a place of theirs by what kind of place it is, whichever land it lies in. Before the words for everywhere (chain.ts), and after what a land says about its own. */
export const BY_KIND: Readonly<Partial<Record<PlaceKind, NodeWords>>> = {
  village: {
    go: {
      name: 'It Has Washing Out', calls: 'Don\'t pat the dogs!',
      text: '{place} is a village. Smoke, dogs, washing on a line. From far off you\'d take it for one of ours, and that\'s what\'s wrong with it.\n\nOur lookout\'s before it. Go and have it explained to you.',
      wait: 'Before {place}. If somebody offers you soup, they\'re the wrong people.',
      done: 'The washing\'s all one size, and the size is large. That\'s the first thing.\n\nThe second is that the farmers have axes, and don\'t put them down to eat.',
    },
    camps: {
      name: 'Soldiers First', calls: 'If it\'s holding a hen, leave it for later!',
      text: 'The ones in the fields will come at you with whatever they\'re holding, and it\'ll be an axe. But the soldiers are in the camps, {n} of them.\n\nBreak those first. Without soldiers it\'s only a stubborn village.',
      wait: 'The camps round {place}. The village isn\'t going anywhere.',
      done: 'So now it\'s them, us and the dogs. I\'d hoped that somebody would take the dogs.',
    },
  },
  works: {
    go: {
      name: 'Two Shifts and One Bed', calls: 'When it goes quiet, get down!',
      text: 'That\'s {place}, working. It hasn\'t stopped since we got here, and whatever comes out at the far end goes straight to their army.\n\nGo and find our lookout, and ask how one makes it stop.',
      wait: 'Go towards the noise, and stop before you get to it.',
      done: 'They change over at dusk. One lot lies down, the other lot gets up, and it\'s the same beds.\n\nI\'ve been thinking about those beds all day.',
    },
    camps: {
      name: 'Down Tools', calls: 'The ones with hammers know how to use them!',
      text: 'As long as {place} is working there\'ll always be more of everything over there, and all of it gets thrown at us sooner or later.\n\nBreak the {n} camps that guard it. Then they can put their tools down.',
      wait: 'All {n} camps. The people with the tools can watch.',
      done: 'Hear that? Nothing. Somebody\'s put a hammer down, and nobody\'s told him to pick it up again.',
    },
  },
  post: {
    go: {
      name: 'It Can See You', calls: 'Not down the middle of the road!',
      text: '{place} is a watch. Towers, stakes, and people who are paid to look at a road. So of course that\'s the road we\'re taking.\n\nOur lookout has found the one spot they can\'t see. Go and squeeze in.',
      wait: 'Along the road to {place}, and then suddenly not along the road.',
      done: 'Mind your elbow. There\'s room for one and a half in here.\n\nI know when they look and when they yawn. I\'ve got it all written down.',
    },
    camps: {
      name: 'At Their Own Feet', calls: 'If you can see the tower, it can see you!',
      text: 'From a tower you can\'t see what\'s at its foot. That\'s what the camps are for, {n} of them. They do the looking down.\n\nBreak them. Then it\'s only some people standing up high.',
      wait: 'The {n} camps below {place}. Keep off the skyline.',
      done: 'They\'re still looking. But there\'s nobody left down there to tell.',
    },
  },
  town: {
    go: {
      name: 'The Big One', calls: 'You can\'t miss it! That\'s what worries me!',
      text: 'That\'s {place}. Walls, gates, a smell of baking. Everything we\'ve taken so far was the doormat.\n\nOur lookout is before it, and has asked for company. Not for help. For company.',
      wait: 'Follow the road until you run out of sky.',
      done: 'Big, isn\'t it? I\'ve been round it twice, and I\'ve decided not to go round it again.\n\nSit down. We\'ll do it in pieces.',
    },
    camps: {
      name: 'Like an Onion', calls: 'Start with the one nearest to the road!',
      text: 'Nobody walks into {place}. One takes off what\'s round it first, like with an onion, and one cries about as much.\n\nThere are {n} camps outside the walls. Break them all.',
      wait: 'All {n} of them, outside the walls. Inside comes later.',
      done: 'That\'s the skin off. I can hear them putting furniture against the gate.',
      late: 'There were {n} camps round {place}. Were. I\'ve been lying here looking at the smoke, and I\'d like to know whom to thank.\n\nThe ones inside have seen it as well. They\'re pushing carts into the street.',
    },
    captain: {
      name: 'Everybody Who Is Left', calls: 'All of you at once! Not one after the other!',
      text: 'Everybody who\'s left to fight for this land is behind that wall, and {captain} is telling them that it\'ll hold.\n\nBring down {captain}. After that there\'s nobody here who could ask for any of it back.',
      wait: 'Through the gate, and then street by street, to where the shouting is. What we\'ve got we keep for a while.',
      over: 'I was going to ask you for {captain}. I\'ve just crossed it out.\n\nI got up out of the grass for this. My knees have been waiting for it since Tuesday.',
      done: 'That\'s it, then. I keep looking over my shoulder, and there\'s only our own lot.\n\nI asked them what comes next. They say there\'s always another road.',
    },
  },
};
