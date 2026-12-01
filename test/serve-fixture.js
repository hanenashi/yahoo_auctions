// Local-only browser QA harness. All API writes go to a disposable temp directory.
import http from 'node:http';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '../api/server.js';
import { store } from '../api/store.js';
import { blankPlan } from '../api/model.js';
import { replyTemplate } from '../extension/lib/chatgpt.js';
const repo = fileURLToPath(new URL('../', import.meta.url));
const root = await mkdtemp(path.join(os.tmpdir(), 'yahoo-browser-fixture-'));
await mkdir(path.join(root, 'listings/reference'), { recursive: true });
await writeFile(path.join(root, 'listings/reference/metadata.json'), JSON.stringify({ id: 'reference', status: 'active', auction: { auction_id: 'reference-only' }, items: [{ name: 'Published reference (fixture)' }] }));
await mkdir(path.join(root, 'assets/photos/test-camera'), { recursive: true });
// One-pixel PNG used only to verify download and photo-path handling.
await writeFile(path.join(root, 'assets/photos/test-camera/sample.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=', 'base64'));
const fixtureRecords = store(root);
await fixtureRecords.create('test-camera');
await fixtureRecords.save('test-camera', { version: 0, reviewed: true, plan: { ...blankPlan(), title: 'Fixture camera', description_ja: 'ほこりがあります。', description_en: 'Dust is present.', condition_label: '傷や汚れあり', opening_price_jpy: 1000,
  shipping: { payer: 'seller', method: 'Fixture shipping', origin: '北海道', dispatch_days: '3–7 days' }, closing: { date: '2026-12-04', time: '14:00' }, photos: ['assets/photos/test-camera/sample.png'] } });
const api = createServer({ root, token: 'fixture-only', port: 17391 });
await new Promise(resolve => api.listen(17391, '127.0.0.1', resolve));
const files = {
  '/popup.html': ['extension/popup.html', 'text/html'], '/popup.js': ['extension/popup.js', 'text/javascript'],
  '/popup.css': ['extension/popup.css', 'text/css'], '/fields.js': ['extension/fields.js', 'text/javascript'],
  '/fixture.html': ['test/fixture.html', 'text/html'], '/form-tests.js': ['test/form-tests.js', 'text/javascript'],
  '/shim.js': ['test/shim.js', 'text/javascript'],
  '/lib/plan.js': ['extension/lib/plan.js', 'text/javascript'],
  '/lib/chatgpt.js': ['extension/lib/chatgpt.js', 'text/javascript'],
  '/lib/owner-facts.js': ['extension/lib/owner-facts.js', 'text/javascript'],
  '/lib/i18n.js': ['extension/lib/i18n.js', 'text/javascript']
};
const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/reply.json') {
      const reply = replyTemplate(await fixtureRecords.get('test-camera'));
      reply.listing.title = 'Imported camera'; reply.listing.description_ja = 'ほこりと小さな傷があります。'; reply.listing.description_en = 'Dust and small scratches are present.';
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify(reply));
    }
    if (req.url.startsWith('/api/')) {
      const chunks = []; for await (const chunk of req) chunks.push(chunk); const data = Buffer.concat(chunks);
      const response = await fetch(`http://127.0.0.1:17391${req.url}`, { method: req.method, headers: { Authorization: req.headers.authorization ?? '', 'Content-Type': 'application/json' }, ...(data.length ? { body: data } : {}) });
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
