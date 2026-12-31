import type { Growth, Rock, Bark } from './models.ts';

/** What the materials of the far countries look like where they lie. The shapes are those of models.ts; here is what tells them apart: the stone they sit in, the bark, what stands on top. */
const rock = (stone: string, shade: string, top: string, ore: string, vein: string, glow = 0.08): Rock => ({ stone, shade, top, ore, vein, glow });
export const FAR_ROCKS: Readonly<Record<string, Rock>> = {
  // The zones round the Saltmouth Coast (frontline/near/goods.ts).
  cape_cobalt: { stone: '#c9c0a8', shade: '#a2997f', top: '#96925c', ore: '#34569a', vein: '#233a68', glow: 0.12 },
  sunk_iron: rock('#4d4436', '#383126', '#5d6b3c', '#7f8f84', '#5c4638'), root_iron: rock('#5f5a48', '#474233', '#5b6f38', '#a8763e', '#7c5330'),
  gull_iron: rock('#d8d8d0', '#a9aaa4', '#f0efe6', '#5a6672', '#434c57', 0.05), levy_iron: rock('#8c7f6c', '#6c6152', '#7f8650', '#8d99a6', '#66717d'), skarn_iron: rock('#6d7276', '#52575c', '#76805a', '#a9b4bd', '#7d8790', 0.1),
  burnt_ore: rock('#7a5a44', '#523d31', '#3b322c', '#d07a34', '#99502a', 0.14), river_jade: rock('#7d7f6e', '#5f6254', '#4f7a42', '#58b387', '#3b8566', 0.16),
  pan_copper: rock('#d9c39a', '#b89f78', '#efe6cf', '#4fa58c', '#b8693a', 0.12), blue_iron: rock('#8397a5', '#647784', '#eef5f8', '#4f86c2', '#3a6799', 0.18),
  dim_iron: rock('#3a3640', '#28252e', '#474152', '#7c6a9c', '#544770', 0.12), court_silver: rock('#9fb3c0', '#7b909e', '#f2f8fb', '#e4ecf2', '#b4c3ce', 0.2),
  mothers_iron: rock('#3b3432', '#292423', '#6a6460', '#ff7a2e', '#b8401e', 0.55), struck_iron: rock('#565d70', '#404656', '#8790a4', '#a9ccff', '#6f93d8', 0.4),
  rib_iron: rock('#a89a84', '#857862', '#b9ad8e', '#8e2f2a', '#64211f', 0.12), clear_iron: rock('#6e7c84', '#535f67', '#9db2ba', '#b7f0f4', '#7cc4d2', 0.38),
  // The Far Shore (shared/src/frontline/gear/materials.ts).
  strand_iron: rock('#54524e', '#3b3a38', '#7a7f68', '#a8693c', '#7d482a', 0.08), bellows_iron: rock('#3d3532', '#292322', '#5a4a42', '#ff8a3a', '#b84a1c', 0.45), gate_iron: rock('#77797c', '#585b60', '#b9bec2', '#c9d3dc', '#8f9aa6', 0.12), seat_iron: rock('#5a2f2c', '#3c1f1e', '#7a4a40', '#ffcf5a', '#c8862a', 0.4),
  plough_iron: rock('#7a5f48', '#543f30', '#7d8a4a', '#8a857c', '#5a5550', 0.08), weir_iron: rock('#4f6a68', '#354a4a', '#6a8a5a', '#c06a3e', '#8a4a2c', 0.1), bell_metal: rock('#6a5a3a', '#483c26', '#8a8a4a', '#e0ac48', '#a87a28', 0.3), table_iron: rock('#2c2a30', '#1d1b20', '#57525e', '#e8b850', '#a87c28', 0.34),
};
/** Bark, wood, leaf; `needle`: what still hangs on it are needles. */
const bark = (b: string, w: string, l: string, needle = false): Bark => [b, w, l, needle];
export const FAR_BARK: Readonly<Record<string, Bark>> = {
  // The zones round the Saltmouth Coast (frontline/near/goods.ts).
  vale_redoak: ['#4a3a30', '#a5573a', '#8c3a22', false],
  bog_oak: bark('#2f2a25', '#4a3a2c', '#5a6236'), given_yew: bark('#7a4a36', '#d08a4a', '#34502f', true), mast_pine: bark('#94806a', '#d9bd8c', '#4a6350', true), quay_walnut: bark('#5a4a40', '#7a5236', '#6c8440'),
  lean_birch: bark('#d6d0c0', '#e6cfa4', '#93a04c'), queue_thorn: bark('#6b5a44', '#b5783c', '#a59a4a'), rain_teak: bark('#8a7456', '#a8703a', '#3f7a3a'), thirst_acacia: bark('#7a5c42', '#8c4a2a', '#8f9450'),
  door_larch: bark('#7d5a48', '#cf9058', '#b9a040', true), unlit_pine: bark('#3a333c', '#d9a040', '#3d4a48', true), garden_lime: bark('#8d9296', '#ece0c4', '#c4d8dc'), buried_oak: bark('#2a2624', '#a5683a', '#6b625c'),
  rod_pine: bark('#565a66', '#c8b08a', '#48605e', true), smoke_juniper: bark('#5b4a42', '#a4553c', '#5f7058', true), tether_ash: bark('#7d8078', '#cdb892', '#7d9a78'),
  wreck_oak: bark('#6d675c', '#a48a66', '#5c6a4a'), bough_wood: bark('#5b4030', '#b06a3a', '#4f7a34'), gale_pine: bark('#8a8f92', '#d8c49a', '#4a6a62', true), oath_ash: bark('#7a2e26', '#e0a060', '#c8402e'),
  cider_wood: bark('#7a4a34', '#d08a5a', '#7a9a44'), windbreak_elm: bark('#6a6f5a', '#c8b07a', '#8fa04a'), keel_larch: bark('#a07850', '#ecd49c', '#6a8a5a', true), board_oak: bark('#4a3018', '#d8983e', '#8a7a34'),
};
const grows = (like: Growth['like'], stem: string, head: string, pod: string, h = 1, glow = 0.1): Growth => ({ like, stem, head, pod, h, glow });
export const FAR_GROWTH: Readonly<Record<string, Growth>> = {
  // The zones round the Saltmouth Coast (frontline/near/goods.ts).
  moor_silvergrass: { like: 'reed', stem: '#b4b7a4', head: '#e2e5de', pod: '#c6c9bb', h: 1.35, glow: 0.12 },
  long_reed: grows('reed', '#8c9458', '#6b4a30', '#a5894e', 1.7), wood_silk: grows('thorn', '#4f6238', '#eef0ea', '#5c4a3a'), roof_hemp: grows('stalk', '#5f7a44', '#7f9a52', '#a99a5c', 1.45), shirt_cotton: grows('tuft', '#6f7a44', '#f4f0e6', '#8a7350'),
  clan_wool: grows('thorn', '#6b7a4a', '#a5673c', '#5a4a3c'), amber_grass: grows('stalk', '#c79a3c', '#e2bc5a', '#a87a2c', 1.35), step_ramie: grows('stalk', '#4f8a44', '#cfe0b0', '#7fa85a', 1.3), court_flax: grows('stalk', '#a8a468', '#f2ead2', '#c2a45c'),
  trail_wool: grows('thorn', '#7d8a78', '#5f4230', '#4c4038'), wick_cotton: grows('tuft', '#4a4650', '#cfc2e6', '#5c5068', 1, 0.3), rime_moss: grows('tuft', '#8fa3a6', '#c9d8d6', '#7a8c90', 0.5), fire_floss: grows('tuft', '#5a3a30', '#ffb060', '#7a3a24', 0.9, 0.5),
  red_flax: grows('stalk', '#93382a', '#dc3f2a', '#7c2a24', 1.4), bark_cotton: grows('tuft', '#5a7a4a', '#dfe8c8', '#4a5a38', 1.1), lantern_silk: grows('thorn', '#54606c', '#cfe8ff', '#4a4c58', 1, 0.35), banner_thread: grows('thorn', '#5a3a30', '#e23a30', '#4a2a22', 1.1, 0.25),
  field_hemp: grows('stalk', '#6f8a40', '#a8ba60', '#8a7a4a', 1.5), churn_linen: grows('stalk', '#a8b088', '#f4f0e0', '#c8c0a0', 1.1), goose_down: grows('thorn', '#5f6a48', '#fafcff', '#5a4a38', 1), sunday_linen: grows('tuft', '#8a8a58', '#fff2cc', '#c89a40', 1, 0.3),
  cloud_wool: grows('thorn', '#66707c', '#f4f8ff', '#4c4c56'), sinew_grass: grows('stalk', '#b58a72', '#d8b29a', '#8a4a3c', 1.5), slack_hemp: grows('stalk', '#6f9490', '#a8dcd8', '#8fb0a0', 1.4, 0.2),
};
