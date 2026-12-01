import { FIELDS, operateForm } from './fields.js';
import { makeBrief, replyTemplate, textSize, MAX_IMPORT_BYTES } from './lib/chatgpt.js';
import { blankPlan, blockers } from './lib/plan.js';
const $ = id => document.getElementById(id);
const BASE = 'http://127.0.0.1:17389';
let record, preview, busy = false;
let dirty = false;
let clearedForImport = false;
let pendingImport = null;
const urls = [];
const briefUrls = [];
const inputs = ['title', 'ja', 'en', 'condition', 'price', 'payer', 'method', 'origin', 'dispatch', 'date', 'time', 'photos', 'reviews'];
function message(text, error = false) { $('status').textContent = text; $('status').dataset.error = String(error); }
function resetFormPreview() { preview = null; $('fill').disabled = true; $('clearForm').disabled = true; }
function clearImportPreview() { pendingImport = null; $('applyImport').disabled = true; $('importPreview').textContent = ''; }
function invalidate() { dirty = true; clearedForImport = false; resetFormPreview(); clearImportPreview(); $('preview').disabled = true; $('photosDownload').disabled = true; $('reviewed').checked = false; $('changes').textContent = 'Local edits need saving before preview.'; }
for (const id of inputs) $(id).addEventListener('input', invalidate);
$('reviewed').addEventListener('change', () => { resetFormPreview(); $('preview').disabled = true; });
async function api(route, options = {}) {
  const response = await fetch(BASE + route, { ...options, headers: { Authorization: `Bearer ${$('token').value.trim()}`, 'Content-Type': 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error((await response.json()).error);
  return response;
}
async function json(route, options) { return (await api(route, options)).json(); }
function clearDownloads() { urls.splice(0).forEach(URL.revokeObjectURL); $('downloads').replaceChildren(); }
function sizeLabel(text) {
  const size = textSize(text);
  return `${size.characters} characters · UTF-8 ${(size.utf8 / 1024).toFixed(1)} KiB · UTF-16 ${(size.utf16 / 1024).toFixed(1)} KiB${size.clipboardRecommended ? ' · within suggested copy budget' : ' · use a file; above suggested copy budget'}`;
}
function resetExchange() {
  clearImportPreview(); briefUrls.splice(0).forEach(URL.revokeObjectURL); $('briefDownloads').replaceChildren();
  for (const id of ['brief', 'jsonInput', 'jsonFile']) $(id).value = '';
  $('briefSize').textContent = ''; $('jsonSize').textContent = ''; $('copyBrief').disabled = true;
}
function writePlan(p) {
  const values = [p.title, p.description_ja, p.description_en, p.condition_label, p.opening_price_jpy, p.shipping.payer, p.shipping.method, p.shipping.origin, p.shipping.dispatch_days, p.closing.date, p.closing.time, p.photos.join('\n'), p.review_required.join('\n')];
  inputs.forEach((id, i) => { $(id).value = values[i] ?? ''; });
}
function render(r) {
  record = r; resetFormPreview(); dirty = false; clearedForImport = false; clearDownloads(); resetExchange();
  $('changes').textContent = ''; $('fill').disabled = true;
  const p = r.plan;
  writePlan(p);
  $('editor').disabled = r.reference_only;
  $('exchange').disabled = r.reference_only;
  $('reference').hidden = !r.reference_only;
  $('metadata').textContent = JSON.stringify({ metadata: r.metadata, photo_selection: r.photo_selection }, null, 2);
  $('recordInfo').textContent = `${r.id} · ${r.status} · revision ${r.version}${r.reference_only ? ' · read-only reference; never a fill target' : ''}`;
  $('reviewed').checked = r.reviewed;
  $('blockers').textContent = r.reference_only ? 'Create a new record for upcoming equipment.' : r.blockers.join(' • ') || 'Complete plan. Review it before filling.';
  $('preview').disabled = r.reference_only || !r.reviewed;
  $('photosDownload').disabled = r.reference_only || !p.photos.length;
  $('previewClear').disabled = r.reference_only;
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
  resetFormPreview(); record = null; $('previewClear').disabled = true; $('preview').disabled = true; $('photosDownload').disabled = true; $('editor').disabled = true; $('exchange').disabled = true; clearDownloads(); resetExchange();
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
    busy = true; $(id).disabled = true; $('editor').disabled = true; $('exchange').disabled = true; $('listing').disabled = true;
    try { await action(); }
    catch (e) { resetFormPreview(); if (id === 'validateImport' || id === 'applyImport') clearImportPreview(); message(e.message, true); }
    finally { busy = false; $('editor').disabled = !record || record.reference_only; $('exchange').disabled = !record || record.reference_only; $('listing').disabled = false; $(id).disabled = id === 'fill' ? preview?.action !== 'fill' || dirty : id === 'preview' ? dirty || !record?.reviewed || record?.reference_only : id === 'photosDownload' ? dirty || !record?.plan.photos.length || record?.reference_only : false; $('clearForm').disabled = preview?.action !== 'clear'; $('previewClear').disabled = !record || record.reference_only; $('applyImport').disabled = !pendingImport || (dirty && !clearedForImport); $('copyBrief').disabled = !$('brief').value || !textSize($('brief').value).clipboardRecommended; }
  });
}
handle('connect', async () => { await list(); await chrome.storage.local.set({ token: $('token').value.trim() }); $('pairing').open = false; message('Connected to local records.'); });
$('listing').addEventListener('change', () => { if (!busy) load().catch(e => message(e.message, true)); });
handle('reload', load);
handle('clearEditor', async () => {
  if (!record || record.reference_only) throw new Error('Select a local draft first');
  const empty = blankPlan(); writePlan(empty); resetExchange(); clearDownloads(); invalidate(); clearedForImport = true;
  $('blockers').textContent = blockers(empty).join(' • ');
  message('Extension editor cleared, unsaved and unreviewed. Reload selected record restores the saved plan; history and photo files are kept.');
});
handle('create', async () => { const r = await json('/api/listings', { method: 'POST', body: JSON.stringify({ id: $('newId').value.trim() }) }); await list(r.id); message('Created a local draft. Enter only owner-supplied facts.'); });
handle('save', async () => { render(await json(`/api/listings/${record.id}/plan`, { method: 'PUT', body: JSON.stringify({ version: record.version, plan: planFromForm(), reviewed: $('reviewed').checked }) })); message('Saved a local revision. Nothing sent to Yahoo.'); });
async function savedDraft(allowCleared = false) {
  const unsaved = () => dirty && !(allowCleared && clearedForImport);
  if (unsaved() || !record || record.reference_only) throw new Error('Select a local draft and save editor changes first');
  const snapshot = record;
  const fresh = await json(`/api/listings/${snapshot.id}`);
  if (unsaved() || record !== snapshot || fresh.version !== snapshot.version || fresh.hash !== snapshot.hash || fresh.reference_only) throw new Error('Saved record changed; reload before importing or preparing a brief');
  return fresh;
}
function downloadBrief(text, filename, label, type) {
  const url = URL.createObjectURL(new Blob([text], { type })); briefUrls.push(url);
  const link = document.createElement('a'); link.href = url; link.download = filename; link.textContent = label; $('briefDownloads').append(link);
}
handle('makeBrief', async () => {
  const current = await savedDraft();
  briefUrls.splice(0).forEach(URL.revokeObjectURL); $('briefDownloads').replaceChildren();
  const brief = makeBrief(current); $('brief').value = brief; $('briefSize').textContent = sizeLabel(brief);
  downloadBrief(brief, `${current.id}-handoff.md`, 'Download handoff .md', 'text/markdown;charset=utf-8');
  downloadBrief(JSON.stringify(replyTemplate(current)), `${current.id}-reply-template.json`, 'Download compact reply template .json', 'application/json;charset=utf-8');
  message('Brief prepared from this saved revision. Paste or attach it in normal ChatGPT; no AI service was contacted.');
});
handle('copyBrief', async () => {
  const brief = $('brief').value;
  if (!brief || !textSize(brief).clipboardRecommended) throw new Error('Use the handoff .md download for this longer brief');
  try { await navigator.clipboard.writeText(brief); message('Brief copied. Paste it into ChatGPT; copy its final JSON back here.'); }
  catch { throw new Error('Clipboard write unavailable. Select and copy the generated brief manually, or download its .md file.'); }
});
$('jsonInput').addEventListener('input', () => { clearImportPreview(); $('jsonSize').textContent = sizeLabel($('jsonInput').value); });
$('jsonFile').addEventListener('change', async () => {
  clearImportPreview();
  const file = $('jsonFile').files[0]; if (!file) return;
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error('JSON file exceeds 120 KiB. Keep photos outside JSON and shorten the text.');
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    $('jsonInput').value = text; $('jsonSize').textContent = sizeLabel(text); message('JSON file loaded. Validate and preview before loading it into the editor.');
  } catch (error) { $('jsonInput').value = ''; $('jsonSize').textContent = ''; message(error.message, true); }
});
handle('validateImport', async () => {
  clearImportPreview();
  const current = await savedDraft(true);
  const text = $('jsonInput').value;
  const result = await json(`/api/listings/${current.id}/import-preview`, { method: 'POST', body: JSON.stringify({ text }) });
  if (record.id !== result.draft_id || record.version !== result.draft_revision || record.hash !== result.source_hash) throw new Error('Record changed; reload and validate again');
  pendingImport = { ...result, text };
  $('importPreview').textContent = JSON.stringify({ changes: result.changes, review_required: result.blockers, review_state: 'Unreviewed; no save or form fill has occurred' }, null, 2);
  message('JSON validated. Inspect each change, then load it into the editor for a fresh review.');
});
handle('applyImport', async () => {
  const staged = pendingImport;
  if (!staged || staged.text !== $('jsonInput').value) throw new Error('Validate the current JSON first');
  const current = await savedDraft(true);
  if (current.id !== staged.draft_id || current.version !== staged.draft_revision || current.hash !== staged.source_hash) throw new Error('Saved draft changed; validate again');
  writePlan(staged.plan); invalidate();
  $('blockers').textContent = staged.blockers.join(' • ') || 'Imported plan needs a fresh human review and local save.';
  message('Imported into the editor only. Review both descriptions, photos and settings; check the review box and save before filling Yahoo.');
});
async function currentReviewed() {
  if (dirty || !record || record.reference_only || !record.reviewed) throw new Error('Save a reviewed draft plan first');
  const snapshot = record;
  const fresh = await json(`/api/listings/${snapshot.id}`);
  if (dirty || record !== snapshot || fresh.version !== record.version || fresh.hash !== record.hash || !fresh.reviewed || fresh.reference_only) throw new Error('Plan changed; reload and review');
}
handle('preview', async () => {
  resetFormPreview();
  await currentReviewed();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'preview', fields: FIELDS, payload: record.payload, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  if (!result?.result) throw new Error('No form preview returned');
  preview = { action: 'fill', tabId: tab.id, form: result.result, hash: record.hash, version: record.version };
  $('changes').textContent = JSON.stringify({ fields: result.result.rows, shipping_to_set_manually: record.plan.shipping, closing_to_set_manually: record.plan.closing, photos_in_order: record.plan.photos }, null, 2);
  $('fill').disabled = false; message('Review every before/after value. This preview changes nothing.');
});
handle('fill', async () => {
  await currentReviewed();
  if (preview?.action !== 'fill' || preview.hash !== record.hash || preview.version !== record.version) throw new Error('Preview again');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.id !== preview.tabId) throw new Error('Active tab changed; preview again');
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'fill', fields: FIELDS, payload: record.payload, expected: preview.form, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  resetFormPreview();
  if (!result?.result) throw new Error('No verification returned; inspect the form');
  $('changes').textContent = JSON.stringify(result.result, null, 2); message(result.result.message);
});
handle('previewClear', async () => {
  resetFormPreview();
  if (!record || record.reference_only) throw new Error('Select a local draft first');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'preview-clear', fields: FIELDS, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  if (!result?.result) throw new Error('No clearing preview returned');
  preview = { action: 'clear', tabId: tab.id, form: result.result };
  $('changes').textContent = JSON.stringify({ action: 'Clear four Yahoo fields', fields: result.result.rows }, null, 2);
  message('Review the values to be cleared. The Yahoo form is unchanged until you click Clear the four previewed Yahoo fields.');
});
handle('clearForm', async () => {
  if (preview?.action !== 'clear' || !record || record.reference_only) throw new Error('Preview clearing first');
  const staged = preview;
  resetFormPreview();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.id !== staged.tabId) throw new Error('Active tab changed; preview clearing again');
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'clear', fields: FIELDS, expected: staged.form, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  if (!result?.result) throw new Error('No clearing verification returned; inspect the form');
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
