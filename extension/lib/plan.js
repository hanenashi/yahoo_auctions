// Shared data-only plan validation and rendering for Node and the extension.
export const CONDITIONS = ['未使用', '未使用に近い', '目立った傷や汚れなし', 'やや傷や汚れあり', '傷や汚れあり', '全体的に状態が悪い'];
export function blankPlan() {
  return { schema_version: 1, title: '', description_ja: '', description_en: '', condition_label: null,
    opening_price_jpy: null, shipping: { payer: null, method: null, origin: null, dispatch_days: null },
    closing: { date: null, time: null }, photos: [], review_required: [] };
}
export function validatePlan(p) {
  const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };
  if (!p || typeof p !== 'object' || Array.isArray(p)) fail('Plan must be an object');
  const keys = Object.keys(blankPlan());
  if (Object.keys(p).some(k => !keys.includes(k)) || keys.some(k => !(k in p))) fail('Unexpected or missing plan fields');
  if (p.schema_version !== 1) fail('Unsupported schema_version');
  for (const key of ['title', 'description_ja', 'description_en']) {
    if (typeof p[key] !== 'string' || p[key].length > (key === 'title' ? 65 : 30000)) fail(`Invalid ${key}`);
  }
  if (p.condition_label !== null && !CONDITIONS.includes(p.condition_label)) fail('Invalid condition');
  if (p.opening_price_jpy !== null && (!Number.isSafeInteger(p.opening_price_jpy) || p.opening_price_jpy < 1)) fail('Price must be a positive integer or null');
  for (const [key, fields] of [['shipping', ['payer', 'method', 'origin', 'dispatch_days']], ['closing', ['date', 'time']]]) {
    if (!p[key] || typeof p[key] !== 'object' || Object.keys(p[key]).length !== fields.length || fields.some(f => !(f in p[key]) || (p[key][f] !== null && (typeof p[key][f] !== 'string' || p[key][f].length > 200)))) fail(`Invalid ${key}`);
  }
  if (![null, 'seller', 'buyer'].includes(p.shipping.payer)) fail('Invalid shipping payer');
  if (p.closing.date !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(p.closing.date) || Number.isNaN(Date.parse(p.closing.date)) || new Date(p.closing.date).toISOString().slice(0, 10) !== p.closing.date)) fail('Closing date must be a valid YYYY-MM-DD date');
  if (p.closing.time !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.closing.time)) fail('Closing time must be HH:mm in JST');
  if (!Array.isArray(p.photos) || p.photos.length > 10 || new Set(p.photos).size !== p.photos.length || p.photos.some(f => typeof f !== 'string' || !/^assets\/photos\/[a-z0-9/_ .-]+\.(jpg|jpeg|png)$/i.test(f) || f.split('/').includes('..'))) fail('Use up to 10 unique repository photo paths');
  if (!Array.isArray(p.review_required) || p.review_required.some(x => typeof x !== 'string' || !x.trim() || x.length > 2000)) fail('Invalid review_required');
  return p;
}
export function textFillBlockers(p) {
  const result = [];
  for (const key of ['title', 'description_ja', 'description_en', 'condition_label', 'opening_price_jpy']) if (!p[key] || (typeof p[key] === 'string' && !p[key].trim())) result.push(`Review ${key}`);
  return result;
}
export function blockers(p) {
  const result = [...p.review_required, ...textFillBlockers(p)];
  for (const [k, v] of Object.entries(p.shipping)) if (!v?.trim()) result.push(`Review shipping.${k}`);
  for (const [k, v] of Object.entries(p.closing)) if (!v) result.push(`Review closing.${k}`);
  if (!p.photos.length) result.push('Select and review photos');
  return result;
}
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const descriptionHtml = s => escapeHtml(s.replace(/\r\n?/g, '\n')).replace(/\n/g, '<br>');
export function publicPayload(plan) {
  return { title: plan.title, description_html: `<div lang="ja">${descriptionHtml(plan.description_ja)}</div><hr><div lang="en">${descriptionHtml(plan.description_en)}</div>`,
    condition_label: plan.condition_label, opening_price_jpy: plan.opening_price_jpy };
}
