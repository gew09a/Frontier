import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LATE, nearestFirst, paintLate, type Painted } from '../src/render/order.ts';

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
});
