// Junta el bot y sus dependencias en dist/stickers-con-sonido.zip, listo para usar sin npm.
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const destino = 'dist/stickers-con-sonido';
rmSync('dist', { recursive: true, force: true });
mkdirSync(destino, { recursive: true });

await build({
  entryPoints: ['src/index.js'],
  outfile: `${destino}/bot.mjs`,
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  legalComments: 'eof',
  // Opcionales de Baileys que este bot no usa.
  external: ['sharp', 'jimp', 'link-preview-js', 'audio-decode'],
  // Las dependencias CommonJS empaquetadas necesitan estas tres cosas de Node.
  banner: {
    js: "import{createRequire as __cr}from'node:module';import{fileURLToPath as __fu}from'node:url';import{dirname as __dn}from'node:path';"
      + 'const require=__cr(import.meta.url),__filename=__fu(import.meta.url),__dirname=__dn(__filename);',
  },
});

cpSync('node_modules/baileys-core/dist/wasm', `${destino}/wasm`, { recursive: true });
cpSync('lanzadores/iniciar.sh', `${destino}/iniciar.sh`);
chmodSync(`${destino}/iniciar.sh`, 0o755);
const conCrlf = ruta => readFileSync(ruta, 'utf8').replace(/\r?\n/g, '\r\n');
writeFileSync(`${destino}/INICIAR-Windows.bat`, conCrlf('lanzadores/INICIAR-Windows.bat'));
writeFileSync(`${destino}/LEEME.txt`, conCrlf('LEEME.txt'));

execFileSync('zip', ['-qr9', 'stickers-con-sonido.zip', 'stickers-con-sonido'], { cwd: 'dist' });
console.log('Listo: dist/stickers-con-sonido.zip');
