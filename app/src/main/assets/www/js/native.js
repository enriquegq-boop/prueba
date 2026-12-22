// Puente con Android. En un navegador normal (pruebas) simula lo necesario.
const N = window.Native;
export const isApp = !!N;
const j = s => { try { return JSON.parse(s); } catch (e) { return null; } };
const call = (m, ...a) => { try { return N && N[m] ? N[m](...a) : undefined; } catch (e) { console.error('native', m, e); } };

export const native = {
  load: () => (N ? N.load() : localStorage.getItem('ea')) || '',
  save: s => (N ? N.save(s) : localStorage.setItem('ea', s)),
  setAlarms: a => call('setAlarms', JSON.stringify(a)),
  setReminders: r => call('setReminders', JSON.stringify(r)),
  widget: w => call('widget', JSON.stringify(w)),
  notifyAt: (id, ms, title, body) => call('notifyAt', id, String(ms), title, body),
  cancelNotify: id => call('cancelNotify', id),
  haptic: k => (N ? call('haptic', k) : navigator.vibrate && navigator.vibrate(k === 'mal' ? 60 : 15)),
  speak: t => call('speak', t),
  hush: () => call('hush'),
  perms: () => (N ? j(N.perms()) : { notif: true, exact: true, full: true, battery: false, overlay: false }),
  fix: p => call('fix', p),
  alarm: () => (N ? j(N.alarm()) : j(sessionStorage.getItem('alarm') || 'null')),
  solved: () => call('alarmSolved'),
  touch: () => call('alarmTouch'),
  finish: () => (N ? call('alarmFinish') : (location.href = location.pathname)),
  ready: () => call('ready'),
  test: a => (N ? call('testAlarm', JSON.stringify(a)) : (sessionStorage.setItem('alarm', JSON.stringify({ ...a, test: true })), (location.search = '?alarm=1'))),
  preview: (tone, vol) => call('preview', tone, vol),
  stopPreview: () => call('stopPreview'),
  pickTone: () => call('pickTone'),
  exportData: (name, s) => {
    if (N) return call('exportData', name, s);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s])); a.download = name; a.click();
  },
  importData: () => call('importData'),
  dark: () => (N ? !!call('dark') : matchMedia('(prefers-color-scheme: dark)').matches),
  bars: (top, bottom) => call('bars', !!top, !!bottom),
  fired: () => (N && j(N.fired())) || [],
  keepOn: on => call('keepOn', !!on),
};
