import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { emptyFacts, validateFacts } from '../extension/lib/owner-facts.js';
import { portableReply, portableTemplate, portableBrief, repairBrief, textSize, previewReply } from '../extension/lib/chatgpt.js';
import { createServer } from '../api/server.js';

const facts = () => ({ item_name: 'PENTAX-A MACRO 100mm F4', condition_label: '傷や汚れあり', opening_price_jpy: 8000, accessories: ['前後キャップ'], defects: ['薄い曇り。逆光時は未確認'] });
function reply() {
  const value = portableTemplate();
  Object.assign(value.listing, { title: 'PENTAX macro', description_ja: '薄い曇りあり。逆光時は未確認。前後キャップ付き。', description_en: 'Faint haze. Backlight performance untested. Front and rear caps included.',
    item_name: 'Different lens', condition_label: '未使用', opening_price_jpy: 4000, accessories: ['フード'], defects: [] });
  return JSON.stringify(value);
}
test('AI proposals cannot silently overwrite confirmed values; each accepted change is explicit', () => {
  const locked = facts(), result = portableReply(reply(), { confirmed_facts: locked });
  assert.equal(result.plan.opening_price_jpy, 8000); assert.equal(result.plan.condition_label, '傷や汚れあり');
  assert.deepEqual(result.confirmed_facts, locked); assert.equal(result.conflicts.length, 5); assert.equal(result.facts_review_required, true);
  const accepted = portableReply(reply(), { confirmed_facts: locked, accepted_changes: ['opening_price_jpy', 'accessories'] });
  assert.equal(accepted.plan.opening_price_jpy, 4000); assert.equal(accepted.plan.condition_label, '傷や汚れあり');
  assert.deepEqual(accepted.confirmed_facts.accessories, ['フード']); assert.deepEqual(accepted.confirmed_facts.defects, locked.defects);
  assert.equal(locked.opening_price_jpy, 8000);
  for (const keys of [['publish'], ['opening_price_jpy', 'opening_price_jpy']]) assert.throws(() => portableReply(reply(), { confirmed_facts: locked, accepted_changes: keys }));
});
test('missing AI fact fields do not erase owner evidence or promote unreviewed AI claims', () => {
  const value = JSON.parse(reply()); delete value.listing.item_name; delete value.listing.accessories; delete value.listing.defects;
  value.listing.opening_price_jpy = null;
  const checked = portableReply(JSON.stringify(value), { confirmed_facts: facts() });
  assert.ok(checked.unreported.includes('defects')); assert.ok(checked.unreported.includes('opening_price_jpy'));
  assert.equal(checked.plan.opening_price_jpy, 8000); assert.deepEqual(checked.confirmed_facts, facts());
  const unconfirmed = portableReply(reply());
  assert.deepEqual(unconfirmed.confirmed_facts, emptyFacts()); assert.equal(unconfirmed.facts_review_required, false);
  assert.throws(() => validateFacts({ ...facts(), execute: 'bad' }));
  assert.throws(() => previewReply({ reference_only: false, confirmed_facts: facts() }, '{}'), /確認済み情報/);
});
test('Japanese conversation and repair prompts preserve context and use file fallback instead of truncation', () => {
  const prompt = portableBrief({ confirmed_facts: facts() });
  assert.ok(prompt.startsWith('ヤフオク')); assert.ok(prompt.includes('日本語で相談')); assert.ok(prompt.includes('薄い曇り'));
  assert.ok(textSize(prompt).clipboardRecommended);
  assert.ok(portableBrief({ language: 'en' }).startsWith('Help me'));
  const repaired = repairBrief({ replyText: '{"broken":', error: new Error('Invalid or incomplete JSON'), confirmed_facts: facts() });
  assert.equal(repaired.needs_original_file, false); assert.ok(repaired.text.includes('{"broken":')); assert.ok(repaired.text.includes('推測')); assert.ok(repaired.text.includes('8000'));
  const long = repairBrief({ replyText: '日'.repeat(40000), error: new Error('Invalid or incomplete JSON'), confirmed_facts: facts() });
  assert.equal(long.needs_original_file, true); assert.ok(textSize(long.text).clipboardRecommended);
  assert.ok(long.text.includes('添付')); assert.ok(!long.text.includes('日'.repeat(100)));
});
test('API requires prose review for owner facts, applies explicit decisions and preserves evidence in revisions', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'yahoo-owner-facts-'));
  t.after(() => rm(root, { recursive: true, force: true })); await mkdir(path.join(root, 'listings'));
  const server = createServer({ root, token: 'fixture-token', port: 17395 });
  await new Promise(resolve => server.listen(17395, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => server.close(resolve)));
  const headers = { Authorization: 'Bearer fixture-token', 'Content-Type': 'application/json' };
  const call = (route, body, method = 'POST') => fetch(`http://127.0.0.1:17395${route}`, { method, headers, body: JSON.stringify(body) });
  const body = { text: reply(), confirmed_facts: facts(), accepted_changes: [] };
  assert.equal((await call('/api/imports', body)).status, 400);
  assert.deepEqual(await (await fetch('http://127.0.0.1:17395/api/listings', { headers })).json(), []);
  const response = await call('/api/imports', { ...body, facts_reviewed: true }); assert.equal(response.status, 201);
  const saved = (await response.json()).record; assert.equal(saved.plan.opening_price_jpy, 8000); assert.equal(saved.reviewed, false);
  assert.deepEqual(saved.confirmed_facts, facts());
  const revised = await call(`/api/listings/${saved.id}/plan`, { version: 1, plan: saved.plan, reviewed: false }, 'PUT');
  assert.deepEqual((await revised.json()).confirmed_facts, facts());
  const accepted = await call('/api/imports', { ...body, facts_reviewed: true, accepted_changes: ['opening_price_jpy'] });
  assert.equal((await accepted.json()).record.plan.opening_price_jpy, 4000);
  assert.equal((await call('/api/imports', { ...body, facts_reviewed: true, accepted_changes: ['publish'] })).status, 400);
  const forged = JSON.parse(reply()); forged.facts_reviewed = true;
  assert.equal((await call('/api/imports', { text: JSON.stringify(forged) })).status, 400);
});
