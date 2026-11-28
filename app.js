'use strict';
/* =========================================================================
   LIFTZ — app de academia (PWA). Tudo salvo localmente (localStorage).
   ========================================================================= */
(() => {

/* ---------------------------------------------------------------- utils */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isoOf = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const todayISO = () => isoOf(new Date());
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const tsOf = (iso) => new Date(iso + 'T12:00:00').getTime();
const fmtDate = (iso) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y.slice(2)}`; };
const fmtDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
const num = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('pt-BR', { maximumFractionDigits: d });
const sgn = (v, d = 1) => (v > 0 ? '+' : '') + num(v, d);
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const toNum = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

/* ---------------------------------------------------------------- domínio */
const MUSCLES = [
  { id: 'peito', name: 'Peito', measures: ['peito'] },
  { id: 'costas', name: 'Costas', measures: ['ombros', 'peito'] },
  { id: 'ombros', name: 'Ombros', measures: ['ombros'] },
  { id: 'biceps', name: 'Bíceps', measures: ['braco'] },
  { id: 'triceps', name: 'Tríceps', measures: ['braco'] },
  { id: 'abdomen', name: 'Abdômen', measures: ['cintura'], invert: true },
  { id: 'quadriceps', name: 'Quadríceps', measures: ['coxa'] },
  { id: 'posterior', name: 'Posterior de coxa', measures: ['coxa'] },
  { id: 'gluteos', name: 'Glúteos', measures: ['quadril'] },
  { id: 'panturrilha', name: 'Panturrilha', measures: ['panturrilha'] },
];
const MUS = Object.fromEntries(MUSCLES.map((m) => [m.id, m]));

const MEASURES = [
  { id: 'ombros', name: 'Ombros', hint: 'circunferência na linha dos ombros' },
  { id: 'peito', name: 'Peito', hint: 'na linha dos mamilos' },
  { id: 'cintura', name: 'Cintura', hint: 'na altura do umbigo' },
  { id: 'quadril', name: 'Quadril', hint: 'parte mais larga dos glúteos' },
  { id: 'braco', name: 'Braço', hint: 'bíceps contraído' },
  { id: 'coxa', name: 'Coxa', hint: 'parte mais grossa' },
  { id: 'panturrilha', name: 'Panturrilha', hint: 'parte mais grossa' },
];
const MEA = Object.fromEntries(MEASURES.map((m) => [m.id, m]));

// Pontuação (0–150 por critério). Rank vem da média dos dois (50/50).
//  Força:   +1% de carga  = 1 ponto  (dobrar a carga = 100 pts)
//  Medidas: +1% de medida = 5 pontos (+20% na medida = 100 pts)
const F_SCALE = 1, M_SCALE = 5, CAP = 150;
const RANKS = [
  { id: 'ferro', name: 'Ferro', min: 0, color: '#7d8597' },
  { id: 'bronze', name: 'Bronze', min: 10, color: '#d4874a' },
  { id: 'prata', name: 'Prata', min: 22, color: '#a9b4c4' },
  { id: 'ouro', name: 'Ouro', min: 36, color: '#f7c948' },
  { id: 'platina', name: 'Platina', min: 52, color: '#36e2c4' },
  { id: 'diamante', name: 'Diamante', min: 70, color: '#4aa3ff' },
  { id: 'mestre', name: 'Mestre', min: 90, color: '#c26bff' },
];
const GLOW = [0, 2, 3, 4, 6, 8, 11];

const GOALS = {
  ganhar: { name: 'Ganhar peso', short: 'Ganhar', icon: '📈', desc: 'Hipertrofia e ganho de massa' },
  perder: { name: 'Perder peso', short: 'Perder', icon: '🔥', desc: 'Definição e queima de gordura' },
  manter: { name: 'Manter peso', short: 'Manter', icon: '⚖️', desc: 'Força e recomposição corporal' },
};

const EXERCISES = {
  peito: ['Supino reto', 'Supino inclinado', 'Supino declinado', 'Crucifixo', 'Crossover', 'Peck deck'],
  costas: ['Puxada frontal', 'Remada curvada', 'Remada baixa', 'Barra fixa', 'Levantamento terra', 'Pulldown'],
  ombros: ['Desenvolvimento', 'Elevação lateral', 'Elevação frontal', 'Crucifixo invertido', 'Face pull'],
  biceps: ['Rosca direta', 'Rosca alternada', 'Rosca martelo', 'Rosca scott', 'Rosca concentrada'],
  triceps: ['Tríceps pulley', 'Tríceps testa', 'Tríceps corda', 'Tríceps francês', 'Mergulho'],
  abdomen: ['Abdominal na máquina', 'Abdominal na polia', 'Elevação de pernas', 'Prancha', 'Abdominal supra'],
  quadriceps: ['Agachamento', 'Leg press', 'Cadeira extensora', 'Hack', 'Afundo'],
  posterior: ['Mesa flexora', 'Cadeira flexora', 'Stiff', 'Flexora em pé', 'Good morning'],
  gluteos: ['Elevação pélvica', 'Glúteo na polia', 'Agachamento búlgaro', 'Abdução', 'Coice'],
  panturrilha: ['Panturrilha em pé', 'Panturrilha sentado', 'Panturrilha no leg press'],
};

/* ---------------------------------------------------------------- storage */
const KEYS = { real: 'liftz:data:real', admin: 'liftz:data:admin', mode: 'liftz:mode' };
const ADMIN_USER = 'ADMIN1', ADMIN_PASS = '6767';

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } }

function normalize(d) {
  d = d && typeof d === 'object' ? d : {};
  return {
    version: 1,
    profile: d.profile && d.profile.goal ? d.profile : null,
    workouts: Array.isArray(d.workouts) ? d.workouts.filter((w) => w && w.date && w.muscle && w.exercise) : [],
    bodylogs: Array.isArray(d.bodylogs) ? d.bodylogs.filter((b) => b && b.date) : [],
    overrides: d.overrides && typeof d.overrides === 'object' ? d.overrides : {},
  };
}
function loadData(mode) {
  const raw = lsGet(KEYS[mode]);
  if (!raw) return normalize(null);
  try { return normalize(JSON.parse(raw)); } catch { return normalize(null); }
}
function save() {
  if (!lsSet(KEYS[S.mode], JSON.stringify(S.data))) toast('Não foi possível salvar no aparelho', true);
}

/* ---------------------------------------------------------------- estado */
const S = {
  mode: lsGet(KEYS.mode) === 'admin' ? 'admin' : 'real',
  data: null,
  tab: 'ranks',
  view: 'front',
  range: 'all',
  histLimit: 12,
  bodyLimit: 10,
  form: { muscle: 'peito', exercise: '', sets: '3', reps: '10', load: '' },
  onb: { step: 0, goal: null, weight: '', target: '', date: '', measures: {} },
  scores: null,
};
S.data = loadData(S.mode);
const isAdmin = () => S.mode === 'admin';

/* ---------------------------------------------------------------- cálculo */
function sliceData(data, asOf) {
  if (!asOf) return data;
  return { ...data, workouts: data.workouts.filter((w) => w.date <= asOf), bodylogs: data.bodylogs.filter((b) => b.date <= asOf) };
}

function strengthFor(data, muscleId) {
  const groups = new Map();
  for (const w of data.workouts) {
    if (w.muscle !== muscleId) continue;
    const k = String(w.exercise).trim().toLowerCase();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(w);
  }
  const ex = [];
  for (const arr of groups.values()) {
    arr.sort(byDate);
    const firstDay = arr.filter((w) => w.date === arr[0].date);
    const firstLoad = Math.max(...firstDay.map((w) => +w.load || 0));
    let first, best, unit;
    if (firstLoad > 0) {
      first = firstLoad; best = Math.max(...arr.map((w) => +w.load || 0)); unit = 'kg';
    } else { // exercício de peso corporal: compara repetições
      first = Math.max(...firstDay.map((w) => +w.reps || 0));
      best = Math.max(first, ...arr.filter((w) => !(+w.load)).map((w) => +w.reps || 0)); unit = 'reps';
    }
    const pct = first > 0 ? (best - first) / first * 100 : 0;
    ex.push({ name: String(arr[0].exercise).trim(), first, best, unit, pct, n: arr.length });
  }
  ex.sort((a, b) => b.pct - a.pct);
  const pct = ex.length ? ex.reduce((s, e) => s + e.pct, 0) / ex.length : 0;
  return { pct, ex };
}

function measureFor(data, m) {
  const logs = data.bodylogs.slice().sort(byDate);
  const items = [];
  for (const id of m.measures) {
    const withVal = logs.filter((l) => l.measures && +l.measures[id] > 0);
    let base = +data.profile?.baseline?.measures?.[id];
    if (!(base > 0)) base = withVal.length ? +withVal[0].measures[id] : 0;
    const cur = withVal.length ? +withVal[withVal.length - 1].measures[id] : base;
    if (base > 0 && cur > 0) {
      let pct = (cur - base) / base * 100;
      if (m.invert) pct = -pct;
      items.push({ id, base, cur, pct });
    }
  }
  const pct = items.length ? items.reduce((s, i) => s + i.pct, 0) / items.length : 0;
  return { pct, items };
}

function rankIndex(total) { let i = 0; RANKS.forEach((r, k) => { if (total >= r.min) i = k; }); return i; }
function progressOf(total) {
  const i = rankIndex(total);
  if (i === RANKS.length - 1) return { i, frac: 1, toNext: 0, div: '' };
  const lo = RANKS[i].min, hi = RANKS[i + 1].min, f = (total - lo) / (hi - lo);
  return { i, frac: f, toNext: hi - total, div: ['III', 'II', 'I'][Math.min(2, Math.floor(f * 3))] };
}

function scoreMuscle(data, m, ignoreOverride) {
  const s = strengthFor(data, m.id);
  const me = measureFor(data, m);
  const F = clamp(s.pct * F_SCALE, 0, CAP);
  const M = clamp(me.pct * M_SCALE, 0, CAP);
  const total = (F + M) / 2;
  const prog = progressOf(total);
  const ov = ignoreOverride ? undefined : data.overrides?.[m.id];
  const manual = Number.isInteger(ov) && ov >= 0 && ov < RANKS.length;
  return { m, s, me, F, M, total, prog, manual, idx: manual ? ov : prog.i };
}

function computeAll(data) {
  const list = MUSCLES.map((m) => scoreMuscle(data, m));
  const map = Object.fromEntries(list.map((x) => [x.m.id, x]));
  const eff = list.map((x) => (x.manual ? RANKS[x.idx].min + (RANKS[x.idx + 1] ? (RANKS[x.idx + 1].min - RANKS[x.idx].min) / 2 : 5) : x.total));
  const overall = eff.reduce((s, v) => s + v, 0) / eff.length;
  return { list, map, overall, overallProg: progressOf(overall) };
}

function rankLabel(sc) {
  const r = RANKS[sc.idx];
  return sc.manual ? r.name : `${r.name}${sc.prog.div ? ' ' + sc.prog.div : ''}`;
}

/* ---------------------------------------------------------------- ícones */
const I = (d, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  rank: I('<path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z"/><path d="M12 7.5l3.8 2.2v4.6L12 16.5l-3.8-2.2V9.7z"/>'),
  dumb: I('<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>'),
  body: I('<path d="M3 17l5-5 4 4 8-8"/><path d="M14 8h6v6"/>'),
  user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  trash: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 'sm'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  down: I('<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>'),
  upl: I('<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>'),
  shield: I('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
};

/* ---------------------------------------------------------------- corpo (ilustração) */
// img/body-*.png é um mapa: R = índice do músculo × 20, G = sombreamento, B = opacidade.
// O canvas pinta cada músculo com a cor do rank, mantendo o sombreamento da ilustração.
const BODY_SRC = { front: 'img/body-front.png', back: 'img/body-back.png' };
const BACK_MUSCLES = ['costas', 'triceps', 'gluteos', 'posterior'];
const viewOf = (id) => (BACK_MUSCLES.includes(id) ? 'back' : 'front');
const bodyCache = {};
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function loadBody(view) {
  if (bodyCache[view]) return bodyCache[view];
  bodyCache[view] = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      const n = c.width * c.height;
      const lab = new Uint8Array(n), sh = new Uint8Array(n), al = new Uint8Array(n);
      for (let i = 0, j = 0; i < n; i++, j += 4) { lab[i] = Math.round(d[j] / 20); sh[i] = d[j + 1]; al[i] = d[j + 2]; }
      resolve({ w: c.width, h: c.height, lab, sh, al });
    };
    img.onerror = () => { bodyCache[view] = null; reject(new Error('body image')); };
    img.src = BODY_SRC[view];
  });
  return bodyCache[view];
}

function bodyCanvas(view, sel = '') {
  return `<canvas class="bodycv" data-action="body-hit" data-view="${view}" data-sel="${sel}" width="500" height="1024" role="img" aria-label="Mapa muscular ${view === 'front' ? 'frontal' : 'posterior'}"></canvas>`;
}

async function paintBody(cv) {
  cv.dataset.painted = '1';
  let B;
  try { B = await loadBody(cv.dataset.view); } catch { return; }
  if (!cv.isConnected || !S.scores) return;
  const { w, h, lab, sh, al } = B, n = w * h;
  const selIdx = cv.dataset.sel ? MUSCLES.findIndex((m) => m.id === cv.dataset.sel) + 1 : 0;
  const rankOf = [0, ...MUSCLES.map((m) => S.scores.map[m.id].idx)];
  const cols = rankOf.map((r) => hexRgb(RANKS[r].color));
  const main = new ImageData(w, h), o = main.data;
  const glow = {}; // rank -> ImageData com só os músculos daquele rank
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = al[i];
    if (!a) continue;
    const L = lab[i], s = sh[i] / 255;
    if (L && (!selIdx || L === selIdx)) {
      const c = cols[L], k = 0.16 + 0.98 * s, hi = Math.max(0, s - 0.84) * 2.4;
      o[j] = Math.min(255, c[0] * k + 255 * hi); o[j + 1] = Math.min(255, c[1] * k + 255 * hi); o[j + 2] = Math.min(255, c[2] * k + 255 * hi);
      const r = rankOf[L];
      if (GLOW[r] && s > 0.35) {
        const g = glow[r] || (glow[r] = new ImageData(w, h));
        g.data[j] = c[0]; g.data[j + 1] = c[1]; g.data[j + 2] = c[2]; g.data[j + 3] = 255;
      }
    } else {
      const v = 12 + s * (L ? 40 : 52);
      o[j] = v; o[j + 1] = v; o[j + 2] = v + 2;
    }
    o[j + 3] = a;
  }
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
  const tctx = tmp.getContext('2d');
  for (const r of Object.keys(glow)) {
    tctx.clearRect(0, 0, w, h); tctx.putImageData(glow[r], 0, 0);
    ctx.save(); ctx.shadowColor = RANKS[r].color; ctx.shadowBlur = GLOW[r] * 3.2; ctx.globalAlpha = 0.9;
    ctx.drawImage(tmp, 0, 0); ctx.restore();
  }
  tctx.clearRect(0, 0, w, h); tctx.putImageData(main, 0, 0);
  ctx.drawImage(tmp, 0, 0);
}
function paintBodies() { document.querySelectorAll('canvas.bodycv:not([data-painted])').forEach(paintBody); }

async function bodyHit(cv, e) {
  let B;
  try { B = await loadBody(cv.dataset.view); } catch { return; }
  const r = cv.getBoundingClientRect();
  const x = Math.round((e.clientX - r.left) / r.width * B.w), y = Math.round((e.clientY - r.top) / r.height * B.h);
  // procura o músculo mais próximo do toque (raio de ~18px na imagem)
  let best = 0, bd = Infinity;
  for (let dy = -18; dy <= 18; dy += 2) for (let dx = -18; dx <= 18; dx += 2) {
    const px = x + dx, py = y + dy;
    if (px < 0 || py < 0 || px >= B.w || py >= B.h) continue;
    const L = B.lab[py * B.w + px], d = dx * dx + dy * dy;
    if (L && d < bd) { bd = d; best = L; }
  }
  if (best) muscleSheet(MUSCLES[best - 1].id);
}

function emblem(idx, size = 64, div = '') {
  const r = RANKS[idx];
  const gid = 'em' + Math.random().toString(36).slice(2, 7);
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="flex:none;filter:drop-shadow(0 0 ${4 + GLOW[idx]}px ${r.color}88)">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="${r.color}"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
    <path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="${r.color}"/>
    <path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="url(#${gid})" opacity=".55"/>
    <path d="M32 12l17 9.8v20.4L32 52l-17-9.8V21.8z" fill="#0f1016" opacity=".82"/>
    <path d="M32 12l17 9.8v20.4L32 52l-17-9.8V21.8z" fill="none" stroke="${r.color}" stroke-width="1.5"/>
    <text x="32" y="${div ? 33 : 37}" text-anchor="middle" font-size="${div ? 13 : 15}" font-weight="900" fill="${r.color}" font-family="system-ui,sans-serif">${r.name[0]}</text>
    ${div ? `<text x="32" y="45" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff" fill-opacity=".75" font-family="system-ui,sans-serif">${div}</text>` : ''}
  </svg>`;
}

/* ---------------------------------------------------------------- gráfico */
function lineChart(pts, o = {}) {
  const W = 340, H = o.h || 180, pl = 34, pr = 10, pt = 14, pb = 22;
  if (pts.length === 0) return `<div class="empty">Sem dados ainda.</div>`;
  const xs = pts.map((p) => p.t), ys = pts.map((p) => p.v);
  const extraY = [...(o.hlines || []).map((h) => h.v), ...(o.band ? [o.band[0], o.band[1]] : [])];
  let minX = Math.min(...xs), maxX = Math.max(...xs);
  if (minX === maxX) { minX -= 86400000 * 3; maxX += 86400000 * 3; }
  let minY = o.minY ?? Math.min(...ys, ...extraY), maxY = o.maxY ?? Math.max(...ys, ...extraY);
  if (o.minY == null) { const pad = Math.max((maxY - minY) * 0.12, 0.5); minY -= pad; maxY += pad; }
  if (maxY === minY) maxY = minY + 1;
  const X = (t) => pl + (t - minX) / (maxX - minX) * (W - pl - pr);
  const Y = (v) => pt + (1 - (v - minY) / (maxY - minY)) * (H - pt - pb);
  const color = o.color || '#fd5d02';
  const gid = 'g' + Math.random().toString(36).slice(2, 7);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  // faixas (ranks)
  for (const b of o.bands || []) {
    const y1 = Y(Math.min(b.to, maxY)), y0 = Y(Math.max(b.from, minY));
    if (y0 > y1) s += `<rect x="${pl}" y="${y1}" width="${W - pl - pr}" height="${y0 - y1}" fill="${b.color}" opacity=".09"/>${y0 - y1 < 11 ? '' : `<text x="${W - pr - 2}" y="${y0 - 3}" text-anchor="end" style="fill:${b.color};opacity:.7;font-size:8.5px;font-weight:700">${b.label}</text>`}`;
  }
  if (o.band) {
    const y1 = Y(o.band[1]), y0 = Y(o.band[0]);
    s += `<rect x="${pl}" y="${y1}" width="${W - pl - pr}" height="${Math.max(1, y0 - y1)}" fill="#34d399" opacity=".12" rx="3"/>`;
  }
  // grade
  for (let k = 0; k <= 3; k++) {
    const v = minY + (maxY - minY) * k / 3, y = Y(v);
    s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="#262935" stroke-width="1"/><text x="${pl - 6}" y="${y + 3}" text-anchor="end">${num(v, o.dec ?? 1)}</text>`;
  }
  for (const h of o.hlines || []) {
    const y = Y(h.v);
    s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="${h.color}" stroke-width="1.3" stroke-dasharray="4 4"/><text x="${pl + 4}" y="${y - 4}" style="fill:${h.color};font-weight:700">${esc(h.label)}</text>`;
  }
  // linha
  let d = '';
  pts.forEach((p, i) => {
    const x = X(p.t), y = Y(p.v);
    if (i === 0) d += `M${x},${y}`;
    else if (o.step) d += ` H${x} V${y}`;
    else d += ` L${x},${y}`;
  });
  const lastX = X(pts[pts.length - 1].t);
  s += `<path d="${d} L${lastX},${H - pb} L${X(pts[0].t)},${H - pb} Z" fill="url(#${gid})"/>`;
  s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
  const last = pts[pts.length - 1];
  s += `<circle cx="${X(last.t)}" cy="${Y(last.v)}" r="4.5" fill="${color}" stroke="#000000" stroke-width="2"/>`;
  if (pts.length <= 40 && !o.step) pts.slice(0, -1).forEach((p) => { s += `<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="2" fill="${color}"/>`; });
  // eixo x
  const fmt = (t) => fmtDate(isoOf(new Date(t)));
  s += `<text x="${pl}" y="${H - 5}">${fmt(minX)}</text><text x="${W - pr}" y="${H - 5}" text-anchor="end">${fmt(maxX)}</text>`;
  if (maxX - minX > 86400000 * 20) s += `<text x="${(pl + W - pr) / 2}" y="${H - 5}" text-anchor="middle">${fmt((minX + maxX) / 2)}</text>`;
  return s + '</svg>';
}

/* ---------------------------------------------------------------- UI helpers */
let toastTimer;
function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = err ? 'err' : ''; }, 2400);
}
function openSheet(html) {
  closeSheet(true);
  const w = document.createElement('div');
  w.className = 'sheet-wrap'; w.id = 'sheet';
  w.innerHTML = `<div class="sheet-bg" data-action="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>${html}</div>`;
  document.body.appendChild(w);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('open')));
  paintBodies();
}
function closeSheet(instant) {
  const w = $('#sheet'); if (!w) return;
  document.body.style.overflow = '';
  if (instant) { w.remove(); return; }
  w.classList.remove('open'); setTimeout(() => w.remove(), 250);
}
const dateAttrs = () => (isAdmin() ? '' : `max="${todayISO()}"`);

/* ---------------------------------------------------------------- render */
function render() {
  const app = $('#app');
  const banner = isAdmin() ? `<div class="admin-banner"><span>⚠ Modo admin · dados de teste</span><button data-action="admin-logout">Sair</button></div>` : '';
  if (!S.data.profile) { app.innerHTML = banner + renderOnboarding(); return; }
  S.scores = computeAll(S.data);
  const tabs = { ranks: renderRanks, treino: renderTreino, corpo: renderCorpo, perfil: renderPerfil };
  app.innerHTML = `${banner}
    <header class="top">
      <div class="logo"><img src="img/logo.png" alt="" width="20" height="33">LIFTZ</div>
      <div class="top-sub">${esc(GOALS[S.data.profile.goal].icon)} ${esc(GOALS[S.data.profile.goal].name)}<br><span class="dim">${new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span></div>
    </header>
    <main>${tabs[S.tab]()}</main>
    <nav class="nav">
      ${[['ranks', 'Ranks', ICON.rank], ['treino', 'Treino', ICON.dumb], ['corpo', 'Corpo', ICON.body], ['perfil', 'Perfil', ICON.user]]
        .map(([id, n, ic]) => `<button class="${S.tab === id ? 'on' : ''}" data-action="tab" data-tab="${id}">${ic}${n}</button>`).join('')}
    </nav>`;
  paintBodies();
}

/* ---- onboarding */
function renderOnboarding() {
  const o = S.onb;
  const steps = `<div class="steps">${[0, 1, 2].map((i) => `<i class="${i <= o.step ? 'on' : ''}"></i>`).join('')}</div>`;
  if (o.step === 0) {
    return `<section class="onb">${steps}
      <h1>Bem-vindo ao <span style="color:var(--accent2)">Liftz</span>.</h1>
      <p class="muted">Cada músculo tem um rank — de <b style="color:${RANKS[0].color}">Ferro</b> a <b style="color:${RANKS[6].color}">Mestre</b>. Qual é o seu objetivo?</p>
      <div class="mt-12">${Object.entries(GOALS).map(([k, g]) => `
        <button class="goal-opt ${o.goal === k ? 'on' : ''}" data-action="onb-goal" data-goal="${k}">
          <span class="gi">${g.icon}</span><span><b>${g.name}</b><span>${g.desc}</span></span>
        </button>`).join('')}</div>
      <div class="grow"></div>
      ${isAdmin() ? `<button class="btn warn mt-12" data-action="gen" data-months="6">Pular e gerar 6 meses de teste</button><div style="height:10px"></div>` : ''}
      <button class="btn" data-action="onb-next" ${o.goal ? '' : 'disabled'}>Continuar</button>
      ${isAdmin() ? '' : `<button class="small muted" style="margin:16px auto 0;text-decoration:underline" data-action="admin-login">Entrar como admin (teste)</button>`}
    </section>`;
  }
  if (o.step === 1) {
    return `<section class="onb">${steps}
      <h1>Seu ponto de partida</h1>
      <p class="muted">Esse peso vira a base do gráfico de evolução.</p>
      <form id="onbForm" class="mt-12" data-form="onb1">
        <label class="f"><span>Peso atual (kg) *</span><input class="input" name="weight" inputmode="decimal" required value="${esc(o.weight)}" placeholder="Ex: 78,5"></label>
        <label class="f"><span>Peso meta (kg) — opcional</span><input class="input" name="target" inputmode="decimal" value="${esc(o.target)}" placeholder="Ex: 85"></label>
        <label class="f"><span>Data</span><input class="input" type="date" name="date" value="${esc(o.date || todayISO())}" ${dateAttrs()}></label>
        <div class="grow"></div>
        <div class="grid2 mt-12"><button type="button" class="btn ghost" data-action="onb-back">Voltar</button><button class="btn">Continuar</button></div>
      </form>
    </section>`;
  }
  return `<section class="onb">${steps}
    <h1>Medidas iniciais</h1>
    <p class="muted">Em centímetros. Elas são a base de 50% do rank de cada músculo — quanto mais você preencher, mais justo fica.</p>
    <form class="mt-12" data-form="onb2">
      ${measureInputs(o.measures)}
      <div class="grid2 mt-12"><button type="button" class="btn ghost" data-action="onb-back">Voltar</button><button class="btn">Começar</button></div>
    </form>
  </section>`;
}
function measureInputs(vals = {}) {
  return `<div class="grid2">${MEASURES.map((m) => `
    <label class="f mb-0"><span>${m.name}</span><input class="input" name="m_${m.id}" inputmode="decimal" placeholder="cm" value="${vals[m.id] ? esc(String(vals[m.id]).replace('.', ',')) : ''}"></label>
    `).join('')}</div><p class="hint" style="margin-top:8px">Braço: bíceps contraído · Cintura: altura do umbigo · Coxa e panturrilha: parte mais grossa.</p>`;
}
function readMeasures(form) {
  const out = {};
  for (const m of MEASURES) { const v = toNum(form.elements['m_' + m.id]?.value); if (v > 0) out[m.id] = v; }
  return out;
}

/* ---- ranks */
function renderRanks() {
  const sc = S.scores, op = sc.overallProg;
  const ranked = sc.list.slice().sort((a, b) => b.idx - a.idx || b.total - a.total);
  return `
    <section class="card">
      <div class="overall">
        ${emblem(op.i, 76, op.div)}
        <div style="flex:1;min-width:0">
          <div class="up">Rank geral</div>
          <div class="rn" style="color:${RANKS[op.i].color}">${RANKS[op.i].name} ${op.div}</div>
          <div class="bar" style="--c:${RANKS[op.i].color}"><i style="width:${Math.round(op.frac * 100)}%"></i></div>
          <div class="small muted">${op.i < 6 ? `${num(op.toNext, 1)} pts para ${RANKS[op.i + 1].name}` : 'Rank máximo atingido'} · ${num(sc.overall, 1)} pts</div>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-h"><h3>Mapa muscular</h3>
        <div class="seg" style="width:164px;flex:none">
          <button class="${S.view === 'front' ? 'on' : ''}" data-action="view" data-view="front">Frente</button>
          <button class="${S.view === 'back' ? 'on' : ''}" data-action="view" data-view="back">Costas</button>
        </div>
      </div>
      <div class="body-wrap">${bodyCanvas(S.view)}</div>
      <div class="body-label">Toque em um músculo para ver os detalhes</div>
      <div class="legend mt-12">${RANKS.map((r) => `<span style="--c:${r.color}"><i></i>${r.name}</span>`).join('')}</div>
    </section>

    <h3 class="section-t">Seus músculos</h3>
    <section class="card">
      ${ranked.map((x) => muscleRow(x)).join('')}
    </section>
    <p class="small dim" style="padding:0 6px">Rank = 50% força (aumento de carga desde o 1º registro) + 50% medidas (aumento da medida ligada ao músculo${'; abdômen conta redução da cintura'}).</p>`;
}
function muscleRow(x) {
  const r = RANKS[x.idx];
  const next = RANKS[x.idx + 1];
  const pct = x.manual ? 100 : Math.round(x.prog.frac * 100);
  const sub = x.manual ? 'Definido manualmente (admin)'
    : next ? `${num(x.prog.toNext, 1)} pts para ${next.name}` : 'Rank máximo';
  const detail = isAdmin() ? `F ${num(x.F / 2, 1)} + M ${num(x.M / 2, 1)}` : `${num(x.total, 1)} pts`;
  return `<button class="mrow" data-action="muscle" data-m="${x.m.id}" style="--c:${r.color}">
    ${emblem(x.idx, 40)}
    <div class="mi">
      <div class="mt"><span class="mn">${x.m.name}</span><span class="mr">${rankLabel(x)}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="ms"><span>${sub}</span><span>${detail}</span></div>
    </div></button>`;
}

function muscleSheet(id) {
  const x = S.scores.map[id];
  const r = RANKS[x.idx], next = RANKS[x.idx + 1];
  const auto = RANKS[x.prog.i];
  // evolução do rank ao longo do tempo
  const dates = [...S.data.workouts.map((w) => w.date), ...S.data.bodylogs.map((b) => b.date)].sort();
  let evo = '';
  if (dates.length > 1 && dates[0] !== dates[dates.length - 1]) {
    const t0 = tsOf(dates[0]), t1 = tsOf(dates[dates.length - 1]), N = 18;
    const pts = [];
    for (let k = 0; k <= N; k++) {
      const iso = isoOf(new Date(t0 + (t1 - t0) * k / N));
      pts.push({ t: tsOf(iso), v: scoreMuscle(sliceData(S.data, iso), x.m, true).total });
    }
    const maxV = Math.max(100, ...pts.map((p) => p.v + 8));
    evo = `<h3 class="section-t" style="margin-left:0">Evolução</h3>
      ${lineChart(pts, { h: 170, color: auto.color, minY: 0, maxY: maxV, dec: 0,
        bands: RANKS.map((rk, i) => ({ from: rk.min, to: RANKS[i + 1]?.min ?? 999, color: rk.color, label: rk.name })) })}`;
  }
  const meas = x.me.items.length
    ? x.me.items.map((i) => `<div class="ex-row"><span>${MEA[i.id].name}${x.m.invert ? ' <span class="dim">(redução conta)</span>' : ''}</span><span>${num(i.base)} → <b>${num(i.cur)}</b> cm <span class="${i.pct >= 0 ? 'pos' : 'neg'}">${sgn(i.pct)}%</span></span></div>`).join('')
    : `<div class="empty" style="padding:12px">Registre a medida de ${x.m.measures.map((k) => MEA[k].name.toLowerCase()).join(' / ')} para pontuar.</div>`;
  const exs = x.s.ex.length
    ? x.s.ex.map((e) => `<div class="ex-row"><span>${esc(e.name)} <span class="dim">· ${e.n} reg.</span></span><span>${num(e.first)} → <b>${num(e.best)}</b> ${e.unit} <span class="${e.pct >= 0 ? 'pos' : 'neg'}">${sgn(e.pct, 0)}%</span></span></div>`).join('')
    : `<div class="empty" style="padding:12px">Nenhum treino de ${x.m.name.toLowerCase()} registrado.</div>`;

  const adminBlock = isAdmin() ? `
    <section class="card" style="background:#1a160b;border-color:#3b2f10">
      <div class="up" style="color:var(--warn)">Admin · pontos em detalhe</div>
      <table class="mt mt-12">
        <tr><th>Critério</th><th>Variação</th><th>Pontos</th><th>Peso 50%</th></tr>
        <tr><td>Força</td><td>${sgn(x.s.pct)}%</td><td>${num(x.F)}</td><td><b>${num(x.F / 2)}</b></td></tr>
        <tr><td>Medidas</td><td>${sgn(x.me.pct)}%</td><td>${num(x.M)}</td><td><b>${num(x.M / 2)}</b></td></tr>
        <tr><td><b>Total</b></td><td></td><td></td><td><b style="color:${auto.color}">${num(x.total)}</b></td></tr>
      </table>
      <p class="small muted mt-12">Força: 1 pt por % de aumento · Medidas: 5 pts por % · cada critério limitado a ${CAP}. Rank automático: <b style="color:${auto.color}">${auto.name} ${x.prog.div}</b>.</p>
      <div class="up mt-12" style="color:var(--warn);margin-bottom:8px">Definir rank manualmente</div>
      <div class="chips">
        <button class="chip ${!x.manual ? 'on' : ''}" data-action="override" data-m="${id}" data-r="-1">Automático</button>
        ${RANKS.map((rk, i) => `<button class="chip ${x.manual && x.idx === i ? 'on' : ''}" style="--c:${rk.color}" data-action="override" data-m="${id}" data-r="${i}"><i></i>${rk.name}</button>`).join('')}
      </div>
    </section>` : '';

  openSheet(`
    <div class="row" style="gap:14px;margin-bottom:14px">
      ${emblem(x.idx, 64, x.manual ? '' : x.prog.div)}
      <div style="flex:1"><h2>${x.m.name}</h2><span class="pill" style="--c:${r.color}">${rankLabel(x)}${x.manual ? ' · manual' : ''}</span></div>
      <button class="icon-btn" data-action="close-sheet" aria-label="Fechar">${ICON.x}</button>
    </div>
    <div class="body-mini">${bodyCanvas(viewOf(id), id)}</div>
    ${!x.manual ? `<div class="bar" style="--c:${r.color}"><i style="width:${Math.round(x.prog.frac * 100)}%"></i></div>
    <div class="small muted">${next ? `${num(x.prog.toNext)} pts para <b style="color:${next.color}">${next.name}</b>` : 'Rank máximo!'} · ${num(x.total)} pts</div>` : ''}
    <div class="grid2 mt-12">
      <div class="stat"><div class="l">💪 Força (50%)</div><div class="v ${x.s.pct >= 0 ? '' : 'neg'}">${sgn(x.s.pct, 1)}%</div><div class="l">${x.s.ex.length} exercício(s)</div></div>
      <div class="stat"><div class="l">📏 Medidas (50%)</div><div class="v">${sgn(x.me.pct, 1)}%</div><div class="l">${x.m.measures.map((k) => MEA[k].name).join(' + ')}</div></div>
    </div>
    ${adminBlock ? '<div style="height:14px"></div>' + adminBlock : ''}
    ${evo}
    <h3 class="section-t" style="margin-left:0">Exercícios (1º registro → melhor carga)</h3>
    <div>${exs}</div>
    <h3 class="section-t" style="margin-left:0">Medidas (base → atual)</h3>
    <div>${meas}</div>
  `);
}

/* ---- treino */
function renderTreino() {
  const f = S.form;
  const groups = {};
  const sorted = S.data.workouts.slice().sort((a, b) => byDate(b, a) || (b.ts || 0) - (a.ts || 0));
  for (const w of sorted) (groups[w.date] ||= []).push(w);
  const days = Object.keys(groups);
  const shown = days.slice(0, S.histLimit);
  return `
    <section class="card">
      <div class="card-h"><h3>Registrar treino</h3>${isAdmin() ? '<span class="pill" style="--c:#f5b942">qualquer data</span>' : ''}</div>
      <form data-form="workout" autocomplete="off">
        <div class="up" style="margin-bottom:8px">Músculo</div>
        <div class="chips" id="muscleChips" style="margin-bottom:14px">
          ${MUSCLES.map((m) => `<button type="button" class="chip ${f.muscle === m.id ? 'on' : ''}" data-action="pick-muscle" data-m="${m.id}" style="--c:${RANKS[S.scores.map[m.id].idx].color}"><i></i>${m.name}</button>`).join('')}
        </div>
        <label class="f"><span>Exercício</span><input class="input" name="exercise" list="exList" required value="${esc(f.exercise)}" placeholder="Ex: ${esc(EXERCISES[f.muscle][0])}"></label>
        <datalist id="exList">${exerciseOptions(f.muscle)}</datalist>
        <div class="grid3">
          <label class="f"><span>Séries</span><input class="input" name="sets" inputmode="numeric" required value="${esc(f.sets)}"></label>
          <label class="f"><span>Reps</span><input class="input" name="reps" inputmode="numeric" required value="${esc(f.reps)}"></label>
          <label class="f"><span>Carga (kg)</span><input class="input" name="load" inputmode="decimal" value="${esc(f.load)}" placeholder="0"></label>
        </div>
        <label class="f"><span>Data</span><input class="input" type="date" name="date" required value="${esc(f.date || todayISO())}" ${dateAttrs()}></label>
        <div id="lastHint" class="hint">${lastHint(f.muscle, f.exercise)}</div>
        <button class="btn">${ICON.plus} Adicionar ao treino</button>
      </form>
    </section>
    <h3 class="section-t">Histórico</h3>
    ${days.length ? shown.map((d) => {
      const items = groups[d];
      const muscles = [...new Set(items.map((w) => MUS[w.muscle]?.name || w.muscle))].join(' · ');
      return `<div class="day-h"><b>${fmtDay(d)}</b><span class="small muted">${esc(muscles)}</span></div>
        ${items.map((w) => {
          const c = RANKS[S.scores.map[w.muscle]?.idx ?? 0].color;
          return `<div class="item"><span style="width:6px;align-self:stretch;border-radius:4px;background:${c};box-shadow:0 0 8px ${c}"></span>
            <div class="it"><b>${esc(w.exercise)}</b><span>${esc(MUS[w.muscle]?.name || w.muscle)}</span></div>
            <div class="iv">${+w.load ? num(+w.load) + ' kg' : 'Peso corporal'}<small>${w.sets} × ${w.reps}</small></div>
            <button class="del" data-action="del-workout" data-id="${w.id}" aria-label="Apagar">${ICON.trash}</button></div>`;
        }).join('')}`;
    }).join('') + (days.length > S.histLimit ? `<button class="btn ghost mt-12" data-action="more-hist">Ver mais</button>` : '')
    : `<div class="card empty">Nenhum treino ainda. Registre o primeiro acima 💪</div>`}`;
}
function exerciseOptions(muscle) {
  const used = S.data.workouts.filter((w) => w.muscle === muscle).map((w) => String(w.exercise).trim());
  const all = [...new Set([...used, ...EXERCISES[muscle]])];
  return all.map((e) => `<option value="${esc(e)}"></option>`).join('');
}
function lastHint(muscle, exercise) {
  const k = String(exercise || '').trim().toLowerCase();
  if (!k) return '';
  const arr = S.data.workouts.filter((w) => w.muscle === muscle && String(w.exercise).trim().toLowerCase() === k).sort(byDate);
  if (!arr.length) return 'Primeiro registro deste exercício — ele vira a base de força.';
  const last = arr[arr.length - 1], first = arr[0];
  return `Último: ${+last.load ? num(+last.load) + ' kg' : 'peso corporal'} · ${last.sets}×${last.reps} em ${fmtDate(last.date)} · Base: ${+first.load ? num(+first.load) + ' kg' : first.reps + ' reps'}`;
}

/* ---- corpo */
function renderCorpo() {
  const p = S.data.profile, g = GOALS[p.goal];
  const logs = S.data.bodylogs.filter((b) => +b.weight > 0).sort(byDate);
  const base = +p.baseline?.weight || (logs[0] ? +logs[0].weight : 0);
  const cur = logs.length ? +logs[logs.length - 1].weight : base;
  const diff = cur - base;
  const good = p.goal === 'ganhar' ? diff >= 0 : p.goal === 'perder' ? diff <= 0 : Math.abs(diff) <= base * 0.015;
  const ranges = { '1m': 31, '3m': 92, '6m': 183, '1a': 366, all: 0 };
  const lastDate = logs.length ? logs[logs.length - 1].date : todayISO();
  const cut = ranges[S.range] ? addDays(lastDate, -ranges[S.range]) : '';
  const pts = logs.filter((l) => !cut || l.date >= cut).map((l) => ({ t: tsOf(l.date), v: +l.weight }));
  const hlines = [];
  if (+p.targetWeight > 0) hlines.push({ v: +p.targetWeight, color: '#34d399', label: `Meta ${num(+p.targetWeight)} kg` });
  if (base) hlines.push({ v: base, color: '#5d6174', label: 'Início' });
  const band = p.goal === 'manter' && base ? [base * 0.985, base * 1.015] : null;
  const goalTxt = p.goal === 'manter' ? 'Faixa verde: ±1,5% do peso inicial' : p.goal === 'ganhar' ? 'Objetivo: linha subindo ↗' : 'Objetivo: linha descendo ↘';
  const toTarget = +p.targetWeight > 0 ? +p.targetWeight - cur : null;

  // tabela de medidas
  const mLogs = S.data.bodylogs.slice().sort(byDate);
  const mRows = MEASURES.map((m) => {
    const withV = mLogs.filter((l) => +l.measures?.[m.id] > 0);
    const b = +p.baseline?.measures?.[m.id] || (withV[0] ? +withV[0].measures[m.id] : 0);
    const c = withV.length ? +withV[withV.length - 1].measures[m.id] : b;
    if (!b) return `<tr><td>${m.name}</td><td class="dim">—</td><td class="dim">—</td><td class="dim">—</td></tr>`;
    const pc = (c - b) / b * 100;
    return `<tr><td>${m.name}</td><td>${num(b)}</td><td><b>${num(c)}</b></td><td class="${pc > 0 ? 'pos' : pc < 0 ? 'neg' : ''}">${sgn(pc)}%</td></tr>`;
  }).join('');

  const hist = S.data.bodylogs.slice().sort((a, b) => byDate(b, a));
  return `
    <section class="card">
      <div class="card-h"><h3>Peso corporal</h3><span class="goal-badge">${g.icon} ${g.name}</span></div>
      <div class="grid3" style="margin-bottom:14px">
        <div class="stat"><div class="l">Inicial</div><div class="v">${num(base)}</div></div>
        <div class="stat"><div class="l">Atual</div><div class="v">${num(cur)}</div></div>
        <div class="stat"><div class="l">Variação</div><div class="v ${good ? 'pos' : 'neg'}">${sgn(diff)}</div></div>
      </div>
      <div class="seg" style="margin-bottom:12px">${Object.keys(ranges).map((k) => `<button class="${S.range === k ? 'on' : ''}" data-action="range" data-range="${k}">${k === 'all' ? 'Tudo' : k.toUpperCase()}</button>`).join('')}</div>
      ${lineChart(pts, { h: 200, color: '#fd5d02', hlines, band })}
      <div class="small muted mt-6">${goalTxt}${toTarget != null ? ` · faltam <b style="color:var(--text)">${sgn(toTarget)} kg</b> para a meta` : ''}</div>
    </section>

    <section class="card">
      <div class="card-h"><h3>Registrar peso e medidas</h3>${isAdmin() ? '<span class="pill" style="--c:#f5b942">qualquer data</span>' : ''}</div>
      <form data-form="body" autocomplete="off">
        <div class="grid2">
          <label class="f"><span>Peso (kg)</span><input class="input" name="weight" inputmode="decimal" placeholder="${num(cur)}"></label>
          <label class="f"><span>Data</span><input class="input" type="date" name="date" required value="${todayISO()}" ${dateAttrs()}></label>
        </div>
        <details class="more"><summary>+ Medidas (cm)</summary><div class="mt-12">${measureInputs()}</div></details>
        <button class="btn">${ICON.plus} Salvar registro</button>
      </form>
    </section>

    <section class="card">
      <div class="card-h"><h3>Medidas</h3><span class="small muted">cm</span></div>
      <table class="mt"><tr><th>Medida</th><th>Base</th><th>Atual</th><th>Δ</th></tr>${mRows}</table>
    </section>

    <h3 class="section-t">Registros</h3>
    ${hist.length ? hist.slice(0, S.bodyLimit).map((b) => {
      const ms = Object.entries(b.measures || {}).filter(([, v]) => +v > 0).map(([k, v]) => `${MEA[k]?.name || k} ${num(+v)}`).join(' · ');
      return `<div class="item"><div class="it"><b>${fmtDay(b.date)}${b.baseline ? ' <span class="pill" style="--c:#fd5d02;margin-left:4px">base</span>' : ''}</b><span>${esc(ms || 'Sem medidas')}</span></div>
        <div class="iv">${+b.weight ? num(+b.weight) + ' kg' : '—'}</div>
        <button class="del" data-action="del-body" data-id="${b.id}" aria-label="Apagar">${ICON.trash}</button></div>`;
    }).join('') + (hist.length > S.bodyLimit ? `<button class="btn ghost mt-12" data-action="more-body">Ver mais</button>` : '')
    : '<div class="card empty">Sem registros.</div>'}`;
}

/* ---- perfil */
function renderPerfil() {
  const p = S.data.profile;
  const baseM = p.baseline?.measures || {};
  const nW = S.data.workouts.length, nB = S.data.bodylogs.length;
  return `
    <section class="card">
      <h3 style="margin-bottom:12px">Objetivo</h3>
      ${Object.entries(GOALS).map(([k, g]) => `
        <button class="goal-opt ${p.goal === k ? 'on' : ''}" data-action="set-goal" data-goal="${k}">
          <span class="gi">${g.icon}</span><span><b>${g.name}</b><span>${g.desc}</span></span>
        </button>`).join('')}
      <form data-form="target" class="row mt-6" autocomplete="off">
        <label class="f mb-0" style="flex:1"><span>Peso meta (kg)</span><input class="input" name="target" inputmode="decimal" value="${+p.targetWeight > 0 ? num(+p.targetWeight) : ''}" placeholder="opcional"></label>
        <button class="btn sm" style="margin-top:20px;height:48px">Salvar</button>
      </form>
    </section>

    <section class="card">
      <div class="card-h"><h3>Base dos ranks</h3><button class="btn sm ghost" data-action="edit-base">Editar</button></div>
      <div class="small muted" style="margin-bottom:10px">Desde ${p.baseline?.date ? fmtDate(p.baseline.date) : '—'} · peso ${p.baseline?.weight ? num(+p.baseline.weight) + ' kg' : '—'}</div>
      <div class="chips">${MEASURES.map((m) => `<span class="chip" style="cursor:default">${m.name} <b style="color:var(--text)">${baseM[m.id] ? num(+baseM[m.id]) : '—'}</b></span>`).join('')}</div>
    </section>

    <section class="card">
      <h3>Backup</h3>
      <p class="small muted">Seus dados ficam só neste aparelho. Exporte um arquivo JSON de vez em quando para não perder nada.${isAdmin() ? ' <b style="color:var(--warn)">No modo admin, o backup é dos dados de teste.</b>' : ''}</p>
      <div class="small dim" style="margin-bottom:12px">${nW} treinos · ${nB} registros corporais</div>
      <div class="grid2">
        <button class="btn ghost" data-action="export">${ICON.down} Exportar</button>
        <button class="btn ghost" data-action="import">${ICON.upl} Importar</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    </section>

    ${isAdmin() ? `
    <section class="card" style="background:#1a160b;border-color:#3b2f10">
      <div class="card-h"><h3 style="color:var(--warn)">Painel admin</h3>${ICON.shield.replace('<svg', '<svg style="color:#f5b942"')}</div>
      <p class="small muted">Gera um histórico falso de treinos, peso e medidas terminando hoje. Substitui os dados de teste atuais — seus dados reais não são tocados.</p>
      <div class="grid3" style="margin-bottom:12px">
        ${[3, 6, 12].map((n) => `<button class="btn warn sm" style="width:100%" data-action="gen" data-months="${n}">${n} meses</button>`).join('')}
      </div>
      <button class="btn ghost" data-action="clear-overrides" style="margin-bottom:10px">Voltar todos os ranks para automático</button>
      <button class="btn danger" data-action="reset-admin">Resetar dados de teste</button>
      <div style="height:10px"></div>
      <button class="btn ghost" data-action="admin-logout">Sair do modo admin</button>
    </section>` : `
    <section class="card">
      <h3>Modo admin</h3>
      <p class="small muted">Ambiente de teste separado: gerar históricos, definir ranks e registrar com qualquer data, sem mexer nos seus registros.</p>
      <button class="btn ghost" data-action="admin-login">${ICON.shield} Entrar como admin</button>
    </section>
    <section class="card">
      <h3>Zona de perigo</h3>
      <p class="small muted">Apaga todos os seus registros deste aparelho. Exporte um backup antes.</p>
      <button class="btn danger" data-action="wipe-real">Apagar meus dados</button>
    </section>`}
    <p class="small dim" style="text-align:center">Liftz · funciona offline · dados salvos localmente</p>`;
}

/* ---------------------------------------------------------------- gerador (admin) */
function generateHistory(months) {
  const goal = S.data.profile?.goal || 'ganhar';
  const end = todayISO();
  const totalDays = Math.round(months * 30.44);
  const start = addDays(end, -totalDays);
  const R = Math.random;
  const noise = (a) => (R() * 2 - 1) * a;
  const talent = Object.fromEntries(MUSCLES.map((m) => [m.id, 0.55 + R() * 0.9]));
  const baseW = 72 + Math.round(R() * 14);
  const baseM = { ombros: 110 + noise(4), peito: 97 + noise(4), cintura: goal === 'perder' ? 92 + noise(3) : 82 + noise(3), quadril: 96 + noise(3), braco: 34 + noise(1.5), coxa: 55 + noise(2), panturrilha: 37 + noise(1) };
  for (const k in baseM) baseM[k] = Math.round(baseM[k] * 10) / 10;
  const wRate = goal === 'ganhar' ? 0.035 : goal === 'perder' ? -0.055 : 0;
  // crescimento das medidas (cm/mês, em média) e músculo de referência para o "talento"
  const mRate = {
    ombros: [0.55, 'ombros'], peito: [0.5, 'peito'], braco: [0.28, 'biceps'], coxa: [0.42, 'quadriceps'],
    panturrilha: [0.16, 'panturrilha'], quadril: [0.22, 'gluteos'],
    cintura: [goal === 'ganhar' ? 0.12 : goal === 'perder' ? -0.9 : -0.25, 'abdomen'],
  };
  const goalMul = goal === 'perder' ? 0.45 : goal === 'manter' ? 0.75 : 1;

  const bodylogs = [];
  const baseline = { date: start, weight: baseW, measures: { ...baseM } };
  bodylogs.push({ id: uid(), date: start, weight: baseW, measures: { ...baseM }, baseline: true });
  for (let d = 7; d <= totalDays; d += 7) {
    const date = addDays(start, d);
    const mo = d / 30.44;
    const w = baseW + wRate * d * (1 - d / (totalDays * 4)) + noise(0.45);
    const entry = { id: uid(), date, weight: Math.round(w * 10) / 10, measures: {} };
    if (d % 14 === 0) {
      for (const k in baseM) {
        const [rate, ref] = mRate[k];
        const t = rate < 0 ? 1 : talent[ref] * goalMul;
        const v = baseM[k] + rate * t * Math.pow(mo, 0.85) + noise(0.25);
        entry.measures[k] = Math.round(v * 10) / 10;
      }
    }
    bodylogs.push(entry);
  }

  const PLAN = {
    A: [['peito', 'Supino reto', 40, 2.5], ['peito', 'Supino inclinado', 16, 2], ['ombros', 'Desenvolvimento', 14, 2], ['ombros', 'Elevação lateral', 7, 1], ['triceps', 'Tríceps pulley', 20, 2.5]],
    B: [['costas', 'Puxada frontal', 45, 2.5], ['costas', 'Remada curvada', 35, 2.5], ['biceps', 'Rosca direta', 20, 2], ['biceps', 'Rosca martelo', 10, 1], ['abdomen', 'Abdominal na máquina', 25, 2.5]],
    C: [['quadriceps', 'Agachamento', 50, 2.5], ['quadriceps', 'Leg press', 120, 5], ['posterior', 'Mesa flexora', 30, 2.5], ['posterior', 'Stiff', 40, 2.5], ['gluteos', 'Elevação pélvica', 60, 5], ['panturrilha', 'Panturrilha em pé', 50, 5]],
  };
  const workouts = [];
  const cycle = ['A', 'B', 'C'];
  let ci = 0;
  for (let d = 0; d <= totalDays; d++) {
    const date = addDays(start, d);
    const wd = new Date(date + 'T12:00:00').getDay(); // 0 dom
    const trains = [1, 2, 4, 5].includes(wd) || (wd === 3 && R() < 0.5) || (wd === 6 && R() < 0.3);
    if (!trains || R() < 0.08) continue; // às vezes falta
    const day = PLAN[cycle[ci++ % 3]];
    for (const [muscle, exercise, startLoad, step] of day) {
      const gain = talent[muscle] * (1 - Math.exp(-d / 170));
      let load = startLoad * (1 + gain) - (R() < 0.15 ? step : 0);
      load = Math.max(step, Math.round(load / step) * step);
      if (d === 0) load = startLoad;
      workouts.push({ id: uid(), date, muscle, exercise, sets: 3 + (R() < 0.4 ? 1 : 0), reps: 8 + Math.floor(R() * 5), load, ts: d });
    }
  }
  const lastW = bodylogs[bodylogs.length - 1].weight;
  S.data = {
    version: 1,
    profile: { goal, createdAt: start, baseline, targetWeight: Math.round(goal === 'ganhar' ? baseW + 8 : goal === 'perder' ? baseW - 10 : baseW) },
    workouts, bodylogs, overrides: {},
  };
  save();
  return { workouts: workouts.length, bodylogs: bodylogs.length, lastW };
}

/* ---------------------------------------------------------------- ações */
const ACTIONS = {
  'tab': (el) => { S.tab = el.dataset.tab; render(); window.scrollTo(0, 0); },
  'view': (el) => { S.view = el.dataset.view; render(); },
  'range': (el) => { S.range = el.dataset.range; render(); },
  'muscle': (el) => muscleSheet(el.dataset.m),
  'body-hit': (el, e) => bodyHit(el, e),
  'close-sheet': () => closeSheet(),
  'more-hist': () => { S.histLimit += 12; render(); },
  'more-body': () => { S.bodyLimit += 15; render(); },

  'onb-goal': (el) => { S.onb.goal = el.dataset.goal; render(); },
  'onb-next': () => { if (S.onb.goal) { S.onb.step = 1; render(); } },
  'onb-back': () => {
    const f = $('form[data-form]');
    if (f && S.onb.step === 2) S.onb.measures = readMeasures(f);
    if (f && S.onb.step === 1) { S.onb.weight = f.weight.value; S.onb.target = f.target.value; S.onb.date = f.date.value; }
    S.onb.step = Math.max(0, S.onb.step - 1); render();
  },

  'pick-muscle': (el) => {
    S.form.muscle = el.dataset.m;
    document.querySelectorAll('#muscleChips .chip').forEach((c) => c.classList.toggle('on', c === el));
    $('#exList').innerHTML = exerciseOptions(S.form.muscle);
    const ex = $('form[data-form="workout"]').exercise;
    ex.placeholder = 'Ex: ' + EXERCISES[S.form.muscle][0];
    $('#lastHint').textContent = lastHint(S.form.muscle, ex.value);
  },
  'del-workout': (el) => {
    if (!confirm('Apagar este registro de treino?')) return;
    S.data.workouts = S.data.workouts.filter((w) => w.id !== el.dataset.id); save(); render(); toast('Registro apagado');
  },
  'del-body': (el) => {
    if (!confirm('Apagar este registro de peso/medidas?')) return;
    S.data.bodylogs = S.data.bodylogs.filter((b) => b.id !== el.dataset.id); save(); render(); toast('Registro apagado');
  },

  'set-goal': (el) => { S.data.profile.goal = el.dataset.goal; save(); render(); toast('Objetivo: ' + GOALS[el.dataset.goal].name); },
  'edit-base': () => {
    const p = S.data.profile;
    openSheet(`<div class="card-h"><h2>Base dos ranks</h2><button class="icon-btn" data-action="close-sheet">${ICON.x}</button></div>
      <p class="small muted">As medidas base são o ponto zero do critério "medidas". Alterar recalcula todos os ranks.</p>
      <form data-form="base" autocomplete="off">
        <div class="grid2">
          <label class="f"><span>Peso inicial (kg)</span><input class="input" name="weight" inputmode="decimal" value="${p.baseline?.weight ? num(+p.baseline.weight) : ''}"></label>
          <label class="f"><span>Data</span><input class="input" type="date" name="date" value="${p.baseline?.date || todayISO()}" ${dateAttrs()}></label>
        </div>
        ${measureInputs(p.baseline?.measures)}
        <button class="btn mt-12">Salvar base</button>
      </form>`);
  },
  'export': () => {
    const payload = { app: 'liftz', mode: S.mode, exportedAt: new Date().toISOString(), ...S.data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `liftz-backup${isAdmin() ? '-teste' : ''}-${todayISO()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup exportado');
  },
  'import': () => $('#importFile').click(),

  'admin-login': () => {
    openSheet(`<div class="card-h"><h2>Login admin</h2><button class="icon-btn" data-action="close-sheet">${ICON.x}</button></div>
      <p class="small muted">Modo de teste com dados separados. Seus registros reais ficam intactos.</p>
      <form data-form="login" autocomplete="off">
        <label class="f"><span>Usuário</span><input class="input" name="user" autocapitalize="characters" autocomplete="off" required></label>
        <label class="f"><span>Senha</span><input class="input" name="pass" type="password" inputmode="numeric" autocomplete="off" required></label>
        <div id="loginErr" class="small" style="color:var(--danger);min-height:18px;margin-bottom:8px"></div>
        <button class="btn">Entrar</button>
      </form>`);
    setTimeout(() => $('#sheet input[name="user"]')?.focus(), 300);
  },
  'admin-logout': () => {
    closeSheet(true);
    S.mode = 'real'; lsSet(KEYS.mode, 'real'); S.data = loadData('real'); S.tab = 'ranks';
    S.onb = { step: 0, goal: null, weight: '', target: '', date: '', measures: {} };
    render(); toast('Modo normal');
  },
  'gen': (el) => {
    const n = +el.dataset.months;
    if (S.data.profile && (S.data.workouts.length || S.data.bodylogs.length > 1) && !confirm(`Gerar ${n} meses de histórico? Os dados de teste atuais serão substituídos.`)) return;
    if (!S.data.profile) S.data.profile = { goal: S.onb.goal || 'ganhar' };
    const r = generateHistory(n);
    S.tab = 'ranks'; render(); window.scrollTo(0, 0);
    toast(`${n} meses gerados: ${r.workouts} séries, ${r.bodylogs} pesagens`);
  },
  'override': (el) => {
    const id = el.dataset.m, r = +el.dataset.r;
    if (r < 0) delete S.data.overrides[id]; else S.data.overrides[id] = r;
    save(); render(); muscleSheetRefresh(id);
  },
  'clear-overrides': () => { S.data.overrides = {}; save(); render(); toast('Ranks em modo automático'); },
  'reset-admin': () => {
    if (!confirm('Resetar todos os dados de teste? (Seus dados reais não são afetados.)')) return;
    lsDel(KEYS.admin); S.data = loadData('admin');
    S.onb = { step: 0, goal: null, weight: '', target: '', date: '', measures: {} };
    S.tab = 'ranks'; render(); toast('Dados de teste resetados');
  },
  'wipe-real': () => {
    if (!confirm('Apagar TODOS os seus treinos, pesos e medidas deste aparelho? Isso não pode ser desfeito.')) return;
    if (!confirm('Tem certeza mesmo? Exportou o backup?')) return;
    lsDel(KEYS.real); S.data = loadData('real');
    S.onb = { step: 0, goal: null, weight: '', target: '', date: '', measures: {} };
    render(); toast('Dados apagados');
  },
};
function muscleSheetRefresh(id) {
  const sh = $('#sheet .sheet'); const top = sh ? sh.scrollTop : 0;
  closeSheet(true); muscleSheet(id);
  const w = $('#sheet'); w.classList.add('open');
  const s2 = $('#sheet .sheet'); s2.style.transition = 'none'; s2.scrollTop = top;
  requestAnimationFrame(() => { s2.style.transition = ''; });
}

const FORMS = {
  onb1: (f) => {
    const w = toNum(f.weight.value);
    if (!(w > 20 && w < 400)) return toast('Informe um peso válido', true);
    S.onb.weight = f.weight.value; S.onb.target = f.target.value; S.onb.date = f.date.value || todayISO();
    S.onb.step = 2; render();
  },
  onb2: (f) => {
    const o = S.onb, measures = readMeasures(f);
    const date = o.date || todayISO(), weight = toNum(o.weight), target = toNum(o.target);
    S.data = {
      version: 1,
      profile: { goal: o.goal, createdAt: todayISO(), targetWeight: target > 0 ? target : null, baseline: { date, weight, measures } },
      workouts: [], bodylogs: [{ id: uid(), date, weight, measures, baseline: true }], overrides: {},
    };
    save(); S.tab = 'ranks'; render(); window.scrollTo(0, 0);
    toast('Tudo pronto! Bora treinar 💪');
  },
  workout: (f) => {
    const exercise = f.exercise.value.trim();
    const sets = parseInt(f.sets.value, 10), reps = parseInt(f.reps.value, 10);
    const load = f.load.value.trim() ? toNum(f.load.value) : 0;
    const date = f.date.value;
    if (!exercise) return toast('Informe o exercício', true);
    if (!(sets > 0) || !(reps > 0)) return toast('Séries e repetições precisam ser maiores que zero', true);
    if (!(load >= 0)) return toast('Carga inválida', true);
    if (!date) return toast('Informe a data', true);
    if (!isAdmin() && date > todayISO()) return toast('A data não pode ser no futuro', true);
    const before = S.scores.map[S.form.muscle];
    S.data.workouts.push({ id: uid(), date, muscle: S.form.muscle, exercise, sets, reps, load, ts: Date.now() });
    Object.assign(S.form, { exercise, sets: String(sets), reps: String(reps), load: f.load.value, date });
    save();
    const after = scoreMuscle(S.data, MUS[S.form.muscle]);
    render();
    if (!after.manual && after.prog.i > before.prog.i) toast(`🏆 ${MUS[S.form.muscle].name} subiu para ${RANKS[after.prog.i].name}!`);
    else toast(`${exercise} registrado`);
  },
  body: (f) => {
    const weight = f.weight.value.trim() ? toNum(f.weight.value) : 0;
    const measures = readMeasures(f);
    const date = f.date.value;
    if (f.weight.value.trim() && !(weight > 20 && weight < 400)) return toast('Peso inválido', true);
    if (!weight && !Object.keys(measures).length) return toast('Informe o peso ou alguma medida', true);
    if (!isAdmin() && date > todayISO()) return toast('A data não pode ser no futuro', true);
    S.data.bodylogs.push({ id: uid(), date, weight: weight || null, measures });
    save(); render(); toast('Registro salvo');
  },
  target: (f) => {
    const t = toNum(f.target.value);
    S.data.profile.targetWeight = t > 0 ? t : null; save(); render(); toast(t > 0 ? 'Meta salva' : 'Meta removida');
  },
  base: (f) => {
    const p = S.data.profile;
    const weight = toNum(f.weight.value);
    p.baseline = { date: f.date.value || p.baseline?.date || todayISO(), weight: weight > 0 ? weight : p.baseline?.weight, measures: readMeasures(f) };
    save(); closeSheet(); render(); toast('Base atualizada');
  },
  login: (f) => {
    const u = f.user.value.trim().toUpperCase(), p = f.pass.value.trim();
    if (u !== ADMIN_USER || p !== ADMIN_PASS) { $('#loginErr').textContent = 'Usuário ou senha incorretos.'; return; }
    closeSheet(true);
    S.mode = 'admin'; lsSet(KEYS.mode, 'admin'); S.data = loadData('admin'); S.tab = S.data.profile ? 'perfil' : 'ranks';
    S.onb = { step: 0, goal: null, weight: '', target: '', date: '', measures: {} };
    render(); window.scrollTo(0, 0); toast('Modo admin ativado');
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('submit', (e) => {
  const f = e.target; const fn = FORMS[f.dataset.form];
  if (fn) { e.preventDefault(); fn(f); }
});
document.addEventListener('input', (e) => {
  if (e.target.name === 'exercise' && $('#lastHint')) $('#lastHint').textContent = lastHint(S.form.muscle, e.target.value);
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'importFile') return;
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  file.text().then((txt) => {
    let obj;
    try { obj = JSON.parse(txt); } catch { return toast('Arquivo inválido', true); }
    if (!obj || (!Array.isArray(obj.workouts) && !Array.isArray(obj.bodylogs))) return toast('Esse arquivo não é um backup da Liftz', true);
    const d = normalize(obj);
    if (!confirm(`Importar ${d.workouts.length} treinos e ${d.bodylogs.length} registros corporais? Os dados ${isAdmin() ? 'de teste' : ''} atuais serão substituídos.`)) return;
    if (!d.profile) d.profile = S.data.profile;
    S.data = d; save(); render(); toast('Backup importado');
  });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

/* ---------------------------------------------------------------- start */
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

})();
