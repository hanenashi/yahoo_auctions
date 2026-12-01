import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { blankPlan, publicPayload } from '../api/model.js';
import { createServer } from '../api/server.js';
import { CLIPBOARD_BUDGET, MAX_IMPORT_BYTES, textSize, parseReply, previewReply, makeBrief, replyTemplate, portableReply, portableBrief, portableTemplate } from '../extension/lib/chatgpt.js';

const record = () => ({ id: 'camera-kit', version: 3, hash: 'fixture-hash', reference_only: false, reviewed: true,
  plan: { ...blankPlan(), title: 'Camera', description_ja: 'ほこりあり', description_en: 'Dust present', condition_label: '傷や汚れあり', opening_price_jpy: 1000,
    shipping: { payer: 'seller', method: 'Owner choice', origin: '北海道', dispatch_days: '3–7 days' }, closing: { date: '2026-12-04', time: '20:00' },
    photos: ['assets/photos/camera-kit/one.jpg', 'assets/photos/camera-kit/two.jpg'] } });

test('portable replies need no identity or selected photos and retain unknown settings and questions', () => {
  const reply = portableTemplate(); Object.assign(reply.listing, { title: 'Camera', description_ja: 'チリあり', description_en: 'Dust present', condition_label: '傷や汚れあり', opening_price_jpy: 1000, review_required: ['Confirm operation'] });
  const imported = portableReply('```json\n' + JSON.stringify(reply) + '\n```');
  assert.deepEqual(imported.plan.photos, []); assert.equal(imported.reviewed, false);
  assert.equal(imported.plan.shipping.payer, null); assert.equal(imported.plan.closing.date, null);
  assert.ok(imported.blockers.includes('Confirm operation'));
  assert.ok(imported.blockers.includes('Select and review photos'));
  assert.ok(textSize(portableBrief()).clipboardRecommended);
  assert.ok(portableBrief().includes('Return JSON'));
});

test('portable import accepts older replies as new content without reusing identity or photo mappings', () => {
  const legacy = replyTemplate(record()); legacy.draft_id = 'different-camera'; legacy.draft_revision = 1;
  const imported = portableReply(JSON.stringify(legacy));
  assert.deepEqual(imported.plan.photos, []);
  assert.ok(imported.warnings.some(w => w.includes('will not be reused')));
  assert.ok(imported.plan.review_required.some(w => w.includes('captions')));
  for (const mutate of [r => r.publish = true, r => r.listing.photos = ['file.jpg'], r => r.listing.script = 'bad', r => r.listing.opening_price_jpy = -5, r => r.schema_version = 9]) {
    const candidate = structuredClone(legacy); mutate(candidate); assert.throws(() => portableReply(JSON.stringify(candidate)));
  }
});

test('simple import creates separate unreviewed listings and malformed replies create no record', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'yahoo-simple-import-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'listings'));
  const server = createServer({ root, token: 'fixture-token', port: 17394 });
  await new Promise(resolve => server.listen(17394, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const headers = { Authorization: 'Bearer fixture-token', 'Content-Type': 'application/json' };
  const post = text => fetch('http://127.0.0.1:17394/api/imports', { method: 'POST', headers, body: JSON.stringify({ text }) });
  assert.equal((await post('{')).status, 400);
  assert.deepEqual(await (await fetch('http://127.0.0.1:17394/api/listings', { headers })).json(), []);
  const legacy = replyTemplate(record());
  const first = await post(JSON.stringify(legacy)); assert.equal(first.status, 201);
  const a = (await first.json()).record; const b = (await (await post(JSON.stringify(legacy))).json()).record;
  assert.notEqual(a.id, b.id); assert.equal(a.version, 1); assert.equal(a.reviewed, false);
  assert.deepEqual(a.plan.photos, []); assert.equal(a.plan.title, legacy.listing.title);
  assert.ok(a.blockers.length);
});
test('ChatGPT reply maps reviewed IDs to local paths, shows changes and clears approval', () => {
  const r = record(), original = structuredClone(r), reply = replyTemplate(r);
  reply.listing.title = 'Revised title'; reply.listing.photo_ids.reverse(); reply.listing.shipping.payer = 'buyer';
  const preview = previewReply(r, JSON.stringify(reply));
  assert.equal(preview.reviewed, false); assert.equal(preview.source_hash, r.hash);
  assert.deepEqual(preview.plan.photos, [...r.plan.photos].reverse());
  assert.equal(preview.changes.length, 3); assert.equal(preview.blockers.length, 0);
  assert.deepEqual(r, original);
});
test('raw and single fenced JSON accepted; truncation, prose, multiple blocks and BOM handled explicitly', () => {
  const reply = replyTemplate(record()), json = JSON.stringify(reply);
  assert.deepEqual(parseReply(`\uFEFF ${json}`), reply);
  assert.deepEqual(parseReply('```json\r\n' + json + '\r\n```'), reply);
  for (const input of [json.slice(0, -2), 'Here is your reply: ' + json, '```json\n' + json + '\n```\nDone', '```json\n{}\n```\n```json\n{}\n```', '']) assert.throws(() => previewReply(record(), input));
});
test('different item, stale revision, string revision and unknown schemas cannot be imported', () => {
  for (const mutate of [r => r.draft_id = 'other-camera', r => r.draft_revision--, r => r.draft_revision = '3', r => r.schema_version = 2]) {
    const reply = replyTemplate(record()); mutate(reply); assert.throws(() => previewReply(record(), JSON.stringify(reply)));
  }
});
test('rejects publication/approval keys, raw paths, URLs, unknown IDs and duplicate photo IDs', () => {
  for (const mutate of [r => r.reviewed = true, r => r.publish = true, r => r.listing.script = 'alert(1)', r => r.listing.photos = ['assets/photos/camera-kit/one.jpg'],
    r => r.listing.photo_ids = ['photo-99'], r => r.listing.photo_ids = ['photo-01', 'photo-01'], r => r.listing.photo_ids = ['https://example.com/a.jpg'], r => r.listing.photo_ids = [null]]) {
    const reply = replyTemplate(record()); mutate(reply); assert.throws(() => previewReply(record(), JSON.stringify(reply)));
  }
  assert.throws(() => previewReply(record(), JSON.stringify({ ...replyTemplate(record()), __proto__: null, ['__proto__']: { polluted: true } })));
  assert.equal({}.polluted, undefined);
});
test('incomplete imported plans retain blockers; executable-looking text is rendered literally', () => {
  const reply = replyTemplate(record()); reply.listing.opening_price_jpy = null; reply.listing.review_required = ['Confirm accessories'];
  reply.listing.description_ja = '<script>alert(1)</script>';
  const preview = previewReply(record(), JSON.stringify(reply));
  assert.ok(preview.blockers.includes('Confirm accessories')); assert.ok(preview.blockers.includes('Review opening_price_jpy'));
  assert.ok(publicPayload(preview.plan).description_html.includes('&lt;script&gt;'));
  assert.equal(publicPayload(preview.plan).description_html.includes('<script>'), false);
});
test('clipboard budgets account for Japanese UTF-8 and emoji UTF-16 without assuming an Android maximum', () => {
  assert.deepEqual(textSize('日😀'), { utf8: 7, utf16: 6, characters: 2, clipboardRecommended: true });
  assert.equal(textSize('a'.repeat(CLIPBOARD_BUDGET / 2)).clipboardRecommended, true);
  assert.equal(textSize('a'.repeat(CLIPBOARD_BUDGET / 2 + 1)).clipboardRecommended, false);
  const reply = replyTemplate(record()); reply.listing.description_ja = '日'.repeat(7000);
  const input = JSON.stringify(reply);
  assert.equal(textSize(input).clipboardRecommended, false);
  assert.ok(previewReply(record(), input)); // File/large paste import is independent of the copy recommendation.
  assert.throws(() => parseReply(' '.repeat(MAX_IMPORT_BYTES + 1) + '{}'), /120 KiB/);
});
test('brief has bound identity, compact reply and photo IDs, but no local file paths or private metadata', () => {
  const r = record(); r.metadata = { token: 'do-not-export', source_device: 'private-device' };
  const brief = makeBrief(r);
  assert.ok(brief.includes('Saved revision: 3')); assert.ok(brief.includes('photo-01'));
  assert.equal(brief.includes('assets/photos'), false); assert.equal(brief.includes('do-not-export'), false); assert.equal(brief.includes('private-device'), false);
  const reference = { ...r, reference_only: true };
  assert.throws(() => makeBrief(reference), /draft/);
  assert.throws(() => previewReply(reference, JSON.stringify(replyTemplate(r))), /references/);
});
test('API import preview does not write a revision; UTF-8 split across HTTP chunks stays intact', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'yahoo-import-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'listings/new-camera'), { recursive: true });
  await writeFile(path.join(root, 'listings/new-camera/metadata.json'), JSON.stringify({ id: 'new-camera', status: 'draft' }));
  const server = createServer({ root, token: 'fixture-token', port: 17393 });
  await new Promise(resolve => server.listen(17393, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const headers = { Authorization: 'Bearer fixture-token', 'Content-Type': 'application/json' };
  const r = await (await fetch('http://127.0.0.1:17393/api/listings/new-camera', { headers })).json();
  const reply = replyTemplate(r); reply.listing.description_ja = '日本語😀';
  const bytes = Buffer.from(JSON.stringify({ text: JSON.stringify(reply) }));
  const split = bytes.indexOf(Buffer.from('日')) + 1;
  const response = await new Promise((resolve, reject) => {
    const request = http.request('http://127.0.0.1:17393/api/listings/new-camera/import-preview', { method: 'POST', headers }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(text) }));
    });
    request.on('error', reject); request.write(bytes.subarray(0, split)); setTimeout(() => request.end(bytes.subarray(split)), 15);
  });
  assert.equal(response.status, 200); assert.equal(response.body.plan.description_ja, '日本語😀'); assert.equal(response.body.reviewed, false);
  const fresh = await (await fetch('http://127.0.0.1:17393/api/listings/new-camera', { headers })).json();
  assert.equal(fresh.version, 0); assert.equal(fresh.plan.description_ja, '');
  reply.draft_revision = 1;
  const stale = await fetch('http://127.0.0.1:17393/api/listings/new-camera/import-preview', { method: 'POST', headers, body: JSON.stringify({ text: JSON.stringify(reply) }) });
  assert.equal(stale.status, 409);
});
