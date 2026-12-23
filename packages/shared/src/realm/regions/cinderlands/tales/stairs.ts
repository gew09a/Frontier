import { ask, by, collect, defend, escort, explore, kill, use, useOn } from "../../../author.ts";
import type { TaleDraft } from "../../../draft.ts";

/** Slagholm: everything the Quiet has done for it, which is all true, and the number of the cracks. Levels 42 to 44. */
export const STAIRS: Readonly<Record<string, TaleDraft>> = {
  eleven_years: {
    level: 42, name: "Eleven Years and Not a Roof", giver: "sund", after: ["message"], weight: 0.7,
    text: "Eleven years ago I used to say good morning in this town through a wet cloth. I'd like you to go and talk to three people. Benet Stair, by the fountain. Verity Glim, at the chapel. She'll have time for you, and that's rather my point. And Tobiah, at the inn.\n\nAsk each of them what's different. And then come back here and tell me, to my face, that we ought to have left her as she was.",
    wait: "Take your time. We've plenty now.",
    done: "There. You've gone quiet yourself.\n\nI know what they say in the south, the rye is short. A short rye is a thing you can send a cart about. The last time she fell I sat in this chair with a list of three hundred and twelve names, and I thought, if there's anybody who can stop this, I won't ask him how. And there was. And I never have.",
    goals: [
      ask("benet", "Ask Benet Stair", "Different? I broke my leg. On a stair! First man in the history of Slagholm. You couldn't have done it before, there wasn't one. My father never got higher than a ladder in his whole life."),
      ask("verity", "Ask Verity Glim", "The last year, I made four hundred and six bottles. This year I've made nineteen, and eighteen of those were just old. I've taken up knitting. I'm dreadful at it. It's wonderful to have the time to be dreadful at something."),
      ask("tobiah", "Ask Big Tobiah", "Listen. That's the cradle room, right above us. Hear anything? No. Nobody's coughing. I'd a brother in that room who coughed till he was six. Till he was six, I mean. I put the cradles back in, the third year. I'd not been able to go up before."),
    ], pay: { gear: ["ring", "neck"] },
  },
  sulphur: {
    level: 42, name: "Forty Over", giver: "linnet",
    text: "You're the one from the south. Good. I haven't got time for the argument, but I've got time for somebody with a scraper.\n\nI run the Works. Glass wants sulphur, the sulphur's at the Yellow Vents, and my scrapers have stopped going. Seven blooms, the bright ones. Clear out some of the oozes while you're about it, they get into the beds and sit. Breathe through your nose. When it stops smelling of anything, leave at once. That isn't it getting better.",
    wait: "Seven. Bright ones. The dull ones are only yellow.",
    done: "Good colour, clean edges. You're wasted on whatever it is you normally do.\n\nThat's a week. That's a week of glass, and the harbour paid, and the barley for. Well. That's a week. People think the Works makes windows. It makes eleven years, seven days at a time.",
    goals: [use("sulphur_bloom", 7, "Sulphur blooms scraped", "yellow_vents"), kill("vent_ooze", 6, "Vent oozes cleared out", "yellow_vents")], pay: { gear: ["feet", "hands"] },
  },
  caps: {
    level: 42, name: "Lay a Hand On It", giver: "linnet", after: ["sulphur"],
    text: "There are vents on that slope which my father had capped, in the first year. Iron lids, clay round the edge. Nobody's looked at them since the man who looked at them retired.\n\nPut your hand flat on five of them, count until you have to take it off, and come and tell me the numbers. It ought to be ten. You can stop at ten. I'm sure it's ten.",
    wait: "Flat. If you have to think about whether it's hot, it isn't.",
    done: "Four. Six. Three. Three again, and here you've drawn a hand with an arrow pointing to it. Yes. Thank you, that's very clear.\n\nMy father says ten. He sends up a slip every Monday, \"All caps cool. A.P.\" That's this year's, on that nail.\n\nI expect it's the clay. Clay gets old. I'd sooner you didn't mention it to the Provost. He'll want to make a chart.",
    goals: [use("vent_cap", 5, "Caps felt", "yellow_vents")], pay: { gear: ["wrists", "waist"] },
  },
  ledger: {
    level: 43, name: "What He Tried First", giver: "linnet", after: ["caps"],
    text: "Before it was glass it was iron. Up at the Black Forge, my father and two others. They cast a plug as big as this tower and let it down into her on chains. It held for an afternoon. Then she drank it.\n\nI carried their dinner up that day. I was the one who said, what about glass? I've never told anybody. I was joking.\n\nTheir books are in the ruin, what's left of them. Get me five pages with figures on. I want the reckoning of how hard she pushes. He once told me a number. I'd like to see whether he'd told himself the same.",
    wait: "Black covers. They weren't black when he bought them.",
    done: "He's worked it out three times. He's crossed it out, and done it again on the back. It isn't what he told me. It's four times what he told me.\n\nThere's a line at the bottom, in ink, very small. \"It wants a better glue than sand.\" What's that supposed to mean? You don't glue glass.",
    goals: [use("iron_ledger", 5, "Pages with figures", "black_forge")], pay: { gear: ["offhand", "head"] },
  },
  crazing: {
    level: 44, name: "Listen to the Floor", giver: "linnet", after: ["ledger"],
    text: "There's a field of old glass south of here, the Looking-Glass. It runs down into the ground and joins on to hers. If the Stopper's sound, that field is silent. If it isn't, you'd hear it there first. Like a pond, when you put one foot on.\n\nStand still in three places. The near edge, the stones in the middle, and the far edge. I don't want to know what you think. I want to know how many ticks you get to a breath.\n\nI'd go myself. I've had my coat on twice.",
    wait: "Boots off, if you can bear it. You feel it sooner than you hear it.",
    done: "Two. Five. Eleven, and then you stopped counting.\n\nSo it's been going for years, and he's been standing down there holding it together, sending me slips. It won't see out the winter. And if it goes by itself it won't be a fall. It'll be the whole of her at once.\n\nI've got a town full of stairs.",
    goals: [explore("looking_glass", "The near edge", { at: by("looking_glass", "n", 95), r: 20 }), explore("looking_glass", "The stones in the middle", { r: 20 }), explore("looking_glass", "The far edge", { at: by("looking_glass", "s", 95), r: 20 })], pay: { gear: ["legs", "chest"] },
  },
  clear_sand: {
    level: 42, name: "Nineteen This Year", giver: "verity",
    text: "You'll have noticed the windows. That's my work, and my mother's, and hers. A spoonful of somebody to a bottle. You don't lose them that way. They get dusted. They have the sun in the mornings.\n\nI've an order for a blue. It's for Mistress Amble herself, she's eighty-four and very particular, and I'm out of clear sand. There's some blown up against the walls at the Black Forge. Seven handfuls, through this sieve. She's asked if it could be ready while she can still criticise it.",
    wait: "If it sparkles, that's glass. If it glows, put it down.",
    done: "Perfect. There's nothing in it at all. You'd be surprised how hard it is to find something with nothing in it.\n\nI'll tell you what I've never got used to. The last fall, when it buried Bastion. Three hundred and twelve, and I'd cleared all my shelves for them, and not one family came. They said there was no need. They said old Pell had seen to it.",
    goals: [use("clear_sand", 7, "Handfuls of clear sand", "black_forge")], pay: { gear: ["trinket", "back"] },
  },
  back_door: {
    level: 43, name: "Somebody at the Back Door", giver: "kester",
    text: "Something's been coming in my back door at night and sitting in the fire. Last night it was three. Drakelings, big as calves, grey as dishwater. I came down with a hammer, and they looked at me, and one of them moved up.\n\nThey've gone out. No more spark in them than a wet dog. There's a whole roost of them south of here getting colder, and they'll have somebody's house down, trying to climb into the oven.\n\nI bake bricks. Here's six, hot, in a wrap. Wear them down till they'll let you near, and tuck it in under the wing.",
    wait: "The left wing. Don't ask how I know. I've tried both.",
    done: "They let you? Did they do the thing with the chin? They put their chin on you. It's like being chosen by an anvil.\n\nIt's no cure. A brick's good for one night. What they want is lighting, properly, the way it was always done, up in her. And I can bake a brick, I can't bake a mountain.",
    goals: [useOn("Hot Brick", "Tucking it in", "weak", "shivering_drakeling", 6, "Drakelings warmed", "cold_roosts")], pay: { gear: ["hands", "shoulders"] },
  },
  smutch: {
    level: 44, name: "Gone Out", giver: "fenn", after: ["back_door"], hard: true, weight: 1.7,
    text: "Kester's soft on them. So was I, up to Tuesday. There's a grown one, with spines down his neck, and he's worked out that a chimney has a house on the end of it. He had the roof off the Ambles' like a pot lid, and he put his head in and breathed in. The fire, the lamps, the warm out of the bread. They're all right. They say it was like somebody taking your name.\n\nHe's in the middle of the roost. It's cold, what he breathes now, so don't be in front of it. When he's failing he calls the little ones round. That isn't to fight. He wants them close.",
    wait: "If you can see your own breath, he's behind you.",
    done: "I went up afterwards, to see him right. I've opened drakes before. There's a coal in them, always, far back, about like a plum stone. His was grey all through.\n\nThe little ones had lain down along him, in order of size. I left them. They'll go when it gets light.",
    goals: [kill("smutch", 1, "Smutch slain", "cold_roosts")], pay: { gear: ["weapon", "chest", "legs"], rarity: "rare" },
  },
  kettle_home: {
    level: 44, name: "Kettle Goes Home", giver: "kester", after: ["back_door"], weight: 1.2,
    text: "This is Kettle. Kettle's not mine. A smith doesn't own one, you leave a door open and you don't mention it to the guild. Came in the winter after the Quiet, no bigger than a cat, and now, well. That's my whole step.\n\nEvery evening it walks as far as the gate and looks north, and comes back, and sighs, and the bellows go out. They come from the Red Seam. It wants to go home, and it doesn't care to go past the Black Forge on its own.\n\nI'd take it myself, but I'd be no use. I'd only keep telling it that it could stay.",
    wait: "It likes to be talked to. I generally do the accounts.",
    done: "Did it look back?\n\nNo. No, that's good, that's how it ought to be. I'd have worried if it had.\n\nI'll leave the door, though. For the draught.",
    goals: [escort("kettle", "red_seam", [["house_fire"], ["cinderwick", "cinderwick", "house_fire"], ["slag_brute", "house_fire"]], 44, "Kettle seen home", "It puts one foot over the edge, to see whether it is as warm as it remembers. Then the other three. It has gone before you can think of anything to say.")], pay: { gear: ["feet", "ring"] },
  },
  // ── One for each trade ──
  door_lesson: {
    level: 43, name: "How One Leaves a House", giver: "gunnora", classId: "warrior", weight: 1.2,
    text: "In a fall, every house had one who held the door. You put your back against it, and it came up outside, and everybody behind you went out by the roof, the smallest first. And you counted them going up. When you'd counted the last one you had to decide what you were going to do about you.\n\nI want you to do it without that part. There's a door still standing at the Black Forge. Only the door. Get behind it, slam it, and let them come. Don't go out to meet them. Anybody can go out.",
    wait: "Back flat. Feet where you'd want them if you were never going to move again.",
    done: "You kept looking over your shoulder. I saw you do it. Who was it you were looking for?\n\nGood. That's the whole of it. My last time there were five behind me. I counted them up the ladder, and the fifth one had my shield. She was seven, she'd thought I was finished with it. This is that one. It's never been on the right side of a door in its life.",
    goals: [defend("last_door", [["house_fire", "cinderwick", "cinderwick"], ["slag_brute"], ["house_fire", "house_fire", "cinderwick"]], 43, "The door held", "black_forge")], pay: { gear: ["offhand", "chest"], ilvl: 45 },
  },
  jar_lesson: {
    level: 43, name: "Learn Stopping", giver: "oriel", classId: "mage", weight: 1.2,
    text: "Setting light to things. Everybody who comes up my stairs can do that, and several of them have done it to the stairs. Do you know what almost nobody can do? Stop it. I don't mean water. I mean stop, the way people stop talking when somebody walks in.\n\nHere's a bell jar. At the Black Forge there are fires that used to be houses. Take one down until it's low, set the jar over it, and wait. It'll look for air. Let it. Then it'll look at you. Four, please, and I want the jar back, it belongs to a cheese.",
    wait: "Don't lift it to see how it's getting on. That's what it's hoping for.",
    done: "And? No, don't say \"like a candle\", everybody says that and it isn't.\n\nMine had been a bakery. It looked at me through the glass, and I understood that it had been keeping somebody's bread warm, for years, in case. I've not lit anything since without first telling it what it's for.",
    goals: [useOn("Bell Jar", "Setting it down gently", "weak", "house_fire", 4, "Fires stopped", "black_forge")], pay: { gear: ["weapon", "offhand"], ilvl: 45 },
  },
  wing_lesson: {
    level: 43, name: "After the Air Decides", giver: "fenn", classId: "ranger", weight: 1.2,
    text: "Ash falls in a track, and then there's no track. So my grandmother hunted by what the air was up to. I'd show you on a deer, but deer are polite. You want a moth.\n\nThey're at the Yellow Vents, as big as a door, and they never go where they're going. You can't shoot where it is, and you can't shoot where it's going to be, because it doesn't know. You wait until the air's made up its mind, and you shoot that. Bring me five wings without a mark on them.",
    wait: "If you're aiming, you're late.",
    done: "Clean. Clean. Clean, clean, and this one's got a thumbprint on it. You picked it up to look at the eyes. Everyone does.\n\nGrandmother took nine in a morning, and she'd one eye, the other was glass. This is it, she left it to me. You've been looking into it all this time. It's no use for shooting, but it's very good with people.",
    goals: [collect("sulphur_moth", 5, "Wings without a mark", "yellow_vents", 0.45)], pay: { gear: ["weapon", "hands"], ilvl: 45 },
  },
};
