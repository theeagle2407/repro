import { build } from 'esbuild';
import { mkdir, copyFile, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist/src', { recursive: true });
await build({ entryPoints: ['src/app.mjs'], bundle: true, platform: 'browser', format: 'esm', target: 'es2022', outfile: 'dist/src/app.mjs', minify: true, legalComments: 'linked' });
await copyFile('index.html', 'dist/index.html');
await copyFile('src/style.css', 'dist/src/style.css');
await copyFile('_headers', 'dist/_headers');
console.log('Browser bundle created in dist/');
