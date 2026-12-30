// Draws the furry characters that stand for you and your agents. Nothing is downloaded: each one is thousands of short strokes.
// A character is {fur, face, look}: a color, one of SHAPES and one of EYES. It always comes out the same.

// How far the edge is from the middle, in every direction. 1 is a circle.
const sides = (n, round, turn = 0) => a => { let sum = 0; for (let i = 0; i < n; i++) sum += Math.max(0, Math.cos(a - turn - i * 2 * Math.PI / n)) ** round; return sum ** (-1 / round); };
const petals = (n, deep, turn = 0) => a => 1 - deep + deep * Math.sqrt(Math.abs(Math.cos(n * (a - turn) / 2)));
const UP = -Math.PI / 2;
export const SHAPES = {
  diamond:sides(4, 9, Math.PI / 4), square:sides(4, 8), circle:() => 1, triangle:sides(3, 7, Math.PI / 2), hexagon:sides(6, 34, Math.PI / 6),
  cloud:petals(6, .3), flower:petals(9, .26, UP), star:a => 1 + .17 * Math.cos(5 * (a - UP)),
  arch:a => Math.sin(a) < 0 ? 1 : sides(4, 8)(a), drop:a => 1 + .34 * Math.max(0, -Math.sin(a)) ** 7
};
// Each eye: how far from the middle, how wide, how tall, and how much it leans.
export const EYES = {tall:[.23, .17, .4, 0], lean:[.24, .18, .4, -.2], big:[.27, .25, .42, .07], round:[.27, .27, .27, 0], sleepy:[.3, .32, .14, .08], keen:[.28, .3, .17, -.09]};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const TONES = 28;
// From deep shade to bright light.
function tones(hex) {
  const base = rgb(hex), deep = base.map(v => v * v / 255 * .62), light = mix(base, [255, 250, 238], .5);
  return Array.from({length:TONES}, (_, i) => { const t = i / (TONES - 1); return `rgb(${(t < .6 ? mix(deep, base, t / .6) : mix(base, light, (t - .6) / .4)).map(Math.round)})`; });
}
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };

function draw({fur, face, look}, size, hairs) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), edge = SHAPES[face], next = random(9), colors = tones(fur);
  canvas.width = canvas.height = size;
  // Fit the shape to the picture, with room for the fur that sticks out. A square fills more of it than a circle, so it's made a little smaller.
  const rim = Array.from({length:180}, (_, i) => { const a = i * Math.PI / 90; return [Math.cos(a) * edge(a), Math.sin(a) * edge(a)]; }), xs = rim.map(p => p[0]), ys = rim.map(p => p[1]);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], R = size * Math.min(.87 / Math.max(r - l, b - t), .44 / Math.sqrt(rim.reduce((sum, [x, y]) => sum + x * x + y * y, 0) / rim.length)), cx = size / 2 - (l + r) / 2 * R, cy = size / 2 - (t + b) / 2 * R;
  c.beginPath(); for (const [x, y] of rim) c.lineTo(cx + x * R * .95, cy + y * R * .95);
  c.fillStyle = colors[13]; c.fill();

  c.lineCap = 'round';
  const roots = Array.from({length:hairs}, () => ({a:next() * 2 * Math.PI, d:Math.sqrt(next())})).sort((x, y) => y.d - x.d);
  for (const {a, d} of roots) {
    const far = d * edge(a) * R * .97, x = cx + Math.cos(a) * far, y = cy + Math.sin(a) * far;
    // Round like a cushion, with the light from the upper left.
    const tilt = d ** 2.6, up = Math.sqrt(1 - tilt * tilt), lit = .62 * up - tilt * (.34 * Math.cos(a) + .62 * Math.sin(a));
    const tone = .3 + .42 * lit + (next() - .5) * .22;
    // Fur grows outward and hangs a little, in loose swirls. In the middle it points at you, so it looks short and goes every way.
    const ox = Math.cos(a) * d + .3 * Math.sin(y / R * 4 + 1), oy = Math.sin(a) * d + .28 + .2 * Math.cos(x / R * 5), flat = Math.min(1, Math.hypot(ox, oy) * 1.3);
    const way = Math.atan2(oy, ox) + (next() - .5) * (3.4 - 2.5 * flat), long = R * (.05 + .07 * next()) * (.5 + .5 * flat);
    const tx = x + Math.cos(way) * long, ty = y + Math.sin(way) * long, bend = (next() - .5) * long * .5;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + tx) / 2 - Math.sin(way) * bend, (y + ty) / 2 + Math.cos(way) * bend, tx, ty);
    c.strokeStyle = colors[Math.max(0, Math.min(TONES - 1, Math.round(tone * TONES)))]; c.lineWidth = Math.max(.7, R * (.007 + .009 * next())); c.stroke();
  }

  const [off, wide, tall, lean] = EYES[look], H = size * .45;
  for (const side of [-1, 1]) {
    c.save(); c.translate(size / 2 + side * off * H, size * .47); c.rotate(look === 'lean' ? lean : side * lean);
    const w = wide * H, e = tall * H, pill = () => { c.beginPath(); c.roundRect(-w / 2, -e / 2, w, e, Math.min(w, e) / 2); };
    c.shadowColor = 'rgb(0 0 0 / .5)'; c.shadowBlur = size * .035; c.shadowOffsetY = size * .012;
    c.fillStyle = '#fffaf0'; pill(); c.fill(); c.shadowColor = 'transparent';
    const glow = c.createLinearGradient(-w / 2, -e / 2, w / 2, e / 2); glow.addColorStop(0, '#fffdf8'); glow.addColorStop(1, '#ddd2c0');
    c.fillStyle = glow; pill(); c.fill(); c.restore();
  }
  return canvas;
}

// Every character is drawn once for each size it needs, then copied, so a long chat costs little.
const made = new Map();
export function character(who, width) {
  const size = width <= 64 ? 128 : 352, key = [who.fur, who.face, who.look, size].join();
  if (!made.has(key)) made.set(key, draw(who, size, size === 128 ? 4000 : 13000));
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.width = canvas.height = Math.min(size, Math.ceil(width * Math.max(2, devicePixelRatio)));
  c.imageSmoothingQuality = 'high'; c.drawImage(made.get(key), 0, 0, canvas.width, canvas.height);
  return canvas;
}
