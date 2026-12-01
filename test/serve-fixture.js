// Local-only browser QA harness. All API writes go to a disposable temp directory.
import http from 'node:http';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '../api/server.js';
const repo = fileURLToPath(new URL('../', import.meta.url));
const root = await mkdtemp(path.join(os.tmpdir(), 'yahoo-browser-fixture-'));
await mkdir(path.join(root, 'listings/reference'), { recursive: true });
await writeFile(path.join(root, 'listings/reference/metadata.json'), JSON.stringify({ id: 'reference', status: 'active', auction: { auction_id: 'reference-only' }, items: [{ name: 'Published reference (fixture)' }] }));
await mkdir(path.join(root, 'assets/photos/test-camera'), { recursive: true });
// One-pixel PNG used only to verify download and photo-path handling.
await writeFile(path.join(root, 'assets/photos/test-camera/sample.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=', 'base64'));
const api = createServer({ root, token: 'fixture-only', port: 17391 });
await new Promise(resolve => api.listen(17391, '127.0.0.1', resolve));
const files = {
  '/popup.html': ['extension/popup.html', 'text/html'], '/popup.js': ['extension/popup.js', 'text/javascript'],
  '/popup.css': ['extension/popup.css', 'text/css'], '/fields.js': ['extension/fields.js', 'text/javascript'],
  '/fixture.html': ['test/fixture.html', 'text/html'], '/form-tests.js': ['test/form-tests.js', 'text/javascript'],
  '/shim.js': ['test/shim.js', 'text/javascript']
};
const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith('/api/')) {
      let data = ''; for await (const chunk of req) data += chunk;
      const response = await fetch(`http://127.0.0.1:17391${req.url}`, { method: req.method, headers: { Authorization: req.headers.authorization ?? '', 'Content-Type': 'application/json' }, ...(data ? { body: data } : {}) });
      res.writeHead(response.status, { 'Content-Type': response.headers.get('content-type') }); return res.end(Buffer.from(await response.arrayBuffer()));
    }
    const entry = files[new URL(req.url, 'http://127.0.0.1:17390').pathname];
    if (!entry) { res.writeHead(404); return res.end('Not found'); }
    let source = await readFile(path.join(repo, entry[0]), 'utf8');
    if (entry[0] === 'extension/popup.html') source = source.replace('<script type="module"', '<script src="shim.js"></script><script type="module"');
    if (entry[0] === 'extension/popup.js') source = source.replace('http://127.0.0.1:17389', 'http://127.0.0.1:17390');
    if (entry[0] === 'test/fixture.html') source = source.replace('</body>', '<hr><button id="runTests" type="button">Run form safety checks</button><pre id="results" role="status">Tests not run</pre><script type="module" src="form-tests.js"></script></body>');
    res.writeHead(200, { 'Content-Type': `${entry[1]}; charset=utf-8`, 'Cache-Control': 'no-store' }); res.end(source);
  } catch (e) { res.writeHead(500); res.end(e.message); }
});
server.listen(17390, '127.0.0.1', () => console.log('QA fixture (temporary records): http://127.0.0.1:17390/popup.html\nForm checks: http://127.0.0.1:17390/fixture.html'));
async function cleanup() { await Promise.all([new Promise(r => server.close(r)), new Promise(r => api.close(r))]); await rm(root, { recursive: true, force: true }); }
process.on('SIGINT', async () => { await cleanup(); process.exit(); });
process.on('SIGTERM', async () => { await cleanup(); process.exit(); });
