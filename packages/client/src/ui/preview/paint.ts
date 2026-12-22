import * as THREE from 'three';
import type { ClientEntity } from '../../contracts.ts';

/** Stand-in for the game world: same colours, same bright-grass / dark-ash split, no renderer. */
export function paint(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera, entities: Iterable<ClientEntity>, ash: number, base = { x: 0, z: 0 }): void {
  const w = (canvas.width = innerWidth), h = (canvas.height = innerHeight);
  const c = canvas.getContext('2d')!;
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const v = new THREE.Vector3();
  const pt = (x: number, y: number, z: number): [number, number, number] => {
    v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    const d = -v.z;
    v.applyMatrix4(camera.projectionMatrix);
    return [(v.x / 2 + 0.5) * w, (0.5 - v.y / 2) * h, d];
  };
  /** Ground and sky follow the player; people stand where they stand. */
  const near = (x: number, y: number, z: number) => pt(x + base.x, y, z + base.z);
  const shape = (fill: string, pts: [number, number][]) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

  const horizon = near(0, 0, -120)[1];
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#8d8197'); sky.addColorStop(1, '#cfa49a');
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -80; x < w + 80; x += 90) {
      const top = horizon - (130 - layer * 34) * (0.5 + rnd()) * (h / 720), base = horizon + 60;
      const tone = ['#7d6d74', '#6d5c62', '#5f4e55'][layer]!, dark = ['#6b5c66', '#594a53', '#4c3e47'][layer]!;
      shape(tone, [[x - 70, base], [x + 20, top], [x + 40, base]]);
      shape(dark, [[x + 40, base], [x + 20, top], [x + 120, base]]);
    }
  }
  // Ground in facets: ash up north, grass at our feet.
  for (let z = -46; z < 9; z += 2) {
    for (let x = -46; x < 46; x += 2.6) {
      const a = near(x, 0, z), b = near(x + 2.6, 0, z), d = near(x, 0, z + 2), e = near(x + 2.6, 0, z + 2);
      if (d[2] < 0.4 || e[2] < 0.4) continue;
      const mix = Math.max(0, Math.min(1, (ash - z + Math.sin(x * 0.4) * 1.8) / 4));
      const pick = (grass: string[], burnt: string[]) => (rnd() < mix ? burnt : grass)[Math.floor(rnd() * 3)]!;
      const path = Math.abs(x + Math.sin(z * 0.3) * 1.5) < 2 && mix < 0.4;
      const g = path ? ['#c19c6a', '#b58f5e', '#c8a574'] : ['#a3b04e', '#b8bb58', '#8fa046'];
      shape(pick(g, ['#85736f', '#7b6967', '#8f7c76']), [[a[0], a[1]], [b[0], b[1]], [d[0], d[1]]]);
      shape(pick(g, ['#7b6967', '#725f60', '#85736f']), [[b[0], b[1]], [e[0], e[1]], [d[0], d[1]]]);
    }
  }
  const colors: Record<string, [string, string]> = {
    warrior: ['#b3aea2', '#a8313a'], mage: ['#2f8d8a', '#d79f45'], ranger: ['#3f6e55', '#81502f'],
    skirmisher: ['#6d5a60', '#dcc9a2'], cultist: ['#8a1a2a', '#4a1220'], brute: ['#8c7a78', '#352d43'], champion: ['#352d43', '#8a1a2a'], cinderling: ['#ff6a24', '#ffc25e'],
    elder: ['#7b5a8c', '#ecdcb6'], guard: ['#8b97a1', '#2f8d8a'], villager: ['#a76d3f', '#c9b283'], merchant: ['#a8313a', '#d79f45'], supply_crate: ['#c98b45', '#8f5f28'], storehouse_chest: ['#8f6038', '#d79f45'],
    boar: ['#6d4a34', '#4a3024'], wolf: ['#7a777b', '#55525a'], bogling: ['#7fae4a', '#4f7c33'], spinner: ['#5a5278', '#3a3450'], cutthroat: ['#4b3f36', '#a8313a'], skeleton: ['#d9cba6', '#77808c'], tallowick: ['#a98a6c', '#ffd15c'],
    folk_reeve: ['#4a3b56', '#c9b283'], folk_sergeant: ['#6b7480', '#96202c'], folk_knight: ['#8b97a1', '#96202c'], folk_smith: ['#6d4a34', '#3a2a24'], folk_grocer: ['#5a7a5c', '#c9b283'], folk_innkeeper: ['#96503a', '#c9b283'], folk_child: ['#a76d3f', '#c9b283'], folk_priestess: ['#c9c2b0', '#5a7a8c'], folk_farmer: ['#a76d3f', '#c9b283'],
    commander: ['#352d43', '#d79f45'], worldboss: ['#4a3d45', '#ff6a24'],
  };
  for (const e of [...entities].sort((a, b) => a.z - b.z)) {
    const [x, y, d] = pt(e.x, 0, e.z);
    const hh = y - pt(e.x, e.view?.height ?? 1.9, e.z)[1];
    if (d < 0.5 || hh <= 0) continue;
    const [body, trim] = colors[e.def] ?? ['#777', '#999'];
    c.fillStyle = 'rgb(40 30 50 / .35)';
    c.beginPath(); c.ellipse(x + hh * 0.25, y, hh * 0.5, hh * 0.13, 0, 0, 7); c.fill();
    c.strokeStyle = '#1b1322'; c.lineWidth = 2.5; c.lineJoin = 'round';
    const blob = (fill: string, pts: [number, number][]) => { shape(fill, pts); c.stroke(); };
    if (e.state === 'dead') { blob(body, [[x - hh * 0.6, y], [x - hh * 0.4, y - hh * 0.22], [x + hh * 0.5, y - hh * 0.18], [x + hh * 0.62, y]]); continue; }
    blob(trim, [[x - hh * 0.16, y], [x - hh * 0.1, y - hh * 0.4], [x + hh * 0.1, y - hh * 0.4], [x + hh * 0.18, y]]);
    blob(body, [[x - hh * 0.2, y - hh * 0.28], [x - hh * 0.27, y - hh * 0.72], [x, y - hh * 0.8], [x + hh * 0.27, y - hh * 0.72], [x + hh * 0.2, y - hh * 0.28]]);
    blob(trim, [[x - hh * 0.1, y - hh * 0.76], [x - hh * 0.09, y - hh * 0.97], [x + hh * 0.09, y - hh * 0.97], [x + hh * 0.1, y - hh * 0.76]]);
  }
}
