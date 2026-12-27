import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LATE, nearestFirst, paintFrom, paintLate, type Painted } from '../src/render/order.ts';

const item = (id: number, material: THREE.Material, z: number, more: Partial<Painted> & { nearest?: number } = {}): Painted => {
  const object = new THREE.Object3D(); if (more.nearest !== undefined) Object.assign(object, { nearest: more.nearest });
  return { id, groupOrder: 0, renderOrder: 0, z, material, object, ...more };
};
const order = (...items: Painted[]): number[] => items.sort(nearestFirst).map((i) => i.id);

describe('what is painted first', () => {
  // Made first, so by its number the ground would be painted first.
  const ground = paintLate(new THREE.MeshBasicMaterial(), LATE.ground), hills = paintLate(new THREE.MeshBasicMaterial(), LATE.far), street = paintLate(new THREE.MeshBasicMaterial(), LATE.laid), house = new THREE.MeshBasicMaterial(), body = new THREE.MeshBasicMaterial();
  it('is what stands on the ground, then what lies on it, then the ground, then the hills', () => {
    expect(order(item(1, hills, 5), item(2, ground, 1), item(3, street, 1), item(4, house, 80))).toEqual([4, 3, 2, 1]);
  });
  it('keeps things of one material together and paints the nearest of them first', () => {
    expect(order(item(1, body, 3), item(2, house, 40), item(3, body, 1), item(4, house, 2))).toEqual([4, 2, 3, 1]);
  });
  it('asks a batch how near it is, and takes one with nothing in it last', () => {
    expect(order(item(1, house, 0, { nearest: 60 }), item(2, house, 0, { nearest: Infinity }), item(3, house, 0, { nearest: 4 }), item(4, house, 0, { nearest: Infinity }))).toEqual([3, 1, 2, 4]);
  });
  it('leaves what somebody has ordered by hand as it is', () => {
    expect(order(item(1, house, 1, { renderOrder: 2 }), item(2, ground, 9, { renderOrder: -1 }), item(3, house, 5))).toEqual([2, 3, 1]);
  });
  it('paints the piece of land under the eye before everything if it rises before it, and no other', () => {
    const land = paintLate(new THREE.MeshBasicMaterial(), LATE.land), piece = (x: number, high: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(40, high, 40).translate(x, high / 2, 0), land); m.updateMatrixWorld(); return m; };
    const all = (high: number): number[] => order(item(1, land, 1, { object: piece(0, high) }), item(2, land, 30, { object: piece(40, 30) }), item(3, house, 20));
    paintFrom({ x: 0, y: 3, z: 0 });
    expect(all(20)).toEqual([1, 3, 2]);
    expect(all(5)).toEqual([3, 1, 2]);
    paintFrom({ x: 0, y: 18, z: 0 });
    expect(all(20)).toEqual([3, 1, 2]);
  });
});
