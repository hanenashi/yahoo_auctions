import { FIELDS, operateForm } from './fields.js';
import { makeBrief, replyTemplate, textSize, MAX_IMPORT_BYTES, portableBrief, portableReply, importErrorJapanese, repairBrief } from './lib/chatgpt.js';
import { blankPlan, textFillBlockers } from './lib/plan.js';
import { emptyFacts, validateFacts, FACT_LABELS } from './lib/owner-facts.js';
import { createUiLanguage, translate } from './lib/i18n.js';
const $ = id => document.getElementById(id);
const ui = createUiLanguage(document.body);
const t = (ja, en) => ui.language === 'en' ? (en ?? translate(ja, 'en')) : ja;
const factLabel = key => t(FACT_LABELS[key], { item_name: 'Item / model', condition_label: 'Condition', opening_price_jpy: 'Opening price', accessories: 'Accessories', defects: 'Defects & limitations' }[key]);
const BASE = 'http://127.0.0.1:17389';
let record, preview, busy = false;
let dirty = false;
let clearedForImport = false;
let pendingImport = null;
let simplePending = null;
const simpleUrls = [];
const repairUrls = [];
const factInputs = ['factName', 'factCondition', 'factPrice', 'factAccessories', 'factDefects'];
const urls = [];
const briefUrls = [];
const inputs = ['title', 'ja', 'en', 'condition', 'price', 'payer', 'method', 'origin', 'dispatch', 'date', 'time', 'photos', 'reviews'];
function updateSummary() {
  const p = !record?.reference_only && !$('reviewSection').hidden ? record?.plan : null;
  $('listingSummary').textContent = p ? `${p.title || t('商品：未選択', 'No item selected')} · ${p.opening_price_jpy ? new Intl.NumberFormat(ui.language === 'ja' ? 'ja-JP' : 'en-JP', { style: 'currency', currency: 'JPY' }).format(p.opening_price_jpy) : t('価格：未確認', 'Price unknown')} · ${p.condition_label ? t(p.condition_label) : t('状態：未確認', 'Condition unknown')} · ${p.photos.length ? t(`写真：${p.photos.length}枚（ローカル選択）`, `${p.photos.length} local photos`) : t('写真：ヤフオクで追加', 'Add photos on Yahoo')}` : t('商品：未選択　写真：未選択（ヤフオクで追加）');
}
function message(text, error = false) { $('status').textContent = text; $('status').dataset.error = String(error); }
function readFacts() {
  const lines = id => $(id).value.trim() ? $(id).value.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : null;
  return validateFacts({ item_name: $('factName').value.trim() || null, condition_label: $('factCondition').value || null, opening_price_jpy: $('factPrice').value.trim() ? Number($('factPrice').value) : null, accessories: lines('factAccessories'), defects: lines('factDefects') });
}
function writeFacts(value) {
  const f = validateFacts(value);
  $('factName').value = f.item_name ?? ''; $('factCondition').value = f.condition_label ?? ''; $('factPrice').value = f.opening_price_jpy ?? '';
  $('factAccessories').value = f.accessories?.join('\n') ?? ''; $('factDefects').value = f.defects?.join('\n') ?? '';
}
function clearRepair() { $('repairPanel').hidden = true; $('repairText').value = ''; $('repairSize').textContent = ''; $('copyRepair').disabled = true; repairUrls.splice(0).forEach(URL.revokeObjectURL); $('repairDownloads').replaceChildren(); }
function resetStarterPrompt() { $('simpleBrief').value = ''; $('simpleBrief').hidden = true; $('simpleBriefSize').textContent = ''; $('simpleCopy').disabled = true; $('simpleCopy').hidden = true; simpleUrls.splice(0).forEach(URL.revokeObjectURL); $('simpleDownloads').replaceChildren(); }
function addTextDownload(container, content, filename, type, urlList, label) {
  const url = URL.createObjectURL(new Blob([content], { type })); urlList.push(url);
  const link = document.createElement('a'); link.href = url; link.download = filename; link.textContent = label; $(container).append(link);
}
function showRepair(error) {
  clearRepair(); let facts; try { facts = readFacts(); } catch { facts = emptyFacts(); }
  const repair = repairBrief({ replyText: $('simpleJson').value, error, confirmed_facts: facts });
  $('repairPanel').hidden = false; $('repairReason').textContent = importErrorJapanese(error); $('repairText').value = repair.text;
  $('repairSize').textContent = sizeLabel(repair.text); $('copyRepair').disabled = !textSize(repair.text).clipboardRecommended;
  addTextDownload('repairDownloads', repair.text, 'chatgpt-repair.md', 'text/markdown;charset=utf-8', repairUrls, '修正依頼をファイルで保存');
  if (repair.needs_original_file) addTextDownload('repairDownloads', $('simpleJson').value, 'chatgpt-original-answer.txt', 'text/plain;charset=utf-8', repairUrls, '元の回答も保存してChatGPTに添付');
}
function acceptedFacts() { return [...$('factChanges').querySelectorAll('input[data-fact]:checked')].map(node => node.dataset.fact); }
function canSimpleApply() { return Boolean(simplePending && (!simplePending.needsReview || $('factsReviewed').checked)); }
function refreshSimpleSummary() {
  if (!simplePending) return;
  const result = portableReply(simplePending.text, { confirmed_facts: simplePending.facts, accepted_changes: acceptedFacts() });
  simplePending.needsReview = result.facts_review_required;
  $('simplePreview').hidden = false;
  const p = result.plan;
  $('simplePreview').textContent = [p.title, `${t('商品の状態')}：${p.condition_label ? t(p.condition_label) : t('未確認')} · ${t('開始価格（円）')}：${p.opening_price_jpy ?? t('未確認')}`, `${t('日本語の商品説明')}\n${p.description_ja}`, `${t('対応する英訳')}\n${p.description_en}`,
    ...Object.entries(result.confirmed_facts).filter(([, value]) => value !== null).map(([key, value]) => `${factLabel(key)}：${Array.isArray(value) ? value.join(' / ') : value}`),
    ...(p.review_required.length ? [`${t('残りの確認事項')}\n${p.review_required.join('\n')}`] : []), t('写真、カテゴリ、送料、終了日時はヤフオクで追加・設定してください。')].join('\n\n');
  $('simpleApply').disabled = !canSimpleApply();
}
function planNotes(p) {
  const names = { title: t('商品名', 'Title'), description_ja: t('日本語の商品説明'), description_en: t('対応する英訳'), condition_label: t('商品の状態'), opening_price_jpy: t('開始価格（円）') };
  return [...p.review_required, ...textFillBlockers(p).map(item => t(`${names[item.slice(7)]}を確認・入力してください。`, `Complete and check: ${names[item.slice(7)]}.`)),
    ...(Object.values(p.shipping).some(value => !value?.trim()) ? [t('送料・配送方法はヤフオクで設定・確認してください。', 'Set and review shipping on Yahoo.')] : []),
    ...(Object.values(p.closing).some(value => !value) ? [t('終了日時はヤフオクで設定・確認してください。', 'Set and review the closing time on Yahoo.')] : []),
    ...(!p.photos.length ? [t('写真はヤフオクで追加し、順序と説明を確認してください。', 'Add photos on Yahoo and check their order and captions.')] : [])];
}
function resetFormPreview() { preview = null; $('fill').disabled = true; $('clearForm').disabled = true; $('changes').hidden = true; }
function clearImportPreview() { pendingImport = null; $('applyImport').disabled = true; $('importPreview').textContent = ''; }
function clearSimplePreview() { simplePending = null; $('simpleApply').disabled = true; $('simplePreview').hidden = true; $('simplePreview').textContent = ''; $('factReview').hidden = true; $('factsReviewed').checked = false; $('factChanges').replaceChildren(); }
function canPreview() { return Boolean(record && !record.reference_only && !dirty && (record.reviewed || ($('textOnlyTest').checked && !textFillBlockers(record.plan).length))); }
function invalidate() { dirty = true; clearedForImport = false; $('textOnlyTest').checked = false; resetFormPreview(); clearImportPreview(); $('preview').disabled = true; $('photosDownload').disabled = true; $('reviewed').checked = false; $('changes').textContent = '変更を保存してから入力内容を確認してください。'; }
for (const id of inputs) $(id).addEventListener('input', invalidate);
$('reviewed').addEventListener('change', () => { resetFormPreview(); $('preview').disabled = true; });
$('textOnlyTest').addEventListener('change', () => {
  resetFormPreview(); $('preview').disabled = !canPreview();
  message($('textOnlyTest').checked ? '文章の確認を記録しました。ヤフオクへの入力内容を確認してください。写真と残りの設定・質問は別途確認が必要です。' : '文章の確認を解除しました。入力前にもう一度確認してください。');
});
async function api(route, options = {}) {
  const response = await fetch(BASE + route, { ...options, headers: { Authorization: `Bearer ${$('token').value.trim()}`, 'Content-Type': 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error((await response.json()).error);
  return response;
}
async function json(route, options) { return (await api(route, options)).json(); }
function clearDownloads() { urls.splice(0).forEach(URL.revokeObjectURL); $('downloads').replaceChildren(); }
function sizeLabel(text) {
  const size = textSize(text);
  return t(`${size.characters}文字 · ${size.clipboardRecommended ? 'コピー目安以内' : '長いためファイルでの受け渡しを推奨'}`, `${size.characters} characters · ${size.clipboardRecommended ? 'Within copy budget' : 'Long answer: use a file'}`);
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
  $('textOnlyTest').checked = false; $('textOnlyTest').disabled = busy || r.reference_only;
  $('changes').textContent = ''; $('fill').disabled = true;
  const p = r.plan;
  writeFacts(r.confirmed_facts); clearSimplePreview(); clearRepair(); resetStarterPrompt();
  $('reviewSection').hidden = r.reference_only;
  updateSummary();
  writePlan(p);
  $('editor').disabled = r.reference_only;
  $('exchange').disabled = r.reference_only;
  $('reference').hidden = !r.reference_only;
  $('metadata').textContent = JSON.stringify({ metadata: r.metadata, photo_selection: r.photo_selection }, null, 2);
  $('recordInfo').textContent = `${r.id} · ${r.status} · revision ${r.version}${r.reference_only ? ' · read-only reference; never a fill target' : ''}`;
  $('reviewed').checked = r.reviewed;
  $('blockers').textContent = r.reference_only ? t('上の「ChatGPTと出品文を作る」から新しい出品を準備できます。') : planNotes(p).join(' • ') || t('入力前に内容を確認してください。');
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
  $('reviewSection').hidden = true;
  $('textOnlyTest').checked = false; $('textOnlyTest').disabled = true;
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
    busy = true; $(id).disabled = true; $('editor').disabled = true; $('exchange').disabled = true; $('listing').disabled = true; $('simpleControls').disabled = true; $('textOnlyTest').disabled = true;
    try { await action(); }
    catch (e) { resetFormPreview(); if (id === 'validateImport' || id === 'applyImport') clearImportPreview(); if (id === 'simpleValidate' || id === 'simpleApply') { clearSimplePreview(); showRepair(e); message(importErrorJapanese(e), true); } else message(e.message, true); }
    finally { busy = false; $('textOnlyTest').disabled = !record || record.reference_only; $('simpleControls').disabled = false; $('editor').disabled = !record || record.reference_only; $('exchange').disabled = !record || record.reference_only; $('listing').disabled = false; $(id).disabled = id === 'fill' ? preview?.action !== 'fill' || dirty : id === 'preview' ? !canPreview() : id === 'photosDownload' ? dirty || !record?.plan.photos.length || record?.reference_only : false; $('simpleApply').disabled = !canSimpleApply(); $('simpleCopy').disabled = !$('simpleBrief').value || !textSize($('simpleBrief').value).clipboardRecommended; $('clearForm').disabled = preview?.action !== 'clear'; $('previewClear').disabled = !record || record.reference_only; $('applyImport').disabled = !pendingImport || (dirty && !clearedForImport); $('copyBrief').disabled = !$('brief').value || !textSize($('brief').value).clipboardRecommended; }
  });
}
for (const id of [...factInputs, 'conversationLanguage']) $(id).addEventListener('input', () => {
  clearSimplePreview(); clearRepair(); resetStarterPrompt();
});
$('factsReviewed').addEventListener('change', () => { $('simpleApply').disabled = !canSimpleApply(); });
handle('startFresh', async () => {
  writeFacts(null); clearSimplePreview(); clearRepair(); $('simpleJson').value = ''; $('simpleFile').value = ''; $('simpleSize').textContent = '';
  resetStarterPrompt();
  if (record && !record.reference_only) { writePlan(blankPlan()); invalidate(); }
  $('reviewSection').hidden = true; updateSummary();
  message('新しい商品の準備を始めます。保存済みの出品は残っています。');
});
handle('simplePrompt', async () => {
  const prompt = portableBrief({ language: $('conversationLanguage').value, confirmed_facts: readFacts() }); $('simpleBrief').value = prompt; $('simpleBrief').hidden = false;
  $('simpleBriefSize').textContent = sizeLabel(prompt);
  simpleUrls.splice(0).forEach(URL.revokeObjectURL); $('simpleDownloads').replaceChildren();
  addTextDownload('simpleDownloads', prompt, 'chatgpt-listing-prompt.md', 'text/markdown;charset=utf-8', simpleUrls, '相談文をファイルで保存');
  $('simpleCopy').hidden = false;
  if (textSize(prompt).clipboardRecommended) {
    try { await navigator.clipboard.writeText(prompt); message('相談文をコピーしました。ChatGPTに貼り付けてください。'); }
    catch { $('promptOptions').open = true; message('表示された相談文を手動でコピーするか、ファイルで保存してください。'); }
  } else { $('promptOptions').open = true; message('長い相談文はファイルで保存してChatGPTに添付してください。'); }
});
handle('simpleCopy', async () => {
  if (!textSize($('simpleBrief').value).clipboardRecommended) throw new Error('長い相談文はファイルで保存してChatGPTに添付してください。');
  try { await navigator.clipboard.writeText($('simpleBrief').value); message('相談文をコピーしました。ChatGPTに貼り付けてください。'); }
  catch { throw new Error('表示された相談文を手動でコピーするか、ファイルで保存してください。'); }
});
handle('copyRepair', async () => {
  if (!textSize($('repairText').value).clipboardRecommended) throw new Error('修正依頼をファイルで保存してください。');
  try { await navigator.clipboard.writeText($('repairText').value); message('修正依頼をコピーしました。同じChatGPTの会話に貼り付けてください。'); }
  catch { throw new Error('修正依頼を手動でコピーするか、ファイルで保存してください。'); }
});
$('simpleJson').addEventListener('input', () => { clearSimplePreview(); clearRepair(); $('simpleSize').textContent = sizeLabel($('simpleJson').value); });
$('simpleFile').addEventListener('change', async () => {
  clearSimplePreview(); clearRepair(); const file = $('simpleFile').files[0]; if (!file) return;
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error('JSON file exceeds 120 KiB');
    $('simpleJson').value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    $('simpleSize').textContent = sizeLabel($('simpleJson').value); message('回答ファイルを読み込みました。「回答を確認する」を押してください。');
  } catch (error) { $('simpleJson').value = ''; $('simpleSize').textContent = ''; showRepair(error); message(importErrorJapanese(error), true); }
});
function renderFactChanges(result) {
  const selected = acceptedFacts();
  $('factChanges').replaceChildren();
  for (const conflict of result.conflicts) {
    const label = document.createElement('label'); label.className = 'check';
    const input = document.createElement('input'); input.type = 'checkbox'; input.dataset.fact = conflict.key;
    input.checked = selected.includes(conflict.key);
    label.append(input, document.createTextNode(t(`${conflict.label}の変更案を採用する：確認済み ${JSON.stringify(conflict.confirmed)} → AI案 ${JSON.stringify(conflict.proposed)}`, `Accept change to ${factLabel(conflict.key)}: confirmed ${JSON.stringify(conflict.confirmed)} → AI proposal ${JSON.stringify(conflict.proposed)}`)));
    input.addEventListener('change', () => { $('factsReviewed').checked = false; refreshSimpleSummary(); });
    $('factChanges').append(label);
  }
  for (const key of result.unreported) { const p = document.createElement('p'); p.textContent = t(`${FACT_LABELS[key]}：AI回答に対応する情報がありません。確認済み情報を保持し、本文にも残っているか確認してください。`, `${factLabel(key)}: not reported by the AI. Your confirmed fact is kept; check both descriptions too.`); $('factChanges').append(p); }
}
handle('simpleValidate', async () => {
  clearSimplePreview(); clearRepair(); const text = $('simpleJson').value, facts = readFacts(); const result = portableReply(text, { confirmed_facts: facts });
  simplePending = { text, facts, needsReview: result.facts_review_required };
  $('factReview').hidden = !result.facts_review_required;
  renderFactChanges(result);
  refreshSimpleSummary();
  message(result.facts_review_required ? '確認済み情報とAIの提案を比較し、両言語の本文を確認してください。変更案はチェックするまで採用しません。' : '回答を確認できました。新しく準備してから、本文・状態・価格を確認してください。');
});
handle('simpleApply', async () => {
  if (!simplePending || simplePending.text !== $('simpleJson').value || JSON.stringify(simplePending.facts) !== JSON.stringify(readFacts())) throw new Error('回答をもう一度確認してください。');
  if (!canSimpleApply()) throw new Error('本文に確認済み情報が残っていることを確認してください。');
  const result = await json('/api/imports', { method: 'POST', body: JSON.stringify({ text: simplePending.text, confirmed_facts: simplePending.facts, accepted_changes: acceptedFacts(), facts_reviewed: $('factsReviewed').checked }) });
  await list(result.record.id); clearSimplePreview();
  $('simpleJson').value = ''; $('simpleFile').value = ''; $('simpleSize').textContent = '';
  $('editor').scrollIntoView({ block: 'start' });
  message('新しい出品内容をローカルに保存しました。本文・状態・価格を確認し、文章の確認欄にチェックしてヤフオクへの入力内容を確認してください。写真と残りの設定はヤフオクで追加します。');
});
handle('connect', async () => { await list(); await chrome.storage.local.set({ token: $('token').value.trim() }); $('pairing').open = false; message('Connected to local records.'); });
$('listing').addEventListener('change', () => { if (!busy) load().catch(e => message(e.message, true)); });
handle('reload', load);
handle('clearEditor', async () => {
  if (!record || record.reference_only) throw new Error('Select a local draft first');
  const empty = blankPlan(); writePlan(empty); resetExchange(); clearDownloads(); invalidate(); clearedForImport = true;
  $('blockers').textContent = planNotes(empty).join(' • ');
  message('Extension editor cleared, unsaved and unreviewed. Reload selected record restores the saved plan; history and photo files are kept.');
});
handle('create', async () => { const r = await json('/api/listings', { method: 'POST', body: JSON.stringify({ id: $('newId').value.trim() }) }); await list(r.id); message('Created a local draft. Enter only owner-supplied facts.'); });
handle('save', async () => {
  const plan = planFromForm(), confirmed = validateFacts(record.confirmed_facts);
  // Direct owner edits are explicit; keep previously protected scalar facts in step with them.
  for (const key of ['opening_price_jpy', 'condition_label']) if (confirmed[key] !== null) confirmed[key] = plan[key];
  render(await json(`/api/listings/${record.id}/plan`, { method: 'PUT', body: JSON.stringify({ version: record.version, plan, reviewed: $('reviewed').checked, confirmed_facts: confirmed }) }));
  message('変更をローカルに保存しました。ヤフオクには送信していません。');
});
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
  $('blockers').textContent = planNotes(staged.plan).join(' • ') || 'Imported plan needs a fresh human review and local save.';
  message('Imported into the editor only. Review both descriptions, photos and settings; check the review box and save before filling Yahoo.');
});
async function currentReviewed() {
  if (!canPreview()) throw new Error('4項目を入力・保存し、文章の確認欄にチェックしてください。');
  const snapshot = record;
  const textOnly = $('textOnlyTest').checked;
  const fresh = await json(`/api/listings/${snapshot.id}`);
  if (dirty || record !== snapshot || fresh.version !== record.version || fresh.hash !== record.hash || fresh.reference_only || textOnly !== $('textOnlyTest').checked || (!fresh.reviewed && !(textOnly && !textFillBlockers(fresh.plan).length))) throw new Error('保存内容が変更されています。再読込して確認してください。');
}
handle('preview', async () => {
  resetFormPreview();
  await currentReviewed();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'preview', fields: FIELDS, payload: record.payload, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  if (!result?.result) throw new Error('No form preview returned');
  preview = { action: 'fill', textOnly: $('textOnlyTest').checked, tabId: tab.id, form: result.result, hash: record.hash, version: record.version };
  $('changes').textContent = JSON.stringify({ mode: preview.textOnly ? '文章確認済み。写真と残りの設定は要確認' : '全体の確認済み内容', unfinished: planNotes(record.plan), fields: result.result.rows, shipping_to_set_manually: record.plan.shipping, closing_to_set_manually: record.plan.closing, photos_in_order: record.plan.photos }, null, 2);
  $('changes').hidden = false;
  $('fill').disabled = false; message('変更前と変更後の内容を確認してください。この段階ではヤフオクの内容は変わりません。');
});
handle('fill', async () => {
  await currentReviewed();
  if (preview?.action !== 'fill' || preview.textOnly !== $('textOnlyTest').checked || preview.hash !== record.hash || preview.version !== record.version) throw new Error('Preview again');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.id !== preview.tabId) throw new Error('Active tab changed; preview again');
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operateForm, args: [{ action: 'fill', fields: FIELDS, payload: record.payload, expected: preview.form, captureErrors: true }] });
  if (result?.result?.error) throw new Error(result.result.error);
  const textOnly = preview.textOnly; resetFormPreview();
  if (!result?.result) throw new Error('No verification returned; inspect the form');
  $('changes').textContent = JSON.stringify(result.result, null, 2); message(textOnly ? '4項目を入力し、値を確認しました。写真を追加し、残りの設定と質問を確認してください。保存・出品は実行していません。' : result.result.message);
  $('changes').hidden = false;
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
  $('changes').hidden = false;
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
  $('changes').hidden = false;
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
function updateLanguage(value) {
  ui.set(value); $('uiLanguage').value = ui.language; updateSummary();
  if (simplePending) { renderFactChanges(portableReply(simplePending.text, { confirmed_facts: simplePending.facts })); refreshSimpleSummary(); }
  if (record && !record.reference_only) $('blockers').textContent = planNotes(dirty ? planFromForm() : record.plan).join(' • ') || t('入力前に内容を確認してください。');
  for (const [input, counter] of [['simpleJson', 'simpleSize'], ['simpleBrief', 'simpleBriefSize'], ['repairText', 'repairSize'], ['jsonInput', 'jsonSize'], ['brief', 'briefSize']]) {
    $(counter).textContent = $(input).value ? sizeLabel($(input).value) : '';
  }
}
$('uiLanguage').addEventListener('change', async () => {
  updateLanguage($('uiLanguage').value);
  try { await chrome.storage.local.set({ uiLanguage: ui.language }); } catch (e) { message(e.message, true); }
});
const saved = await chrome.storage.local.get(['token', 'listingId', 'uiLanguage']);
updateLanguage(saved.uiLanguage ?? (navigator.language.startsWith('ja') ? 'ja' : 'en'));
$('conversationLanguage').value = ui.language;
$('token').value = saved.token ?? '';
if (saved.token) { try { await list(saved.listingId); message('保存済みの内容を読み込みました。'); } catch (e) { message(e.message, true); $('pairing').open = true; } }
else $('pairing').open = true;
