import { purse } from '@frontier/shared';
import { div, h } from '../dom.ts';
import { iconClass } from '../icons/index.ts';

const KINDS = ['gold', 'silver', 'copper'] as const;

export interface CoinRow { readonly el: HTMLElement; set(coins: number): void }
/** An amount of money as small coins with numbers. Kinds I have none of are left out; nothing at all is "0" copper. */
export function coinRow(parent: Element | null, coins = 0, cls = ''): CoinRow {
  const el = div(`coins ${cls}`, parent);
  const bits = KINDS.map((k) => { const b = h('span', 'coins__k', el), n = document.createTextNode(''); div(`coins__c ${iconClass('cn', k)}`, b); b.append(n); return { b, n }; });
  let last = -1;
  const set = (v: number) => {
    if (v === last) return;
    last = v;
    const p = purse(v), all = [p.gold, p.silver, p.copper];
    bits.forEach(({ b, n }, i) => { b.hidden = all[i] === 0 && !(i === 2 && v === 0); n.data = String(all[i]); });
    el.setAttribute('aria-label', KINDS.map((k, i) => (all[i] ? `${all[i]} ${k}` : '')).filter(Boolean).join(' ') || 'no money');
  };
  set(coins);
  return { el, set };
}
