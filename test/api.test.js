import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { store } from '../api/store.js';
import { blankPlan, blockers, textFillBlockers, publicPayload, validatePlan } from '../api/model.js';
import { createServer } from '../api/server.js';
import http from 'node:http';

async function temporary(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'yahoo-assistant-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'listings'));
  return root;
}
test('public HTML escapes owner text and never reads internal Markdown', () => {
  const p = blankPlan(); p.description_ja = '<script>bad()</script>\nカビ'; p.description_en = 'Fungus & dust';
  const html = publicPayload(p).description_html;
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('<br>カビ'));
  assert.ok(html.includes('Fungus &amp; dust'));
  assert.ok(!html.includes('<script>'));
});
test('schema rejects invented keys, invalid prices and unsafe photo paths', () => {
  for (const mutate of [p => p.secret = true, p => p.photos = ['../metadata.json'], p => p.opening_price_jpy = 1.5, p => p.shipping.payer = 'unknown', p => p.description_ja = null, p => p.review_required = [null], p => p.closing.date = '2026-02-30', p => p.closing.time = '25:00']) {
    const p = blankPlan(); mutate(p); assert.throws(() => validatePlan(p));
  }
  assert.ok(blockers(blankPlan()).length > 5);
});
test('Windows and Unix description line endings produce identical form payloads', () => {
  const unix = { ...blankPlan(), description_ja: 'チリあり\nカビあり', description_en: 'Dust\nFungus' };
  const windows = { ...unix, description_ja: 'チリあり\r\nカビあり', description_en: 'Dust\rFungus' };
  assert.deepEqual(publicPayload(windows), publicPayload(unix));
  assert.equal(publicPayload(windows).description_html.includes('\r'), false);
});

test('text-only test requires every public field while the saved plan remains incomplete and unreviewed', async t => {
  const root = await temporary(t), records = store(root);
  await records.create('text-test');
  const plan = { ...blankPlan(), title: 'Text test', description_ja: 'チリあり', description_en: 'Dust present', condition_label: '傷や汚れあり', opening_price_jpy: 1000, review_required: ['Verify photo captions'] };
  assert.deepEqual(textFillBlockers(plan), []);
  assert.ok(blockers(plan).includes('Select and review photos'));
  assert.ok(blockers(plan).includes('Verify photo captions'));
  const saved = await records.save('text-test', { version: 0, plan, reviewed: false });
  assert.equal(saved.reviewed, false);
  await assert.rejects(records.save('text-test', { version: 1, plan, reviewed: true }), /blockers/);
  for (const field of ['title', 'description_ja', 'description_en', 'condition_label', 'opening_price_jpy']) {
    const incomplete = { ...plan, [field]: field === 'opening_price_jpy' || field === 'condition_label' ? null : '   ' };
    assert.ok(textFillBlockers(incomplete).includes(`Review ${field}`));
  }
});
test('only complete plans can be marked reviewed and edits create a new approval state', async t => {
  const root = await temporary(t), records = store(root);
  await records.create('camera-kit');
  await mkdir(path.join(root, 'assets/photos/camera-kit'), { recursive: true });
  await writeFile(path.join(root, 'assets/photos/camera-kit/a.jpg'), 'sample');
  const p = { ...blankPlan(), title: 'Camera', description_ja: 'ほこりあり', description_en: 'Dust present', condition_label: '傷や汚れあり', opening_price_jpy: 1000,
    shipping: { payer: 'seller', method: 'Owner choice', origin: '北海道', dispatch_days: '3–7 days' }, closing: { date: '2026-12-04', time: '20:00' }, photos: ['assets/photos/camera-kit/a.jpg'] };
  const reviewed = await records.save('camera-kit', { version: 0, plan: p, reviewed: true });
  assert.equal(reviewed.reviewed, true); assert.equal(reviewed.blockers.length, 0);
  p.description_en = 'Owner revised the public text';
  const revised = await records.save('camera-kit', { version: 1, plan: p, reviewed: false });
  assert.equal(revised.reviewed, false); assert.notEqual(revised.hash, reviewed.hash);
});
test('immutable revisions, stale/concurrent saves, and published reference protection', async t => {
  const root = await temporary(t), records = store(root);
  const initial = await records.create('camera-kit');
  assert.equal(initial.version, 0); assert.equal(initial.plan.shipping.payer, null);
  const meta = await readFile(path.join(root, 'listings/camera-kit/metadata.json'), 'utf8');
  const plan = blankPlan(); plan.title = 'Owner draft';
  const saved = await records.save('camera-kit', { version: 0, plan, reviewed: false });
  assert.equal(saved.version, 1);
  await assert.rejects(records.save('camera-kit', { version: 0, plan, reviewed: false }), /changed/);
  await assert.rejects(records.save('camera-kit', { version: 1, plan, reviewed: true }), /blockers/);
  const outcomes = await Promise.allSettled([records.save('camera-kit', { version: 1, plan, reviewed: false }), records.save('camera-kit', { version: 1, plan, reviewed: false })]);
  assert.equal(outcomes.filter(o => o.status === 'fulfilled').length, 1);
  assert.equal((await records.get('camera-kit')).version, 2);
  assert.equal(await readFile(path.join(root, 'listings/camera-kit/metadata.json'), 'utf8'), meta);
  const published = JSON.parse(meta); published.status = 'active'; published.auction = { auction_id: 'reference' };
  await writeFile(path.join(root, 'listings/camera-kit/metadata.json'), JSON.stringify(published));
  await assert.rejects(records.save('camera-kit', { version: 2, plan, reviewed: false }), /read-only/);
  assert.equal((await readdir(path.join(root, 'listings/camera-kit/assistant-revisions'))).length, 2);
});
test('ordered photos validate ownership, size, missing files and original preservation', async t => {
  const root = await temporary(t), records = store(root);
  await records.create('camera-kit');
  await mkdir(path.join(root, 'assets/photos/camera-kit'), { recursive: true });
  await writeFile(path.join(root, 'assets/photos/camera-kit/a.jpg'), 'photo-a');
  await writeFile(path.join(root, 'assets/photos/camera-kit/b.jpg'), 'photo-b');
  const p = blankPlan(); p.photos = ['assets/photos/camera-kit/b.jpg', 'assets/photos/camera-kit/a.jpg'];
  const r = await records.save('camera-kit', { version: 0, plan: p, reviewed: false });
  assert.deepEqual(r.plan.photos, p.photos);
  await assert.rejects(records.photo('camera-kit', 'assets/photos/other/a.jpg'), /outside/);
  await assert.rejects(records.photo('camera-kit', 'assets/photos/camera-kit/../a.jpg'), /outside/);
  await writeFile(path.join(root, 'assets/photos/camera-kit/large.jpg'), Buffer.alloc(5_000_000));
  await assert.rejects(records.photo('camera-kit', 'assets/photos/camera-kit/large.jpg'), /5 MB/);
  assert.equal(await readFile(path.join(root, 'assets/photos/camera-kit/a.jpg'), 'utf8'), 'photo-a');
});
test('API authentication, origins, host checks, CRUD, invalid JSON and photo allowlist', async t => {
  const root = await temporary(t);
  const server = createServer({ root, token: 'test-token', port: 17392 });
  await new Promise(resolve => server.listen(17392, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const call = (route, options = {}) => fetch(`http://127.0.0.1:17392${route}`, { ...options, headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json', ...options.headers } });
  assert.equal((await call('/api/listings', { headers: { Authorization: 'Bearer wrong' } })).status, 401);
  assert.equal((await call('/api/listings', { headers: { Origin: 'https://untrusted.example' } })).status, 403);
  const wrongHost = await new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:17392/api/listings', { headers: { Host: 'evil.example:17392', Authorization: 'Bearer test-token' } }, response => { response.resume(); resolve(response.statusCode); }).on('error', reject);
  });
  assert.equal(wrongHost, 403);
  const preflight = await call('/api/listings', { method: 'OPTIONS', headers: { Origin: `chrome-extension://${'a'.repeat(32)}` } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), `chrome-extension://${'a'.repeat(32)}`);
  assert.equal((await call('/api/listings', { method: 'POST', body: '{' })).status, 400);
  assert.equal((await call('/api/listings', { method: 'POST', body: 'null' })).status, 400);
  assert.equal((await call('/api/listings', { method: 'POST', body: '{}' })).status, 400);
  assert.equal((await call('/api/listings', { method: 'POST', body: JSON.stringify({ id: '../escape' }) })).status, 400);
  assert.equal((await call('/api/listings', { method: 'POST', body: JSON.stringify({ id: 'new-camera' }) })).status, 201);
  assert.equal((await call('/api/listings')).status, 200);
  assert.equal((await call('/api/listings/new-camera/photo?file=metadata.json')).status, 400);
  const saved = await call('/api/listings/new-camera/plan', { method: 'PUT', body: JSON.stringify({ version: 0, plan: blankPlan(), reviewed: false }) });
  assert.equal(saved.status, 200); assert.equal((await saved.json()).version, 1);
  assert.equal((await call('/api/listings/missing')).status, 404);
});
