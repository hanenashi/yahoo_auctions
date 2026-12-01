import { FIELDS, operateForm } from './fields.js';
const $ = selector => document.querySelector(selector);
const payload = { title: 'カメラ test', description_html: '<div lang="ja">カビの記載</div><hr><div lang="en">Fungus disclosed</div>', condition_label: '傷や汚れあり', opening_price_jpy: 4500 };
async function run() {
  const result = $('#results'); result.textContent = 'Running…';
  const passes = [];
  const check = (ok, label) => { if (!ok) throw new Error(label); passes.push(`PASS ${label}`); };
  const call = (action, expected) => operateForm({ action, fields: FIELDS, payload, expected, fixture: true });
  const rejects = async (fn, text) => { try { await fn(); } catch (e) { if (!e.message.includes(text)) throw e; return; } throw new Error(`Expected rejection: ${text}`); };
  try {
    const title = $('#fleaTitleForm'); title.value = 'Previous title';
    let preview = await call('preview'); check(title.value === 'Previous title', 'Preview leaves form unchanged');
    title.value = 'Manually changed';
    await rejects(() => call('fill', preview), 'changed since preview');
    check(title.value === 'Manually changed', 'Stale preview cannot overwrite user changes');
    const desc = $('textarea'); desc.hidden = true;
    await rejects(() => call('preview'), 'unavailable'); desc.hidden = false;
    check(true, 'Hidden HTML description is rejected');
    const duplicate = title.cloneNode(); title.after(duplicate);
    await rejects(() => call('preview'), 'ambiguous'); duplicate.remove();
    check(true, 'Duplicate selectors are rejected');
    const condition = $('select'); condition.options[1].textContent = 'Changed platform label';
    await rejects(() => call('preview'), 'not recognized'); condition.options[1].textContent = '傷や汚れあり';
    check(true, 'Unrecognized condition is rejected');
    preview = await call('preview');
    const reordered = { url: preview.url, rows: preview.rows.map(row => Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b)))) };
    const filled = await call('fill', reordered);
    check(true, 'Chrome object-key reordering does not invalidate an unchanged preview');
    check(filled.verified.every(v => v.matched) && title.value === payload.title && desc.value === payload.description_html && condition.value === 'worn' && $('#auc_StartPrice_auction').value === '4500', 'Four public fields filled and verified');
    check(window.clicks === 0 && window.submissions === 0, 'No draft-save click, publication click, or form submission');
    history.replaceState(null, '', '/public-auction');
    const captured = await operateForm({ action: 'preview', fields: FIELDS, payload, fixture: true, captureErrors: true });
    check(captured.error?.includes('not supported'), 'Injection failures return actionable structured errors');
    await rejects(() => call('preview'), 'not supported'); history.replaceState(null, '', '/fixture.html');
    check(true, 'Unsupported pages are blocked');
    const listener = () => { title.value = 'Rejected by site'; };
    title.addEventListener('change', listener);
    preview = await call('preview'); await rejects(() => call('fill', preview), 'did not retain');
    title.removeEventListener('change', listener); check(true, 'Post-fill verification catches site overrides');
    result.textContent = `${passes.join('\n')}\n${passes.length} checks passed`;
  } catch (e) { result.textContent = `${passes.join('\n')}\nFAIL ${e.message}`; }
}
$('#runTests').addEventListener('click', run);
