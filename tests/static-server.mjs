// Dependency-free static file server for src/, used by `npm run serve` and Playwright's webServer.
// Applies globalHeaders from src/staticwebapp.config.json when that file exists (added in a later story).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
};

function globalHeaders() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(root, 'staticwebapp.config.json'), 'utf8'));
    return cfg.globalHeaders && typeof cfg.globalHeaders === 'object' ? cfg.globalHeaders : {};
  } catch {
    return {};
  }
}

function resolveFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const target = path.resolve(root, '.' + path.posix.normalize('/' + decoded));
  if (target !== root && !target.startsWith(root + path.sep)) return null;
  return target;
}

const server = http.createServer((req, res) => {
  const headers = globalHeaders();
  const send = (status, body, type = 'text/plain; charset=utf-8') => {
    res.writeHead(status, { ...headers, 'Content-Type': type });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method Not Allowed');
  const { pathname } = new URL(req.url, 'http://localhost');
  let file = resolveFile(pathname);
  if (!file) return send(404, 'Not Found');
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const body = fs.readFileSync(file);
    send(200, body, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  } catch {
    send(404, 'Not Found');
  }
});

const arg = process.argv[2];
const port = Number(arg || process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}/`);
});
