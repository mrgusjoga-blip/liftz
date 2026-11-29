'use strict';
/* =========================================================================
   LIFTZ — o "Duolingo de academia" (PWA). Tudo salvo localmente (localStorage).
   Seções: utils · domínio · jogo · armazenamento/migração · ranks · motor do jogo
           · Tubão · corpo · gráficos · UI · telas · admin · ações · início
   ========================================================================= */
(() => {

/* ================================================================ utils */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'u-' + uid() + uid());
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isoOf = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const todayISO = () => isoOf(new Date());
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const tsOf = (iso) => new Date(iso + 'T12:00:00').getTime();
const daysBetween = (a, b) => Math.round((tsOf(b) - tsOf(a)) / 86400000);
const dowMon = (iso) => (new Date(iso + 'T12:00:00').getDay() + 6) % 7; // 0 = segunda
const weekOf = (iso) => addDays(iso, -dowMon(iso));                     // chave da semana = segunda-feira
const fmtDate = (iso) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y.slice(2)}`; };
const fmtDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
const num = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('pt-BR', { maximumFractionDigits: d });
const sgn = (v, d = 1) => (v > 0 ? '+' : '') + num(v, d);
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const toNum = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const exKey = (w) => w.muscle + '|' + String(w.exercise).trim().toLowerCase();
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ================================================================ domínio */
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
  { id: 'ombros', name: 'Ombros' }, { id: 'peito', name: 'Peito' }, { id: 'cintura', name: 'Cintura' },
  { id: 'quadril', name: 'Quadril' }, { id: 'braco', name: 'Braço' }, { id: 'coxa', name: 'Coxa' },
  { id: 'panturrilha', name: 'Panturrilha' },
];
const MEA = Object.fromEntries(MEASURES.map((m) => [m.id, m]));

// Rank: 50% força (+1 pt por % de carga) + 50% medidas (+5 pts por % de medida), cada critério até 150.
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
  ganhar: { name: 'Ganhar peso', icon: '📈', desc: 'Hipertrofia e ganho de massa' },
  perder: { name: 'Perder peso', icon: '🔥', desc: 'Definição e queima de gordura' },
  manter: { name: 'Manter peso', icon: '⚖️', desc: 'Força e recomposição corporal' },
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

/* ================================================================ jogo */
const XP = {
  treino: 50,        // primeiro registro do dia (= treino feito)
  serie: 5,          // por série concluída
  serieMax: 10,      // máx. de séries pontuadas por registro
  recorde: 120,      // recorde pessoal (bônus grande)
  medidas: 40,       // registro com medidas
  peso: 15,          // registro só de peso
  semana: 150,       // meta semanal batida…
  semanaPorSeq: 25,  // …+25 por semana de sequência
  semanaMax: 500,
  conquista: 75,
};
// Bônus de sequência: +10% por semana de sequência, até +100%.
const streakMult = (s) => 1 + Math.min(s, 10) * 0.1;
// XP para ir do nível n ao n+1 (curva progressiva).
const levelReq = (n) => 100 + 60 * (n - 1) + 12 * (n - 1) ** 2;
function levelInfo(xp) {
  let n = 1, base = 0;
  while (xp >= base + levelReq(n)) { base += levelReq(n); n++; }
  return { level: n, into: xp - base, need: levelReq(n) };
}
const xpForLevel = (L) => { let s = 0; for (let n = 1; n < L; n++) s += levelReq(n); return s; };
const SHIELD_EVERY = 4, SHIELD_MAX = 2;

const ACH = [
  { id: 'primeiro_treino', name: 'Primeiro treino', desc: 'Registre seu primeiro treino', icon: '🏋️', prog: (c) => [c.sessions, 1] },
  { id: 'treinos_10', name: 'Frequentador', desc: 'Complete 10 treinos', icon: '💪', prog: (c) => [c.sessions, 10] },
  { id: 'treinos_50', name: 'Rato de academia', desc: 'Complete 50 treinos', icon: '🔩', prog: (c) => [c.sessions, 50] },
  { id: 'treinos_100', name: 'Centurião', desc: 'Complete 100 treinos', icon: '🏛️', prog: (c) => [c.sessions, 100] },
  { id: 'seq_4', name: 'Um mês firme', desc: '4 semanas de sequência', icon: '🔥', prog: (c) => [c.bestStreak, 4] },
  { id: 'seq_12', name: 'Trimestre de ferro', desc: '12 semanas de sequência', icon: '⚡', prog: (c) => [c.bestStreak, 12] },
  { id: 'seq_52', name: 'Um ano sem parar', desc: '52 semanas de sequência', icon: '👑', prog: (c) => [c.bestStreak, 52] },
  { id: 'primeiro_recorde', name: 'Primeiro recorde', desc: 'Bata um recorde pessoal', icon: '🏆', prog: (c) => [c.prs, 1] },
  { id: 'recordes_25', name: 'Quebra-recordes', desc: 'Bata 25 recordes pessoais', icon: '📈', prog: (c) => [c.prs, 25] },
  { id: 'musculo_ouro', name: 'Ouro puro', desc: 'Leve um músculo ao Ouro', icon: '🥇', prog: (c) => [c.maxRank >= 3 ? 1 : 0, 1] },
  { id: 'todos_prata', name: 'Corpo de prata', desc: 'Todos os músculos no Prata', icon: '🥈', prog: (c) => [c.atLeastPrata, 10] },
  { id: 'musculo_diamante', name: 'Lapidado', desc: 'Leve um músculo ao Diamante', icon: '💎', prog: (c) => [c.maxRank >= 5 ? 1 : 0, 1] },
  { id: 'corpo_completo', name: 'Corpo completo', desc: 'Treine os 10 grupos musculares na mesma semana', icon: '🦈', prog: (c) => [c.maxGroupsWeek, 10] },
  { id: 'primeira_medida', name: 'Fita métrica', desc: 'Registre suas medidas', icon: '📏', prog: (c) => [c.measureLogs, 1] },
  { id: 'escudo', name: 'Protegido', desc: 'Ganhe seu primeiro escudo', icon: '🛡️', prog: (c) => [c.shieldsEarned, 1] },
  { id: 'nivel_10', name: 'Nível 10', desc: 'Chegue ao nível 10', icon: '⭐', prog: (c) => [c.level, 10] },
];
const ACH_BY = Object.fromEntries(ACH.map((a) => [a.id, a]));

// Situação → expressão do Tubão (as falas vêm de frases-tubao.json)
const SITUATIONS = {
  abrir_app: { expr: 'feliz', label: 'Abrir o app' },
  treino_registrado: { expr: 'feliz', label: 'Treino registrado' },
  medidas_registradas: { expr: 'feliz', label: 'Medidas registradas' },
  voltou: { expr: 'feliz', label: 'Voltou depois de sumir' },
  descanso: { expr: 'feliz', label: 'Dia de descanso' },
  recorde: { expr: 'orgulhoso', label: 'Recorde' },
  subiu_rank: { expr: 'orgulhoso', label: 'Subiu de rank' },
  subiu_nivel: { expr: 'orgulhoso', label: 'Subiu de nível' },
  semana_completa: { expr: 'orgulhoso', label: 'Semana completa' },
  conquista: { expr: 'orgulhoso', label: 'Conquista' },
  musculo_esquecido: { expr: 'provocador', label: 'Músculo esquecido' },
  sequencia_perigo: { expr: 'bravo', label: 'Sequência em perigo' },
  perdeu_sequencia: { expr: 'decepcionado', label: 'Perdeu a sequência' },
  usou_escudo: { expr: 'decepcionado', label: 'Usou escudo' },
};
const POPUP_TYPES = new Set(['recorde', 'subiu_rank', 'subiu_nivel', 'semana_completa', 'conquista', 'perdeu_sequencia', 'usou_escudo']);

/* ================================================================ armazenamento + migração */
const SCHEMA = 2;
const KEYS = { real: 'liftz:data:real', admin: 'liftz:data:admin', mode: 'liftz:mode' };
const ADMIN_USER = 'ADMIN1', ADMIN_PASS = '6767';

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } }

function newGame() {
  return {
    xp: 0,
    xpLog: [],            // histórico: {id, ts, date, week, amount, reason, ref?, pr?} → XP semanal p/ ligas (fase 2)
    weeks: {},            // 'AAAA-MM-DD' (segunda) → {status: complete|shield|failed, days, goal}
    streak: 0, bestStreak: 0,
    shields: 0, shieldsEarned: 0, completedWeeks: 0,
    prs: 0,
    startWeek: null, lastEvaluatedWeek: null,
    achievements: {},     // id → {at}
    achLocked: {},        // bloqueadas manualmente pelo admin
    lastOpen: null,
  };
}

/* Estrutura v2 (pensada para a fase 2: contas, ligas, notificações):
   { version, user:{id,name,createdAt}, profile:{goal,targetWeight,baseline,weeklyGoal},
     workouts:[], bodylogs:[], overrides:{}, game:{…}, meta:{schemaVersion,migratedFrom,updatedAt} } */
function normalize(d) {
  d = d && typeof d === 'object' ? d : {};
  const out = {
    version: SCHEMA,
    user: d.user && d.user.id ? d.user : { id: uuid(), name: '', createdAt: new Date().toISOString() },
    profile: d.profile && d.profile.goal ? d.profile : null,
    workouts: Array.isArray(d.workouts) ? d.workouts.filter((w) => w && w.date && w.muscle && w.exercise) : [],
    bodylogs: Array.isArray(d.bodylogs) ? d.bodylogs.filter((b) => b && b.date) : [],
    overrides: d.overrides && typeof d.overrides === 'object' ? d.overrides : {},
    game: Object.assign(newGame(), d.game && typeof d.game === 'object' ? d.game : {}),
    meta: Object.assign({ schemaVersion: SCHEMA }, d.meta || {}),
  };
  if (out.profile && out.profile.weeklyGoal === undefined) out.profile.weeklyGoal = null;
  return out;
}
// v1 → v2: mantém todos os registros e calcula o XP retroativo dos treinos e medidas já feitos.
// A sequência começa a contar quando o usuário escolhe a meta semanal.
function migrate(raw) {
  const from = (raw && raw.version) || 1;
  const d = normalize(raw);
  if (from < 2) {
    d.meta.migratedFrom = from;
    d.meta.migratedAt = new Date().toISOString();
    if (d.profile) replayGame(d, { weeks: false });
  }
  d.meta.schemaVersion = SCHEMA;
  return d;
}
function loadData(mode) {
  const raw = lsGet(KEYS[mode]);
  if (!raw) return normalize(null);
  let obj;
  try { obj = JSON.parse(raw); } catch { return normalize(null); }
  if (((obj && obj.version) || 1) < SCHEMA) {
    // cópia de segurança dos dados antigos antes de migrar (nunca sobrescrita)
    const bk = KEYS[mode] + ':backup-v' + ((obj && obj.version) || 1);
    if (!lsGet(bk)) lsSet(bk, raw);
    const d = migrate(obj);
    lsSet(KEYS[mode], JSON.stringify(d));
    return d;
  }
  return normalize(obj);
}
function save() {
  S.data.meta.updatedAt = new Date().toISOString();
  if (!lsSet(KEYS[S.mode], JSON.stringify(S.data))) toast('Não foi possível salvar no aparelho', true);
}

/* ================================================================ ranks */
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
    } else {
      first = Math.max(...firstDay.map((w) => +w.reps || 0));
      best = Math.max(first, ...arr.filter((w) => !(+w.load)).map((w) => +w.reps || 0)); unit = 'reps';
    }
    const pct = first > 0 ? (best - first) / first * 100 : 0;
    ex.push({ name: String(arr[0].exercise).trim(), first, best, unit, pct, n: arr.length });
  }
  ex.sort((a, b) => b.pct - a.pct);
  return { pct: ex.length ? ex.reduce((s, e) => s + e.pct, 0) / ex.length : 0, ex };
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
  return { pct: items.length ? items.reduce((s, i) => s + i.pct, 0) / items.length : 0, items };
}
function rankIndex(total) { let i = 0; RANKS.forEach((r, k) => { if (total >= r.min) i = k; }); return i; }
function progressOf(total) {
  const i = rankIndex(total);
  if (i === RANKS.length - 1) return { i, frac: 1, toNext: 0, div: '' };
  const lo = RANKS[i].min, hi = RANKS[i + 1].min, f = (total - lo) / (hi - lo);
  return { i, frac: f, toNext: hi - total, div: ['III', 'II', 'I'][Math.min(2, Math.floor(f * 3))] };
}
function scoreMuscle(data, m, ignoreOverride) {
  const s = strengthFor(data, m.id), me = measureFor(data, m);
  const F = clamp(s.pct * F_SCALE, 0, CAP), M = clamp(me.pct * M_SCALE, 0, CAP);
  const total = (F + M) / 2, prog = progressOf(total);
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
const rankLabel = (sc) => { const r = RANKS[sc.idx]; return sc.manual ? r.name : `${r.name}${sc.prog.div ? ' ' + sc.prog.div : ''}`; };

/* ================================================================ motor do jogo */
function addXp(g, amount, reason, date, extra) {
  amount = Math.round(amount);
  if (!amount) return 0;
  g.xp = Math.max(0, g.xp + amount);
  g.xpLog.push({ id: uid(), ts: Date.now(), date, week: weekOf(date), amount, reason, ...extra });
  return amount;
}
const trainedDaysIn = (d, wk) => { const end = addDays(wk, 6); return new Set(d.workouts.filter((w) => w.date >= wk && w.date <= end).map((w) => w.date)).size; };
const weeklyXp = (g, wk) => g.xpLog.reduce((s, e) => s + (e.week === wk ? e.amount : 0), 0);

function completeWeek(d, wk, days, ev, date) {
  const g = d.game;
  g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); g.completedWeeks++;
  g.weeks[wk] = { status: 'complete', days, goal: d.profile.weeklyGoal };
  const bonus = addXp(g, Math.min(XP.semanaMax, XP.semana + XP.semanaPorSeq * (g.streak - 1)), 'semana', date, { ref: wk });
  let shield = false;
  if (g.completedWeeks % SHIELD_EVERY === 0 && g.shields < SHIELD_MAX) { g.shields++; g.shieldsEarned++; shield = true; }
  ev.push({ type: 'semana_completa', xp: bonus, semanas: g.streak, shield });
}
function failWeek(d, wk, days, ev) {
  const g = d.game;
  if (g.shields > 0) {
    g.shields--; g.weeks[wk] = { status: 'shield', days, goal: d.profile.weeklyGoal };
    ev.push({ type: 'usou_escudo', semanas: g.streak });
  } else {
    const lost = g.streak; g.streak = 0;
    g.weeks[wk] = { status: 'failed', days, goal: d.profile.weeklyGoal };
    if (lost > 0) ev.push({ type: 'perdeu_sequencia', semanas: lost });
  }
}
// Fecha as semanas que já terminaram (antes da semana de `today`).
function evaluatePastWeeks(d, ev, today = todayISO()) {
  const g = d.game, goal = d.profile?.weeklyGoal;
  if (!goal || !g.startWeek) return;
  const cur = weekOf(today);
  let wk = g.lastEvaluatedWeek ? addDays(g.lastEvaluatedWeek, 7) : g.startWeek;
  while (wk < cur) {
    if (!g.weeks[wk]) {
      const days = trainedDaysIn(d, wk);
      if (days >= goal) completeWeek(d, wk, days, ev, addDays(wk, 6)); else failWeek(d, wk, days, ev);
    }
    g.lastEvaluatedWeek = wk;
    wk = addDays(wk, 7);
  }
}
// Semana atual: bateu a meta → já conta na hora.
function checkCurrentWeek(d, ev, today = todayISO(), days) {
  const g = d.game, goal = d.profile?.weeklyGoal, wk = weekOf(today);
  if (!goal || !g.startWeek || wk < g.startWeek || g.weeks[wk]) return;
  const n = days ?? trainedDaysIn(d, wk);
  if (n >= goal) completeWeek(d, wk, n, ev, today);
}

function applyWorkout(d, w, ev, prev, newDay) {
  const g = d.game;
  let pr = false;
  if (prev.length) {
    if (+w.load > 0) { const pm = Math.max(...prev.map((x) => +x.load || 0)); pr = pm > 0 && +w.load > pm; }
    else { const bw = prev.filter((x) => !(+x.load)); if (bw.length) pr = +w.reps > Math.max(...bw.map((x) => +x.reps || 0)); }
  }
  const mult = streakMult(g.streak);
  const base = (newDay ? XP.treino : 0) + XP.serie * Math.min(+w.sets || 0, XP.serieMax) + (pr ? XP.recorde : 0);
  const amt = addXp(g, base * mult, 'treino', w.date, pr ? { ref: w.id, pr: true } : { ref: w.id });
  if (pr) g.prs++;
  ev.push({ type: 'treino_registrado', xp: amt, mult });
  if (pr) ev.push({ type: 'recorde', exercicio: String(w.exercise).trim(), valor: +w.load > 0 ? num(+w.load) + ' kg' : w.reps + ' reps', xp: Math.round(XP.recorde * mult) });
}
function applyBodylog(d, b, ev) {
  const hasM = b.measures && Object.values(b.measures).some((v) => +v > 0);
  const amt = addXp(d.game, hasM ? XP.medidas : XP.peso, hasM ? 'medidas' : 'peso', b.date, { ref: b.id });
  ev.push({ type: 'medidas_registradas', xp: amt });
}

function achContext(d, sc) {
  const g = d.game;
  const byWeek = {};
  for (const w of d.workouts) (byWeek[weekOf(w.date)] ||= new Set()).add(w.muscle);
  return {
    sessions: new Set(d.workouts.map((w) => w.date)).size,
    bestStreak: g.bestStreak, prs: g.prs, shieldsEarned: g.shieldsEarned,
    maxRank: Math.max(...sc.list.map((x) => x.idx)),
    atLeastPrata: sc.list.filter((x) => x.idx >= 2).length,
    maxGroupsWeek: Math.max(0, ...Object.values(byWeek).map((s) => s.size)),
    measureLogs: d.bodylogs.filter((b) => !b.baseline && b.measures && Object.values(b.measures).some((v) => +v > 0)).length,
    level: levelInfo(g.xp).level,
  };
}
function checkAchievements(d, ev, sc) {
  const g = d.game;
  for (let pass = 0; pass < 2; pass++) { // 2ª passada: conquistas que dependem do XP de outras (nível)
    const c = achContext(d, sc);
    for (const a of ACH) {
      if (g.achievements[a.id] || g.achLocked[a.id]) continue;
      const [cur, target] = a.prog(c);
      if (cur >= target) {
        g.achievements[a.id] = { at: todayISO() };
        const xp = addXp(g, XP.conquista, 'conquista', todayISO(), { ref: a.id });
        ev.push({ type: 'conquista', conquista: a.name, icon: a.icon, id: a.id, xp });
      }
    }
  }
}
const snapshot = (d) => ({ level: levelInfo(d.game.xp).level, ranks: Object.fromEntries(computeAll(d).list.map((x) => [x.m.id, x.prog.i])) });
function finishEvents(d, ev, before) {
  const sc = computeAll(d);
  for (const x of sc.list) {
    if (x.prog.i > before.ranks[x.m.id]) ev.push({ type: 'subiu_rank', musculo: x.m.name, rank: RANKS[x.prog.i].name, idx: x.prog.i });
  }
  checkAchievements(d, ev, sc);
  const lv = levelInfo(d.game.xp).level;
  if (lv > before.level) ev.push({ type: 'subiu_nivel', nivel: lv });
  return ev;
}

// Recalcula todo o jogo a partir do histórico (migração v1 e histórico falso do admin).
function replayGame(d, { weeks = true } = {}) {
  const old = d.game || newGame();
  const g = d.game = Object.assign(newGame(), { achLocked: old.achLocked || {}, lastOpen: old.lastOpen || null });
  const today = todayISO();
  const ws = d.workouts.filter((w) => w.date <= today).sort((a, b) => byDate(a, b) || (a.ts || 0) - (b.ts || 0));
  const bls = d.bodylogs.filter((b) => !b.baseline && b.date <= today).sort(byDate);
  const dates = [...new Set([...ws.map((w) => w.date), ...bls.map((b) => b.date)])].sort();
  const goal = d.profile?.weeklyGoal;
  const useWeeks = weeks && goal;
  if (useWeeks) g.startWeek = weekOf(dates[0] || today);
  const seen = new Map(), days = new Set(), ev = [];
  let wi = 0, bi = 0;
  for (const date of dates) {
    if (useWeeks) evaluatePastWeeks(d, ev, date);
    while (wi < ws.length && ws[wi].date === date) {
      const w = ws[wi++], k = exKey(w), prev = seen.get(k) || [];
      applyWorkout(d, w, ev, prev, !days.has(date));
      prev.push(w); seen.set(k, prev); days.add(date);
    }
    while (bi < bls.length && bls[bi].date === date) applyBodylog(d, bls[bi++], ev);
    if (useWeeks) {
      const wk = weekOf(date), end = addDays(wk, 6);
      checkCurrentWeek(d, ev, date, [...days].filter((x) => x >= wk && x <= end).length);
    }
  }
  if (useWeeks) evaluatePastWeeks(d, ev, today);
  checkAchievements(d, [], computeAll(d));
}

/* ================================================================ Tubão */
// As imagens ficam em mascote/tubao-<expressão>.svg|png|webp — troque os arquivos à vontade.
const MASCOT_EXT = ['svg', 'png', 'webp'];
const tubao = (expr, cls = '') =>
  `<img class="tubao ${cls}" src="mascote/tubao-${expr}.${MASCOT_EXT[0]}" data-expr="${expr}" data-ext="0" alt="Tubão ${expr}" draggable="false">`;
document.addEventListener('error', (e) => {
  const t = e.target;
  if (!(t instanceof HTMLImageElement) || !t.dataset.expr) return;
  const n = +t.dataset.ext + 1;
  if (n < MASCOT_EXT.length) { t.dataset.ext = n; t.src = `mascote/tubao-${t.dataset.expr}.${MASCOT_EXT[n]}`; }
  else { const s = document.createElement('span'); s.className = t.className + ' tubao-fallback'; s.textContent = '🦈'; t.replaceWith(s); }
}, true);

let FRASES = null;
const FRASES_FALLBACK = { _: ['Bora treinar!'] };
fetch('frases-tubao.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
  if (j && typeof j === 'object') { FRASES = j; if (S.homeSit) S.homeSit.text = null; if (S.tab === 'inicio') render(); }
}).catch(() => {});

function gameVars(extra = {}) {
  const d = S.data, g = d.game, goal = d.profile?.weeklyGoal || 0;
  const days = trainedDaysIn(d, weekOf(todayISO()));
  return { nivel: levelInfo(g.xp).level, semanas: g.streak, faltam: Math.max(0, goal - days), dias: 0, musculo: '', rank: '', conquista: '', ...extra };
}
function phrase(sit, vars) {
  const list = (FRASES && Array.isArray(FRASES[sit]) && FRASES[sit].length) ? FRASES[sit] : FRASES_FALLBACK._;
  const v = gameVars(vars);
  return pick(list).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined && v[k] !== '' ? v[k] : m));
}

// Qual fala aparece na tela inicial
function homeSituation() {
  const d = S.data, g = d.game, goal = d.profile.weeklyGoal, today = todayISO();
  const wk = weekOf(today), days = trainedDaysIn(d, wk), faltam = goal ? Math.max(0, goal - days) : 0;
  const trainedToday = d.workouts.some((w) => w.date === today);
  const slots = (6 - dowMon(today)) + (trainedToday ? 0 : 1);
  if (goal && g.startWeek && faltam > 0 && faltam >= slots && (g.streak > 0 || g.shields > 0)) return { sit: 'sequencia_perigo', vars: { faltam, dias: slots } };
  const sessions = new Set(d.workouts.map((w) => w.date)).size;
  if (sessions >= 4) {
    let worst = null;
    for (const m of MUSCLES) {
      const ds = d.workouts.filter((w) => w.muscle === m.id && w.date <= today).map((w) => w.date).sort();
      const last = ds.length ? ds[ds.length - 1] : d.workouts.map((w) => w.date).sort()[0];
      const gap = daysBetween(last, today);
      if (!worst || gap > worst.gap) worst = { m, gap };
    }
    if (worst && worst.gap >= 10) return { sit: 'musculo_esquecido', vars: { musculo: worst.m.name.toLowerCase(), dias: worst.gap } };
  }
  const trainedYesterday = d.workouts.some((w) => w.date === addDays(today, -1));
  if (!trainedToday && ((goal && faltam === 0) || trainedYesterday)) return { sit: 'descanso', vars: {} };
  return { sit: 'abrir_app', vars: {} };
}

/* ================================================================ corpo (ilustração) */
// img/body-*.png é um mapa: R = índice do músculo × 20, G = sombreamento, B = opacidade.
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
      const px = x.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height;
      const lab = new Uint8Array(n), sh = new Uint8Array(n), al = new Uint8Array(n);
      for (let i = 0, j = 0; i < n; i++, j += 4) { lab[i] = Math.round(px[j] / 20); sh[i] = px[j + 1]; al[i] = px[j + 2]; }
      resolve({ w: c.width, h: c.height, lab, sh, al });
    };
    img.onerror = () => { bodyCache[view] = null; reject(new Error('body image')); };
    img.src = BODY_SRC[view];
  });
  return bodyCache[view];
}
const bodyCanvas = (view, sel = '') =>
  `<canvas class="bodycv" data-action="body-hit" data-view="${view}" data-sel="${sel}" width="500" height="1024" role="img" aria-label="Mapa muscular ${view === 'front' ? 'frontal' : 'posterior'}"></canvas>`;
async function paintBody(cv) {
  cv.dataset.painted = '1';
  let B;
  try { B = await loadBody(cv.dataset.view); } catch { return; }
  if (!cv.isConnected || !S.scores) return;
  const { w, h, lab, sh, al } = B, n = w * h;
  const selIdx = cv.dataset.sel ? MUSCLES.findIndex((m) => m.id === cv.dataset.sel) + 1 : 0;
  const rankOf = [0, ...MUSCLES.map((m) => S.scores.map[m.id].idx)];
  const cols = rankOf.map((r) => hexRgb(RANKS[r].color));
  const main = new ImageData(w, h), o = main.data, glow = {};
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = al[i];
    if (!a) continue;
    const L = lab[i], s = sh[i] / 255;
    if (L && (!selIdx || L === selIdx)) {
      const c = cols[L], k = 0.16 + 0.98 * s, hi = Math.max(0, s - 0.84) * 2.4;
      o[j] = Math.min(255, c[0] * k + 255 * hi); o[j + 1] = Math.min(255, c[1] * k + 255 * hi); o[j + 2] = Math.min(255, c[2] * k + 255 * hi);
      const r = rankOf[L];
      if (GLOW[r] && s > 0.35) {
        const gl = glow[r] || (glow[r] = new ImageData(w, h));
        gl.data[j] = c[0]; gl.data[j + 1] = c[1]; gl.data[j + 2] = c[2]; gl.data[j + 3] = 255;
      }
    } else {
      const v = 30 + s * (L ? 40 : 52);
      o[j] = v; o[j + 1] = v - 2; o[j + 2] = v + 8;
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
const paintBodies = () => document.querySelectorAll('canvas.bodycv:not([data-painted])').forEach(paintBody);
async function bodyHit(cv, e) {
  let B;
  try { B = await loadBody(cv.dataset.view); } catch { return; }
  const r = cv.getBoundingClientRect();
  const x = Math.round((e.clientX - r.left) / r.width * B.w), y = Math.round((e.clientY - r.top) / r.height * B.h);
  let best = 0, bd = Infinity;
  for (let dy = -18; dy <= 18; dy += 2) for (let dx = -18; dx <= 18; dx += 2) {
    const px = x + dx, py = y + dy;
    if (px < 0 || py < 0 || px >= B.w || py >= B.h) continue;
    const L = B.lab[py * B.w + px], dd = dx * dx + dy * dy;
    if (L && dd < bd) { bd = dd; best = L; }
  }
  if (best) muscleSheet(MUSCLES[best - 1].id);
}

function emblem(idx, size = 64, div = '') {
  const r = RANKS[idx], gid = 'em' + Math.random().toString(36).slice(2, 7);
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="flex:none;filter:drop-shadow(0 0 ${3 + GLOW[idx]}px ${r.color}88)">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="${r.color}"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
    <path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="${r.color}"/>
    <path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="url(#${gid})" opacity=".55"/>
    <path d="M32 12l17 9.8v20.4L32 52l-17-9.8V21.8z" fill="#1E1B2E" opacity=".88"/>
    <path d="M32 12l17 9.8v20.4L32 52l-17-9.8V21.8z" fill="none" stroke="${r.color}" stroke-width="1.5"/>
    <text x="32" y="${div ? 33 : 37}" text-anchor="middle" font-size="${div ? 13 : 15}" font-weight="900" fill="${r.color}" font-family="Nunito,system-ui,sans-serif">${r.name[0]}</text>
    ${div ? `<text x="32" y="45" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff" fill-opacity=".8" font-family="Nunito,system-ui,sans-serif">${div}</text>` : ''}
  </svg>`;
}

/* ================================================================ gráfico */
function lineChart(pts, o = {}) {
  const W = 340, H = o.h || 180, pl = 34, pr = 10, pt = 14, pb = 22;
  if (!pts.length) return `<div class="empty">Sem dados ainda.</div>`;
  const xs = pts.map((p) => p.t), ys = pts.map((p) => p.v);
  const extraY = [...(o.hlines || []).map((h) => h.v), ...(o.band ? o.band : [])];
  let minX = Math.min(...xs), maxX = Math.max(...xs);
  if (minX === maxX) { minX -= 86400000 * 3; maxX += 86400000 * 3; }
  let minY = o.minY ?? Math.min(...ys, ...extraY), maxY = o.maxY ?? Math.max(...ys, ...extraY);
  if (o.minY == null) { const pad = Math.max((maxY - minY) * 0.12, 0.5); minY -= pad; maxY += pad; }
  if (maxY === minY) maxY = minY + 1;
  const X = (t) => pl + (t - minX) / (maxX - minX) * (W - pl - pr);
  const Y = (v) => pt + (1 - (v - minY) / (maxY - minY)) * (H - pt - pb);
  const color = o.color || '#FF7A1A', gid = 'g' + Math.random().toString(36).slice(2, 7);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".3"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  for (const b of o.bands || []) {
    const y1 = Y(Math.min(b.to, maxY)), y0 = Y(Math.max(b.from, minY));
    if (y0 > y1) s += `<rect x="${pl}" y="${y1}" width="${W - pl - pr}" height="${y0 - y1}" fill="${b.color}" opacity=".13"/>${y0 - y1 < 11 ? '' : `<text x="${W - pr - 2}" y="${y0 - 3}" text-anchor="end" style="fill:${b.color};font-size:8.5px;font-weight:800">${b.label}</text>`}`;
  }
  if (o.band) { const y1 = Y(o.band[1]), y0 = Y(o.band[0]); s += `<rect x="${pl}" y="${y1}" width="${W - pl - pr}" height="${Math.max(1, y0 - y1)}" fill="#2bb673" opacity=".14" rx="3"/>`; }
  for (let k = 0; k <= 3; k++) {
    const v = minY + (maxY - minY) * k / 3, y = Y(v);
    s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="#262626" stroke-width="1"/><text x="${pl - 6}" y="${y + 3}" text-anchor="end">${num(v, o.dec ?? 1)}</text>`;
  }
  for (const h of o.hlines || []) {
    const y = Y(h.v);
    s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="${h.color}" stroke-width="1.4" stroke-dasharray="4 4"/><text x="${pl + 4}" y="${y - 4}" style="fill:${h.color};font-weight:800">${esc(h.label)}</text>`;
  }
  let d = '';
  pts.forEach((p, i) => { const x = X(p.t), y = Y(p.v); d += i === 0 ? `M${x},${y}` : o.step ? ` H${x} V${y}` : ` L${x},${y}`; });
  s += `<path d="${d} L${X(pts[pts.length - 1].t)},${H - pb} L${X(pts[0].t)},${H - pb} Z" fill="url(#${gid})"/>`;
  s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  const last = pts[pts.length - 1];
  s += `<circle cx="${X(last.t)}" cy="${Y(last.v)}" r="5" fill="${color}" stroke="#000" stroke-width="2"/>`;
  if (pts.length <= 40 && !o.step) pts.slice(0, -1).forEach((p) => { s += `<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="2.2" fill="${color}"/>`; });
  const fmt = (t) => fmtDate(isoOf(new Date(t)));
  s += `<text x="${pl}" y="${H - 5}">${fmt(minX)}</text><text x="${W - pr}" y="${H - 5}" text-anchor="end">${fmt(maxX)}</text>`;
  if (maxX - minX > 86400000 * 20) s += `<text x="${(pl + W - pr) / 2}" y="${H - 5}" text-anchor="middle">${fmt((minX + maxX) / 2)}</text>`;
  return s + '</svg>';
}

/* ================================================================ ícones */
const I = (d, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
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
  back: I('<path d="M15 5l-7 7 7 7"/>'),
  chev: I('<path d="M9 5l7 7-7 7"/>', 'sm'),
};

/* ================================================================ UI helpers */
let toastTimer;
function toast(msg, err) {
  const t = $('#toast');
  t.innerHTML = msg; t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = err ? 'err' : ''; }, 2600);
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
  if (!$('#pop')) document.body.style.overflow = '';
  if (instant) { w.remove(); return; }
  w.classList.remove('open'); setTimeout(() => w.remove(), 250);
}
const dateAttrs = () => (isAdmin() ? '' : `max="${todayISO()}"`);

/* ---- pop-ups do Tubão (fila) */
const popQueue = [];
function popupContent(e) {
  const sit = e.sit || e.type, expr = SITUATIONS[sit]?.expr || 'feliz';
  const vars = { ...e, semanas: e.semanas ?? S.data.game.streak };
  let title = SITUATIONS[sit]?.label || '', detail = '', fx = '';
  switch (e.type) {
    case 'recorde': title = 'Recorde pessoal!'; detail = `<b>${esc(e.exercicio)}</b> · ${esc(e.valor)}`; fx = 'confetti'; break;
    case 'subiu_rank': title = 'Subiu de rank!'; detail = `<div class="row" style="justify-content:center;gap:10px">${emblem(e.idx, 52)}<b>${esc(e.musculo)} → <span style="color:${RANKS[e.idx].color}">${esc(e.rank)}</span></b></div>`; fx = 'confetti'; break;
    case 'subiu_nivel': title = 'Subiu de nível!'; detail = `<div class="lvl-big">${e.nivel}</div>`; fx = 'burst'; break;
    case 'semana_completa': title = 'Semana completa!'; detail = `<div class="flame-big">🔥 ${e.semanas}</div><div class="muted small">${e.semanas === 1 ? 'semana' : 'semanas'} de sequência${e.shield ? ' · <b>+1 escudo 🛡️</b>' : ''}</div>`; fx = 'confetti'; break;
    case 'conquista': title = 'Conquista desbloqueada!'; detail = `<div class="medal big">${e.icon || '🏅'}</div><b>${esc(e.conquista)}</b>`; fx = 'confetti'; break;
    case 'perdeu_sequencia': title = 'Sequência perdida'; detail = `<div class="flame-big off">🔥 0</div><div class="muted small">Você tinha ${e.semanas} ${e.semanas === 1 ? 'semana' : 'semanas'}.</div>`; break;
    case 'usou_escudo': title = 'Escudo usado!'; detail = `<div class="flame-big">🛡️</div><div class="muted small">Sua sequência de ${S.data.game.streak} semanas foi salva. Restam ${S.data.game.shields} escudo(s).</div>`; break;
    default: detail = '';
  }
  const conf = fx === 'confetti' ? `<div class="confetti">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${Math.round(Math.random() * 100)}%;--d:${(Math.random() * 0.6).toFixed(2)}s;--c:${['#FF7A1A', '#FFE2C6', '#f7c948', '#36e2c4', '#E05E00'][i % 5]}"></i>`).join('')}</div>` : fx === 'burst' ? '<div class="burst"></div>' : '';
  return `${conf}
    <div class="pop-tubao">${tubao(expr, 'hop')}</div>
    <div class="bubble">${esc(phrase(sit, vars))}</div>
    <div class="pop-title">${title}</div>
    <div class="pop-detail">${detail}</div>
    ${e.xp ? `<div class="xp-chip">+${e.xp} XP</div>` : ''}
    <button class="btn mt-12" data-action="pop-next">${popQueue.length ? 'Continuar' : 'Show!'}</button>`;
}
function showPopups(list) {
  popQueue.push(...list);
  if (!$('#pop')) nextPopup();
}
function nextPopup() {
  const old = $('#pop'); if (old) old.remove();
  const e = popQueue.shift();
  if (!e) { if (!$('#sheet')) document.body.style.overflow = ''; return; }
  const w = document.createElement('div');
  w.id = 'pop'; w.className = 'pop-wrap';
  w.innerHTML = `<div class="pop pop-${e.type}" role="dialog" aria-modal="true">${popupContent(e)}</div>`;
  document.body.appendChild(w);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => w.classList.add('open'));
}
// Mostra o resultado de uma ação: toast de XP para coisas pequenas, pop-up para as importantes.
function showEvents(ev) {
  const minor = ev.filter((e) => e.type === 'treino_registrado' || e.type === 'medidas_registradas');
  const major = ev.filter((e) => POPUP_TYPES.has(e.type));
  if (minor.length) {
    const xp = minor.reduce((s, e) => s + (e.xp || 0), 0), mult = minor[0].mult || 1;
    S.homeSit = { sit: minor[0].type, vars: {} };
    toast(`<b class="xp-t">+${xp} XP</b>${mult > 1 ? ` · 🔥 bônus de sequência +${Math.round((mult - 1) * 100)}%` : ''}`);
  }
  if (major.length) {
    const last = major[major.length - 1];
    S.homeSit = { sit: last.type, vars: last };
    showPopups(major);
  }
}

/* ================================================================ render */
const TABS = [['inicio', 'Início', ICON.home], ['treino', 'Treino', ICON.dumb], ['ranks', 'Ranks', ICON.rank], ['corpo', 'Corpo', ICON.body], ['perfil', 'Perfil', ICON.user]];
function render() {
  const app = $('#app');
  const banner = isAdmin() ? `<div class="admin-banner"><span>⚠ Modo admin · dados de teste</span><button data-action="admin-logout">Sair</button></div>` : '';
  if (!S.data.profile) { app.innerHTML = banner + renderOnboarding(); return; }
  S.scores = computeAll(S.data);
  const g = S.data.game, lv = levelInfo(g.xp);
  const screens = { inicio: renderHome, treino: renderTreino, ranks: renderRanks, corpo: renderCorpo, perfil: renderPerfil, conquistas: renderConquistas };
  app.innerHTML = `${banner}
    <header class="top">
      <div class="logo"><img src="img/logo.png" alt="" width="20" height="33">LIFTZ</div>
      <div class="top-stats">
        <span class="tstat ${g.streak ? '' : 'off'}" title="Sequência">🔥 ${g.streak}</span>
        <span class="tstat" title="Escudos">🛡️ ${g.shields}</span>
        <span class="tstat lv" title="Nível">Nv ${lv.level}</span>
      </div>
    </header>
    <main>${(screens[S.tab] || renderHome)()}</main>
    <nav class="nav">${TABS.map(([id, n, ic]) => `<button class="${S.tab === id || (id === 'perfil' && S.tab === 'conquistas') ? 'on' : ''}" data-action="tab" data-tab="${id}">${ic}${n}</button>`).join('')}</nav>`;
  paintBodies();
}

/* ---- onboarding */
function renderOnboarding() {
  const o = S.onb;
  const steps = `<div class="steps">${[0, 1, 2, 3].map((i) => `<i class="${i <= o.step ? 'on' : ''}"></i>`).join('')}</div>`;
  if (o.step === 0) {
    return `<section class="onb">${steps}
      <div class="onb-hero">${tubao('feliz', 'hop')}<div class="bubble">E aí! Eu sou o Tubão. Bora transformar treino em jogo?</div></div>
      <h1>Qual é o seu objetivo?</h1>
      <div class="mt-12">${Object.entries(GOALS).map(([k, g]) => `
        <button class="goal-opt ${o.goal === k ? 'on' : ''}" data-action="onb-goal" data-goal="${k}">
          <span class="gi">${g.icon}</span><span><b>${g.name}</b><span>${g.desc}</span></span>
        </button>`).join('')}</div>
      <div class="grow"></div>
      ${isAdmin() ? `<button class="btn warn mt-12" data-action="gen" data-months="6">Pular e gerar 6 meses de teste</button><div style="height:10px"></div>` : ''}
      <button class="btn" data-action="onb-next" ${o.goal ? '' : 'disabled'}>Continuar</button>
      ${isAdmin() ? '' : `<button class="link-btn" data-action="admin-login">Entrar como admin (teste)</button>`}
    </section>`;
  }
  if (o.step === 1) {
    return `<section class="onb">${steps}
      <div class="onb-hero">${tubao('orgulhoso', 'hop')}<div class="bubble">Descanso faz parte! Sua sequência conta em semanas.</div></div>
      <h1>Quantos dias por semana você vai treinar?</h1>
      <div class="goal-days mt-12">${[2, 3, 4, 5, 6].map((n) => `<button class="day-opt ${o.weekly === n ? 'on' : ''}" data-action="onb-weekly" data-n="${n}"><b>${n}</b><span>dias</span></button>`).join('')}</div>
      <p class="small muted mt-12">Bateu a meta na semana: a sequência sobe. A cada 4 semanas completas você ganha um escudo 🛡️ que salva uma semana ruim.</p>
      <div class="grow"></div>
      <div class="grid2 mt-12"><button class="btn ghost" data-action="onb-back">Voltar</button><button class="btn" data-action="onb-next" ${o.weekly ? '' : 'disabled'}>Continuar</button></div>
    </section>`;
  }
  if (o.step === 2) {
    return `<section class="onb">${steps}
      <h1>Seu ponto de partida</h1>
      <p class="muted">Esse peso vira a base do gráfico de evolução.</p>
      <form class="mt-12" data-form="onb1" autocomplete="off">
        <label class="f"><span>Peso atual (kg) *</span><input class="input" name="weight" inputmode="decimal" required value="${esc(o.weight)}" placeholder="Ex: 78,5"></label>
        <label class="f"><span>Peso meta (kg) — opcional</span><input class="input" name="target" inputmode="decimal" value="${esc(o.target)}" placeholder="Ex: 85"></label>
        <label class="f"><span>Data</span><input class="input" type="date" name="date" value="${esc(o.date || todayISO())}" ${dateAttrs()}></label>
        <div class="grid2 mt-12"><button type="button" class="btn ghost" data-action="onb-back">Voltar</button><button class="btn">Continuar</button></div>
      </form>
    </section>`;
  }
  return `<section class="onb">${steps}
    <h1>Medidas iniciais</h1>
    <p class="muted">Em centímetros. Elas valem 50% do rank de cada músculo — quanto mais você preencher, mais justo fica.</p>
    <form class="mt-12" data-form="onb2" autocomplete="off">
      ${measureInputs(o.measures)}
      <div class="grid2 mt-12"><button type="button" class="btn ghost" data-action="onb-back">Voltar</button><button class="btn">Começar</button></div>
    </form>
  </section>`;
}
function measureInputs(vals = {}) {
  return `<div class="grid2">${MEASURES.map((m) => `
    <label class="f mb-0"><span>${m.name}</span><input class="input" name="m_${m.id}" inputmode="decimal" placeholder="cm" value="${vals[m.id] ? esc(String(vals[m.id]).replace('.', ',')) : ''}"></label>`).join('')}</div>
    <p class="hint" style="margin-top:8px">Braço: bíceps contraído · Cintura: altura do umbigo · Coxa e panturrilha: parte mais grossa.</p>`;
}
function readMeasures(form) {
  const out = {};
  for (const m of MEASURES) { const v = toNum(form.elements['m_' + m.id]?.value); if (v > 0) out[m.id] = v; }
  return out;
}

/* ---- início */
function renderHome() {
  const d = S.data, g = d.game, goal = d.profile.weeklyGoal, today = todayISO();
  if (!S.homeSit) S.homeSit = homeSituation();
  const hs = S.homeSit;
  if (!hs.text) hs.text = phrase(hs.sit, hs.vars);
  const expr = SITUATIONS[hs.sit]?.expr || 'feliz';
  const lv = levelInfo(g.xp), wk = weekOf(today);
  const trained = new Set(d.workouts.filter((w) => w.date >= wk && w.date <= addDays(wk, 6)).map((w) => w.date));
  const days = trained.size, done = goal && days >= goal;
  const unlocked = ACH.filter((a) => g.achievements[a.id]);
  const recent = unlocked.slice().sort((a, b) => (g.achievements[b.id].at > g.achievements[a.id].at ? 1 : -1)).slice(0, 4);
  const op = S.scores.overallProg;
  const goalCard = goal ? `
    <section class="card">
      <div class="card-h"><h3>Meta da semana</h3><span class="goal-count ${done ? 'done' : ''}">${Math.min(days, goal)}/${goal} treinos</span></div>
      <div class="week-dots">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => {
        const iso = addDays(wk, i);
        return `<div class="wd ${trained.has(iso) ? 'on' : ''} ${iso === today ? 'today' : ''}"><i>${trained.has(iso) ? '✓' : ''}</i><span>${l}</span></div>`;
      }).join('')}</div>
      <div class="bar thick mt-12" style="--c:var(--orange)"><i style="width:${Math.min(100, days / goal * 100)}%"></i></div>
      <div class="small muted mt-6">${done ? '✅ Meta batida! A sequência já subiu esta semana.' : `Faltam <b>${goal - days}</b> ${goal - days === 1 ? 'treino' : 'treinos'} · ${(6 - dowMon(today)) + 1} dias restantes`}</div>
    </section>` : `
    <section class="card accent-card">
      <h3>Escolha sua meta semanal</h3>
      <p class="small">Quantos dias por semana você vai treinar? A sequência começa a contar a partir desta semana.</p>
      <div class="goal-days">${[2, 3, 4, 5, 6].map((n) => `<button class="day-opt" data-action="set-weekly" data-n="${n}"><b>${n}</b><span>dias</span></button>`).join('')}</div>
    </section>`;
  return `
    <section class="hero">
      <div class="hero-tubao" data-action="tubao-tap">${tubao(expr, 'hop')}</div>
      <div class="bubble big">${esc(hs.text)}</div>
    </section>
    <div class="grid2">
      <section class="card stat-card streak ${g.streak ? '' : 'off'}">
        <div class="flame">🔥</div>
        <div><div class="big-n">${g.streak}</div><div class="small">${g.streak === 1 ? 'semana' : 'semanas'} de sequência</div></div>
        <div class="shields">${Array.from({ length: SHIELD_MAX }, (_, i) => `<span class="${i < g.shields ? 'on' : ''}">🛡️</span>`).join('')}</div>
      </section>
      <section class="card stat-card">
        <div class="lv-badge">${lv.level}</div>
        <div style="flex:1;min-width:0"><div class="small muted">Nível</div><div class="bar thick" style="--c:var(--orange)"><i style="width:${Math.round(lv.into / lv.need * 100)}%"></i></div>
        <div class="tiny muted">${lv.into}/${lv.need} XP</div></div>
      </section>
    </div>
    <div class="small muted xp-week">⚡ ${weeklyXp(g, wk)} XP nesta semana · ${g.xp} XP no total${g.streak ? ` · bônus de sequência +${Math.round((streakMult(g.streak) - 1) * 100)}%` : ''}</div>
    ${goalCard}
    <button class="btn huge" data-action="tab" data-tab="treino">${ICON.plus} Registrar treino</button>
    <section class="card link-card" data-action="tab" data-tab="conquistas">
      <div class="card-h mb-0"><h3>Conquistas</h3><span class="small muted">${unlocked.length}/${ACH.length} ${ICON.chev}</span></div>
      <div class="medal-row">${recent.length ? recent.map((a) => `<span class="medal">${a.icon}</span>`).join('') : '<span class="small muted">Nenhuma ainda — registre seu primeiro treino!</span>'}</div>
    </section>
    <section class="card link-card" data-action="tab" data-tab="ranks">
      <div class="row">${emblem(op.i, 48, op.div)}<div style="flex:1"><div class="small muted">Rank geral</div><b style="font-size:18px;color:${RANKS[op.i].color}">${RANKS[op.i].name} ${op.div}</b></div>${ICON.chev}</div>
    </section>`;
}

/* ---- conquistas */
function renderConquistas() {
  const d = S.data, g = d.game, c = achContext(d, S.scores);
  return `
    <div class="row" style="margin-bottom:12px"><button class="icon-btn" data-action="tab" data-tab="inicio" aria-label="Voltar">${ICON.back}</button><h2>Conquistas</h2><span class="muted" style="margin-left:auto">${ACH.filter((a) => g.achievements[a.id]).length}/${ACH.length}</span></div>
    <div class="ach-grid">${ACH.map((a) => {
      const un = g.achievements[a.id];
      const [cur, target] = a.prog(c);
      return `<div class="ach ${un ? 'un' : 'locked'}">
        <div class="medal big">${a.icon}</div>
        <b>${a.name}</b><span>${a.desc}</span>
        ${un ? `<em>✓ ${fmtDate(un.at)}</em>` : `<div class="bar" style="--c:#c9b8a6"><i style="width:${Math.min(100, cur / target * 100)}%"></i></div><em>${Math.min(cur, target)}/${target}</em>`}
      </div>`;
    }).join('')}</div>`;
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
    <section class="card dark">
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
    <section class="card">${ranked.map(muscleRow).join('')}</section>
    <p class="small muted" style="padding:0 6px">Rank = 50% força (aumento de carga desde o 1º registro) + 50% medidas (aumento da medida ligada ao músculo; abdômen conta redução da cintura).</p>`;
}
function muscleRow(x) {
  const r = RANKS[x.idx], next = RANKS[x.idx + 1];
  const pct = x.manual ? 100 : Math.round(x.prog.frac * 100);
  const sub = x.manual ? 'Definido manualmente (admin)' : next ? `${num(x.prog.toNext, 1)} pts para ${next.name}` : 'Rank máximo';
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
  const x = S.scores.map[id], r = RANKS[x.idx], next = RANKS[x.idx + 1], auto = RANKS[x.prog.i];
  const dates = [...S.data.workouts.map((w) => w.date), ...S.data.bodylogs.map((b) => b.date)].sort();
  let evo = '';
  if (dates.length > 1 && dates[0] !== dates[dates.length - 1]) {
    const t0 = tsOf(dates[0]), t1 = tsOf(dates[dates.length - 1]), N = 18, pts = [];
    for (let k = 0; k <= N; k++) {
      const iso = isoOf(new Date(t0 + (t1 - t0) * k / N));
      pts.push({ t: tsOf(iso), v: scoreMuscle(sliceData(S.data, iso), x.m, true).total });
    }
    evo = `<h3 class="section-t" style="margin-left:0">Evolução</h3>${lineChart(pts, { h: 170, color: auto.color, minY: 0, maxY: Math.max(100, ...pts.map((p) => p.v + 8)), dec: 0,
      bands: RANKS.map((rk, i) => ({ from: rk.min, to: RANKS[i + 1]?.min ?? 999, color: rk.color, label: rk.name })) })}`;
  }
  const meas = x.me.items.length
    ? x.me.items.map((i) => `<div class="ex-row"><span>${MEA[i.id].name}${x.m.invert ? ' <span class="muted">(redução conta)</span>' : ''}</span><span>${num(i.base)} → <b>${num(i.cur)}</b> cm <span class="${i.pct >= 0 ? 'pos' : 'neg'}">${sgn(i.pct)}%</span></span></div>`).join('')
    : `<div class="empty" style="padding:12px">Registre a medida de ${x.m.measures.map((k) => MEA[k].name.toLowerCase()).join(' / ')} para pontuar.</div>`;
  const exs = x.s.ex.length
    ? x.s.ex.map((e) => `<div class="ex-row"><span>${esc(e.name)} <span class="muted">· ${e.n} reg.</span></span><span>${num(e.first)} → <b>${num(e.best)}</b> ${e.unit} <span class="${e.pct >= 0 ? 'pos' : 'neg'}">${sgn(e.pct, 0)}%</span></span></div>`).join('')
    : `<div class="empty" style="padding:12px">Nenhum treino de ${x.m.name.toLowerCase()} registrado.</div>`;
  const adminBlock = isAdmin() ? `
    <section class="card admin-card">
      <div class="up admin-t">Admin · pontos em detalhe</div>
      <table class="mt mt-12">
        <tr><th>Critério</th><th>Variação</th><th>Pontos</th><th>Peso 50%</th></tr>
        <tr><td>Força</td><td>${sgn(x.s.pct)}%</td><td>${num(x.F)}</td><td><b>${num(x.F / 2)}</b></td></tr>
        <tr><td>Medidas</td><td>${sgn(x.me.pct)}%</td><td>${num(x.M)}</td><td><b>${num(x.M / 2)}</b></td></tr>
        <tr><td><b>Total</b></td><td></td><td></td><td><b>${num(x.total)}</b></td></tr>
      </table>
      <p class="small muted mt-12">Força: 1 pt por % de aumento · Medidas: 5 pts por % · cada critério limitado a ${CAP}. Rank automático: <b>${auto.name} ${x.prog.div}</b>.</p>
      <div class="up admin-t mt-12" style="margin-bottom:8px">Definir rank manualmente</div>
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
    <div class="small muted">${next ? `${num(x.prog.toNext)} pts para <b>${next.name}</b>` : 'Rank máximo!'} · ${num(x.total)} pts</div>` : ''}
    <div class="grid2 mt-12">
      <div class="stat"><div class="l">💪 Força (50%)</div><div class="v ${x.s.pct >= 0 ? '' : 'neg'}">${sgn(x.s.pct, 1)}%</div><div class="l">${x.s.ex.length} exercício(s)</div></div>
      <div class="stat"><div class="l">📏 Medidas (50%)</div><div class="v">${sgn(x.me.pct, 1)}%</div><div class="l">${x.m.measures.map((k) => MEA[k].name).join(' + ')}</div></div>
    </div>
    ${adminBlock ? '<div style="height:14px"></div>' + adminBlock : ''}
    ${evo}
    <h3 class="section-t" style="margin-left:0">Exercícios (1º registro → melhor carga)</h3><div>${exs}</div>
    <h3 class="section-t" style="margin-left:0">Medidas (base → atual)</h3><div>${meas}</div>`);
}

/* ---- treino */
function renderTreino() {
  const f = S.form, groups = {};
  const sorted = S.data.workouts.slice().sort((a, b) => byDate(b, a) || (b.ts || 0) - (a.ts || 0));
  for (const w of sorted) (groups[w.date] ||= []).push(w);
  const days = Object.keys(groups), shown = days.slice(0, S.histLimit);
  const mult = streakMult(S.data.game.streak);
  return `
    <section class="card">
      <div class="card-h"><h3>Registrar treino</h3>${isAdmin() ? '<span class="pill" style="--c:#c98a00">qualquer data</span>' : mult > 1 ? `<span class="pill" style="--c:var(--orange-d)">🔥 XP +${Math.round((mult - 1) * 100)}%</span>` : ''}</div>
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
          return `<div class="item"><span class="item-bar" style="background:${c}"></span>
            <div class="it"><b>${esc(w.exercise)}</b><span>${esc(MUS[w.muscle]?.name || w.muscle)}</span></div>
            <div class="iv">${+w.load ? num(+w.load) + ' kg' : 'Peso corporal'}<small>${w.sets} × ${w.reps}</small></div>
            <button class="del" data-action="del-workout" data-id="${w.id}" aria-label="Apagar">${ICON.trash}</button></div>`;
        }).join('')}`;
    }).join('') + (days.length > S.histLimit ? `<button class="btn ghost mt-12" data-action="more-hist">Ver mais</button>` : '')
    : `<div class="card empty">${tubao('feliz', 'mini')}<br>Nenhum treino ainda. Registre o primeiro acima 💪</div>`}`;
}
function exerciseOptions(muscle) {
  const used = S.data.workouts.filter((w) => w.muscle === muscle).map((w) => String(w.exercise).trim());
  return [...new Set([...used, ...EXERCISES[muscle]])].map((e) => `<option value="${esc(e)}"></option>`).join('');
}
function lastHint(muscle, exercise) {
  const k = String(exercise || '').trim().toLowerCase();
  if (!k) return '';
  const arr = S.data.workouts.filter((w) => w.muscle === muscle && String(w.exercise).trim().toLowerCase() === k).sort(byDate);
  if (!arr.length) return 'Primeiro registro deste exercício — ele vira a base de força.';
  const last = arr[arr.length - 1], first = arr[0];
  const best = Math.max(...arr.map((w) => +w.load || 0));
  return `Último: ${+last.load ? num(+last.load) + ' kg' : 'peso corporal'} · ${last.sets}×${last.reps} em ${fmtDate(last.date)} · Recorde: ${best ? num(best) + ' kg' : Math.max(...arr.map((w) => +w.reps || 0)) + ' reps'} · Base: ${+first.load ? num(+first.load) + ' kg' : first.reps + ' reps'}`;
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
  if (+p.targetWeight > 0) hlines.push({ v: +p.targetWeight, color: '#2bb673', label: `Meta ${num(+p.targetWeight)} kg` });
  if (base) hlines.push({ v: base, color: '#6a6a6a', label: 'Início' });
  const band = p.goal === 'manter' && base ? [base * 0.985, base * 1.015] : null;
  const goalTxt = p.goal === 'manter' ? 'Faixa verde: ±1,5% do peso inicial' : p.goal === 'ganhar' ? 'Objetivo: linha subindo ↗' : 'Objetivo: linha descendo ↘';
  const toTarget = +p.targetWeight > 0 ? +p.targetWeight - cur : null;
  const mLogs = S.data.bodylogs.slice().sort(byDate);
  const mRows = MEASURES.map((m) => {
    const withV = mLogs.filter((l) => +l.measures?.[m.id] > 0);
    const b = +p.baseline?.measures?.[m.id] || (withV[0] ? +withV[0].measures[m.id] : 0);
    const c = withV.length ? +withV[withV.length - 1].measures[m.id] : b;
    if (!b) return `<tr><td>${m.name}</td><td class="muted">—</td><td class="muted">—</td><td class="muted">—</td></tr>`;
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
      ${lineChart(pts, { h: 200, hlines, band })}
      <div class="small muted mt-6">${goalTxt}${toTarget != null ? ` · faltam <b>${sgn(toTarget)} kg</b> para a meta` : ''}</div>
    </section>
    <section class="card">
      <div class="card-h"><h3>Registrar peso e medidas</h3><span class="pill" style="--c:var(--orange-d)">+${XP.medidas} XP</span></div>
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
      return `<div class="item"><div class="it"><b>${fmtDay(b.date)}${b.baseline ? ' <span class="pill" style="--c:var(--orange-d);margin-left:4px">base</span>' : ''}</b><span>${esc(ms || 'Sem medidas')}</span></div>
        <div class="iv">${+b.weight ? num(+b.weight) + ' kg' : '—'}</div>
        <button class="del" data-action="del-body" data-id="${b.id}" aria-label="Apagar">${ICON.trash}</button></div>`;
    }).join('') + (hist.length > S.bodyLimit ? `<button class="btn ghost mt-12" data-action="more-body">Ver mais</button>` : '')
    : '<div class="card empty">Sem registros.</div>'}`;
}

/* ---- perfil */
function renderPerfil() {
  const p = S.data.profile, g = S.data.game, baseM = p.baseline?.measures || {};
  return `
    <section class="card link-card" data-action="tab" data-tab="conquistas">
      <div class="card-h mb-0"><h3>🏅 Conquistas</h3><span class="small muted">${ACH.filter((a) => g.achievements[a.id]).length}/${ACH.length} ${ICON.chev}</span></div>
    </section>
    <section class="card">
      <h3>Meta semanal</h3>
      <p class="small muted">Quantos dias por semana você treina. Vale a partir desta semana.</p>
      <div class="goal-days">${[2, 3, 4, 5, 6].map((n) => `<button class="day-opt ${p.weeklyGoal === n ? 'on' : ''}" data-action="set-weekly" data-n="${n}"><b>${n}</b><span>dias</span></button>`).join('')}</div>
    </section>
    <section class="card">
      <h3 style="margin-bottom:12px">Objetivo</h3>
      ${Object.entries(GOALS).map(([k, gg]) => `
        <button class="goal-opt ${p.goal === k ? 'on' : ''}" data-action="set-goal" data-goal="${k}">
          <span class="gi">${gg.icon}</span><span><b>${gg.name}</b><span>${gg.desc}</span></span>
        </button>`).join('')}
      <form data-form="target" class="row mt-6" autocomplete="off">
        <label class="f mb-0" style="flex:1"><span>Peso meta (kg)</span><input class="input" name="target" inputmode="decimal" value="${+p.targetWeight > 0 ? num(+p.targetWeight) : ''}" placeholder="opcional"></label>
        <button class="btn sm" style="margin-top:20px;height:48px">Salvar</button>
      </form>
    </section>
    <section class="card">
      <div class="card-h"><h3>Base dos ranks</h3><button class="btn sm ghost" data-action="edit-base">Editar</button></div>
      <div class="small muted" style="margin-bottom:10px">Desde ${p.baseline?.date ? fmtDate(p.baseline.date) : '—'} · peso ${p.baseline?.weight ? num(+p.baseline.weight) + ' kg' : '—'}</div>
      <div class="chips">${MEASURES.map((m) => `<span class="chip static">${m.name} <b>${baseM[m.id] ? num(+baseM[m.id]) : '—'}</b></span>`).join('')}</div>
    </section>
    <section class="card">
      <h3>Backup</h3>
      <p class="small muted">Seus dados ficam só neste aparelho. Exporte um arquivo JSON de vez em quando.${isAdmin() ? ' <b>No modo admin, o backup é dos dados de teste.</b>' : ''}</p>
      <div class="small muted" style="margin-bottom:12px">${S.data.workouts.length} treinos · ${S.data.bodylogs.length} registros corporais · ${g.xp} XP</div>
      <div class="grid2">
        <button class="btn ghost" data-action="export">${ICON.down} Exportar</button>
        <button class="btn ghost" data-action="import">${ICON.upl} Importar</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    </section>
    ${isAdmin() ? renderAdminPanel() : `
    <section class="card">
      <h3>Modo admin</h3>
      <p class="small muted">Ambiente de teste separado: gerar históricos, mexer em XP, sequência, conquistas e ver todas as reações do Tubão, sem tocar nos seus registros.</p>
      <button class="btn ghost" data-action="admin-login">${ICON.shield} Entrar como admin</button>
    </section>
    <section class="card">
      <h3>Zona de perigo</h3>
      <p class="small muted">Apaga todos os seus registros deste aparelho. Exporte um backup antes.</p>
      <button class="btn danger" data-action="wipe-real">Apagar meus dados</button>
    </section>`}
    <p class="small muted" style="text-align:center">Liftz · funciona offline · dados salvos localmente</p>`;
}
function renderAdminPanel() {
  const g = S.data.game, lv = levelInfo(g.xp);
  return `
    <section class="card admin-card">
      <div class="card-h"><h3 class="admin-t">Painel admin</h3>${ICON.shield}</div>
      <div class="up admin-t">Histórico falso</div>
      <p class="small muted">Gera treinos, peso e medidas terminando hoje e recalcula XP, sequência e conquistas. Substitui os dados de teste.</p>
      <div class="grid3" style="margin-bottom:6px">${[3, 6, 12].map((n) => `<button class="btn warn sm" style="width:100%" data-action="gen" data-months="${n}">${n} meses</button>`).join('')}</div>

      <div class="up admin-t mt-12">XP e nível</div>
      <div class="small muted">Agora: nível ${lv.level} · ${g.xp} XP</div>
      <form class="row mt-6" data-form="adm-xp"><input class="input" name="v" inputmode="numeric" placeholder="XP a somar (ex: 500)"><button class="btn sm">Somar</button></form>
      <form class="row mt-6" data-form="adm-level"><input class="input" name="v" inputmode="numeric" placeholder="Nível (ex: 10)"><button class="btn sm">Definir</button></form>

      <div class="up admin-t mt-12">Sequência e escudos</div>
      <div class="small muted">Agora: ${g.streak} semanas (recorde ${g.bestStreak}) · ${g.shields} escudo(s) · ${g.completedWeeks} semanas completas</div>
      <form class="row mt-6" data-form="adm-streak"><input class="input" name="v" inputmode="numeric" placeholder="Semanas de sequência"><button class="btn sm">Definir</button></form>
      <div class="row mt-6"><span class="small" style="flex:1">Escudos:</span>${[0, 1, 2].map((n) => `<button class="chip ${g.shields === n ? 'on' : ''}" data-action="adm-shields" data-n="${n}">${n} 🛡️</button>`).join('')}</div>
      <div class="grid2 mt-12">
        <button class="btn ghost sm" style="width:100%" data-action="adm-week" data-ok="1">✅ Simular semana completa</button>
        <button class="btn ghost sm" style="width:100%" data-action="adm-week" data-ok="0">❌ Simular semana falhada</button>
      </div>

      <div class="up admin-t mt-12">Conquistas (toque para alternar)</div>
      <div class="chips mt-6">${ACH.map((a) => `<button class="chip ${g.achievements[a.id] ? 'on' : ''}" data-action="adm-ach" data-id="${a.id}">${a.icon} ${a.name}</button>`).join('')}</div>

      <div class="up admin-t mt-12">Reações do Tubão</div>
      <div class="chips mt-6">${Object.entries(SITUATIONS).map(([k, s]) => `<button class="chip" data-action="adm-react" data-sit="${k}">${s.label} <span class="muted">· ${s.expr}</span></button>`).join('')}</div>

      <div class="up admin-t mt-12">Outros</div>
      <button class="btn ghost mt-6" data-action="clear-overrides">Voltar todos os ranks para automático</button>
      <button class="btn danger mt-12" data-action="reset-admin">Resetar dados de teste</button>
      <button class="btn ghost mt-12" data-action="admin-logout">Sair do modo admin</button>
    </section>`;
}

/* ================================================================ gerador (admin) */
function generateHistory(months) {
  const goal = S.data.profile?.goal || 'ganhar';
  const weekly = S.data.profile?.weeklyGoal || 4;
  const end = todayISO(), totalDays = Math.round(months * 30.44), start = addDays(end, -totalDays);
  const R = Math.random, noise = (a) => (R() * 2 - 1) * a;
  const talent = Object.fromEntries(MUSCLES.map((m) => [m.id, 0.55 + R() * 0.9]));
  const baseW = 72 + Math.round(R() * 14);
  const baseM = { ombros: 110 + noise(4), peito: 97 + noise(4), cintura: goal === 'perder' ? 92 + noise(3) : 82 + noise(3), quadril: 96 + noise(3), braco: 34 + noise(1.5), coxa: 55 + noise(2), panturrilha: 37 + noise(1) };
  for (const k in baseM) baseM[k] = Math.round(baseM[k] * 10) / 10;
  const wRate = goal === 'ganhar' ? 0.035 : goal === 'perder' ? -0.055 : 0;
  const mRate = {
    ombros: [0.55, 'ombros'], peito: [0.5, 'peito'], braco: [0.28, 'biceps'], coxa: [0.42, 'quadriceps'],
    panturrilha: [0.16, 'panturrilha'], quadril: [0.22, 'gluteos'],
    cintura: [goal === 'ganhar' ? 0.12 : goal === 'perder' ? -0.9 : -0.25, 'abdomen'],
  };
  const goalMul = goal === 'perder' ? 0.45 : goal === 'manter' ? 0.75 : 1;
  const bodylogs = [{ id: uid(), date: start, weight: baseW, measures: { ...baseM }, baseline: true }];
  for (let d = 7; d <= totalDays; d += 7) {
    const mo = d / 30.44;
    const entry = { id: uid(), date: addDays(start, d), weight: Math.round((baseW + wRate * d * (1 - d / (totalDays * 4)) + noise(0.45)) * 10) / 10, measures: {} };
    if (d % 14 === 0) for (const k in baseM) {
      const [rate, ref] = mRate[k], t = rate < 0 ? 1 : talent[ref] * goalMul;
      entry.measures[k] = Math.round((baseM[k] + rate * t * Math.pow(mo, 0.85) + noise(0.25)) * 10) / 10;
    }
    bodylogs.push(entry);
  }
  const PLAN = {
    A: [['peito', 'Supino reto', 40, 2.5], ['peito', 'Supino inclinado', 16, 2], ['ombros', 'Desenvolvimento', 14, 2], ['ombros', 'Elevação lateral', 7, 1], ['triceps', 'Tríceps pulley', 20, 2.5]],
    B: [['costas', 'Puxada frontal', 45, 2.5], ['costas', 'Remada curvada', 35, 2.5], ['biceps', 'Rosca direta', 20, 2], ['biceps', 'Rosca martelo', 10, 1], ['abdomen', 'Abdominal na máquina', 25, 2.5]],
    C: [['quadriceps', 'Agachamento', 50, 2.5], ['quadriceps', 'Leg press', 120, 5], ['posterior', 'Mesa flexora', 30, 2.5], ['posterior', 'Stiff', 40, 2.5], ['gluteos', 'Elevação pélvica', 60, 5], ['panturrilha', 'Panturrilha em pé', 50, 5]],
  };
  const workouts = [], cycle = ['A', 'B', 'C'];
  let ci = 0, lazyWeek = false;
  for (let d = 0; d <= totalDays; d++) {
    const date = addDays(start, d), wd = new Date(date + 'T12:00:00').getDay();
    if (wd === 1) lazyWeek = R() < 0.12; // algumas semanas fracas, para testar escudo/sequência
    const trains = [1, 2, 4, 5].includes(wd) || (wd === 3 && R() < 0.5) || (wd === 6 && R() < 0.3);
    if (!trains || R() < 0.06 || (lazyWeek && R() < 0.65)) continue;
    for (const [muscle, exercise, startLoad, step] of PLAN[cycle[ci++ % 3]]) {
      const gain = talent[muscle] * (1 - Math.exp(-d / 170));
      let load = startLoad * (1 + gain) - (R() < 0.15 ? step : 0);
      load = d === 0 ? startLoad : Math.max(step, Math.round(load / step) * step);
      workouts.push({ id: uid(), date, muscle, exercise, sets: 3 + (R() < 0.4 ? 1 : 0), reps: 8 + Math.floor(R() * 5), load, ts: d });
    }
  }
  const old = S.data;
  S.data = normalize({
    user: old.user,
    profile: { goal, weeklyGoal: weekly, createdAt: start, baseline: { date: start, weight: baseW, measures: { ...baseM } }, targetWeight: Math.round(goal === 'ganhar' ? baseW + 8 : goal === 'perder' ? baseW - 10 : baseW) },
    workouts, bodylogs, overrides: {}, game: { achLocked: old.game?.achLocked || {}, lastOpen: todayISO() },
  });
  replayGame(S.data, { weeks: true });
  save();
  return { workouts: workouts.length, bodylogs: bodylogs.length };
}

/* ================================================================ ações */
function startGameWeek(d) {
  if (!d.game.startWeek) { d.game.startWeek = weekOf(todayISO()); d.game.lastEvaluatedWeek = null; }
}
function registerWorkout(entry) {
  const d = S.data, ev = [];
  evaluatePastWeeks(d, ev);
  const before = snapshot(d);
  const k = exKey(entry);
  const prev = d.workouts.filter((w) => exKey(w) === k);
  const newDay = !d.workouts.some((w) => w.date === entry.date);
  d.workouts.push(entry);
  applyWorkout(d, entry, ev, prev, newDay);
  if (weekOf(entry.date) === weekOf(todayISO())) checkCurrentWeek(d, ev);
  finishEvents(d, ev, before);
  save(); render(); showEvents(ev);
}
function registerBody(entry) {
  const d = S.data, ev = [];
  evaluatePastWeeks(d, ev);
  const before = snapshot(d);
  d.bodylogs.push(entry);
  applyBodylog(d, entry, ev);
  finishEvents(d, ev, before);
  save(); render(); showEvents(ev);
}
// Ao abrir o app (ou trocar de modo): fecha semanas passadas, detecta "voltou".
function onOpen() {
  const d = S.data;
  S.homeSit = null;
  if (!d.profile) return;
  const ev = [], before = snapshot(d), today = todayISO();
  evaluatePastWeeks(d, ev);
  const last = d.game.lastOpen;
  if (last && daysBetween(last, today) >= 7) {
    const lastW = d.workouts.map((w) => w.date).filter((x) => x <= today).sort().pop();
    S.homeSit = { sit: 'voltou', vars: { dias: daysBetween(lastW || last, today) } };
  }
  d.game.lastOpen = today;
  finishEvents(d, ev, before);
  save();
  if (!S.homeSit) S.homeSit = homeSituation();
  render();
  const major = ev.filter((e) => POPUP_TYPES.has(e.type));
  if (major.length) { S.homeSit = { sit: major[major.length - 1].type, vars: major[major.length - 1] }; render(); showPopups(major); }
}
function setMode(mode) {
  closeSheet(true); popQueue.length = 0; $('#pop')?.remove();
  S.mode = mode; lsSet(KEYS.mode, mode); S.data = loadData(mode);
  S.onb = { step: 0, goal: null, weekly: null, weight: '', target: '', date: '', measures: {} };
  S.tab = 'inicio';
  onOpen(); render(); window.scrollTo(0, 0);
}

const ACTIONS = {
  'tab': (el) => { S.tab = el.dataset.tab; if (S.tab === 'inicio') S.homeSit = S.homeSit || homeSituation(); render(); window.scrollTo(0, 0); },
  'view': (el) => { S.view = el.dataset.view; render(); },
  'range': (el) => { S.range = el.dataset.range; render(); },
  'muscle': (el) => muscleSheet(el.dataset.m),
  'body-hit': (el, e) => bodyHit(el, e),
  'close-sheet': () => closeSheet(),
  'pop-next': () => nextPopup(),
  'more-hist': () => { S.histLimit += 12; render(); },
  'more-body': () => { S.bodyLimit += 15; render(); },
  'tubao-tap': (el) => {
    const s = homeSituation(); S.homeSit = s; s.text = phrase(s.sit, s.vars);
    render();
  },

  'onb-goal': (el) => { S.onb.goal = el.dataset.goal; render(); },
  'onb-weekly': (el) => { S.onb.weekly = +el.dataset.n; render(); },
  'onb-next': () => { if (S.onb.step === 0 && S.onb.goal) S.onb.step = 1; else if (S.onb.step === 1 && S.onb.weekly) S.onb.step = 2; render(); },
  'onb-back': () => {
    const f = $('form[data-form]');
    if (f && S.onb.step === 3) S.onb.measures = readMeasures(f);
    if (f && S.onb.step === 2) { S.onb.weight = f.weight.value; S.onb.target = f.target.value; S.onb.date = f.date.value; }
    S.onb.step = Math.max(0, S.onb.step - 1); render();
  },

  'set-weekly': (el) => {
    const d = S.data, ev = [], before = snapshot(d);
    d.profile.weeklyGoal = +el.dataset.n;
    startGameWeek(d);
    checkCurrentWeek(d, ev);
    finishEvents(d, ev, before);
    save(); S.homeSit = null; render(); showEvents(ev);
    toast(`Meta: ${el.dataset.n} treinos por semana 💪`);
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
    if (!confirm('Apagar este registro de treino? (O XP ganho continua.)')) return;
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
  'admin-logout': () => { setMode('real'); toast('Modo normal'); },
  'gen': (el) => {
    const n = +el.dataset.months;
    if (S.data.profile && (S.data.workouts.length || S.data.bodylogs.length > 1) && !confirm(`Gerar ${n} meses de histórico? Os dados de teste atuais serão substituídos.`)) return;
    if (!S.data.profile) S.data.profile = { goal: S.onb.goal || 'ganhar', weeklyGoal: S.onb.weekly || 4 };
    const r = generateHistory(n);
    S.tab = 'inicio'; S.homeSit = null; render(); window.scrollTo(0, 0);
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
    lsDel(KEYS.admin); setMode('admin'); toast('Dados de teste resetados');
  },
  'wipe-real': () => {
    if (!confirm('Apagar TODOS os seus treinos, pesos, medidas e XP deste aparelho? Isso não pode ser desfeito.')) return;
    if (!confirm('Tem certeza mesmo? Exportou o backup?')) return;
    lsDel(KEYS.real); setMode('real'); toast('Dados apagados');
  },

  // ---- admin: jogo
  'adm-shields': (el) => { S.data.game.shields = +el.dataset.n; save(); render(); },
  'adm-week': (el) => {
    const d = S.data, ev = [], before = snapshot(d);
    if (!d.profile.weeklyGoal) d.profile.weeklyGoal = 4;
    startGameWeek(d);
    const key = 'sim-' + uid(), goal = d.profile.weeklyGoal;
    if (el.dataset.ok === '1') completeWeek(d, key, goal, ev, todayISO()); else failWeek(d, key, 0, ev);
    finishEvents(d, ev, before);
    save(); render();
    if (!ev.some((e) => POPUP_TYPES.has(e.type))) toast('Semana falhada sem sequência ativa: nada a perder');
    showEvents(ev);
  },
  'adm-ach': (el) => {
    const g = S.data.game, id = el.dataset.id;
    if (g.achievements[id]) { delete g.achievements[id]; g.achLocked[id] = true; save(); render(); toast('Conquista bloqueada'); }
    else {
      delete g.achLocked[id]; g.achievements[id] = { at: todayISO() };
      const a = ACH_BY[id]; save(); render();
      showEvents([{ type: 'conquista', conquista: a.name, icon: a.icon, id }]);
    }
  },
  'adm-react': (el) => {
    const sit = el.dataset.sit, g = S.data.game;
    const sample = { type: sit, sit, musculo: 'Peito', rank: 'Ouro', idx: 3, nivel: levelInfo(g.xp).level, semanas: g.streak || 3, faltam: 2, dias: 3, conquista: 'Primeiro recorde', icon: '🏆', exercicio: 'Supino reto', valor: '82,5 kg' };
    S.homeSit = { sit, vars: sample };
    showPopups([sample]);
  },
};
function muscleSheetRefresh(id) {
  const sh = $('#sheet .sheet'), top = sh ? sh.scrollTop : 0;
  closeSheet(true); muscleSheet(id);
  $('#sheet').classList.add('open');
  const s2 = $('#sheet .sheet'); s2.style.transition = 'none'; s2.scrollTop = top;
  requestAnimationFrame(() => { s2.style.transition = ''; });
}

const FORMS = {
  onb1: (f) => {
    const w = toNum(f.weight.value);
    if (!(w > 20 && w < 400)) return toast('Informe um peso válido', true);
    S.onb.weight = f.weight.value; S.onb.target = f.target.value; S.onb.date = f.date.value || todayISO();
    S.onb.step = 3; render();
  },
  onb2: (f) => {
    const o = S.onb, measures = readMeasures(f);
    const date = o.date || todayISO(), weight = toNum(o.weight), target = toNum(o.target);
    const old = S.data;
    S.data = normalize({
      user: old.user,
      profile: { goal: o.goal, weeklyGoal: o.weekly, createdAt: todayISO(), targetWeight: target > 0 ? target : null, baseline: { date, weight, measures } },
      bodylogs: [{ id: uid(), date, weight, measures, baseline: true }],
      game: { achLocked: old.game?.achLocked || {} },
    });
    startGameWeek(S.data);
    S.data.game.lastOpen = todayISO();
    save(); S.tab = 'inicio'; S.homeSit = { sit: 'abrir_app', vars: {} }; render(); window.scrollTo(0, 0);
    toast('Tudo pronto! Bora treinar 💪');
  },
  workout: (f) => {
    const exercise = f.exercise.value.trim();
    const sets = parseInt(f.sets.value, 10), reps = parseInt(f.reps.value, 10);
    const load = f.load.value.trim() ? toNum(f.load.value) : 0, date = f.date.value;
    if (!exercise) return toast('Informe o exercício', true);
    if (!(sets > 0) || !(reps > 0)) return toast('Séries e repetições precisam ser maiores que zero', true);
    if (!(load >= 0)) return toast('Carga inválida', true);
    if (!date) return toast('Informe a data', true);
    if (!isAdmin() && date > todayISO()) return toast('A data não pode ser no futuro', true);
    Object.assign(S.form, { exercise, sets: String(sets), reps: String(reps), load: f.load.value, date });
    registerWorkout({ id: uid(), date, muscle: S.form.muscle, exercise, sets, reps, load, ts: Date.now() });
  },
  body: (f) => {
    const weight = f.weight.value.trim() ? toNum(f.weight.value) : 0;
    const measures = readMeasures(f), date = f.date.value;
    if (f.weight.value.trim() && !(weight > 20 && weight < 400)) return toast('Peso inválido', true);
    if (!weight && !Object.keys(measures).length) return toast('Informe o peso ou alguma medida', true);
    if (!isAdmin() && date > todayISO()) return toast('A data não pode ser no futuro', true);
    registerBody({ id: uid(), date, weight: weight || null, measures });
  },
  target: (f) => { const t = toNum(f.target.value); S.data.profile.targetWeight = t > 0 ? t : null; save(); render(); toast(t > 0 ? 'Meta salva' : 'Meta removida'); },
  base: (f) => {
    const p = S.data.profile, weight = toNum(f.weight.value);
    p.baseline = { date: f.date.value || p.baseline?.date || todayISO(), weight: weight > 0 ? weight : p.baseline?.weight, measures: readMeasures(f) };
    save(); closeSheet(); render(); toast('Base atualizada');
  },
  login: (f) => {
    const u = f.user.value.trim().toUpperCase(), p = f.pass.value.trim();
    if (u !== ADMIN_USER || p !== ADMIN_PASS) { $('#loginErr').textContent = 'Usuário ou senha incorretos.'; return; }
    setMode('admin'); toast('Modo admin ativado');
  },
  'adm-xp': (f) => {
    const v = parseInt(f.v.value, 10);
    if (!v) return toast('Informe um número', true);
    const d = S.data, ev = [], before = snapshot(d);
    addXp(d.game, v, 'admin', todayISO());
    finishEvents(d, ev, before); save(); render(); toast(`${v > 0 ? '+' : ''}${v} XP`); showEvents(ev);
  },
  'adm-level': (f) => {
    const L = clamp(parseInt(f.v.value, 10) || 0, 1, 200);
    if (!f.v.value) return toast('Informe o nível', true);
    const d = S.data, ev = [], before = snapshot(d);
    addXp(d.game, xpForLevel(L) - d.game.xp, 'admin', todayISO());
    finishEvents(d, ev, before); save(); render(); toast(`Nível ${L}`); showEvents(ev);
  },
  'adm-streak': (f) => {
    const n = Math.max(0, parseInt(f.v.value, 10) || 0), g = S.data.game;
    g.streak = n; g.bestStreak = Math.max(g.bestStreak, n);
    const d = S.data, ev = [], before = snapshot(d);
    finishEvents(d, ev, before); save(); render(); toast(`Sequência: ${n} semanas`); showEvents(ev);
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('submit', (e) => {
  const f = e.target, fn = FORMS[f.dataset.form];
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
    if (!obj || (!Array.isArray(obj.workouts) && !Array.isArray(obj.bodylogs))) return toast('Esse arquivo não é um backup do Liftz', true);
    const d = migrate(obj);
    if (!confirm(`Importar ${d.workouts.length} treinos e ${d.bodylogs.length} registros corporais? Os dados ${isAdmin() ? 'de teste ' : ''}atuais serão substituídos.`)) return;
    if (!d.profile) d.profile = S.data.profile;
    S.data = d; save(); onOpen(); toast('Backup importado');
  });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('#pop')) nextPopup(); else closeSheet(); } });

/* ================================================================ início */
const S = {
  mode: lsGet(KEYS.mode) === 'admin' ? 'admin' : 'real',
  data: null, tab: 'inicio', view: 'front', range: 'all', histLimit: 12, bodyLimit: 10,
  form: { muscle: 'peito', exercise: '', sets: '3', reps: '10', load: '' },
  onb: { step: 0, goal: null, weekly: null, weight: '', target: '', date: '', measures: {} },
  scores: null, homeSit: null,
};
const isAdmin = () => S.mode === 'admin';
S.data = loadData(S.mode);
onOpen();
render();
window.LIFTZ = { get data() { return S.data; }, levelInfo, weekOf }; // útil para depurar no console

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

})();
