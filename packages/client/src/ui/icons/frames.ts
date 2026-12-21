import { dataUri, INK, inked, p, svg } from './draw.ts';

/** Nine-slice panel borders (border-image). Cut corners and hard two-tone rims, like everything in the world. */
interface FrameSpec { fill: string; rimLight: string; rimDark: string; /** Highlight line along the top inside edge. */ glint: string; cut: number; rivets?: string }

const SIZE = 64;

/** Octagon-ish outline inset by i with corners cut by c. */
function ring(i: number, c: number): string {
  const a = i, b = SIZE - i;
  return `M${a + c} ${a}H${b - c}L${b} ${a + c}V${b - c}L${b - c} ${b}H${a + c}L${a} ${b - c}V${a + c}z`;
}
/** Top and left edges of the same shape, for the lit half of the rim. */
const litHalf = (i: number, c: number) => `M${i} ${SIZE - i}V${i + c}L${i + c} ${i}H${SIZE - i}L${SIZE / 2} ${SIZE / 2}z`;

function frame(f: FrameSpec): string {
  const c = f.cut;
  const rivet = f.rivets
    ? [[11, 11], [53, 11], [11, 53], [53, 53]].map(([x, y]) => `<path d="M${x! - 5} ${y}L${x} ${y! - 5}L${x! + 5} ${y}L${x} ${y! + 5}z" fill="${f.rivets}" stroke="${INK}" stroke-width="2"/>`).join('')
    : '';
  return svg(
    `<path fill="${INK}" d="${ring(0, c)}"/><path fill="${f.rimDark}" d="${ring(3, c - 1)}"/><clipPath id="r"><path d="${ring(3, c - 1)}"/></clipPath><path clip-path="url(#r)" fill="${f.rimLight}" d="${litHalf(3, 0)}"/>`
    + `<path fill="${INK}" d="${ring(6.5, c - 2.5)}"/><path fill="${f.fill}" d="${ring(8.5, c - 3.5)}"/><path fill="${f.glint}" d="M${8.5 + c - 3.5} 8.500H${SIZE - 8.5 - c + 3.5}L${SIZE - 8.5 - c + 5.5} 10.500H${8.5 + c - 5.5}z"/>${rivet}`,
    SIZE,
  );
}

/** Rim only: whatever is underneath shows through the middle. */
function hollow(rimLight: string, rimDark: string, c: number): string {
  const hole = ring(8, c - 3);
  return svg(
    `<g fill-rule="evenodd"><path fill="${INK}" d="${ring(0, c)}${hole}"/><path fill="${rimDark}" d="${ring(2.500, c - 1)}${ring(6, c - 2.500)}"/>`
    + `<clipPath id="r"><path clip-rule="evenodd" d="${ring(2.500, c - 1)}${ring(6, c - 2.500)}"/></clipPath><path clip-path="url(#r)" fill="${rimLight}" d="${litHalf(2, 0)}"/></g>`,
    SIZE,
  );
}

/** Eight-sided portrait mount, 120×120, with room around it for rank ornaments. */
function medal(rimLight: string, rimDark: string, field: string, fieldDark: string, ornament = ''): string {
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    return `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`;
  });
  const path = (r: number) => `M${oct(r).join('L')}z`;
  const lit = `M${[5, 6, 7, 4].sort().map((i) => oct(44)[i]).join('L')}L60 60z`;
  return svg(
    `${ornament}<path fill="${INK}" d="${path(48)}"/><path fill="${rimDark}" d="${path(44)}"/><path fill="${rimLight}" d="${lit}"/>`
    + `<path fill="${INK}" d="${path(37.500)}"/><path fill="${fieldDark}" d="${path(35)}"/><path fill="${field}" d="M${[3, 4, 5, 6, 7].map((i) => oct(35)[i]).join('L')}z"/>`,
    120,
  );
}
const horns = (fill: string, dark: string) => inked(p(fill, 'M22 40C6 38 2 20 8 6C14 20 26 24 36 24zM98 40C114 38 118 20 112 6C106 20 94 24 84 24z') + p(dark, 'M98 40C114 38 118 20 112 6C112 20 104 32 92 36z'), 7);
const spikes = (fill: string, dark: string) => inked(p(fill, 'M36 20L42 -2L52 13L60 -6L68 13L78 -2L84 20L60 26z') + p(dark, 'M60 -6L68 13L78 -2L84 20L60 26z') + p(fill, 'M18 76L0 84L20 92zM102 76L120 84L100 92z'), 7);

export function frames(): Record<string, string> {
  return Object.fromEntries(Object.entries({
    // Player side: timber and brass.
    wood: frame({ fill: '#4f3122', rimLight: '#ffd27a', rimDark: '#b3742d', glint: '#7a4f34', cut: 11 }),
    board: frame({ fill: '#5c3a27', rimLight: '#f2bd62', rimDark: '#96602a', glint: '#855738', cut: 13, rivets: '#ffd27a' }),
    parch: frame({ fill: '#ecdcb4', rimLight: '#a8743f', rimDark: '#7a4d29', glint: '#fff6da', cut: 9 }),
    // Hostile: obsidian with an ember edge.
    obsidian: frame({ fill: '#2a2138', rimLight: '#ff8a3c', rimDark: '#a02a28', glint: '#4a3d5e', cut: 13 }),
    // Everything neutral that floats over the world.
    slate: frame({ fill: '#2b2230', rimLight: '#6d5a5c', rimDark: '#4a3a42', glint: '#43353f', cut: 9 }),
    slot: hollow('#ffd27a', '#a4682a', 10),
    'slot-dark': hollow('#8c7a72', '#5a4a4a', 10),
    'medal-brass': medal('#ffd27a', '#a4682a', '#8a5a37', '#6b432a'),
    'medal-normal': medal('#a2737a', '#5f3440', '#4a3a5c', '#352a47'),
    'medal-elite': medal('#ffb84a', '#b0521f', '#5b3350', '#40243d', horns('#ead8ae', '#b0956b')),
    'medal-champion': medal('#ff8a3c', '#a02a28', '#5e2433', '#431a2a', horns('#4d3f60', '#30263e') + spikes('#ffb84a', '#b5651f')),
    'medal-boss': medal('#ff5a3c', '#8a1a2a', '#4d1420', '#360d19', horns('#f0dfb6', '#a89068') + spikes('#ff6a3c', '#a5232c')),
  }).map(([k, v]) => [k, dataUri(v)]));
}
