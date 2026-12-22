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
    // Player side: worn leather, bound in tarnished brass where it is mine, in iron where it is a window.
    wood: frame({ fill: '#33241d', rimLight: '#c09a58', rimDark: '#6a4a22', glint: '#4d392d', cut: 11 }),
    board: frame({ fill: '#30231d', rimLight: '#98a0a6', rimDark: '#4b5159', glint: '#4a382e', cut: 13, rivets: '#b7bcbf' }),
    parch: frame({ fill: '#d2c29b', rimLight: '#8a6a40', rimDark: '#5a4026', glint: '#e3d6b4', cut: 9 }),
    // The board of a place: cold, and heavy.
    iron: frame({ fill: '#23272e', rimLight: '#8f99a3', rimDark: '#404750', glint: '#3a414b', cut: 13, rivets: '#a3abb2' }),
    // Hostile: obsidian with an ember edge.
    obsidian: frame({ fill: '#2a2138', rimLight: '#ff8a3c', rimDark: '#a02a28', glint: '#4a3d5e', cut: 13 }),
    // Everything neutral that floats over the world.
    slate: frame({ fill: '#211c25', rimLight: '#676069', rimDark: '#3f3943', glint: '#352e3a', cut: 9 }),
    slot: hollow('#cfa860', '#74522a', 10),
    'slot-dark': hollow('#6f6a6c', '#46414a', 10),
    'medal-brass': medal('#cfa860', '#74522a', '#5e4130', '#452d21'),
    'medal-normal': medal('#a2737a', '#5f3440', '#4a3a5c', '#352a47'),
    'medal-elite': medal('#ffb84a', '#b0521f', '#5b3350', '#40243d', horns('#ead8ae', '#b0956b')),
    'medal-champion': medal('#ff8a3c', '#a02a28', '#5e2433', '#431a2a', horns('#4d3f60', '#30263e') + spikes('#ffb84a', '#b5651f')),
    'medal-boss': medal('#ff5a3c', '#8a1a2a', '#4d1420', '#360d19', horns('#f0dfb6', '#a89068') + spikes('#ff6a3c', '#a5232c')),
  }).map(([k, v]) => [k, dataUri(v)]));
}
