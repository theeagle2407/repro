// Development-only loopback fixture: real HTTP responses, no personal data or external calls.
import http from 'node:http';
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Local incident test</title><style>body{font:16px system-ui;max-width:650px;margin:70px auto;padding:20px}button{font:inherit;padding:12px 18px}li{margin:10px 0}</style><h1>Local incident test</h1><p>Open DevTools → Network before running the requests. This fixture intentionally returns HTTP errors and a delayed response. Export a sanitized HAR after the results appear.</p><button id="run">Run requests</button><ul id="results"></ul><script src="/run.js"></script></html>`;
const js = `document.getElementById('run').onclick=async()=>{const button=document.getElementById('run'),results=document.getElementById('results');button.disabled=true;results.replaceChildren();for(const path of ['/api/healthy','/api/missing','/api/unavailable','/api/slow']){const start=performance.now(),li=document.createElement('li');try{const r=await fetch(path,{cache:'no-store'});await r.text();li.textContent=path+' · HTTP '+r.status+' · '+Math.round(performance.now()-start)+' ms';}catch{li.textContent=path+' · no response';}results.append(li);}button.disabled=false;};`;
const routes = { '/api/healthy': [200, 0], '/api/missing': [404, 0], '/api/unavailable': [503, 0], '/api/slow': [200, 1350] };
const server = http.createServer((req, res) => { const path = new URL(req.url, 'http://127.0.0.1').pathname; const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(body); }; if (req.method !== 'GET')
    return send(405, 'text/plain', 'Method not allowed'); if (path === '/')
    return send(200, 'text/html; charset=utf-8', html); if (path === '/run.js')
    return send(200, 'text/javascript; charset=utf-8', js); if (path === '/favicon.ico')
    return send(204, 'text/plain', ''); if (!Object.hasOwn(routes, path))
    return send(404, 'text/plain', 'Not found'); const [code, delay] = routes[path]; setTimeout(() => send(code, 'application/json', JSON.stringify({ status: code, fixture: true })), delay); });
server.listen(4174, '127.0.0.1', () => console.log('Local incident test: http://127.0.0.1:4174 (development only)'));
