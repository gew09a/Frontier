import { div } from '../dom.ts';
import { iconClass, iconIds, installIcons, type IconFamily } from '../icons/index.ts';

/** /ui-preview.html?icons=gd,sv: every drawing of these families, large and at the sizes it is really read at. */
export function showIcons(families: string): void {
  installIcons();
  const page = div('', document.body);
  page.style.cssText = 'position:fixed;inset:0;overflow:auto;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px;background:linear-gradient(90deg,#ecdcb4 50%,#4f3122 50%);font:12px sans-serif;z-index:5';
  for (const f of families.split(',') as IconFamily[]) for (const id of iconIds(f)) {
    const box = div('', page);
    box.style.cssText = 'width:142px;padding:5px;background:rgb(200 190 160 / .75);color:#222';
    const row = div('', box);
    row.style.cssText = 'display:flex;align-items:end;gap:5px';
    for (const px of [72, 32, 20]) { const i = div(iconClass(f, id), row); i.style.cssText = `width:${px}px;height:${px}px`; }
    div('', box, `${f} ${id}`);
  }
}
