import { expect, it } from 'vitest';
import { beginsLight, builtIn } from '../src/render/cards.ts';

it.each([
  'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Mesa Intel(R) UHD Graphics 600 (GLK 2), OpenGL ES 3.2)',
  'ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) (0x000064A0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Intel(R) HD Graphics, or similar',
  'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics (0x000015D8) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon 780M Graphics (0x000015BF) Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)', 'Adreno (TM) 618',
])('sits in a processor: %s', (card) => { expect(builtIn(card)).toBe(true); });
it.each([
  'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002503) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, Radeon RX Vega 64 (0x0000687F) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon Pro 5500M (0x00007340), D3D11)',
  'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x000056A0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', '',
])('does not, or nobody can tell: %s', (card) => { expect(builtIn(card)).toBe(false); });

it('leaves whoever has chosen something as he has chosen it', () => {
  const iris = 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)';
  expect(beginsLight(iris, { graphics: 'auto' })).toBe(true);
  expect(beginsLight(iris, { graphics: 'auto', resolution: 0 })).toBe(true);
  expect(beginsLight(iris, { graphics: 'low' })).toBe(false);
  expect(beginsLight(iris, { graphics: 'potato' })).toBe(false);
  expect(beginsLight(iris, { graphics: 'auto', resolution: 0.6 })).toBe(false);
  expect(beginsLight(iris, { graphics: 'auto', picked: true })).toBe(false);
  // It has borne everything once, and is not asked anew with every version.
  const all = { scale: 1, blades: 1, shadows: true, finish: true, slow: false };
  expect(beginsLight(iris, { graphics: 'auto', bore: all })).toBe(false); expect(beginsLight(iris, { graphics: 'auto', bore: { ...all, shadows: false } })).toBe(true); expect(beginsLight(iris, { graphics: 'auto', bore: null })).toBe(true);
});
