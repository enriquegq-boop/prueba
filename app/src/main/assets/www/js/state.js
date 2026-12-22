// Estado de la app: un solo objeto JSON que se guarda en el teléfono con cada cambio.
import { native } from './native.js';
import { LESSONS, LES } from './content/lecciones.js';
import { byId } from './math/engine.js';

// ───────── Fechas (siempre hora local)
const p2 = n => String(n).padStart(2, '0');
export const key = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = () => key(new Date());
export const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const shift = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return key(d); };
export const dow = k => toDate(k).getDay() || 7; // 1 = lunes … 7 = domingo
export const diff = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const DIAS = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const DL = ['', 'L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const longDate = k => `${DIAS[dow(k)]} ${toDate(k).getDate()} de ${MES[toDate(k).getMonth()]}`;
export const hhmm = (h, m) => `${h}:${p2(m)}`;
export const uid = () => Math.random().toString(36).slice(2, 9);
export const nf = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const newAlarm = o => ({ id: uid(), h: 6, m: 30, days: [1, 2, 3, 4, 5], on: true, label: 'Despertar', n: 3, lvl: 1, units: ['lim', 'der', 'int'], scope: 'seen', tone: 'amanecer', vol: 90, vib: true, check: false, ...o });

const fresh = () => ({
  v: 1, rev: 0, name: 'Enrique', start: today(), last: today(), ready: false,
  cfg: { theme: 'auto', goal: 10, lvl: 2, fit: 1, load: 1, typed: 'mix', study: '16:00', work: '17:30', night: '20:30', remind: true, sound: true, voice: true },
  pts: 0, bal: 0, freeze: 1, best: 0,
  days: {}, les: {}, seen: [], errs: [], tasks: [], alarms: [], exams: [], rewards: [], bought: [], medals: {}, cnt: { ex: 0, ok: 0, alarm: 0, early: 0, hunt: 0, pair: 0, work: 0, focus: 0, combo: 0, rush: 0, perfect: 0 },
});

export let S = fresh();
let seen = new Set();
export const seenSet = () => seen;
const subs = new Set();
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach(f => f());

const merge = (base, o) => { for (const k in base) if (o[k] === undefined) o[k] = base[k]; return o; };
export const load = () => {
  let o = null; try { o = JSON.parse(native.load()); } catch (e) { /* primera vez */ }
  const f = fresh();
  S = o && o.v ? merge(f, o) : f;
  S.cfg = merge(f.cfg, S.cfg); S.cnt = merge(f.cnt, S.cnt);
  seen = new Set(S.seen);
  rollover();
  // Las alarmas de una sola vez que ya sonaron quedan apagadas
  const f1 = native.fired(); if (f1.length) { S.alarms.forEach(a => { if (f1.includes(a.id) && !a.days.length) a.on = false; }); save(); }
  emit();
};
export const save = () => { S.rev++; S.seen = [...seen].slice(-20000); native.save(JSON.stringify(S)); };
/** Única puerta para modificar el estado. */
export const mut = fn => { const r = fn(S); settle(); save(); sync(); emit(); return r; };
export const replaceAll = o => { S = merge(fresh(), o); seen = new Set(S.seen); save(); sync(); emit(); };
export const reset = () => { S = fresh(); seen = new Set(); save(); sync(); emit(); };

export const day = (k = today()) => S.days[k] || (S.days[k] = {});
const peek = k => S.days[k] || {};

// ───────── Puntos y niveles
export const earn = (n, why) => {
  const d = day(); n = Math.round(n);
  S.pts = Math.max(0, S.pts + n); S.bal = Math.max(0, S.bal + n); d.p = Math.max(0, (d.p || 0) + n);
  return { n, why };
};
const RANKS = ['Punto', 'Recta', 'Parábola', 'Cúbica', 'Secante', 'Tangente', 'Derivada', 'Integral', 'Serie infinita', 'Euler', 'Gauss', 'Newton'];
export const level = (pts = S.pts) => {
  const need = l => 75 * l * (l - 1); // 0, 150, 450, 900, 1500…
  let l = 1; while (pts >= need(l + 1)) l++;
  return { l, name: l <= RANKS.length ? RANKS[l - 1] : `Leyenda ${l - RANKS.length}`, from: need(l), to: need(l + 1), k: (pts - need(l)) / (need(l + 1) - need(l)) };
};

// ───────── Quehaceres
export const tasksFor = k => {
  const t = today(), wd = dow(k);
  return S.tasks.filter(a => {
    if (a.rep && a.rep.length) return a.rep.includes(wd) && a.from <= k && (!a.to || k < a.to);
    if (a.done) return a.done === k;
    return a.date === k || (k === t && a.date < t);
  }).sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1);
};
export const isDone = (a, k = today()) => (a.rep && a.rep.length ? !!(peek(k).t && peek(k).t[a.id]) : a.done === k);
export const TPTS = { 1: 5, 2: 10, 3: 20 };
export const toggleTask = a => mut(() => {
  const d = day(), k = today(), was = isDone(a), n = TPTS[a.w || 2];
  if (a.rep && a.rep.length) { d.t = d.t || {}; if (was) delete d.t[a.id]; else d.t[a.id] = 1; }
  else S.tasks.find(q => q.id === a.id).done = was ? null : k;
  earn(was ? -n : n);
  return was ? 0 : n;
});

// ───────── Los tres aros
export const rings = (k = today()) => {
  const d = peek(k), ts = tasksFor(k), done = ts.filter(a => isDone(a, k)).length, need = ts.length ? Math.ceil(ts.length * 0.7) : 1;
  const mk = (n, of) => ({ n, of, k: Math.min(1, n / of), ok: n >= of });
  return { mente: mk(d.ok || 0, d.g || S.cfg.goal), cuerpo: mk(d.w || 0, 1), orden: { ...mk(done, need), total: ts.length } };
};
export const closed = k => !!peek(k).c;
export const frozen = k => !!peek(k).z;

const settle = () => {
  const d = day(), r = rings(), n = [r.mente, r.cuerpo, r.orden].filter(o => o.ok).length;
  if (n >= 2 && !d.c) { d.c = 1; earn(20); news.push({ t: 'dia' }); }
  if (n === 3 && !d.f) { d.f = 1; S.cnt.perfect++; earn(50); news.push({ t: 'perfecto' }); }
  if (n < 2 && d.c) { d.c = 0; earn(-20); }
  if (n < 3 && d.f) { d.f = 0; S.cnt.perfect--; earn(-50); }
  S.best = Math.max(S.best, streak());
  for (const m of MEDALS) if (!S.medals[m.id] && m.v() >= m.n) { S.medals[m.id] = today(); news.push({ t: 'medalla', m }); }
};
/** Novedades por celebrar (la interfaz las va sacando). */
export const news = [];

export const streak = () => {
  let k = today(), n = closed(k) ? 1 : 0;
  for (k = shift(k, -1); closed(k) || frozen(k); k = shift(k, -1)) if (closed(k)) n++;
  return n;
};
export const rollover = () => {
  const t = today(); if (S.last === t) return false;
  for (let k = S.last; k < t; k = shift(k, 1)) {
    const prev = shift(k, -1);
    if (!closed(k) && !frozen(k) && (closed(prev) || frozen(prev)) && S.freeze > 0) { S.freeze--; day(k).z = 1; news.push({ t: 'protector', k }); }
  }
  S.last = t; save(); return true;
};

// ───────── Estudio
const L = id => S.les[id] || (S.les[id] = { n: 0, ok: 0, m: 0 });
export const mastery = id => (S.les[id] ? S.les[id].m : 0);
export const isRead = id => !!(S.les[id] && S.les[id].read);
export const addSeen = k => { seen.delete(k); seen.add(k); };
export const EXP = { 1: 8, 2: 10, 3: 14 };
export const answer = (ex, ok, { lvl = S.cfg.lvl, hint = false, combo = 0, pts = true } = {}) => mut(() => {
  const d = day(), l = L(ex.les);
  addSeen(ex.key);
  d.ex = (d.ex || 0) + 1; d.g = S.cfg.goal; S.cnt.ex++; l.n++; l.last = today();
  l.m = Math.min(1, Math.max(0, l.m + (ok ? (1 - l.m) * (hint ? 0.05 : 0.12) : -l.m * 0.12)));
  S.errs = S.errs.filter(e => e !== ex.id);
  if (!ok) { S.errs.unshift(ex.id); S.errs.length = Math.min(S.errs.length, 40); return 0; }
  d.ok = (d.ok || 0) + 1; l.ok++; S.cnt.ok++; S.cnt.combo = Math.max(S.cnt.combo, combo);
  if (!pts) return 0;
  const n = Math.round(EXP[lvl] * (hint ? 0.5 : 1)) + Math.min(5, Math.floor(combo / 3));
  earn(n); return n;
});
/** Lección recomendada: primero lo no visto en orden, luego lo más flojo y olvidado. */
export const nextLesson = () => {
  const ex = S.exams.filter(e => e.date >= today()).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const pool = ex ? LESSONS.filter(l => ex.units.includes(l.u)) : LESSONS.filter(l => l.id !== 'l8');
  return pool.find(l => !isRead(l.id)) || [...pool].sort((a, b) => need(b.id) - need(a.id))[0];
};
const need = id => { const l = S.les[id]; return l ? (1 - l.m) + Math.min(1, diff(l.last || S.start, today()) / 21) : 1; };
export const weakest = (n = 5) => LESSONS.filter(l => S.les[l.id] && (S.les[l.id].n || isRead(l.id))).sort((a, b) => need(b.id) - need(a.id)).slice(0, n).map(l => l.id);
export const errorTpls = () => S.errs.filter(id => byId[id]);
const BASE = ['l1', 'l2', 'd1', 'd2', 'i1', 'i2'];
/** Lecciones que puede usar una alarma. */
export const alarmLessons = a => {
  const inU = id => a.units.includes(LES[id].u);
  const got = a.scope === 'seen' ? LESSONS.filter(l => inU(l.id) && (isRead(l.id) || (S.les[l.id] && S.les[l.id].ok))).map(l => l.id) : LESSONS.filter(l => inU(l.id)).map(l => l.id);
  if (got.length >= 2) return got;
  const b = BASE.filter(inU);
  return b.length ? [...new Set([...got, ...b])] : BASE;
};

// ───────── Medallas
const readIn = u => LESSONS.filter(l => l.u === u && isRead(l.id)).length;
export const MEDALS = [
  { id: 'r3', t: 'Tendencia', d: '3 días de racha', n: 3, v: () => S.best },
  { id: 'r7', t: 'Función creciente', d: '7 días de racha', n: 7, v: () => S.best },
  { id: 'r30', t: 'Sin cota superior', d: '30 días de racha', n: 30, v: () => S.best },
  { id: 'r100', t: 'Tiende a infinito', d: '100 días de racha', n: 100, v: () => S.best },
  { id: 'a1', t: 'Primer amanecer', d: 'Apaga la alarma resolviendo', n: 1, v: () => S.cnt.alarm },
  { id: 'a20', t: 'Sol naciente', d: '20 alarmas resueltas', n: 20, v: () => S.cnt.alarm },
  { id: 'e10', t: 'Madrugador', d: '10 alarmas antes de las 7', n: 10, v: () => S.cnt.early },
  { id: 'x50', t: 'Calentando', d: '50 ejercicios correctos', n: 50, v: () => S.cnt.ok },
  { id: 'x300', t: 'En ritmo', d: '300 ejercicios correctos', n: 300, v: () => S.cnt.ok },
  { id: 'x1000', t: 'Mil al cuaderno', d: '1000 ejercicios correctos', n: 1000, v: () => S.cnt.ok },
  { id: 'c10', t: 'Continua', d: '10 correctas seguidas', n: 10, v: () => S.cnt.combo },
  { id: 'll', t: 'Sin límites', d: 'Todas las clases de límites', n: 8, v: () => readIn('lim') },
  { id: 'ld', t: 'Razón de cambio', d: 'Todas las clases de derivadas', n: 9, v: () => readIn('der') },
  { id: 'li', t: 'Todo suma', d: 'Todas las clases de integrales', n: 9, v: () => readIn('int') },
  { id: 'h20', t: 'Ojo clínico', d: 'Caza 20 errores', n: 20, v: () => S.cnt.hunt },
  { id: 'w1', t: 'Primera repetición', d: 'Termina una rutina', n: 1, v: () => S.cnt.work },
  { id: 'w20', t: 'Mes de hierro', d: 'Termina 20 rutinas', n: 20, v: () => S.cnt.work },
  { id: 'p7', t: 'Perfeccionista', d: '7 días perfectos', n: 7, v: () => S.cnt.perfect },
  { id: 'f600', t: 'Foco total', d: '10 horas de enfoque', n: 600, v: () => S.cnt.focus },
];

// ───────── Sincronizar alarmas, recordatorios y widget con Android
const hm = s => s.split(':').map(Number);
export const nextAlarm = (from = new Date()) => {
  let best = null;
  for (const a of S.alarms) if (a.on) for (let i = 0; i < 8; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, a.h, a.m);
    if (d <= from || (a.days.length && !a.days.includes(d.getDay() || 7))) continue;
    if (!best || d < best.d) best = { a, d }; break;
  }
  return best;
};
export const sync = () => {
  native.setAlarms(S.alarms);
  const t = today(), r = rings(), c = S.cfg, out = [];
  if (c.remind && S.ready) {
    const add = (id, time, days, title, body, skip) => { const [h, m] = hm(time); out.push({ id, h, m, days, title, body, skip: skip ? t : '' }); };
    add('estudio', c.study, [1, 2, 3, 4, 5, 6, 7], 'Hora de estudiar', `Tu meta de hoy: ${c.goal} ejercicios.`, r.mente.ok);
    add('rutina', c.work, [1, 2, 3, 4, 5], 'Toca entrenar', 'Tu rutina en casa está lista. Son unos 25 minutos.', r.cuerpo.ok);
    const s = streak(); add('racha', c.night, [1, 2, 3, 4, 5, 6, 7], s ? `Tu racha de ${s} ${s === 1 ? 'día' : 'días'} está en juego` : 'Aún puedes cerrar el día', 'Cierra 2 de los 3 aros antes de dormir.', closed(t));
  }
  for (const a of S.tasks) if (a.time && !a.done && !(a.to && a.to <= t)) {
    const [h, m] = hm(a.time), rep = a.rep && a.rep.length;
    if (!rep && a.date < t) continue;
    out.push({ id: 't' + a.id, h, m, days: rep ? a.rep : [], date: rep ? '' : a.date, title: a.t, body: 'Quehacer programado para ahora.', skip: isDone(a) ? t : '' });
  }
  native.setReminders(out);
  const na = nextAlarm();
  native.widget({ streak: streak(), pts: peek(t).p || 0, day: t, rings: [r.mente.k, r.cuerpo.k, r.orden.k], next: na ? hhmm(na.a.h, na.a.m) : '' });
};
