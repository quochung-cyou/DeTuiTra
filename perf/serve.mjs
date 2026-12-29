// Static server that mimics Firebase Hosting: brotli/gzip, SPA rewrite, Cache-Control max-age=3600.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const root = path.resolve(process.argv[2] || 'dist-perf'); const port = Number(process.argv[3] || 4173);
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.json':'application/json', '.webmanifest':'application/manifest+json', '.map':'application/json' };
const cache = new Map();
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  const ext = path.extname(f); const type = types[ext] || 'application/octet-stream';
  const ae = req.headers['accept-encoding'] || ''; const enc = /\bbr\b/.test(ae) ? 'br' : /gzip/.test(ae) ? 'gzip' : null;
  const compressible = /html|javascript|css|json|svg|manifest/.test(type);
  const key = f + '|' + (compressible ? enc : '');
  if (!cache.has(key)) {
    let body = fs.readFileSync(f);
    if (compressible && enc === 'br') body = zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
    else if (compressible && enc === 'gzip') body = zlib.gzipSync(body);
    cache.set(key, body);
  }
  const body = cache.get(key);
  const h = { 'content-type': type, 'content-length': body.length, 'cache-control': 'max-age=3600' };
  if (compressible && enc) h['content-encoding'] = enc;
  res.writeHead(200, h); res.end(body);
}).listen(port, '127.0.0.1', () => console.log('serving', root, 'on', port));
