import { PAL as BRIGHT } from '../../materials/palette.ts';

/**
 * The game's palette after twenty winters. Characters keep the bright one: people have to stand out
 * from what they live in. The enemy's glass and embers never fade.
 */
export const PAL = {
  ...BRIGHT,
  cream: '#b2a78e', creamShade: '#887d66', brass: '#876a3a', brassDark: '#544029', steel: '#7b776d', steelDark: '#4b4848', leather: '#4d382b',
  leatherDark: '#30241e', wood: '#564231', woodDark: '#382a21', crimson: '#6a2f30', crimsonDark: '#401f26', teal: '#2c5452', tealDark: '#1c3338',
  tealPale: '#568379', moss: '#31453a', mossDark: '#1f2e2a', stone: '#78705f', stoneShade: '#564f46', bone: '#a39678', boneShade: '#665c4d', grass: '#5c623d',
  grassLight: '#797446', grassDark: '#434e32', leaf: '#515d36', leafWarm: '#775e39', leafDark: '#37452d',
  dryGrass: '#7f7251', path: '#6e5a42', pathDark: '#54442f', ashGround: '#5f5452', ashGroundDark: '#453b40', scorch: '#332b32',
} as const;
