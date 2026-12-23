import { build } from 'esbuild'; import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
// Con WEB=1 sale la versión que se instala desde el navegador (iPhone). Si no, la que va dentro de la app de Android
const WEB = !!process.env.WEB, S = process.env.SALIDA || (WEB ? '../../docs' : '../android/app/src/main/assets/www'), F = 'node_modules/@fontsource'; rmSync(S, { recursive: true, force: true }); mkdirSync(S + '/fuentes', { recursive: true });
// Todos los sonidos van pegados en un archivo: así cada celular invitado los baja de una vez. De cada toma se anota dónde empieza y cuánto mide
const lista = {}, trozos = []; let van = 0;
for (const f of readdirSync('sonidos').filter(f => f.endsWith('.mp3')).sort()) { const b = readFileSync('sonidos/' + f); (lista[f.replace(/(-\d+)?\.mp3$/, '')] ||= []).push([van, b.length]); trozos.push(b); van += b.length; }
const sonidos = Buffer.concat(trozos); writeFileSync(S + '/sonidos.bin', sonidos); const SONIDOS = JSON.stringify({ v: createHash('sha1').update(sonidos).digest('hex').slice(0, 8), l: lista });
// Las láminas de los fondos llevan su huella en la dirección: si cambian, los navegadores las vuelven a bajar
mkdirSync(S + '/fondos'); const FONDOS = JSON.stringify(Object.fromEntries(readdirSync('fondos').filter(f => f.endsWith('.webp')).map(f => { const b = readFileSync('fondos/' + f); writeFileSync(`${S}/fondos/${f}`, b); return [f.slice(0, -5), createHash('sha1').update(b).digest('hex').slice(0, 8)]; })));
await build({ entryPoints: WEB ? ['src/app.js'] : ['src/app.js', 'src/invitado.js'], define: { SONIDOS, FONDOS, WEB: String(WEB) }, bundle: true, minify: true, format: 'iife', target: ['chrome80', 'safari15'], outdir: S, legalComments: 'none' });
await build({ entryPoints: ['src/estilo.css'], bundle: true, minify: true, outfile: S + '/estilo.css', external: ['fuentes/*'], target: ['chrome80', 'safari15'] });
for (const f of WEB ? ['index.html'] : ['index.html', 'invitado.html']) cpSync(f, `${S}/${f}`); for (const w of [500, 600, 700]) cpSync(`${F}/grenze/files/grenze-latin-${w}-normal.woff2`, `${S}/fuentes/grenze-${w}.woff2`); for (const w of [500, 700, 800]) cpSync(`${F}/alegreya-sans/files/alegreya-sans-latin-${w}-normal.woff2`, `${S}/fuentes/alegreya-${w}.woff2`);
cpSync(`${F}-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2`, S + '/fuentes/gotisch.woff2');
const origen = de => readFileSync(de + '/ORIGEN.md', 'utf8').split('\n## ')[0].replace(/^# .*\n+/, '').replace(/\[([^\]]*)\]\(([^)]*)\)/g, '$1 <$2>').replace(/^\| (.*?) \| (.*) \|$/gm, '$1: $2').replace(/^---.*\n|^(Sonido|Lámina): .*\n/gm, '');
const lic = [['three.js', 'three/LICENSE'], ['Preact', 'preact/LICENSE'], ['htm', 'htm/LICENSE'], ['uqr', 'uqr/LICENSE'], ['Grenze', '@fontsource/grenze/LICENSE'], ['Grenze Gotisch', '@fontsource-variable/grenze-gotisch/LICENSE'], ['Alegreya Sans', '@fontsource/alegreya-sans/LICENSE']]; writeFileSync(S + '/LICENCIAS.txt', lic.map(([n, p]) => { let t = ''; try { t = readFileSync('node_modules/' + p, 'utf8'); } catch { t = 'Ver el paquete ' + p; } return `===== ${n} =====\n${t}`; }).join('\n\n') + `\n\n===== Sonidos =====\n${origen('sonidos')}\n\n===== Fondos =====\n${origen('fondos')}`);

if (WEB) {
  const D = 'instalable/', cabeza = readFileSync(D + 'cabeza.html', 'utf8').replace(/\n\s*/g, ''), pagina = readFileSync(S + '/index.html', 'utf8').replace('</head>', cabeza + '</head>'); writeFileSync(S + '/index.html', pagina); writeFileSync(S + '/.nojekyll', '');
  for (const f of ['manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png']) cpSync(D + f, `${S}/${f}`);
  // Lo que se guarda en el celular y una huella de todo: si algo cambia, los que ya la tienen se actualizan solos
  const todo = readdirSync(S, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name !== '.nojekyll').map(f => `${f.parentPath}/${f.name}`.slice(S.length + 1)).sort(), huella = createHash('sha1'); for (const f of todo) huella.update(f).update(readFileSync(`${S}/${f}`));
  writeFileSync(S + '/sw.js', readFileSync(D + 'sw.js', 'utf8').replace('/*V*/', huella.digest('hex').slice(0, 10)).replace('/*TODO*/', todo.map(f => JSON.stringify(f)).join(',')));
}
