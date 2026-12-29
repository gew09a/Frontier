import { AURAS, CLASSES, PARTY_MAX, type WireAura } from '@frontier/shared';
import type { ActionId } from '../../input/bindings.ts';
import type { PartyMemberView } from '../../game/party/partyState.ts';
import { div, flagOf, h, keepFocusOut, numberOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { headingOf } from '../logic/compass.ts';
import { shownLevel } from '../logic/levels.ts';
import { mateWord } from '../logic/mates.ts';
import type { Part, Ui } from '../ui.ts';
import { createAuraBar } from './auras.ts';
import { createGauge } from './gauge.ts';

/** Farther away than this nobody can be healed: they step back a little. */
const REACH_M = 27;
const KEYS: readonly ActionId[] = ['party2', 'party3', 'party4', 'party5'];

/** What a friend could be helped with, or should know about: harm that lasts. */
const matters = (a: WireAura): boolean => { const d = AURAS[a.id]; return !!d && (d.harmful ? a.id !== 'wading' : false); };

/** The others in my party. Mine is the big frame at the bottom. A click targets, a right click asks what else. */
export function createPartyFrames(ui: Ui): Part {
  const { state, intents, bus, camera } = ui.g;
  const el = div('party', ui.layers.dock);
  const rows = Array.from({ length: PARTY_MAX - 1 }, (_, i) => {
    const b = h('button', 'pm', el, { type: 'button', tabindex: '-1' });
    b.hidden = true;
    keepFocusOut(b);
    const medal = div('pm__medal', b), emblem = div('pm__class ic', medal), level = numberOf(div('pm__level', medal), (v) => String(shownLevel(v)));
    const head = div('pm__head', b), crown = shownOf(div('pm__crown', head)), name = textOf(div('pm__name', head));
    const key = textOf(div('pm__key', head));
    ui.onKeys(() => key(ui.key(KEYS[i]!)));
    const hp = createGauge('pm__hp', b), res = createGauge('pm__res', b, false), wordEl = div('pm__word', b), word = textOf(wordEl), auras = createAuraBar(ui, b, 'pm__auras', 4);
    b.addEventListener('click', () => intents.targetMember(i + 1));
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); const m = state.party?.members[i + 1]; if (m) bus.emit({ e: 'local:person', id: m.id ?? -1 - i }); });
    return { b, emblem, level, crown, name, hp, res, word, auras, shown: shownOf(b), low: flagOf(b, 'is-low'), hurt: flagOf(b, 'is-hurt'), far: flagOf(b, 'is-far'), away: flagOf(b, 'is-away'), dead: flagOf(b, 'is-dead'), target: flagOf(b, 'is-target'), aimed: flagOf(b, 'is-aimed'), of: null as PartyMemberView | null };
  });
  const NONE: readonly WireAura[] = [];
  let next = 0, harm: (readonly WireAura[])[] = rows.map(() => []), hunted = new Set<number>();

  return {
    update(dt, now, srv) {
      const list = state.party?.members, me = state.me;
      const slow = now >= next, heading = slow && list ? headingOf(camera.matrixWorld.elements) : 0;
      if (slow) {
        next = now + 150;
        hunted = new Set();
        for (const e of state.entities.values()) if (e.hostile && e.state === 'combat' && e.target !== null) hunted.add(e.target);
      }
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]!, m = list?.[i + 1];
        r.shown(!!m);
        if (!m || !me) { r.of = null; continue; }
        if (r.of !== m) {
          if (r.of?.who !== m.who) { r.hp.snap(m.hp / m.maxHp); r.res.snap(m.res / m.maxRes); }
          r.of = m;
          r.b.dataset.class = m.classId;
          r.b.style.setProperty('--class', CLASSES[m.classId].color);
          r.emblem.className = `pm__class ${iconClass('cl', m.classId)}`;
          r.name(m.name); r.level(m.level); r.crown(m.leads);
        }
        // Somebody I can see is as I see them; of the rest I am told a few times a second.
        const e = m.id === null ? undefined : state.entities.get(m.id), hp = e ? e.hp : m.hp, max = e ? e.maxHp : m.maxHp, f = max > 0 ? hp / max : 0, dead = m.id !== null && (e ? e.state === 'dead' : m.dead), dist = m.here ? Math.hypot((e?.x ?? m.x) - me.x, (e?.z ?? m.z) - me.z) : Infinity;
        r.hp.update(dead ? 0 : f, dt);
        r.res.update(m.maxRes > 0 ? m.res / m.maxRes : 0, dt);
        r.low(!dead && f < 0.3); r.hurt(!dead && f >= 0.3 && f < 0.6);
        r.dead(dead); r.away(m.id === null); r.far(m.id !== null && dist > REACH_M);
        r.target(m.id !== null && state.targetId === m.id);
        r.aimed(m.id !== null && hunted.has(m.id));
        if (slow) r.word(mateWord({ ...m, dead }, me, heading, !!e));
        if (slow) harm[i] = e ? e.auras.filter(matters) : [];
        r.auras.update(harm[i] ?? NONE, srv);
      }
    },
  };
}
