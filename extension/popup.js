import { FIELDS, operateForm } from './fields.js';
const $ = id => document.getElementById(id);
const BASE = 'http://127.0.0.1:17389';
let record, preview, busy = false;
let dirty = false;
const urls = [];
const inputs = ['title', 'ja', 'en', 'condition', 'price', 'payer', 'method', 'origin', 'dispatch', 'date', 'time', 'photos', 'reviews'];
function message(text, error = false) { $('status').textContent = text; $('status').dataset.error = String(error); }
function invalidate() { dirty = true; preview = null; $('fill').disabled = true; $('preview').disabled = true; $('photosDownload').disabled = true; $('reviewed').checked = false; $('changes').textContent = 'Local edits need saving before preview.'; }
for (const id of inputs) $(id).addEventListener('input', invalidate);
$('reviewed').addEventListener('change', () => { preview = null; $('fill').disabled = true; $('preview').disabled = true; });
async function api(route, options = {}) {
  const response = await fetch(BASE + route, { ...options, headers: { Authorization: `Bearer ${$('token').value.trim()}`, 'Content-Type': 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error((await response.json()).error);
  return response;
}
async function json(route, options) { return (await api(route, options)).json(); }
function clearDownloads() { urls.splice(0).forEach(URL.revokeObjectURL); $('downloads').replaceChildren(); }
function render(r) {
  record = r; preview = null; dirty = false; clearDownloads();
  $('changes').textContent = ''; $('fill').disabled = true;
  const p = r.plan;
  const values = [p.title, p.description_ja, p.description_en, p.condition_label, p.opening_price_jpy, p.shipping.payer, p.shipping.method, p.shipping.origin, p.shipping.dispatch_days, p.closing.date, p.closing.time, p.photos.join('\n'), p.review_required.join('\n')];
  inputs.forEach((id, i) => { $(id).value = values[i] ?? ''; });
  $('editor').disabled = r.reference_only;
  $('reference').hidden = !r.reference_only;
  $('metadata').textContent = JSON.stringify({ metadata: r.metadata, photo_selection: r.photo_selection }, null, 2);
  $('recordInfo').textContent = `${r.id} · ${r.status} · revision ${r.version}${r.reference_only ? ' · read-only reference; never a fill target' : ''}`;
  $('reviewed').checked = r.reviewed;
  $('blockers').textContent = r.reference_only ? 'Create a new record for upcoming equipment.' : r.blockers.join(' • ') || 'Complete plan. Review it before filling.';
  $('preview').disabled = r.reference_only || !r.reviewed;
  $('photosDownload').disabled = r.reference_only || !p.photos.length;
}
function planFromForm() {
  const nullable = id => $(id).value.trim() || null;
  const lines = id => $(id).value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  return { schema_version: 1, title: $('title').value, description_ja: $('ja').value, description_en: $('en').value,
    condition_label: nullable('condition'), opening_price_jpy: nullable('price') === null ? null : Number($('price').value),
    shipping: { payer: nullable('payer'), method: nullable('method'), origin: nullable('origin'), dispatch_days: nullable('dispatch') },
    closing: { date: nullable('date'), time: nullable('time') }, photos: lines('photos'), review_required: lines('reviews') };
}
async function load() {
  preview = null; record = null; $('fill').disabled = true; $('preview').disabled = true; $('photosDownload').disabled = true; $('editor').disabled = true; clearDownloads();
  const id = $('listing').value;
  if (id) {
    const fresh = await json(`/api/listings/${id}`);
    if ($('listing').value !== id) return;
    render(fresh); await chrome.storage.local.set({ listingId: id });
  }
}
async function list(selected) {
  const rows = await json('/api/listings');
  $('listing').replaceChildren(...rows.map(r => new Option(`${r.title} (${r.status})`, r.id)));
  if (rows.some(r => r.id === selected)) $('listing').value = selected;
  await load();
}
function handle(id, action) {
  $(id).addEventListener('click', async () => {
    if (busy) return;
    busy = true; $(id).disabled = true; $('editor').disabled = true; $('listing').disabled = true;
    try { await action(); }
    catch (e) { preview = null; $('fill').disabled = true; message(e.message, true); }
    finally { busy = false; $('editor').disabled = !record || record.reference_only; $('listing').disabled = false; $(id).disabled = id === 'fill' ? !preview || dirty : id === 'preview' ? dirty || !record?.reviewed || record?.reference_only : id === 'photosDownload' ? dirty || !record?.plan.photos.length || record?.reference_only : false; }
  });
}
handle('connect', async () => { await list(); await chrome.storage.local.set({ token: $('token').value.trim() }); $('pairing').open = false; message('Connected to local records.'); });
$('listing').addEventListener('change', () => { if (!busy) load().catch(e => message(e.message, true)); });
handle('reload', load);
handle('create', async () => { const r = await json('/api/listings', { method: 'POST', body: JSON.stringify({ id: $('newId').value.trim() }) }); await list(r.id); message('Created a local draft. Enter only owner-supplied facts.'); });
handle('save', async () => { render(await json(`/api/listings/${record.id}/plan`, { method: 'PUT', body: JSON.stringify({ version: record.version, plan: planFromForm(), reviewed: $('reviewed').checked }) })); message('Saved a local revision. Nothing sent to Yahoo.'); });
async function currentReviewed() {
  if (dirty || !record || record.reference_only || !record.reviewed) throw new Error('Save a reviewed draft plan first');
  const snapshot = record;
  const fresh = await json(`/api/listings/${snapshot.id}`);
  if (dirty || record !== snapshot || fresh.version !== record.version || fresh.hash !== record.hash || !fresh.reviewed || fresh.reference_only) throw new Error('Plan changed; reload and review');
}
handle('preview', async () => {
  await currentReviewed();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'preview', fields: FIELDS, payload: record.payload, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  if (!result?.result) throw new Error('No form preview returned');
  preview = { tabId: tab.id, form: result.result, hash: record.hash, version: record.version };
  $('changes').textContent = JSON.stringify({ fields: result.result.rows, shipping_to_set_manually: record.plan.shipping, closing_to_set_manually: record.plan.closing, photos_in_order: record.plan.photos }, null, 2);
  $('fill').disabled = false; message('Review every before/after value. This preview changes nothing.');
});
handle('fill', async () => {
  await currentReviewed();
  if (!preview || preview.hash !== record.hash || preview.version !== record.version) throw new Error('Preview again');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.id !== preview.tabId) throw new Error('Active tab changed; preview again');
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'fill', fields: FIELDS, payload: record.payload, expected: preview.form, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  preview = null;
  if (!result?.result) throw new Error('No verification returned; inspect the form');
  $('changes').textContent = JSON.stringify(result.result, null, 2); message(result.result.message);
});
handle('photosDownload', async () => {
  clearDownloads();
  for (let i = 0; i < record.plan.photos.length; i++) {
    const file = record.plan.photos[i];
    const response = await api(`/api/listings/${record.id}/photo?file=${encodeURIComponent(file)}`);
    const url = URL.createObjectURL(await response.blob()); urls.push(url);
    const a = document.createElement('a'); a.href = url; a.download = `${String(i + 1).padStart(2, '0')}-${file.split('/').at(-1)}`; a.textContent = a.download; $('downloads').append(a);
  }
  message('Click each numbered file to download a copy. Upload on Yahoo, then visually verify the photo order. Originals are unchanged.');
});
const saved = await chrome.storage.local.get(['token', 'listingId']);
$('token').value = saved.token ?? '';
if (saved.token) { try { await list(saved.listingId); message('Loaded local records.'); } catch (e) { message(e.message, true); $('pairing').open = true; } }
else $('pairing').open = true;
