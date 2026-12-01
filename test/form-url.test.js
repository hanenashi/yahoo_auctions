import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { operateForm, FIELDS } from '../extension/fields.js';

test('both observed Yahoo new-listing routes reach field preflight; other targets stay blocked', async () => {
  const probe = async href => {
    let inspected = false;
    const context = vm.createContext({ URL, location: { href }, document: { querySelectorAll() { inspected = true; throw new Error('Field preflight reached'); } } });
    const run = vm.runInContext(`(${operateForm.toString()})`, context);
    const result = await run({ action: 'preview', fields: FIELDS, payload: {}, captureErrors: true });
    return { inspected, error: result.error };
  };
  for (const href of ['https://auctions.yahoo.co.jp/jp/show/submit?category=0', 'https://auctions.yahoo.co.jp/sell/jp/show/submit']) {
    assert.deepEqual(await probe(href), { inspected: true, error: 'Field preflight reached' });
  }
  for (const href of ['http://auctions.yahoo.co.jp/jp/show/submit', 'https://auctions.yahoo.co.jp:444/jp/show/submit', 'https://example.com/jp/show/submit', 'https://auctions.yahoo.co.jp/jp/auction/123', 'https://auctions.yahoo.co.jp/jp/show/submit/confirm', 'https://auctions.yahoo.co.jp/jp/show/submit?aID=123', 'https://auctions.yahoo.co.jp/sell/jp/show/submit?auctionID=123']) {
    const result = await probe(href);
    assert.equal(result.inspected, false, href);
    assert.match(result.error, /not supported|Existing auction targets/, href);
  }
});
