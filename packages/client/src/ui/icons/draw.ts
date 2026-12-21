/** Drawing kit for icons: flat facets, hard light from the top left, one ink outline. 64×64 grid. */
export const INK = '#1b1322';

/** Faceted background: base, lit upper-left facet, shaded lower-right facet. */
export const ground = (base: string, light: string, dark: string): string =>
  `<path fill="${base}" d="M0 0h64v64H0z"/><path fill="${light}" d="M0 0h50L0 34z"/><path fill="${dark}" d="M64 18v46H22z"/>`;

/** Group with the ink outline drawn around the union of its shapes. */
export const inked = (inner: string, w = 6): string =>
  `<g fill="${INK}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${strip(inner)}</g>${inner}`;
/** The outline pass must not inherit colours. */
const strip = (s: string): string => s.replace(/ (?:fill|stroke)="(?!none)[^"]*"/g, '').replace(/ stroke-width="([\d.]+)"/g, (_m, w: string) => ` stroke-width="${Number(w) + 6}"`);

export const poly = (fill: string, pts: string): string => `<path fill="${fill}" d="M${pts}z"/>`;
export const p = (fill: string, d: string): string => `<path fill="${fill}" d="${d}"/>`;
export const line = (stroke: string, w: number, d: string): string => `<path fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
export const dot = (fill: string, x: number, y: number, r: number): string => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;
export const at = (tf: string, inner: string): string => `<g transform="${tf}">${inner}</g>`;

/** n-pointed star, outer/inner radius, first point up unless turned. */
export function star(fill: string, cx: number, cy: number, n: number, ro: number, ri: number, turn = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2 + turn, r = i % 2 ? ri : ro;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `<path fill="${fill}" d="M${pts.join('L')}z"/>`;
}

/** Width and height matter: nine-slice borders cut an image without them in the wrong places. */
export const svg = (inner: string, size = 64): string => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`;
export const dataUri = (s: string): string => `url("data:image/svg+xml,${encodeURIComponent(s).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, '\'')}")`;
