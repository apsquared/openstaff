const colors = [
  ['#e0bd72', '#332d26'], ['#ad9bc6', '#33264c'], ['#9db5d7', '#1c3651'], ['#dca492', '#562a22'],
  ['#c6d891', '#304322'], ['#afd0c0', '#194639'], ['#e9bcaf', '#5a282e'], ['#a8c8ce', '#1e4149'],
  ['#dbba8c', '#573921'], ['#eab1bc', '#5d2c41'], ['#b3c2e2', '#293a5d'], ['#e0ce89', '#51471e'],
  ['#b8d7b4', '#254a37'], ['#c9bbde', '#412d56'], ['#d7c49f', '#4a332b'], ['#daad99', '#4c3228'],
  ['#a8c5a3', '#264630'], ['#e8c18e', '#5a3824'], ['#d0a5bd', '#562c4a'], ['#a7c8d5', '#2c4156'],
];
const ids = [
  'chief-of-staff', 'reviewer', 'agent-manager', 'curator', 'fitness-coach', 'nutrition',
  'health-advisor', 'finance', 'future', 'social', 'travel', 'dining', 'calendar-assistant',
  'home', 'household', 'mentor', 'opportunities', 'visibility', 'marketing', 'engineer',
];
const forms = [
  'M17 42V33a15 15 0 0 1 30 0v9L32 51Z',
  'M16 40 22 21l20-4 7 22-17 13Z',
  'M16 40V25l16-9 16 9v15l-16 12Z',
  'M13 35 32 16l19 19-19 17Z',
  'M13 41 24 20h16l11 21-19 10Z',
  'M17 34c0-23 30-23 30 0S17 57 17 34Z',
  'M16 43V27q16-24 32 0v16l-16 8Z',
];

export function avatar(id) {
  const index = Math.max(0, ids.indexOf(id));
  const [ground, ink] = colors[index];
  const face = forms[index % forms.length];
  const eyes = index % 3 === 0 ? '<path d="M23 34h6m6 0h6" stroke-width="2.6"/>' :
    '<circle cx="26" cy="34" r="1.7"/><circle cx="38" cy="34" r="1.7"/>';
  const mouth = index % 2 ? 'M28 41q4 4 8 0' : 'M29 42h6';
  return `<svg class="avatar" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="15" fill="${ground}"/><path d="M8 63q2-16 24-16t24 16" fill="${ink}"/>
    <path d="${face}" fill="#f9f3e1" stroke="${ink}" stroke-width="2.5"/>
    <g stroke="${ink}" fill="${ink}" stroke-linecap="round">${eyes}
    <path d="${mouth}" fill="none" stroke-width="1.7"/></g></svg>`;
}

const icons = {
  brand: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  handoff: '<path d="M3 7h16m-4-4 4 4-4 4m6 6H5m4-4-4 4 4 4"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  play: '<path d="m8 4 12 8-12 8Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
