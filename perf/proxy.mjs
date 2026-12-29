// TCP latency proxy: adds ONE_WAY ms to every chunk in each direction (order-preserving),
// so a request/response round trip costs ~2*ONE_WAY. Also counts connections and bytes.
// Control: GET http://127.0.0.1:9300/stats , GET /reset , GET /latency?ms=40
import net from 'node:net';
import http from 'node:http';

let ONE_WAY = Number(process.env.ONE_WAY_MS ?? 40);
const MAP = [ { listen: 8181, target: 8080, name: 'firestore' }, { listen: 9199, target: 9099, name: 'auth' } ];
const stats = {};
const reset = () => MAP.forEach((m) => (stats[m.name] = { connections: 0, bytesUp: 0, bytesDown: 0 }));
reset();

// Order-preserving delayed pipe. Close is also delayed (after the last chunk) and graceful (FIN, never RST):
// a hard destroy() sends the Firestore emulator a TCP reset, which sends its WebChannel layer into an
// endless error loop (multi-GB logs). Real servers don't do that; this is an emulator artifact.
function delayedPipe(dst, getDelay) {
  let last = 0;
  return {
    write(chunk) {
      const at = Math.max(Date.now() + getDelay(), last); last = at;
      setTimeout(() => { if (!dst.destroyed && dst.writable) dst.write(chunk); }, at - Date.now());
    },
    end() {
      const wait = Math.max(0, last - Date.now()) + getDelay();
      setTimeout(() => { if (!dst.destroyed) dst.end(); setTimeout(() => dst.destroy(), 3000).unref(); }, wait);
    },
  };
}

for (const m of MAP) {
  net.createServer({ allowHalfOpen: true }, (client) => {
    stats[m.name].connections++;
    const up = net.connect({ port: m.target, host: '127.0.0.1', allowHalfOpen: true });
    client.setNoDelay(true); up.setNoDelay(true);
    const toUp = delayedPipe(up, () => ONE_WAY), toClient = delayedPipe(client, () => ONE_WAY);
    client.on('data', (c) => { stats[m.name].bytesUp += c.length; toUp.write(c); });
    up.on('data', (c) => { stats[m.name].bytesDown += c.length; toClient.write(c); });
    let closedUp = false, closedClient = false;
    const endUp = () => { if (!closedUp) { closedUp = true; toUp.end(); } };
    const endClient = () => { if (!closedClient) { closedClient = true; toClient.end(); } };
    client.on('end', endUp); client.on('close', endUp); client.on('error', endUp);
    up.on('end', endClient); up.on('close', endClient); up.on('error', endClient);
  }).listen(m.listen, '127.0.0.1');
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/reset') reset();
  if (u.pathname === '/latency') ONE_WAY = Number(u.searchParams.get('ms'));
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ oneWayMs: ONE_WAY, ...stats }));
}).listen(9300, '127.0.0.1', () => console.log('proxy up, one-way ms =', ONE_WAY));
