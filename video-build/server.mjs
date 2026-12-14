// Local-only helper: serves the render page and saves the frames it posts back.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const threeDir = path.join(here, '..', 'node_modules', 'three');
const framesDir = path.join(here, 'frames');
fs.mkdirSync(framesDir, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/frame') {
    const i = String(parseInt(url.searchParams.get('i'), 10)).padStart(4, '0');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => { fs.writeFileSync(path.join(framesDir, `${i}.jpg`), Buffer.concat(chunks)); res.end('ok'); });
    return;
  }
  let file;
  if (url.pathname === '/' ) file = path.join(here, 'render.html');
  else if (url.pathname.startsWith('/three/')) file = path.join(threeDir, url.pathname.slice(7));
  else file = path.join(here, url.pathname);
  const root = url.pathname.startsWith('/three/') ? threeDir : here;
  if (!path.resolve(file).startsWith(path.resolve(root)) || !fs.existsSync(file)) { res.statusCode = 404; res.end('not found'); return; }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(file).pipe(res);
}).listen(5181, '127.0.0.1', () => console.log('render server on http://localhost:5181'));
