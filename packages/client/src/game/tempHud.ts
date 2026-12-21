import { CLASSES } from '@frontier/shared';
import type { CreateModule } from '../contracts.ts';

/** Stand-in until the real HUD arrives in M2: delete this file and its line in modules.ts. */
export const createTempHud: CreateModule = ({ state, uiRoot }) => {
  const root = document.createElement('div');
  root.className = 'temp-hud';
  root.innerHTML = '<div class="temp-hud__me"></div><div class="temp-hud__target"></div>'
    + '<div class="temp-hud__keys"><kbd>W A S D</kbd> move · <kbd>Right-drag</kbd> steer · <kbd>Left-drag</kbd> look · <kbd>Tab</kbd> target · <kbd>Space</kbd> jump · <kbd>F3</kbd> debug</div>';
  uiRoot.appendChild(root);
  const [me, target] = root.children as unknown as [HTMLElement, HTMLElement];
  let next = 0;
  let a = '', b = '';
  return {
    update(_dt, now) {
      if (now < next) return;
      next = now + 100;
      const p = state.me, s = state.self, cls = state.classId, t = state.target;
      const line = p && s && cls ? `${p.name} · ${CLASSES[cls].name} ${p.level} — ${p.hp}/${p.maxHp} hp · ${Math.round(s.res)} ${CLASSES[cls].resource.name}` : '';
      const tl = t ? `Target: ${t.name} (${t.level}) — ${t.hp}/${t.maxHp} hp` : 'No target';
      if (line !== a) me.textContent = a = line;
      if (tl !== b) target.textContent = b = tl;
    },
    dispose() { root.remove(); },
  };
};
