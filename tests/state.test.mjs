import assert from 'assert';
let T = new Date(2026, 0, 5, 9, 0); const RD = Date; // lunes
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(T.getTime()); } static now() { return T.getTime(); } };
const mem = {}; globalThis.window = {}; globalThis.localStorage = { getItem: k => mem[k] || null, setItem: (k, v) => (mem[k] = v) };
const st = await import('../app/src/main/assets/www/js/state.js');
const go = n => { T = new RD(T.getFullYear(), T.getMonth(), T.getDate() + n, 9, 0); st.rollover(); };
st.load();
const ex = { id: 'der.pot.evaluar', les: 'd2', key: 'k' };
let i = 0; const study = n => { while (n--) st.answer({ ...ex, key: 'k' + i++ }, true); };
st.mut(s => s.tasks.push({ id: 'a', t: 'Cama', rep: [1, 2, 3, 4, 5, 6, 7], from: st.today(), w: 2 }));
assert.equal(st.streak(), 0);
study(10); assert.equal(st.rings().mente.ok, true); assert.equal(st.closed(st.today()), false);
const p0 = st.S.pts; st.toggleTask(st.S.tasks[0]); assert.equal(st.closed(st.today()), true); assert.equal(st.streak(), 1); assert.equal(st.S.pts, p0 + 10 + 20);
st.toggleTask(st.S.tasks[0]); assert.equal(st.S.pts, p0, 'desmarcar devuelve los puntos'); assert.equal(st.streak(), 0);
st.toggleTask(st.S.tasks[0]);
st.mut(() => { st.day().w = 1; }); assert.equal(st.S.cnt.perfect, 1);
go(1); assert.equal(st.streak(), 1, 'ayer cuenta aunque hoy no esté cerrado'); assert.equal(st.isDone(st.S.tasks[0]), false, 'la tarea diaria se reinicia');
study(10); st.toggleTask(st.S.tasks[0]); assert.equal(st.streak(), 2);
go(2); assert.equal(st.S.freeze, 0); assert.equal(st.streak(), 2, 'el protector salva un día'); 
study(10); st.toggleTask(st.S.tasks[0]); assert.equal(st.streak(), 3); assert.ok(st.S.medals.r3);
go(2); assert.equal(st.streak(), 0, 'sin protector se pierde'); assert.equal(st.S.best, 3);
// tarea única atrasada
st.mut(s => s.tasks.push({ id: 'b', t: 'Pagar', date: st.shift(st.today(), -2), w: 3 })); assert.ok(st.tasksFor(st.today()).some(t => t.id === 'b'));
st.toggleTask(st.S.tasks[1]); go(1); assert.ok(!st.tasksFor(st.today()).some(t => t.id === 'b'));
// próxima alarma: lunes a viernes 6:30
st.mut(s => (s.alarms = [st.newAlarm({ h: 6, m: 30 })]));
const n = st.nextAlarm(new Date(2026, 0, 9, 7, 0)).d; assert.equal(st.key(n), '2026-01-12'); // viernes 7:00 → lunes
assert.equal(st.key(st.nextAlarm(new Date(2026, 0, 9, 6, 0)).d), '2026-01-09');
assert.equal(st.level(0).l, 1); assert.equal(st.level(150).l, 2); assert.equal(st.level(449).l, 2);
assert.deepEqual(st.alarmLessons({ units: ['der'], scope: 'seen' }).sort(), ['d1', 'd2']);
const snap = JSON.parse(mem.ea); st.load(); assert.equal(st.S.pts, snap.pts);
console.log('estado: todo correcto');
