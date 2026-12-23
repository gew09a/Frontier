import { describe, it } from 'vitest';
import { checkLand } from '../../shared/test/checkLand.ts';
import { readLand } from '../src/world/land.ts';

const land = readLand();
describe('the real Aldermark', () => {
  it('keeps what every land has to keep', () => { checkLand(land); });
});
