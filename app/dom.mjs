import { faceFor } from './catalog.mjs';

// h('button.nav#tasks', {onclick, 'aria-pressed':true}, 'Tasks'). Text is always text, never HTML.
export function h(spec, props = {}, ...children) {
  const [, tag, rest] = /^([a-z0-9]+)(.*)$/.exec(spec), node = document.createElement(tag);
  for (const part of rest.match(/[.#][^.#]+/g) ?? []) part[0] === '#' ? node.id = part.slice(1) : node.classList.add(part.slice(1));
  if (tag === 'button') node.type = 'button';
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false && !key.startsWith('aria-')) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
    else if (key === 'value') node.value = value;
    else node.setAttribute(key, value === true && !key.startsWith('aria-') ? '' : value);
  }
  node.append(...children.flat(9).filter(c => c !== null && c !== undefined && c !== false && c !== ''));
  return node;
}
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, props = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}
export function face(who, size = 42) {
  const f = typeof who === 'string' ? faceFor(who) : who;
  return svg('svg', {viewBox:'0 0 64 64', width:size, height:size, 'aria-hidden':'true', class:'face'},
    svg('rect', {width:64, height:64, fill:f.ground}), svg('path', {d:'M8 64q2-17 24-17t24 17', fill:f.ink}),
    svg('path', {d:f.face, fill:'#f9f3e1', stroke:f.ink, 'stroke-width':2.5}), svg('path', {d:f.look, fill:'none', stroke:f.ink, 'stroke-width':3, 'stroke-linecap':'round'}));
}
// The same person without a frame, standing on whatever is below them.
export const standing = f => svg('svg', {viewBox:'4 8 56 56', 'aria-hidden':'true'}, svg('g', {class:'bust'}, svg('path', {d:'M8 64q2-17 24-17t24 17v14H8Z', fill:f.ink}),
  svg('path', {d:f.face, fill:'#f9f3e1', stroke:f.ink, 'stroke-width':2}), svg('path', {d:f.look, fill:'none', stroke:f.ink, 'stroke-width':2.6, 'stroke-linecap':'round'})));
const paths = {close:'M6 6l12 12M18 6L6 18', dashboard:'M3 18a9 9 0 0 1 18 0M8.5 18a3.5 3.5 0 0 1 7 0', play:'M8 5.5v13l10.5-6.5Z', pause:'M8.5 6v12M15.5 6v12', rules:'M4 10v4h3l9 4.5v-13L7 10H4ZM19.5 9.5v5', roll:'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM4 20c0-4 3.5-5.5 8-5.5s8 1.5 8 5.5', tasks:'M4 6.5l1.8 1.8L9 5M4 16.5l1.8 1.8L9 15M13 7h7M13 17h7', back:'M15 5l-7 7 7 7', down:'M5 9l7 7 7-7', reply:'M9 6L4 11l5 5M4 11h9a6 6 0 0 1 6 6v1'};
export const icon = (name, size = 20) => svg('svg', {viewBox:'0 0 24 24', width:size, height:size, 'aria-hidden':'true', class:'icon'},
  svg('path', {d:paths[name], fill:'none', stroke:'currentColor', 'stroke-width':2.3, 'stroke-linecap':'round', 'stroke-linejoin':'round'}));
export const tick = (on, size = 24) => svg('svg', {viewBox:'0 0 22 22', width:size, height:size, 'aria-hidden':'true', class:on ? 'tick on' : 'tick'},
  svg('circle', {cx:11, cy:11, r:10}), svg('path', {d:'m6.8 11.3 2.8 2.8 5.4-5.8'}));
export const alertMark = (size = 24) => svg('svg', {viewBox:'0 0 22 22', width:size, height:size, 'aria-hidden':'true', class:'tick due'},
  svg('circle', {cx:11, cy:11, r:10}), svg('path', {d:'M11 6v6M11 15.6h.01'}));

// Swap a region's content but keep the caret and any scrolled box where they were.
export function paint(root, ...nodes) {
  const active = root.contains(document.activeElement) && document.activeElement.id ? document.activeElement : null;
  const caret = active && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null, id = active?.id;
  const scrolled = [...root.querySelectorAll('[data-keep]')].map(e => [e.dataset.keep, e.scrollTop]);
  root.replaceChildren(...nodes.flat(9).filter(Boolean));
  for (const [key, top] of scrolled) { const box = root.querySelector(`[data-keep="${CSS.escape(key)}"]`); if (box) box.scrollTop = top; }
  const again = id && document.getElementById(id);
  if (again && root.contains(again)) { again.focus({preventScroll:true}); if (caret && caret[0] !== null) again.setSelectionRange(...caret); }
}

// Message text with working links. Only http and https addresses become links.
export function linked(text) {
  return text.split(/(https?:\/\/[^\s<>"“”]+[^\s<>"“”.,;:!?)\]’'])/).map((part, i) => i % 2 ? h('a', {href:part, target:'_blank', rel:'noreferrer noopener'}, part) : part);
}

export async function api(path, body) {
  let response;
  try {
    response = await fetch('/api/' + path, {method:body ? 'POST' : 'GET', headers:{'X-OpenStaff':'1', ...(body ? {'Content-Type':'application/json'} : {})}, body:body ? JSON.stringify(body) : undefined});
  } catch { throw Error('openstaff isn’t running. Start it again with npm start.'); }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(Error(data?.message ?? 'Something went wrong. Try again.'), {status:response.status});
  return data;
}
export const remember = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('openstaff.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('openstaff.' + key, JSON.stringify(value)); } catch { /* Private windows can refuse. Nothing important is lost. */ } }
};
