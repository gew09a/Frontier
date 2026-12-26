/** Control, zero-width and bidi-override characters: invisible, and only good for spoofing. */
const UNSEEN = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g;
/** What somebody has typed for others to read, wherever they read it. May be nothing at all. */
export const spoken = (text: string): string => text.replace(UNSEEN, '').trim();
