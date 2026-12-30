import * as THREE from 'three';
import { ENEMIES } from '@frontier/shared';
import { createLightRig, type LightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';
import { taste } from '../render/materials/modelled.ts';
import { createCharacterView, type FrontierCharacter } from '../render/characters/view.ts';
import { createCharacter } from '../render/characters/index.ts';
import { definitionFor } from '../render/characters/registry.ts';
import { modelled, partFor, wornBy, type Role } from '../render/models/cast/index.ts';
import { BEASTS } from '../render/models/cast/beasts.ts';
import { PEOPLE } from '../render/models/cast/people.ts';
import { person, suit, type Body, type Person } from '../render/models/cast/person.ts';
import { hero } from '../render/models/cast/players.ts';
import { movesOf } from '../render/models/animator.ts';
import { dress, dressed } from '../render/models/dress.ts';
import { newStance, wear } from '../render/models/motion.ts';
import { art, loadArt, pages } from '../render/models/store.ts';
import { scaleOf, simulate } from './simulate.ts';

/**
 * Models made by hand (npm run art), in our light:
 *   ?mode=art                                     a man with everything on, one without, and the wolf, each beside one of our own for size
 *   ?mode=art&cols=4&list=<who>~<anim>~<t>~<yaw>~<pitch>~<half height>~<up>~<side>~<label>;…    many in one picture
 * `who`: m.guard, m.bare, m.wolf, m.warrior_3 (a player), m.guard(cloth=2c5a5e/hair=1b1512), m.guard-town_guard_head for a piece less; u.wolf is ours; e.front:sexton is an enemy as one meets him; p.mummy!5f8f7a!0.6!1.98!b6f58a tries a model: tint, how much, height, hue of its light. `anim`, `t` as in simulate.ts, or `clip.bow.draw`: a clip just as it was delivered.
 *   ?mode=art&sheet=<anim>[&from=0&n=28&t=0.2&yaw=35]    every creature of the delivery
 *   &sun=<degrees round>,<height>   &night   &taste=light,colour,warm,hard   &floor=5c6248
 */
interface Ctx { q: URLSearchParams; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer }
let parts: Readonly<Record<string, Role>> | null = null;
/** By its role, by who it is in the game, or a piece of the delivery just as it is. `warrior_3`: a player by that number. */
function roleOf(name: string): Role {
  parts ??= { ...BEASTS, ...PEOPLE() }; const player = /^(warrior|mage|ranger)_(\d+)$/.exec(name), known = parts[name] ?? (player ? hero(player[1] as 'mage', Number(player[2]) * 7919, null) : partFor((ENEMIES as Readonly<Record<string, { body?: string }>>)[name]?.body ?? name, { kind: 'enemy', def: name })?.role); if (known) return known;
  const d = dressed([name]); return { worn: [name], height: d?.tall ?? 1 };
}

async function someone(who: string, anim: string, t: number): Promise<FrontierCharacter> {
  const [, kind = 'm', rest = 'guard'] = /^([muephcn])\.(.+)$/.exec(who) ?? [], own = /^([\w:-]+)(?:\((.*)\))?$/.exec(rest) ?? [rest, rest], [name = 'guard', ...less] = own[1]!.split('-');
  const desc = { kind: name in ENEMIES ? 'enemy' : name === 'warrior' ? 'player' : 'npc', def: name, seed: 3, scale: scaleOf(name), level: 1 } as const;
  let v: FrontierCharacter;
  // Somebody as he is met in the game: his own scale, his own tint.
  if (kind === 'e') { const [id, seed = '3'] = rest.split('!') as [string, string?], e = (ENEMIES as Readonly<Record<string, { body?: string; tint?: readonly [string, number] }>>)[id]!, p = partFor(e.body ?? id, { kind: 'enemy', def: id, seed: Number(seed) }, e.tint); if (p) await dress(wornBy(p.role).worn); v = createCharacter({ kind: 'enemy', def: id, seed: Number(seed), scale: scaleOf(id), level: 1 }); simulate(v, id, anim, t); return v; }
  // A player in these things: h.warrior!<seed>!<look>!<look>…, looks as items have them (mainhand/axe_plain/iron).
  if (kind === 'h') { const [cls, seed, ...looks] = rest.split('!') as [string, string, ...string[]], who = { kind: 'player', def: cls, seed: Number(seed) * 7919, scale: 1, level: 1, gear: looks.length ? Object.fromEntries(looks.map((l) => [l.split('/')[0]!, l])) : null } as const, p = partFor(cls, who)!; await dress(wornBy(p.role).worn); v = createCharacter(who); simulate(v, cls, anim, t); return v; }
  // Clothes to try: c.human_f!chest=ashen_cloth!legs=ranger_leather!cloth=7a6a4a!hair=3b2a22!cut=none!hold=worn_sword+worn_shield, or !suit=villager for all of a set
  if (kind === 'c') { const [body, ...rest2] = rest.split('!') as [Body, ...string[]], all = rest2.map((r) => r.split('=') as [string, string]), of = (k: string): string | undefined => all.find(([n]) => n === k)?.[1], slots = Object.fromEntries(all.filter(([k]) => /^(head|shoulders|back|chest|wrists|hands|waist|legs|feet|bag)$/.test(k))), role = person({ body, clothes: { ...(of('suit') ? suit(of('suit')!) : {}), ...slots }, beard: of('beard') ?? null, ...(of('face') ? { face: of('face')! } : {}), hair: of('cut') === 'none' ? null : of('cut'), holds: of('hold')?.split(/[+ ]/) ?? [], colours: Object.fromEntries(['cloth', 'leather', 'metal', 'skin', 'hair'].flatMap((k) => (of(k) ? [[k, `#${of(k)}`]] : []))) } as Person); await dress(wornBy(role).worn); v = createCharacterView(modelled(rest, role)!, { kind: 'npc', def: 'villager', seed: 3, scale: 1, level: 1 }); simulate(v, 'villager', anim, t); return v; }
  // Somebody by his trade and his name, as he stands in a camp: n.folk_smith!Berrit Holt
  if (kind === 'n') { const [look, called] = rest.split('!') as [string, string], one = { kind: 'npc', def: look, name: called, seed: 3, scale: 1, level: 1 } as const, p = partFor(look, one)!; await dress(wornBy(p.role).worn); v = createCharacter(one); simulate(v, 'villager', anim, t); return v; }
  if (kind === 'p') { const [id, hex, k, height, light] = rest.split('!') as [string, string, string, string, string?], role: Role = { worn: [id], height: Number(height), ...(light ? { light: `#${light}` } : {}) }; await dress(role.worn); v = createCharacterView(modelled(rest, role, Number(k) ? [`#${hex}`, Number(k)] : undefined)!, { kind: 'enemy', def: 'skeleton', seed: 3, scale: 1, level: 1 }); simulate(v, 'skeleton', anim, t); return v; }
  if (kind === 'u') v = createCharacterView(definitionFor(name, desc.kind), desc);
  else {
    if (art()!.pieces[name]) await dress([name]); const p = roleOf(name), role: Role = { ...p, worn: p.worn.filter((id) => !less.includes(id.split('@')[0]!)), colours: { ...p.colours, ...Object.fromEntries((own[2] ?? '').split('/').filter(Boolean).map((c) => { const [k, h] = c.split('='); return [k!, `#${h}`]; })) } };
    const { worn } = wornBy(role); await dress(worn); let def = modelled(name, role, role.tint); if (!def) throw new Error(`${who}: there is no such model; npm run art`);
    // clip.<name of the delivery>: the clip as it is, and nothing the game does with it.
    if (anim.startsWith('clip.')) { const d = dressed(worn)!, motion = movesOf(d)?.all.get(anim.slice(5)), pose = newStance(d.rig.rig.names.length, motion); if (!motion) throw new Error(`no clip ${anim}`); const plain = def.model!; def = { ...def, model: { ...plain, animate: (inst, scale, seed) => { const a = plain.animate(inst, scale, seed); return { ...a, castLevel: 0, deadLevel: 0, update() { motion.at(t, pose); wear(pose, inst.bones, d.rig.rig); } }; } } }; }
    v = createCharacterView(def, desc);
  }
  if (!anim.startsWith('clip.')) simulate(v, name, anim, t); else v.update(0, { speed: 0, moveAngle: 0, grounded: true, vy: 0 });
  // ?level=1: the simpler bodies, however near one looks at them.
  const level = Number(new URLSearchParams(location.search).get('level') ?? 0); if (kind === 'm' && level) { const d = dressed(wornBy(roleOf(name)).worn); if (d) v.object.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry = d.levels[Math.min(level, d.levels.length - 1)]!; }); }
  return v;
}
const deg = Math.PI / 180;
function light(rig: LightRig, q: URLSearchParams): void {
  const [round, high] = (q.get('sun') ?? '').split(',').map(Number);
  if (high) { const d = new THREE.Vector3(Math.sin(round! * deg) * Math.cos(high * deg), Math.sin(high * deg), Math.cos(round! * deg) * Math.cos(high * deg)); rig.sun.position.copy(rig.sun.target.position).addScaledVector(d, 60); }
  if (q.has('night')) { rig.sun.color.set('#a9c4ff'); rig.sun.intensity = 0.9; rig.hemi.color.set('#5670b8'); rig.hemi.groundColor.set('#38406a'); rig.hemi.intensity = 1.0; }
}

export async function artScene({ q, scene, camera, renderer }: Ctx): Promise<void> {
  if (!(await loadArt())) { console.error('no models: npm run art, and then a new server'); return; }
  if (q.has('taste')) taste.uTaste.value.fromArray(q.get('taste')!.split(',').map(Number));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: `#${q.get('floor') ?? '7d7350'}` })); floor.receiveShadow = true; scene.add(floor); scene.background = new THREE.Color(q.has('night') ? '#1a2440' : '#aeb9b4');
  if (!q.has('list') && !q.has('sheet')) {
    const row: [string, string, number, number, number][] = [['u.guard', 'idle', 0, -3.9, 20], ['m.guard', 'idle', 0, -2.55, 20], ['m.bare', 'idle', 1, -1.35, 20], ['m.guard', 'run', 0.3, -0.05, 55], ['m.guard', 'attack', 0.24, 1.35, 10], ['m.wolf', 'idle', 0, 3.0, 35], ['u.wolf', 'idle', 0, 4.6, 35]];
    const rig = createLightRig(8); rig.follow(new THREE.Vector3()); light(rig, q); scene.add(rig.group);
    for (const [who, anim, t, x, yaw] of row) { const v = await someone(who, anim, t); v.object.position.x = x; v.object.rotation.y = yaw * deg; scene.add(v.object); }
    camera.fov = 22; camera.updateProjectionMatrix(); camera.position.set(Number(q.get('x') ?? 0.42), 1.75, Number(q.get('far') ?? 14.6)); camera.lookAt(Number(q.get('x') ?? 0.42), 0.98, 0); camera.updateMatrixWorld();
    Object.assign(window, { __extra: { book: pages().stats } });
    return;
  }
  // ?sheet=idle&from=0&n=28: every creature of the delivery, one after the other, doing this.
  const index = art()!, sheetOf = q.get('sheet'), creatures = Object.keys(index.pieces).filter((k) => index.pieces[k]!.kind === 'enemy').slice(Number(q.get('from') ?? 0)).slice(0, Number(q.get('n') ?? 28));
  if (sheetOf) for (const id of creatures) await dress([id]);
  const list = sheetOf ? creatures.map((id) => { const d = dressed([id]), r = d?.levels[0]!.boundingSphere!.radius ?? 1; return `m.${id}~${sheetOf}~${q.get('t') ?? '0.2'}~${q.get('yaw') ?? 35}~8~${(r * 1.05).toFixed(2)}~${((d?.tall ?? 1) * 0.5).toFixed(2)}~0~${id} ${(d?.tall ?? 0).toFixed(2)} m`; }) : q.get('list')!.split(';').filter(Boolean), cols = Number(q.get('cols') ?? Math.min(4, list.length)), rows = Math.ceil(list.length / cols), W = Math.floor(innerWidth / cols), H = Math.floor(innerHeight / rows), sheet = document.createElement('canvas');
  sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  const g = sheet.getContext('2d')!, cam = new THREE.PerspectiveCamera(Number(q.get('fov') ?? 24), W / H, 0.05, 300); renderer.setSize(W, H, false);
  const finish = createFinish(renderer); finish.setSize(W, H);
  for (const [i, text] of list.entries()) {
    const [who = 'm.guard', anim = 'idle', t = '0', yaw = '25', pitch = '8', size = '1.1', up = '', side = '0', label = ''] = text.split('~'), half = Number(size), rig = createLightRig(Math.max(3, half * 2.6)), v = await someone(who, anim, Number(t));
    const a = Number(yaw) * deg, b = Number(pitch) * deg, at = new THREE.Vector3(Math.cos(a) * Number(side), up === '' ? v.height * 0.5 : Number(up), -Math.sin(a) * Number(side)), d = half / Math.tan((cam.fov * Math.PI) / 360);
    scene.add(rig.group, v.object); rig.follow(at); light(rig, q);
    cam.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d).add(at); cam.lookAt(at); cam.updateMatrixWorld();
    if (q.has('raw')) renderer.render(scene, cam); else finish.render(scene, cam);
    g.drawImage(renderer.domElement, (i % cols) * W, Math.floor(i / cols) * H, W, H); g.font = '600 12px system-ui'; g.fillStyle = '#fff8e6'; g.shadowColor = '#000'; g.shadowBlur = 3; g.fillText(label || `${who} ${anim} ${t}  ${v.triangles}`, (i % cols) * W + 8, Math.floor(i / cols) * H + H - 8); g.shadowBlur = 0;
    scene.remove(rig.group, v.object); v.dispose();
  }
  Object.assign(window, { __tiled: true, __extra: { book: pages().stats } });
}
