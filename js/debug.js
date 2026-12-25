// ?debug : switch every effect, look at every buffer, change quality, read the clock.
import { FX, TIERS, VIEWS } from './render.js';
export function panel(world, set) {
  const f = world.f, el = document.body.appendChild(document.createElement('aside')); el.id = 'debug'; const pick = (label, list, val, on) => { const w = document.createElement('label'); w.textContent = label + ' '; const s = document.createElement('select'); for (const o of list) s.add(new Option(o || 'final', o, false, o === val)); s.onchange = () => on(s.value); w.append(s); el.append(w); return s; };
  const clock = el.appendChild(document.createElement('output')); pick('quality', Object.keys(TIERS), f.tierName, (v) => { set(v); boxes(); }); pick('view', VIEWS, '', (v) => { f.view = v; }); const box = el.appendChild(document.createElement('div')), boxes = () => box.replaceChildren(...FX.map((k) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = f.on[k]; i.onchange = () => { f.on[k] = i.checked; }; l.append(i, k); return l; })); boxes();
  setInterval(() => { clock.textContent = `${(f.ms || 0).toFixed(1)} ms a frame, ${f.w}×${f.h}, ${f.calls} draws, ${(f.tris / 1e6).toFixed(2)}M triangles`; }, 300);
}
