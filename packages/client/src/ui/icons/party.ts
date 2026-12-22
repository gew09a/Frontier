import { dataUri, svg } from './draw.ts';

/** Drawings used as css variables by css/party.css. */
const crown = svg('<path d="M10 74 6 30l22 18L50 16l22 32 22-18-4 44z" fill="#ffc94d" stroke="#1b1322" stroke-width="7" stroke-linejoin="round"/><path d="M12 80h76" stroke="#1b1322" stroke-width="9"/>', 100);
const skull = svg('<path d="M50 9C26 9 13 25 13 46c0 14 6 21 14 26v16h46V72c8-5 14-12 14-26C87 25 74 9 50 9z" fill="#efe3c6" stroke="#1b1322" stroke-width="7" stroke-linejoin="round"/><path d="M27 47c0-8 6-12 12-11s7 7 5 13-17 8-17-2zM73 47c0-8-6-12-12-11s-7 7-5 13 17 8 17-2zM46 62l4-8 4 8z" fill="#1b1322"/><path d="M41 76v11M50 76v11M59 76v11" stroke="#1b1322" stroke-width="4"/>', 100);
const doorway = svg('<path d="M16 92V44C16 22 32 8 50 8s34 14 34 36v48z" fill="#8a7a63" stroke="#1b1322" stroke-width="7"/><path d="M31 92V47c0-14 9-23 19-23s19 9 19 23v45z" fill="#1b1322"/><path d="M50 82V54m-11 12 11-13 11 13" stroke="#ffd27a" stroke-width="7" fill="none"/>', 100);
const hearth = svg('<path d="M20 90h60M28 84l44-10M72 84 28 74" stroke="#1b1322" stroke-width="13" stroke-linecap="round"/><path d="M28 84l44-10M72 84 28 74" stroke="#7a5230" stroke-width="6" stroke-linecap="round"/><path d="M50 8c4 16 22 22 22 42 0 13-10 22-22 22s-22-9-22-22c0-9 5-14 9-20 2 6 4 8 7 9-2-12 0-22 6-31z" fill="#ff8a2a" stroke="#1b1322" stroke-width="6" stroke-linejoin="round"/>', 100);
export const PARTY_VARS = `:root{--crown:${dataUri(crown)};--skull:${dataUri(skull)};--doorway:${dataUri(doorway)};--hearth:${dataUri(hearth)}}`;
