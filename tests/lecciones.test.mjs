import { createRequire } from 'module';
import { LESSONS } from '../app/src/main/assets/www/js/content/lecciones.js';
import { TPL } from '../app/src/main/assets/www/js/math/engine.js';
const katex = createRequire(import.meta.url)('../app/src/main/assets/www/vendor/katex.min.js');
let bad = 0, n = 0;
const k = (s, w) => { n++; try { katex.renderToString(s, { throwOnError: true, strict: 'error', displayMode: true }); } catch (e) { bad++; console.log('✗', w, e.message); } };
const rich = (s, w) => { const p = s.split(/(\$\$[^$]*\$\$|\$[^$]+\$)/); for (const q of p) if (q[0] === '$') { const m = q.replace(/^\$+|\$+$/g, ''); if (m) k(m, w); } else if ((q.match(/\*\*/g) || []).length % 2 && !/\*\*/.test(p.filter(z => z !== q).join(''))) { bad++; console.log('✗ negritas', w, q); } };
for (const l of LESSONS) {
  if (!TPL.some(t => t.les === l.id)) { bad++; console.log('✗ sin ejercicios', l.id); }
  l.f.forEach(s => k(s, l.id));
  for (const c of l.c) { if (c.p) rich(c.p, l.id); if (c.ojo) rich(c.ojo, l.id); if (c.ej) { k(c.ej.q, l.id); c.ej.s.forEach(s => k(s[1], l.id)); } }
}
console.log(`${LESSONS.length} clases · ${n} fórmulas · viz: ${[...new Set(LESSONS.flatMap(l => l.c.map(c => c.viz)).filter(Boolean))].join(', ')} · ${bad} fallos`);
process.exit(bad ? 1 : 0);
