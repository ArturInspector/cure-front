import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 3000);
const BACKEND_RAW = (process.env.BACKEND_URL || process.env.ENGINE || 'https://89-187-77-118.sslip.io').replace(/\/+$/, '');
const BACKEND = new URL(BACKEND_RAW);
const PROXY_PREFIXES = ['/api/', '/desk/', '/mcp', '/.well-known/', '/oauth/'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

function shouldProxy(urlPath) {
  return (
    urlPath === '/api' ||
    urlPath === '/desk' ||
    urlPath === '/mcp' ||
    urlPath === '/join.txt' ||
    urlPath === '/skills.md' ||
    PROXY_PREFIXES.some((p) => urlPath.startsWith(p))
  );
}

function proxyRequest(req, res) {
  const client = BACKEND.protocol === 'https:' ? https : http;
  const headers = { ...req.headers };
  headers.host = BACKEND.host;
  delete headers['content-length'];
  if (req.headers['content-length']) {
    headers['content-length'] = req.headers['content-length'];
  }
  const xff = req.headers['x-forwarded-for'];
  const remote = req.socket?.remoteAddress || '';
  if (remote) {
    headers['x-forwarded-for'] = xff ? `${xff}, ${remote}` : remote;
  }
  headers['x-forwarded-proto'] = req.headers['x-forwarded-proto'] || 'https';
  headers['x-forwarded-host'] = req.headers.host || '';

  const upstream = client.request(
    {
      protocol: BACKEND.protocol,
      hostname: BACKEND.hostname,
      port: BACKEND.port || (BACKEND.protocol === 'https:' ? 443 : 80),
      method: req.method,
      path: req.url,
      headers,
    },
    (upRes) => {
      const outHeaders = { ...upRes.headers };
      const ct = String(upRes.headers['content-type'] || '');
      if (ct.includes('text/event-stream')) {
        outHeaders['cache-control'] = 'no-cache, no-transform';
        outHeaders['x-accel-buffering'] = 'no';
      } else if (!outHeaders['cache-control']) {
        outHeaders['cache-control'] = 'no-store';
      }
      res.writeHead(upRes.statusCode || 502, outHeaders);
      if (ct.includes('text/event-stream')) {
        res.flushHeaders();
      }
      upRes.pipe(res);
    },
  );

  upstream.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: { code: 'bad_gateway', message: err.message } }));
  });

  res.on('close', () => {
    if (!res.writableEnded && !upstream.destroyed) upstream.destroy();
  });

  req.pipe(upstream);
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const safePath = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = fs.statSync(filePath);
    }
  } catch {
    filePath = path.join(DIST_DIR, 'index.html');
    try {
      stat = fs.statSync(filePath);
    } catch {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Frontend build not found (run npm run build).');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const isAsset = filePath.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, service: 'cure-front', backend: BACKEND_RAW }));
    return;
  }
  if (shouldProxy(urlPath)) {
    proxyRequest(req, res);
    return;
  }
  serveStatic(req, res, urlPath);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`cure-front listening on http://0.0.0.0:${PORT} -> backend ${BACKEND_RAW}`);
});
