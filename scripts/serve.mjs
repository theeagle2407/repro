import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const paths = new Set(['/', '/index.html', '/src/app.mjs', '/src/style.css']);
const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
http.createServer(async (req, res) => { const p = new URL(req.url, 'http://localhost').pathname; if (!paths.has(p)) {
    res.writeHead(404);
    return res.end('Not found');
} try {
    const f = resolve(root, p === '/' ? 'index.html' : p.slice(1));
    res.writeHead(200, { 'Content-Type': types[extname(f)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src https://api-testnet.qore.host; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'" });
    res.end(await readFile(f));
}
catch {
    res.writeHead(500);
    res.end('Cannot load file');
} }).listen(4173, '127.0.0.1', () => console.log('Repro: http://127.0.0.1:4173'));
