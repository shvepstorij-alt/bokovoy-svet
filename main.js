const TELEGRAM_USERNAME = ''; // Ник с @ или без него. Оставьте пустым для выбора чата.

const form = document.querySelector('form');
const fields = form.elements;
const error = document.getElementById('error');
const draft = document.getElementById('draft');
const message = document.getElementById('message');
const telegram = document.getElementById('telegram');
const copyStatus = document.getElementById('copy-status');

function telegramLink(text) {
  const username = TELEGRAM_USERNAME.trim().replace(/^@/, '');
  const encoded = encodeURIComponent(text);
  if (username) return `https://t.me/${encodeURIComponent(username)}?text=${encoded}`;

  // На Pages передаём адрес страницы без параметров. Локальный путь оставляем на устройстве.
  const page = location.protocol === 'https:' ? location.origin + location.pathname : '';
  return `https://t.me/share/url?url=${encodeURIComponent(page)}&text=${encoded}`;
}

function clearDraft() {
  draft.hidden = true;
  telegram.removeAttribute('href');
  message.textContent = copyStatus.textContent = error.textContent = '';
  for (const input of form.querySelectorAll('[aria-invalid]')) {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
}

function reportError(input, text) {
  error.textContent = text;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', 'error');
  input.focus();
}

form.addEventListener('input', clearDraft);
form.addEventListener('submit', event => {
  event.preventDefault();
  clearDraft();
  const name = fields.name.value.trim();
  const tel = fields.phone.value.trim();
  const house = fields.house.value.trim();
  const date = fields.date.value;
  if (!name) return reportError(fields.name, 'Напишите, как к вам обращаться.');
  if (!/^\+?[\d\s()–-]+$/.test(tel) || tel.replace(/\D/g, '').length !== 11) {
    return reportError(fields.phone, 'Введите 11 цифр телефона, например +7 900 000-00-00.');
  }
  if (!fields.date.validity.valid) return reportError(fields.date, 'Укажите дату полностью или очистите поле.');

  const lines = ['Здравствуйте! Хочу записаться на приёмку квартиры.', `Имя: ${name}`, `Телефон: ${tel}`];
  if (house) lines.push(`Дом или ЖК: ${house}`);
  if (date) lines.push(`Дата приёмки: ${date.split('-').reverse().join('.')}`);
  message.textContent = lines.join('\n');
  telegram.href = telegramLink(message.textContent);
  draft.hidden = false;
  draft.querySelector('h3').focus({ preventScroll: true });
  draft.scrollIntoView({ block: 'nearest' });
});

document.getElementById('copy').addEventListener('click', async () => {
  const text = message.textContent;
  try {
    await navigator.clipboard.writeText(text);
    if (message.textContent === text) copyStatus.textContent = 'Текст скопирован.';
  } catch {
    if (message.textContent !== text) return;
    window.getSelection().selectAllChildren(message);
    copyStatus.textContent = 'Скопируйте выделенный текст вручную через меню или Ctrl+C.';
  }
});

// Стена: рельеф штукатурки освещается фонарём, который идёт вдоль поверхности.
const wall = document.getElementById('wall'), cv = document.getElementById('plaster'), g = cv.getContext('2d');
const found = document.getElementById('found'), spots = document.getElementById('spots'), stickers = document.getElementById('stickers');
const phone = matchMedia('(max-width:820px)'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const DEFECTS = [
  { name: 'Бугор', text: 'Бугор под обоями вылезет тенью', x: .60, y: .24, mx: .20, my: .55, r: -3 },
  { name: 'Трещина', text: 'Трещина от угла проёма', x: .84, y: .20, mx: .80, my: .57, r: 2 },
  { name: 'Стык', text: 'Стык листов не зашпаклёван', x: .73, y: .52, mx: .50, my: .60, r: -2 },
  { name: 'Яма', text: 'Яма: плинтус отойдёт от стены', x: .55, y: .72, mx: .22, my: .66, r: 3 },
];
const pos = d => phone.matches ? [d.mx, d.my] : [d.x, d.y];
let W, H, height, img, light = { x: .3, y: .3 }, frame = 0, seen = new Set();

DEFECTS.forEach((d, i) => {
  d.el = Object.assign(document.createElement('div'), { className: 'stick', innerHTML: `<b>${d.name}</b><span>${d.text}</span>` });
  d.el.style.setProperty('--r', d.r + 'deg'); stickers.append(d.el);
  d.btn = Object.assign(document.createElement('button'), { type: 'button', textContent: d.name });
  d.btn.setAttribute('aria-pressed', 'false');
  d.btn.onclick = () => { stop(); const [x, y] = pos(d); glide(x - .035, y - .03, 450); mark(i); };
  spots.append(d.btn);
});

function rnd(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (rnd(a, b) * (1 - s) + rnd(a + 1, b) * s) * (1 - t) + (rnd(a, b + 1) * (1 - s) + rnd(a + 1, b + 1) * s) * t;
}
function build() {
  const box = wall.getBoundingClientRect();
  W = Math.min(760, Math.round(box.width / 1.6)); H = Math.round(W * box.height / box.width);
  cv.width = W; cv.height = H; img = g.createImageData(W, H); height = new Float32Array(W * H);
  const p = DEFECTS.map(d => { const [x, y] = pos(d); return [x * W, y * H]; }), k = W / 760 * (phone.matches ? 1.9 : 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let h = noise(x / 46, y / 46) * 2.2 + noise(x / 13, y / 13) * .5 + noise(x / 2.4, y / 2.4) * .22;
    const gs = (i, rx, ry) => Math.exp(-(((x - p[i][0]) / (rx * k)) ** 2 + ((y - p[i][1]) / (ry * k)) ** 2));
    h += 12 * gs(0, 26, 19);                                             // бугор
    const cy = y - p[1][1], path = p[1][0] + cy * .55 + (noise(cy / 9, 3) - .5) * 17 * k;
    if (Math.abs(cy) < 62 * k) h -= 4.4 * Math.exp(-(((x - path) / (1.5 * k)) ** 2)) * (1 - Math.abs(cy) / (62 * k)); // трещина
    h += 5.4 / (1 + Math.exp(-(x - p[2][0]) / (1.7 * k))) * Math.exp(-(((y - p[2][1]) / (72 * k)) ** 4)) * Math.exp(-(Math.max(0, x - p[2][0]) / (52 * k))); // стык
    h -= 12 * gs(3, 40, 17);                                             // яма
    height[y * W + x] = h;
  }
  DEFECTS.forEach(d => { const [x, y] = pos(d); d.el.style.left = x * 100 + '%'; d.el.style.top = y * 100 + '%'; });
}
function draw() {
  frame = 0;
  const px = img.data, lx = light.x * W, ly = light.y * H, R = W * (phone.matches ? .5 : .27), lz = W * .034;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = lx - x, dy = ly - y, d2 = dx * dx + dy * dy;
    const nx = height[i] - height[i + (x < W - 1 ? 1 : 0)], ny = height[i] - height[i + (y < H - 1 ? W : 0)];
    const len = Math.sqrt(d2 + lz * lz), glow = Math.exp(-d2 / (R * R));
    const rake = (nx * dx + ny * dy) / len;
    const v = .87 + glow * (.2 + rake * 1.05) + (nx + ny) * .006, j = i * 4;
    px[j] = 213 * v + glow * 12; px[j + 1] = 218 * v + glow * 6; px[j + 2] = 214 * v - glow * 14; px[j + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };
function mark(i) {
  if (seen.has(i)) return;
  seen.add(i); DEFECTS[i].el.classList.add('on'); DEFECTS[i].btn.setAttribute('aria-pressed', 'true');
  found.textContent = seen.size < DEFECTS.length ? `Найдено ${seen.size} из ${DEFECTS.length}` : 'Нашли всё. Теперь проверим вашу квартиру?';
}
function look() { DEFECTS.forEach((d, i) => { const [x, y] = pos(d), b = wall.clientWidth; if (Math.hypot((x - light.x) * b, (y - light.y) * wall.clientHeight) < 105) mark(i); }); }
let run = 0;
function stop() { cancelAnimationFrame(run); run = 0; }
function glide(x, y, ms, done) {
  const a = { ...light }, t0 = performance.now();
  if (calm) { light = { x, y }; ask(); return; }
  (function step(t) { const q = Math.min(1, Math.max(0, (t - t0) / ms)), e = q * q * (3 - 2 * q); light = { x: a.x + (x - a.x) * e, y: a.y + (y - a.y) * e }; draw(); if (q < 1) run = requestAnimationFrame(step); else done && done(); })(t0);
}
wall.addEventListener('pointermove', e => { stop(); const b = wall.getBoundingClientRect(); light = { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }; look(); ask(); });
let size = 0; addEventListener('resize', () => { if (size === innerWidth) return; size = innerWidth; build(); ask(); });
size = innerWidth; build(); draw();
{ const [x, y] = pos(DEFECTS[0]); glide(x - .05, y - .04, 1500, () => mark(0)); if (calm) mark(0); }
