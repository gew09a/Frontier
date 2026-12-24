/**
 * What people shout in a fight, by who they are. `sees`: whoever notices somebody first, to the rest of them. `breaks`: his
 * nerve has gone and he runs. `turns`: he has run far enough and thinks better of it. Whoever is not listed fights in silence.
 */
export interface Cries { sees: readonly string[]; breaks: readonly string[]; turns: readonly string[] }
const HOST: Cries = {
  sees: ['You there! Name and trade!', 'That one\'s not on the list!', 'Tithe! Tithe\'s come walking!', 'Up! Up, somebody\'s here!', 'Hands where I can count them!'],
  breaks: ['I don\'t get paid enough. I don\'t get paid!', 'I\'m only here for my brother!', 'Keep the boots! Keep them!', 'Nobody said they hit back!'],
  turns: ['No. No, he\'d flog me.', 'All right. All right, then.', 'There\'s a wall there. Of course there is.'],
};
const SASH: Cries = {
  sees: ['Purse or teeth. I\'m not fussy.', 'I\'m having the boots!', 'Company! The paying sort!', 'Look at that. Delivered.'],
  breaks: ['We can talk about the purse!', 'Rusk said they\'d all be farmers!', 'Take somebody else!', 'It was his idea!'],
  turns: ['You\'re still here. Why are you still here?', 'Fine. Fine!', 'My knee. My knee decides.'],
};
const MIRE: Cries = {
  sees: ['Dry one! Dry one!', 'Ours! Ours! Ours!', 'It has shoes!', 'Wet it!'],
  breaks: ['Too sharp! Too sharp!', 'Not my net! Never was!', 'Take the fish!'],
  turns: ['No. Mine. My mud.', 'Shoes! Remember the shoes!'],
};
const DIGGERS: Cries = {
  sees: ['Who\'s up there? Who\'s DOWN here?', 'Long-legs in the hole!', 'Mind the wick! Mind the wick!', 'That\'s not one of ours, it\'s got a neck!'],
  breaks: ['It\'s dripping! I\'m dripping!', 'Dig! Dig! Dig!', 'My light\'s going! My light!'],
  turns: ['Hah. Still lit.', 'Wrong way. Wrong way!'],
};
export const CRIES: Readonly<Record<string, Cries>> = {
  levyman: HOST, levy_bow: HOST, cutthroat: SASH, poacher: SASH, bogling: MIRE, bogling_caller: MIRE, burrowkin: DIGGERS, fusetosser: DIGGERS,
};
