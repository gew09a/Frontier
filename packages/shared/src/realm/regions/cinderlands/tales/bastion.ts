import { ask, defend, kill, see, use } from "../../../author.ts";
import type { TaleDraft } from "../../../draft.ts";

/** Bastion, under forty feet of ash: a maker of ceilings looks for faces, and finds out about shoes. Levels 41 to 43. */
export const BASTION: Readonly<Record<string, TaleDraft>> = {
  faces: {
    level: 41, name: "Angels From Life", giver: "ottoline",
    text: "Stop! Don't move! No, it's gone, you had a wonderful expression, you looked at me as though I were a cliff. Ottoline Frieze, ceilings. I need faces! For thirty years I've been giving angels my aunt.\n\nNow listen, it's marvellous. When the ash set, it kept the shape of whoever was in it. They're long gone, but the hollow is there, every eyelash! One pours in plaster, one waits, one digs. I want six. Peaceful ones, asleep, they'll have been asleep. As for the others, that walk about, somebody was careless with hot slag, and it ran into the moulds. Be gentle, but be quick.",
    wait: "To the brim! Then a little more, it settles. Like a good soufflé, only the other way.",
    done: "But they're standing. This one's standing. This one is holding a cat. They're all of them standing up, and what have you done with their feet?\n\nThose are boots. Those are laced.\n\nIt fell for three days before it covered the town. Nobody is surprised, on the third day. Nobody sleeps in boots for three nights. They'd packed! They're all looking in the same direction, turn that one round for me. What's over there? That's the gate.\n\nGive me a moment. I came here to be charming about this.",
    goals: [use("hollow", 6, "Hollows filled", "buried_bastion")], pay: { gear: ["feet", "ring"] },
  },
  bell_stair: {
    level: 42, name: "Under the Street", giver: "ottoline", after: ["faces"],
    text: "I asked the lady with the eggs. She says every town here has a bell-house. When the watch sees the mountain fill her cheeks, they ring, and everybody walks out, in good order, grumbling. It's the law! It's older than the walls. So they'd laced up their boots, and stood at the gate, and they were waiting for a bell.\n\nI can see the top of the stair. If somebody works the pump I can get down there with a lamp. It knocks, though, and they don't care for knocking. I believe they think it's the door.\n\nWould you? I'm not at all brave. I do my best work lying down.",
    wait: "Up and down, up and down! If it sucks air, that's me, I'm standing on the hose.",
    done: "It's a beautiful bell. It has a stag on it. I had my hand on it, look, I'm green.\n\nThe rope's still coiled up. Nobody ever took it off the hook. And the clapper is tied, with wire, three times round, and then a neat little twist, and tucked in, so as not to scratch.\n\nI know that twist. I've cut a thousand of those with my own scissors. It's how they pack glass.",
    goals: [defend("dig_pump", [["casting"], ["casting", "casting"], ["casting", "wall_casting"]], 42, "The pump kept going", "buried_bastion")], pay: { gear: ["chest", "legs"] }, weight: 1.2,
  },
  listening_stair: {
    level: 42, name: "Told the Foreman", giver: "ruta", after: ["bell_stair"],
    text: "She showed me the wire. I've been turning it over. You can tie up a bell, but you can't tie up the sweeps, can you? There was always one of the sweeps down in her throat, listening. It's just over the bridge from here, there's a stair. He'd go down as far as he could stand it, and cut his name in the step, and what she'd said. \"Asleep.\" \"Turning over.\" That sort of thing.\n\nEverybody says the sweeps missed it. They say so themselves. Would you go and read me the last six? I'd only stand there and get upset about the handwriting.",
    wait: "Brush it, don't blow. You don't know who you'd be breathing in.",
    done: "Go on, slowly. \"Asleep.\" \"Asleep.\" \"Restless.\" \"Restless, told the foreman.\" \"Drawing breath, told the foreman.\" And the last one? \"Told him again. Rake's girl to have my ladder.\"\n\nSo he knew. He came up and he told them, and then he went back down to listen. Oh, the poor man. And they've been sat up on that hill for eleven years, thinking it was them.\n\nWhat foreman?",
    goals: [use("stair_name", 6, "Steps read", "throat_road")], pay: { gear: ["trinket", "wrists"] },
  },
  captain: {
    level: 42, name: "Still on the Wall", giver: "ruta", after: ["bell_stair"], hard: true, weight: 1.6,
    text: "There's a man on that wall. You'll have seen him. Everybody else in Bastion is under it, and he's on top, up to the knees, looking at the road. That's Captain Dray. He used to salute me. I'd go by with my basket and he'd salute, and I'd say, as you were. He did it that morning.\n\nHe lets fly at anybody who comes up the road. He's keeping the gate, poor man, he thinks it's still his watch, and I suppose nobody ever came to say it wasn't. There's words for it. You say, \"I have the wall.\" I've got as far as the corner with it, twice, and come home again.\n\nTake somebody along, he was ever so strong. He carried my trunk up when I moved in.",
    wait: "Say it good and loud. He was a bit deaf on the one side.",
    done: "Did he let go? Did he say anything?\n\nI'd have liked to see him sit down. He'd never sit, not even for his tea. I used to put it on the wall there, and he'd say, very good of you, Mistress Ambry, and it went cold.\n\nWhat's this? He'd got this in his glove? That's a letter. That's got a seal on it. No, I haven't got my glasses. You take that to the plaster lady. I'm going to go and put the kettle on, and then I'll see.",
    goals: [kill("captain_dray", 1, "Captain Dray relieved", "buried_bastion")], pay: { gear: ["weapon", "shoulders", "legs"], rarity: "rare" },
  },
  thursday: {
    level: 43, name: "Till Thursday", giver: "ottoline", ender: "rhoda", after: ["captain", "listening_stair"], weight: 0.8,
    text: "I shall read it to you, because I want to hear how it sounds. \"To the Captain at Bastion. She is only clearing her throat. We have a firing in for Dawnhold, two hundred panes, and it will spoil if the hands go. Kindly tie up the bell till Thursday. E. Quarrel, Foreman.\" That's from the Monday. She fell on the Tuesday night.\n\nTwo hundred panes, eight foot by three, with a bevel. I know that room! I did the ceiling! I lay on my back up there for a whole summer, and I thought, what heavenly windows.\n\nHe's a great man now. There's a daughter. Somebody has to take her this, and I find I can't be the one. Show it to the lad with the road first. I want to know if everybody knew.",
    wait: "I've stopped the angels. I can't get the mouths right.",
    done: "Where did you get this?\n\nThat's his hand. That's his foreman's hand, he wrote rounder then. I was in that firing. I was on the second bench. He came round on the Monday and said, it's nothing, she's only clearing her throat, and he'd brought us all buns.\n\nA year later he tapped the mountain. Everybody said, what a heart that man has, and the Quarrels hadn't even lost anybody. I asked him why he'd done it, and he said, somebody ought to.\n\nI was so proud. I had it put on a mug.",
    goals: [ask("crumb", "Ask Crumb Hodder if they knew", "The bell? I was in Slagholm, I was laying the Works yard. We all thought, funny, no bell, it can't be so bad then. Everybody thought that. Four thousand people, all stood there listening to it not ringing."), { t: "talk", label: "Take it to Rhoda Quarrel" }], pay: { gear: ["neck", "offhand"] },
  },
  tell_sweeps: {
    level: 43, name: "Somebody Ought to Tell Them", giver: "ruta", ender: "gwenda", after: ["listening_stair"], weight: 0.5,
    text: "I've written it out, all six steps, in my best. It's for the sweeps. Nine Brooms, it's called, it's right up behind her, on the cold side. There's a Gwenda Rake. I think that'll be \"Rake's girl\".\n\nI thought, I'll wait until I see one of them. And then I thought, Ruta, you've been saying that sort of thing for eleven years. So would you take it? And there's a dozen eggs. You can say that they're from the lady who was out.",
    wait: "The eggs go on top. And give her the paper first. No. Give her the eggs first.",
    done: "Eggs! Lads, eggs! Who's sent us.\n\nHush. Hush a minute, all of you.\n\nThat's Perrin. That's how he did his R. \"Rake's girl to have my ladder.\" I did have it. It was on my bed when I got home, and I thought he'd left it there because he'd run.\n\nWe swept for three days, roped together, and I never once looked up at the others. I thought, one of us was down there and missed it, and nobody's saying who. We've sat round the same fire for eleven years, not saying who!\n\nNat, go and get everybody. No, everybody. Wake them.",
    goals: [see("Find Gwenda Rake at Nine Brooms")],
  },
};
